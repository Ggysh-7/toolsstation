import { useState, useRef, useCallback } from 'react'

interface CompressedFile {
  name: string
  originalSize: number
  compressedSize: number
  url: string
  format: string
}

export default function ImageCompressWorkspace() {
  const [files, setFiles] = useState<File[]>([])
  const [quality, setQuality] = useState(60)
  const [format, setFormat] = useState<'jpeg' | 'webp'>('webp')
  const [maxWidth, setMaxWidth] = useState(1920)
  const [result, setResult] = useState<CompressedFile[]>([])
  const [processing, setProcessing] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'))
    setFiles(prev => [...prev, ...newFiles])
    setResult([])
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
    setResult(prev => prev.filter((_, i) => i !== index))
  }

  const compressImage = useCallback(async (file: File, quality: number, format: string, maxWidth: number): Promise<CompressedFile> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const reader = new FileReader()
      reader.onload = (ev) => {
        img.onload = () => {
          const canvas = canvasRef.current
          if (!canvas) { reject(new Error('Canvas not available')); return }
          const ctx = canvas.getContext('2d')
          if (!ctx) { reject(new Error('Context not available')); return }
          let w = img.naturalWidth
          let h = img.naturalHeight
          if (w > maxWidth) { h = Math.round(h * maxWidth / w); w = maxWidth }
          canvas.width = w
          canvas.height = h
          ctx.drawImage(img, 0, 0, w, h)
          const mimeType = format === 'jpeg' ? 'image/jpeg' : 'image/webp'
          canvas.toBlob((blob) => {
            if (!blob) { reject(new Error('Compression failed')); return }
            const url = URL.createObjectURL(blob)
            resolve({ name: file.name.replace(/\.[^/.]+$/, '') + '.' + format, originalSize: file.size, compressedSize: blob.size, url, format })
          }, mimeType, quality / 100)
        }
        img.onerror = () => reject(new Error('Failed to load'))
        img.src = ev.target?.result as string
      }
      reader.readAsDataURL(file)
    })
  }, [])

  const handleCompress = async () => {
    if (files.length === 0) return
    setProcessing(true)
    const results: CompressedFile[] = []
    for (const file of files) {
      try { results.push(await compressImage(file, quality, format, maxWidth)) } catch { /* skip */ }
    }
    setResult(results)
    setProcessing(false)
  }

  const handleDownload = (file: CompressedFile) => {
    const a = document.createElement('a')
    a.href = file.url
    a.download = file.name
    a.click()
  }

  const totalOriginal = files.reduce((s, f) => s + f.size, 0)
  const totalCompressed = result.reduce((s, f) => s + f.compressedSize, 0)
  const savedPercent = totalOriginal > 0 ? Math.round((1 - totalCompressed / totalOriginal) * 100) : 0

  return (
    <div className="flex flex-col gap-4">
      <canvas ref={canvasRef} className="hidden" />
      <div onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
        onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const f = Array.from(e.dataTransfer?.files || []).filter(x => x.type.startsWith("image/")); if (f.length) { setFiles(prev => [...prev, ...f]); setResult([]); } }}
        className="border-2 border-dashed gr-theme-border rounded-xl p-8 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-3 gr-theme-text-dim">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <div className="text-sm gr-theme-text-muted">点击或拖拽图片文件到此区域</div>
        <div className="text-xs gr-theme-text-dim mt-1">支持 JPG / PNG / WebP，可批量处理</div>
        <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} />
      </div>
      {files.length > 0 && (
        <div className="gr-theme-surface rounded-xl p-4 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs gr-theme-text-muted">压缩质量</label>
              <div className="flex items-center gap-2">
                <input type="range" min={10} max={100} value={quality} onChange={e => setQuality(Number(e.target.value))} className="flex-1 accent-brand-500" />
                <span className="text-xs gr-theme-text-brand w-8 text-right">{quality}%</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs gr-theme-text-muted">输出格式</label>
              <div className="flex gap-2">
                {(['jpeg', 'webp'] as const).map(f => (
                  <button key={f} onClick={() => setFormat(f)} className={`flex-1 py-1.5 rounded-lg text-xs border transition-all ${format === f ? 'gr-theme-brand gr-theme-brand/20 gr-theme-text-brand' : 'gr-theme-border gr-theme-text-muted hover:gr-theme-border-hover'}`}>{f.toUpperCase()}</button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs gr-theme-text-muted">最大宽度 (px)</label>
              <input type="number" value={maxWidth} onChange={e => setMaxWidth(Number(e.target.value))} className="w-full px-3 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm focus:outline-none focus:gr-theme-brand-hover" />
            </div>
          </div>
          <div className="space-y-1.5 max-h-32 overflow-y-auto">
            {files.map((file, i) => (
              <div key={i} className="flex items-center gap-2 text-xs gr-theme-text-muted">
                <span className="w-5 gr-theme-text-dim">{i + 1}</span>
                <span className="flex-1 truncate">{file.name}</span>
                <span className="gr-theme-text-dim">{(file.size / 1024).toFixed(0)} KB</span>
                <button onClick={() => removeFile(i)} className="p-0.5 hover:bg-red-500/20 rounded text-red-400">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
            ))}
          </div>
          <button onClick={handleCompress} disabled={processing} className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
            {processing ? '处理中...' : `压缩 ${files.length} 张图片`}
          </button>
        </div>
      )}
      {result.length > 0 && (
        <div className="space-y-3">
          {savedPercent > 0 && (
            <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>
              <span className="text-sm text-green-300">节省 <strong>{savedPercent}%</strong> · {Math.round(totalOriginal / 1024)} KB → {Math.round(totalCompressed / 1024)} KB</span>
              <div className="flex-1" />
              <button onClick={() => result.forEach(f => handleDownload(f))} className="px-3 py-1.5 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors">全部下载</button>
            </div>
          )}
          {result.map((file, i) => {
            const pct = Math.round((1 - file.compressedSize / file.originalSize) * 100)
            return (
              <div key={i} className="flex items-center gap-3 gr-theme-surface rounded-xl px-4 py-3">
                <div className="w-10 h-10 rounded-lg gr-theme-surface flex items-center justify-center gr-theme-text-dim text-xs shrink-0">{file.format.toUpperCase()}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm gr-theme-text truncate">{file.name}</div>
                  <div className="text-xs gr-theme-text-dim">{(file.originalSize / 1024).toFixed(0)} KB → {Math.round(file.compressedSize / 1024)} KB <span className="text-green-400">({pct}%)</span></div>
                </div>
                <button onClick={() => handleDownload(file)} className="px-3 py-1.5 text-xs gr-theme-brand hover:gr-theme-brand-hover gr-theme-text rounded-lg transition-colors">下载</button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
