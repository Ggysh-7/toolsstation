import { useState, useRef, useCallback } from 'react'
import Tesseract from 'tesseract.js'

type Language = 'chi_sim' | 'eng'
type Stage = 'idle' | 'loading' | 'recognizing' | 'done' | 'error'

const LANGUAGES: { key: Language | 'chi_sim+eng'; label: string }[] = [
  { key: 'chi_sim', label: '中文简体' },
  { key: 'eng', label: 'English' },
  { key: 'chi_sim+eng', label: '中英文混合' },
]

function formatTime(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export default function OcrWorkspace() {
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [language, setLanguage] = useState<Language | 'chi_sim+eng'>('chi_sim')
  const [stage, setStage] = useState<Stage>('idle')
  const [progress, setProgress] = useState(0)
  const [progressMsg, setProgressMsg] = useState('')
  const [result, setResult] = useState('')
  const [costMs, setCostMs] = useState(0)
  const [error, setError] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)

  const loadImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }
    const reader = new FileReader()
    reader.onload = ev => {
      setImageSrc(ev.target?.result as string)
      setResult('')
      setStage('idle')
      setProgress(0)
      setError('')
    }
    reader.readAsDataURL(file)
  }, [])

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) loadImage(file)
  }, [loadImage])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer?.files?.[0]
    if (file) loadImage(file)
  }, [loadImage])

  const handleStart = useCallback(async () => {
    if (!imageSrc) return
    setStage('loading')
    setProgress(0)
    setProgressMsg('初始化中...')
    setResult('')
    setError('')
    const t0 = Date.now()

    try {
      // Tesseract imported from tesseract.js
      if (!Tesseract) {
        throw new Error('Tesseract.js 未加载，请检查网络连接后刷新页面')
      }

      setProgressMsg('下载语言数据（首次需要）...')

      const { data } = await Tesseract.recognize(imageSrc, language, {
        logger: (m: any) => {
          if (m.status === 'recognizing text') {
            setStage('recognizing')
            setProgress(Math.round((m.progress || 0) * 100))
            setProgressMsg('识别中...')
          } else if (m.status === 'loading language traineddata') {
            setProgress(Math.round((m.loaded / m.total) * 100))
            setProgressMsg('下载语言数据...')
          } else {
            setProgressMsg(m.status || '')
          }
        },
      })

      setCostMs(Date.now() - t0)
      setResult(data.text)
      setStage('done')
      setProgress(100)
    } catch (err: any) {
      console.error('[OCR] error:', err)
      setError(err?.message || '识别失败，请重试')
      setStage('error')
    }
  }, [imageSrc, language])

  const handleReset = useCallback(() => {
    setImageSrc(null)
    setResult('')
    setStage('idle')
    setProgress(0)
    setProgressMsg('')
    setError('')
    setCostMs(0)
  }, [])

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(result).then(() => {
      setProgressMsg('已复制')
      setTimeout(() => setProgressMsg(''), 1500)
    })
  }, [result])

  const handleDownload = useCallback(() => {
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ocr-result.txt'
    a.click()
    URL.revokeObjectURL(url)
  }, [result])

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      {!imageSrc ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); e.stopPropagation() }}
          onDrop={handleDrop}
          className="flex-1 flex flex-col items-center justify-center border-2 border-dashed gr-theme-border rounded-xl cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all min-h-0"
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-4 gr-theme-text-dim">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <div className="text-sm gr-theme-text-muted">点击或拖拽图片到此处</div>
          <div className="text-xs gr-theme-text-dim mt-1">支持 JPG / PNG / BMP / WebP</div>
        </div>
      ) : (
        <div className="flex gap-4 flex-1 min-h-0">
          <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-0">
            <div className="flex-1 relative rounded-xl overflow-hidden gr-theme-bg border gr-theme-border flex items-center justify-center">
              <img src={imageSrc} alt="OCR source" className="max-w-full max-h-full object-contain" style={{ display: 'block' }} />
              {stage === 'recognizing' && (
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <div className="gr-theme-text text-sm font-medium animate-pulse">识别中...</div>
                </div>
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={handleStart} disabled={stage === 'loading' || stage === 'recognizing'} className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
                {stage === 'recognizing' ? '识别中...' : stage === 'loading' ? '加载中...' : '开始识别'}
              </button>
              <button onClick={handleReset} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors" title="恢复默认值">恢复</button>
              <button onClick={() => inputRef.current?.click()} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">换图</button>
            </div>
          </div>

          <div className="w-64 shrink-0 flex flex-col gap-3 overflow-y-auto">
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">识别语言</div>
              <div className="flex flex-col gap-1.5">
                {LANGUAGES.map(lang => (
                  <button key={lang.key} onClick={() => { setLanguage(lang.key as any); setResult(''); setStage('idle') }}
                    className={`py-2 rounded-lg text-xs font-medium text-left px-3 transition-all border ${
                      language === lang.key ? 'gr-theme-brand/25 gr-theme-text-brand gr-theme-brand-hover' : 'gr-theme-surface gr-theme-text-muted gr-theme-border hover:gr-theme-border-hover hover:gr-theme-text'
                    }`}>
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            {(stage === 'loading' || stage === 'recognizing') && (
              <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2">
                <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">识别进度</div>
                <div className="h-1.5 gr-theme-surface rounded-full overflow-hidden">
                  <div className="h-full gr-theme-brand rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="gr-theme-text-dim">{progressMsg}</span>
                  <span className="gr-theme-text-brand font-mono">{progress}%</span>
                </div>
              </div>
            )}

            {stage === 'done' && result && (
              <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5 flex-1 min-h-0">
                <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold flex items-center justify-between">
                  <span>识别结果</span>
                  <span className="text-[10px] gr-theme-text-dim font-normal normal-case tracking-normal">{formatTime(costMs)}</span>
                </div>
                <div className="flex-1 min-h-0">
                  <textarea readOnly value={result} className="w-full h-full min-h-0 resize-none rounded-lg gr-theme-surface border gr-theme-border text-xs gr-theme-text-muted p-3 focus:outline-none leading-relaxed" />
                </div>
                <div className="flex gap-2 shrink-0">
                  <button onClick={handleCopy} className="flex-1 py-2 rounded-lg gr-theme-surface hover:gr-theme-surface border gr-theme-border gr-theme-text-muted hover:gr-theme-text text-xs transition-colors">复制</button>
                  <button onClick={handleDownload} className="flex-1 py-2 rounded-lg gr-theme-brand hover:gr-theme-brand-hover gr-theme-text text-xs font-medium transition-colors">下载 TXT</button>
                </div>
              </div>
            )}

            {stage === 'error' && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs text-red-300">{error}</div>
            )}

            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold mb-2">说明</div>
              <ul className="text-[11px] gr-theme-text-dim leading-relaxed space-y-1">
                <li>· 首次使用需下载语言数据（约13MB），需联网</li>
                <li>· 下载完成后离线可用</li>
                <li>· 识别质量受图片清晰度影响</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
