import { useState, useRef } from 'react'

const FORMATS = ['png', 'jpeg', 'webp'] as const
type Format = typeof FORMATS[number]

export default function ImageConvertWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [targetFormat, setTargetFormat] = useState<Format>('webp')
  const [quality, setQuality] = useState(90)
  const [result, setResult] = useState<{ name: string; size: number; url: string } | null>(null)
  const [processing, setProcessing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const convertImage = async (file: File, format: Format, quality: number): Promise<{ name: string; size: number; url: string }> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const reader = new FileReader()
      reader.onload = (ev) => {
        img.onload = () => {
          const canvas = canvasRef.current
          if (!canvas) { reject(new Error('Canvas unavailable')); return }
          const ctx = canvas.getContext('2d')
          if (!ctx) { reject(new Error('Context unavailable')); return }
          canvas.width = img.naturalWidth
          canvas.height = img.naturalHeight
          ctx.drawImage(img, 0, 0)
          const mimeType = format === 'jpeg' ? 'image/jpeg' : format === 'png' ? 'image/png' : 'image/webp'
          canvas.toBlob((blob) => {
            if (!blob) { reject(new Error('Conversion failed')); return }
            resolve({ name: file.name.replace(/\.[^/.]+$/, '') + '.' + format, size: blob.size, url: URL.createObjectURL(blob) })
          }, mimeType, quality / 100)
        }
        img.onerror = () => reject(new Error('Failed to load'))
        img.src = ev.target?.result as string
      }
      reader.readAsDataURL(file)
    })
  }

  const handleConvert = async () => {
    if (!file) return
    setProcessing(true)
    try { setResult(await convertImage(file, targetFormat, quality)) } catch { /* ignore */ }
    setProcessing(false)
  }

  const handleDownload = () => {
    if (!result) return
    const a = document.createElement('a')
    a.href = result.url
    a.download = result.name
    a.click()
  }

  if (!file) {
    return (
      <div onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
        onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer?.files?.[0]; if (f && f.type.startsWith("image/")) { setFile(f); setResult(null); } }}
        className="border-2 border-dashed gr-theme-border rounded-xl p-12 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-4 gr-theme-text-dim">
          <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="M21 15l-5-5L5 21" />
        </svg>
        <div className="text-sm gr-theme-text-muted">点击选择图片</div>
        <div className="text-xs gr-theme-text-dim mt-1">PNG / JPEG / WebP / BMP / GIF</div>
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => { setFile(e.target.files?.[0] || null); setResult(null) }} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 max-w-lg">
      <canvas ref={canvasRef} className="hidden" />
      <div className="flex items-center gap-4 gr-theme-surface rounded-xl p-4">
        <div className="w-12 h-12 rounded-lg gr-theme-brand/20 flex items-center justify-center gr-theme-text-brand text-xs font-mono shrink-0">{file.name.split('.').pop()?.toUpperCase()}</div>
        <div className="flex-1 min-w-0">
          <div className="text-sm gr-theme-text truncate">{file.name}</div>
          <div className="text-xs gr-theme-text-dim">{(file.size / 1024).toFixed(0)} KB</div>
        </div>
        <button onClick={() => { setFile(null); setResult(null) }} className="p-1.5 hover:gr-theme-surface rounded-lg gr-theme-text-dim">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm gr-theme-text-muted">输出格式</label>
          <div className="grid grid-cols-3 gap-2">
            {FORMATS.map(f => (
              <button key={f} onClick={() => setTargetFormat(f)} className={`py-2 rounded-lg text-xs font-medium border transition-all ${targetFormat === f ? 'gr-theme-brand gr-theme-brand/20 gr-theme-text-brand' : 'gr-theme-border gr-theme-text-muted hover:gr-theme-border-hover'}`}>{f.toUpperCase()}</button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-sm gr-theme-text-muted">质量: <span className="gr-theme-text-brand">{quality}%</span></label>
          <input type="range" min={10} max={100} value={quality} onChange={e => setQuality(Number(e.target.value))} className="w-full accent-brand-500" />
        </div>
      </div>
      <button onClick={handleConvert} disabled={processing} className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
        {processing ? '转换中...' : '转换并下载'}
      </button>
      {result && (
        <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
          <div className="flex-1 min-w-0">
            <div className="text-sm gr-theme-text truncate">{result.name}</div>
            <div className="text-xs gr-theme-text-dim">{(file.size / 1024).toFixed(0)} KB → {Math.round(result.size / 1024)} KB</div>
          </div>
          <button onClick={handleDownload} className="px-3 py-1.5 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors">下载</button>
        </div>
      )}
    </div>
  )
}
