import { useState, useRef, useCallback, useEffect } from 'react'

type WatermarkType = 'text' | 'image'
type Position = 'tl' | 'tm' | 'tr' | 'ml' | 'mm' | 'mr' | 'bl' | 'bm' | 'br'

const POSITIONS: { key: Position; label: string; x: number; y: number }[] = [
  { key: 'tl', label: '左上', x: 10, y: 10 },
  { key: 'tm', label: '中上', x: 50, y: 10 },
  { key: 'tr', label: '右上', x: 90, y: 10 },
  { key: 'ml', label: '左中', x: 10, y: 50 },
  { key: 'mm', label: '居中', x: 50, y: 50 },
  { key: 'mr', label: '右中', x: 90, y: 50 },
  { key: 'bl', label: '左下', x: 10, y: 90 },
  { key: 'bm', label: '中下', x: 50, y: 90 },
  { key: 'br', label: '右下', x: 90, y: 90 },
]

const PRESET_COLORS = ['#ffffff', '#000000', '#ef4444', '#22c55e', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899']

const DEFAULT_FONT_SIZE = 48
const DEFAULT_COLOR = '#ffffff'
const DEFAULT_OPACITY = 0.5
const DEFAULT_ROTATION = 0
const DEFAULT_POS: Position = 'br'
const DEFAULT_SCALE = 20

export default function ImageWatermarkWorkspace() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const wmImgRef = useRef<HTMLImageElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const wmInputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const animFrameRef = useRef<number>(0)

  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [imgNatural, setImgNatural] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [imgDisplay, setImgDisplay] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [wmType, setWmType] = useState<WatermarkType>('text')
  const [wmText, setWmText] = useState('水印文字')
  const [wmFontSize, setWmFontSize] = useState(DEFAULT_FONT_SIZE)
  const [wmColor, setWmColor] = useState(DEFAULT_COLOR)
  const [wmOpacity, setWmOpacity] = useState(DEFAULT_OPACITY)
  const [wmRotation, setWmRotation] = useState(DEFAULT_ROTATION)
  const [wmPos, setWmPos] = useState<Position>(DEFAULT_POS)
  const [wmScale, setWmScale] = useState(DEFAULT_SCALE)
  const [wmImageSrc, setWmImageSrc] = useState<string | null>(null)
  const [wmTile, setWmTile] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState('')
  const [isDownloading, setIsDownloading] = useState(false)

  // Resize container → update display size
  useEffect(() => {
    const container = containerRef.current
    if (!container || !imgNatural.w) return
    const observer = new ResizeObserver(() => {
      const maxW = container.clientWidth
      const maxH = container.clientHeight
      const ratio = imgNatural.w / imgNatural.h
      let w = maxW, h = Math.round(maxW / ratio)
      if (h > maxH) { h = maxH; w = Math.round(maxH * ratio) }
      setImgDisplay({ w, h })
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [imgNatural])

  // Redraw canvas whenever parameters change (real-time preview)
  useEffect(() => {
    if (!imageSrc || !imgNatural.w || !canvasRef.current) return
    cancelAnimationFrame(animFrameRef.current)
    animFrameRef.current = requestAnimationFrame(() => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const img = imgRef.current
      if (!img) return

      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)

      const pos = POSITIONS.find(p => p.key === wmPos) || POSITIONS[8]
      const alpha = wmOpacity

      if (wmType === 'image' && wmImageSrc && wmImgRef.current) {
        const wmImg = wmImgRef.current
        const wmW = Math.round(canvas.width * wmScale / 100)
        const wmH = Math.round(wmW * (wmImg.naturalHeight / wmImg.naturalWidth))
        const x = (pos.x / 100) * canvas.width - wmW / 2
        const y = (pos.y / 100) * canvas.height - wmH / 2
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.translate(x + wmW / 2, y + wmH / 2)
        ctx.rotate((wmRotation * Math.PI) / 180)
        ctx.drawImage(wmImg, -wmW / 2, -wmH / 2, wmW, wmH)
        ctx.restore()
      } else if (wmType === 'text') {
        const fontSize = Math.round(canvas.width * wmFontSize / Math.max(imgNatural.w, 1))
        ctx.font = `bold ${fontSize}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'

        if (wmTile) {
          // Tiled watermark: uniform grid with staggered (brick) rows
          const textMetrics = ctx.measureText(wmText)
          const textW = textMetrics.width
          const textH = fontSize
          const hSpacing = textW * 1.3
          const vSpacing = textH * 2.6
          const rad = (wmRotation * Math.PI) / 180
          const stagger = hSpacing * 0.5
          // Iterate rows and columns to cover the entire canvas
          for (let row = 0; ; row++) {
            const baseY = row * vSpacing - (textH / 2)
            if (baseY > canvas.height + textH) break
            for (let col = 0; ; col++) {
              const baseX = col * hSpacing - (textW / 2)
              if (baseX > canvas.width + textW) break
              const px = baseX + (row % 2 === 1 ? stagger : 0)
              const py = baseY
              ctx.save()
              ctx.globalAlpha = alpha
              ctx.translate(px, py)
              ctx.rotate(rad)
              ctx.shadowColor = 'rgba(0,0,0,0.5)'
              ctx.shadowBlur = fontSize * 0.06
              ctx.shadowOffsetX = fontSize * 0.02
              ctx.shadowOffsetY = fontSize * 0.02
              ctx.fillStyle = wmColor
              ctx.fillText(wmText, 0, 0)
              ctx.restore()
            }
          }
        } else {
          const x = (pos.x / 100) * canvas.width
          const y = (pos.y / 100) * canvas.height
          ctx.save()
          ctx.globalAlpha = alpha
          ctx.translate(x, y)
          ctx.rotate((wmRotation * Math.PI) / 180)
          ctx.shadowColor = 'rgba(0,0,0,0.5)'
          ctx.shadowBlur = fontSize * 0.08
          ctx.shadowOffsetX = fontSize * 0.02
          ctx.shadowOffsetY = fontSize * 0.02
          ctx.fillStyle = wmColor
          ctx.fillText(wmText, 0, 0)
          ctx.restore()
        }
      }
    })
  }, [imageSrc, imgNatural, wmType, wmText, wmFontSize, wmColor, wmOpacity, wmRotation, wmPos, wmScale, wmImageSrc, wmTile])

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      const src = ev.target?.result as string
      setImageSrc(src)
      setResultUrl(null)
      const img = new Image()
      img.onload = () => setImgNatural({ w: img.naturalWidth, h: img.naturalHeight })
      img.src = src
    }
    reader.readAsDataURL(file)
  }, [])

  const handleWmFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      const src = ev.target?.result as string
      setWmImageSrc(src)
      const img = new Image()
      img.onload = () => { if (wmImgRef.current) wmImgRef.current.src = src }
      img.src = src
    }
    reader.readAsDataURL(file)
  }, [])

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return
    setIsDownloading(true)
    const url = canvasRef.current.toDataURL('image/png')
    const name = `watermark_${Date.now()}.png`
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setResultUrl(url)
    setResultName(name)
    setTimeout(() => setIsDownloading(false), 600)
  }, [])

  const handleRestore = () => {
    setWmText('水印文字')
    setWmFontSize(DEFAULT_FONT_SIZE)
    setWmColor(DEFAULT_COLOR)
    setWmOpacity(DEFAULT_OPACITY)
    setWmRotation(DEFAULT_ROTATION)
    setWmPos(DEFAULT_POS)
    setWmScale(DEFAULT_SCALE)
    setWmTile(false)
    setResultUrl(null)
  }

  const handleSwitchImage = () => { fileInputRef.current?.click() }
  const handleSwitchWm = () => { wmInputRef.current?.click() }

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
      <input ref={wmInputRef} type="file" accept="image/*" className="hidden" onChange={handleWmFile} />

      {!imageSrc ? (
        <div
          onClick={handleSwitchImage}
          onDragOver={e => { e.preventDefault(); e.stopPropagation() }}
          onDrop={e => {
            e.preventDefault(); e.stopPropagation()
            const f = e.dataTransfer?.files?.[0]
            if (f && f.type.startsWith('image/')) {
              const reader = new FileReader()
              reader.onload = ev => {
                const src = ev.target?.result as string
                setImageSrc(src)
                const img = new Image()
                img.onload = () => setImgNatural({ w: img.naturalWidth, h: img.naturalHeight })
                img.src = src
              }
              reader.readAsDataURL(f)
            }
          }}
          className="flex-1 flex flex-col items-center justify-center border-2 border-dashed gr-theme-border rounded-xl cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all min-h-0"
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-4 gr-theme-text-dim">
            <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="M21 15l-5-5L5 21" />
          </svg>
          <div className="text-sm gr-theme-text-muted">点击或拖拽图片到此处</div>
          <div className="text-xs gr-theme-text-dim mt-1">PNG / JPEG / WebP / BMP / GIF</div>
        </div>
      ) : (
        <div className="flex gap-4 flex-1 min-h-0">
          {/* Left: preview */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-3">
            <div ref={containerRef} className="flex-1 relative rounded-xl overflow-hidden gr-theme-bg border gr-theme-border flex items-center justify-center">
              <canvas
                ref={canvasRef}
                className="block"
                style={{ width: imgDisplay.w, height: imgDisplay.h, objectFit: 'contain', display: 'block' }}
              />
              <img ref={imgRef} src={imageSrc} alt="" className="hidden" />
              {wmType === 'image' && wmImageSrc && (
                <img ref={wmImgRef} src={wmImageSrc} alt="" className="hidden" />
              )}
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={handleDownload}
                disabled={isDownloading}
                className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors"
              >
                {isDownloading ? '下载中...' : '下载'}
              </button>
              <button onClick={handleRestore} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">恢复</button>
              <button onClick={handleSwitchImage} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">换图</button>
            </div>
          </div>

          {/* Right: settings */}
          <div className="w-64 shrink-0 flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: '100%' }}>
            {/* Watermark type */}
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">水印类型</div>
              <div className="flex gap-1.5 p-1 gr-theme-surface rounded-lg">
                <button onClick={() => { setWmType('text'); setResultUrl(null) }} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${wmType === 'text' ? 'gr-theme-brand gr-theme-text' : 'gr-theme-text-muted hover:gr-theme-text'}`}>文字水印</button>
                <button onClick={() => { setWmType('image'); setResultUrl(null) }} className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-all ${wmType === 'image' ? 'gr-theme-brand gr-theme-text' : 'gr-theme-text-muted hover:gr-theme-text'}`}>图片水印</button>
              </div>
              {wmType === 'image' && (
                <button onClick={handleSwitchWm} className="w-full py-2 rounded-lg border border-dashed gr-theme-border-hover gr-theme-text-muted hover:gr-theme-brand-hover hover:gr-theme-text-brand text-xs transition-all">
                  {wmImageSrc ? '更换水印图片' : '选择水印图片'}
                </button>
              )}
              {wmType === 'text' && (
                <div className="space-y-1">
                  <label className="text-xs gr-theme-text-muted">水印文字</label>
                  <input type="text" value={wmText} onChange={e => setWmText(e.target.value)} placeholder="输入水印文字" maxLength={50}
                    className="w-full px-3 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
                </div>
              )}
            </div>

            {/* Position (hidden when tiled) */}
            {!wmTile && (
              <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
                <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">位置</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {POSITIONS.map(p => (
                    <button key={p.key} onClick={() => setWmPos(p.key)}
                      className={`py-1.5 rounded-lg text-xs font-medium transition-all ${wmPos === p.key ? 'gr-theme-brand/25 gr-theme-text-brand border gr-theme-brand-hover' : 'gr-theme-surface gr-theme-text-muted border gr-theme-border hover:gr-theme-border-hover hover:gr-theme-text'}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Text settings */}
            {wmType === 'text' && (
              <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
                <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">文字样式</div>
                <div className="space-y-2">
                  <div className="space-y-1">
                    <label className="text-xs gr-theme-text-muted">字体大小: <span className="gr-theme-text-brand">{wmFontSize}px</span></label>
                    <input type="range" min={12} max={200} value={wmFontSize} onChange={e => setWmFontSize(Number(e.target.value))} className="w-full accent-brand-500" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs gr-theme-text-muted">颜色</label>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_COLORS.map(c => (
                        <button key={c} onClick={() => setWmColor(c)}
                          className={`w-6 h-6 rounded-full border-2 transition-all ${wmColor === c ? 'border-brand-400 scale-110' : 'gr-theme-border-hover hover:gr-theme-border-hover'}`}
                          style={{ background: c }} />
                      ))}
                      <input type="color" value={wmColor} onChange={e => setWmColor(e.target.value)}
                        className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent" />
                    </div>
                  </div>
                  <div className="pt-1">
                    <button
                      onClick={() => { setWmTile(v => !v); setResultUrl(null) }}
                      className={`w-full py-1.5 rounded-lg text-xs font-medium transition-all border ${wmTile ? 'gr-theme-brand/25 gr-theme-text-brand gr-theme-brand-hover' : 'gr-theme-surface gr-theme-text-muted gr-theme-border hover:gr-theme-border-hover hover:gr-theme-text'}`}
                    >
                      {wmTile ? '✓ 已开启平铺水印' : '平铺水印'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Image watermark settings */}
            {wmType === 'image' && wmImageSrc && (
              <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
                <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">水印图片</div>
                <div className="flex items-center gap-2">
                  <img src={wmImageSrc} alt="wm" className="w-10 h-10 rounded-lg object-cover border gr-theme-border" />
                  <div className="flex-1 space-y-1">
                    <div className="space-y-1">
                      <label className="text-xs gr-theme-text-muted">大小: <span className="gr-theme-text-brand">{wmScale}%</span></label>
                      <input type="range" min={5} max={80} value={wmScale} onChange={e => setWmScale(Number(e.target.value))} className="w-full accent-brand-500" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Common: opacity + rotation */}
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">透明度 & 旋转</div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <label className="text-xs gr-theme-text-muted">透明度: <span className="gr-theme-text-brand">{Math.round(wmOpacity * 100)}%</span></label>
                  <input type="range" min={5} max={100} value={Math.round(wmOpacity * 100)} onChange={e => setWmOpacity(Number(e.target.value) / 100)} className="w-full accent-brand-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs gr-theme-text-muted">旋转: <span className="gr-theme-text-brand">{wmRotation}°</span></label>
                  <input type="range" min={-180} max={180} value={wmRotation} onChange={e => setWmRotation(Number(e.target.value))} className="w-full accent-brand-500" />
                </div>
              </div>
            </div>

            {/* Image info */}
            {imgNatural.w > 0 && (
              <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-1.5">
                <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">原图信息</div>
                <div className="text-xs gr-theme-text-dim"><span className="gr-theme-text-dim">尺寸:</span> <span className="gr-theme-text-muted font-mono">{imgNatural.w} × {imgNatural.h}</span></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
