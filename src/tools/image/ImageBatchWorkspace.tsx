import { useState, useRef, useCallback } from 'react'

const BATCH_FORMATS = ['png', 'jpeg', 'webp'] as const
type Format = typeof BATCH_FORMATS[number]

interface BatchItem {
  file: File
  name: string
  url: string
  originalW: number
  originalH: number
}

interface BatchResult {
  name: string
  size: number
  url: string
  format: string
}

export default function ImageBatchWorkspace() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const [items, setItems] = useState<BatchItem[]>([])
  const [results, setResults] = useState<BatchResult[]>([])
  const [processing, setProcessing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [hoverIndex, setHoverIndex] = useState(null)

  // Resize options
  const [resizeMode, setResizeMode] = useState<'off' | 'width' | 'height' | 'max'>('off')
  const [resizeValue, setResizeValue] = useState(1920)
  const [targetFormat, setTargetFormat] = useState<Format>('jpeg')
  const [quality, setQuality] = useState(85)
  const [suffix, setSuffix] = useState('')
  const [prefix, setPrefix] = useState('')

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files) return
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'))
    if (imageFiles.length === 0) return
    const newItems: BatchItem[] = imageFiles.map(f => ({
      file: f,
      name: f.name,
      url: URL.createObjectURL(f),
      originalW: 0,
      originalH: 0,
    }))
    setItems(prev => [...prev, ...newItems])
    setResults([])
  }, [])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files)
    if (inputRef.current) inputRef.current.value = ''
  }, [handleFiles])

  const removeItem = useCallback((index: number) => {
    setItems(prev => {
      URL.revokeObjectURL(prev[index].url)
      return prev.filter((_, i) => i !== index)
    })
    setResults(prev => prev.filter((_, i) => i !== index))
  }, [])

  const processImage = useCallback((item: BatchItem): Promise<BatchResult> => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => {
        const canvas = canvasRef.current
        if (!canvas) { reject(new Error('Canvas unavailable')); return }
        const ctx = canvas.getContext('2d')
        if (!ctx) { reject(new Error('Context unavailable')); return }

        let w = img.naturalWidth
        let h = img.naturalHeight
        if (resizeMode === 'width') w = resizeValue; else if (resizeMode === 'height') h = resizeValue
        else if (resizeMode === 'max') { const s = resizeValue / Math.max(w, h); w = Math.round(w * s); h = Math.round(h * s) }
        canvas.width = w
        canvas.height = h
        ctx.drawImage(img, 0, 0, w, h)

        const mimeType = targetFormat === 'jpeg' ? 'image/jpeg' : targetFormat === 'png' ? 'image/png' : 'image/webp'
        canvas.toBlob((blob) => {
          if (!blob) { reject(new Error('Conversion failed')); return }
          const ext = targetFormat
          const baseName = item.file.name.replace(/\.[^/.]+$/, '')
          const newName = `${prefix}${baseName}${suffix}.${ext}`
          resolve({ name: newName, size: blob.size, url: URL.createObjectURL(blob), format: ext })
        }, mimeType, quality / 100)
      }
      img.onerror = () => reject(new Error('Failed to load'))
      img.src = item.url
    })
  }, [resizeMode, resizeValue, targetFormat, quality, suffix, prefix])

  const handleProcess = useCallback(async () => {
    if (items.length === 0) return
    setProcessing(true)
    const newResults: BatchResult[] = []
    for (const item of items) {
      try { newResults.push(await processImage(item)) } catch { /* skip */ }
    }
    setResults(newResults)
    setProcessing(false)
  }, [items, processImage])

  const handleDownload = useCallback((result: BatchResult) => {
    const a = document.createElement('a')
    a.href = result.url
    a.download = result.name
    a.click()
  }, [])

  const handleDownloadAll = useCallback(() => {
    results.forEach(r => handleDownload(r))
  }, [results, handleDownload])

  const totalOriginal = items.reduce((s, f) => s + f.file.size, 0)
  const totalCompressed = results.reduce((s, f) => s + f.size, 0)
  const savedPercent = totalOriginal > 0 ? Math.round((1 - totalCompressed / totalOriginal) * 100) : 0

  const handleRestore = () => {
    setResizeMode('off')
    setResizeValue(1920)
    setTargetFormat('jpeg')
    setQuality(85)
    setSuffix('')
    setPrefix('')
  }

  const handleReset = () => {
    items.forEach(i => URL.revokeObjectURL(i.url))
    setItems([])
    setResults([])
  }

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <canvas ref={canvasRef} className="hidden" />
      <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleFileInput} />

      {!items.length ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); e.stopPropagation() }}
          onDrop={e => {
            e.preventDefault(); e.stopPropagation()
            handleFiles(e.dataTransfer?.files ?? null)
          }}
          className="flex-1 flex flex-col items-center justify-center border-2 border-dashed gr-theme-border rounded-xl cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all min-h-0"
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-4 gr-theme-text-dim">
            <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="M21 15l-5-5L5 21" />
          </svg>
          <div className="text-sm gr-theme-text-muted">点击或拖拽图片到此处</div>
          <div className="text-xs gr-theme-text-dim mt-1">支持批量上传 · PNG / JPEG / WebP</div>
        </div>
      ) : (
        <div className="flex gap-4 flex-1 min-h-0">
          {/* Left: preview grid + results */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-3">
            {/* Source thumbnails */}
            <div className="flex-1 rounded-xl border gr-theme-border gr-theme-bg overflow-y-auto p-3">
              <div className="text-xs gr-theme-text-dim mb-2">源图片 ({items.length} 张)</div>
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                {items.map((item, i) => (
                  <div key={i} className="relative aspect-square rounded-lg overflow-hidden border gr-theme-border" onMouseEnter={() => setHoverIndex(i)} onMouseLeave={() => setHoverIndex(null)}>
                    <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                    {hoverIndex === i && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <button onClick={() => removeItem(i)} className="p-1 bg-red-500/80 rounded gr-theme-text hover:bg-red-500">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </button>
                      </div>
                    )}
                    <div className="absolute bottom-0 left-0 right-0 text-[9px] gr-theme-text/80 truncate px-1 py-0.5 bg-black/50">{item.name}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Results */}
            {results.length > 0 && (
              <div className="rounded-xl border gr-theme-border gr-theme-bg overflow-y-auto p-3 shrink-0" style={{ maxHeight: '40%' }}>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs gr-theme-text-dim">处理结果 ({results.length} 张)</span>
                  {savedPercent > 0 && (
                    <span className="text-xs text-green-400">节省 {savedPercent}%</span>
                  )}
                  <div className="flex-1" />
                  <button onClick={handleDownloadAll} className="px-3 py-1 text-xs gr-theme-brand hover:gr-theme-brand-hover gr-theme-text rounded-lg transition-colors">全部下载</button>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
                  {results.map((r, i) => (
                    <div key={i} className="relative group aspect-square rounded-lg overflow-hidden border gr-theme-border">
                      <img src={r.url} alt={r.name} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button onClick={() => handleDownload(r)} className="px-2 py-1 text-xs gr-theme-brand hover:gr-theme-brand gr-theme-text rounded transition-colors">下载</button>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 text-[9px] gr-theme-text/80 truncate px-1 py-0.5 bg-black/50">{r.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 shrink-0">
              <button onClick={handleProcess} disabled={processing || items.length === 0} className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
                {processing ? '处理中...' : `处理 ${items.length} 张图片`}
              </button>
              <button onClick={handleRestore} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">恢复</button>
              <button onClick={() => inputRef.current?.click()} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">添加</button>
            </div>
          </div>

          {/* Right: settings */}
          <div className="w-64 shrink-0 flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: '100%' }}>
            {/* Resize */}
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">缩放</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['off', 'width', 'height', 'max'] as const).map(m => (
                  <button key={m} onClick={() => setResizeMode(m)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-all ${resizeMode === m ? 'gr-theme-brand/25 gr-theme-text-brand border gr-theme-brand-hover' : 'gr-theme-surface gr-theme-text-muted border gr-theme-border hover:gr-theme-border-hover hover:gr-theme-text'}`}>
                    {m === 'off' ? '不缩放' : m === 'width' ? '限定宽' : m === 'height' ? '限定高' : '限定最大边'}
                  </button>
                ))}
              </div>
              {resizeMode !== 'off' && (
                <div className="space-y-1">
                  <label className="text-xs gr-theme-text-muted">尺寸 (px): <span className="gr-theme-text-brand">{resizeValue}</span></label>
                  <input type="range" min={100} max={8000} value={resizeValue} onChange={e => setResizeValue(Number(e.target.value))} className="w-full accent-brand-500" />
                </div>
              )}
            </div>

            {/* Format */}
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">输出格式</div>
              <div className="grid grid-cols-3 gap-1.5">
                {BATCH_FORMATS.map(f => (
                  <button key={f} onClick={() => setTargetFormat(f)}
                    className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${targetFormat === f ? 'gr-theme-brand gr-theme-brand/20 gr-theme-text-brand' : 'gr-theme-border gr-theme-text-muted hover:gr-theme-border-hover'}`}>
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
              {targetFormat !== 'png' && (
                <div className="space-y-1">
                  <label className="text-xs gr-theme-text-muted">质量: <span className="gr-theme-text-brand">{quality}%</span></label>
                  <input type="range" min={10} max={100} value={quality} onChange={e => setQuality(Number(e.target.value))} className="w-full accent-brand-500" />
                </div>
              )}
            </div>

            {/* Rename */}
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">重命名</div>
              <div className="space-y-1.5">
                <div className="space-y-1">
                  <label className="text-xs gr-theme-text-muted">前缀</label>
                  <input type="text" value={prefix} onChange={e => setPrefix(e.target.value)} placeholder="可选" maxLength={20}
                    className="w-full px-3 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs gr-theme-text-muted">后缀</label>
                  <input type="text" value={suffix} onChange={e => setSuffix(e.target.value)} placeholder="可选" maxLength={20}
                    className="w-full px-3 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
