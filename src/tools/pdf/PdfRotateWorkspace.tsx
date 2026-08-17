import { useState, useRef } from 'react'
import { PDFDocument, degrees } from 'pdf-lib'

type Rotation = 90 | 180 | 270

export default function PdfRotateWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [pageCount, setPageCount] = useState(0)
  const [rotation, setRotation] = useState<Rotation>(90)
  const [processing, setProcessing] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f || f.type !== 'application/pdf') return
    setFile(f)
    setPageCount(0)
    setResultUrl(null)
    setResultName('')
    setError('')
  }

  const handleRotate = async () => {
    if (!file) return
    setProcessing(true)
    setError('')
    try {
      const bytes = await file.arrayBuffer()
      const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const pages = pdf.getPages()
      pages.forEach(page => {
        const current = page.getRotation().angle
        page.setRotation(degrees(current + rotation))
      })
      const resultBytes = await pdf.save()
      const blob = new Blob([resultBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultName(`${file.name.replace(/\.pdf$/i, '')}_已旋转.pdf`)
      setPageCount(pages.length)
    } catch (e) {
      setError((e as Error).message || '旋转失败')
    } finally {
      setProcessing(false)
    }
  }

  const handleDownload = () => {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = resultName
    a.click()
  }

  const handleReset = () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    if (file) URL.revokeObjectURL(URL.createObjectURL(file))
    setFile(null)
    setPageCount(0)
    setResultUrl(null)
    setResultName('')
    setError('')
  }

  const rotations: Rotation[] = [90, 180, 270]

  return (
    <div className="flex flex-col gap-4 max-w-lg">
      {/* Upload */}
      {!file ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); e.stopPropagation() }}
          onDrop={e => {
            e.preventDefault()
            const f = e.dataTransfer?.files?.[0]
            if (f && f.type === 'application/pdf') {
              const url = URL.createObjectURL(f)
              setFile(f)
            }
          }}
          className="border-2 border-dashed gr-theme-border rounded-xl p-10 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all"
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-3 gr-theme-text-dim">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <div className="text-sm gr-theme-text-muted">上传 PDF 文件</div>
          <div className="text-xs gr-theme-text-dim mt-1">点击或拖拽 PDF 到此处</div>
          <input ref={inputRef} type="file" accept=".pdf" className="hidden" onChange={handleFile} />
        </div>
      ) : (
        <div className="rounded-xl border gr-theme-border gr-theme-surface p-4">
          <div className="flex items-center gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" className="shrink-0">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <div className="flex-1 min-w-0">
              <div className="text-sm gr-theme-text font-medium truncate">{file.name}</div>
              <div className="text-xs gr-theme-text-dim">{(file.size / 1024 / 1024).toFixed(1)} MB</div>
            </div>
            <button
              onClick={handleReset}
              className="px-2 py-1 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border rounded-lg transition-colors"
            >
              换文件
            </button>
          </div>
        </div>
      )}

      {/* Rotation options */}
      {file && (
        <div className="rounded-xl border gr-theme-border gr-theme-surface p-4 space-y-4">
          <div>
            <div className="text-xs gr-theme-text-dim mb-3">选择旋转角度</div>
            <div className="flex gap-3">
              {rotations.map(r => (
                <button
                  key={r}
                  onClick={() => setRotation(r)}
                  className={`flex-1 py-3 rounded-lg border text-sm font-medium transition-all ${
                    rotation === r
                      ? 'gr-theme-brand-hover gr-theme-brand/20 gr-theme-text-brand'
                      : 'gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover'
                  }`}
                >
                  <div className="flex flex-col items-center gap-1">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      {r === 90 && <><path d="M3 12a9 9 0 1 0 9-9" /><polyline points="3 3 3 9 9 9" /></>}
                      {r === 180 && <><path d="M3 12a9 9 0 1 0 9-9" /><polyline points="3 3 3 9 9 9" /><path d="M21 12a9 9 0 1 1-9-9" /><polyline points="21 21 21 15 15 15" /></>}
                      {r === 270 && <><path d="M21 12a9 9 0 1 1-9-9" /><polyline points="21 21 21 15 15 15" /><path d="M3 12a9 9 0 1 0 9-9" /><polyline points="3 3 3 9 9 9" /></>}
                    </svg>
                    {r === 90 ? '顺时针 90°' : r === 180 ? '旋转 180°' : '逆时针 90°'}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleRotate}
            disabled={processing}
            className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors"
          >
            {processing ? '处理中...' : '旋转并下载'}
          </button>
        </div>
      )}

      {error && (
        <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      {resultUrl && (
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <div className="flex-1 min-w-0">
            <div className="text-sm text-green-300 truncate">{resultName}</div>
            <div className="text-xs text-green-400/60">{pageCount} 页 · 旋转 {rotation}°</div>
          </div>
          <button
            onClick={handleDownload}
            className="px-4 py-2 text-sm bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors"
          >
            下载
          </button>
        </div>
      )}
    </div>
  )
}
