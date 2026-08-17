import { useState, useRef, useCallback, useEffect } from 'react'

interface Props {
  onReset: () => void
}

interface ColorPoint {
  r: number
  g: number
  b: number
  a: number
  x: number
  y: number
}

export default function ImageColorPickerWorkspace({ onReset }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [color, setColor] = useState<ColorPoint>({ r: 0, g: 0, b: 0, a: 255, x: 0, y: 0 })
  const [palette, setPalette] = useState<{ r: number; g: number; b: number; hex: string }[]>([])

  useEffect(() => {
    if (!imageSrc || !canvasRef.current) return
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      const container = containerRef.current
      const maxW = container ? container.clientWidth : 800
      const maxH = container ? container.clientHeight : 500
      let w = img.naturalWidth
      let h = img.naturalHeight
      if (w > maxW) { h = Math.round(h * maxW / w); w = maxW }
      if (h > maxH) { w = Math.round(w * maxH / h); h = maxH }
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (ctx) ctx.drawImage(img, 0, 0, w, h)
    }
    img.src = imageSrc
  }, [imageSrc])

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      const src = ev.target?.result as string
      setImageSrc(src)
      setPalette([])
      setColor({ r: 0, g: 0, b: 0, a: 255, x: 0, y: 0 })
    }
    reader.readAsDataURL(file)
  }

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas || !imageSrc) return
    const rect = canvas.getBoundingClientRect()
    const x = Math.floor((e.clientX - rect.left) * (canvas.width / rect.width))
    const y = Math.floor((e.clientY - rect.top) * (canvas.height / rect.height))
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const pixel = ctx.getImageData(x, y, 1, 1).data
    setColor({ r: pixel[0], g: pixel[1], b: pixel[2], a: pixel[3], x, y })
  }, [imageSrc])

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = Math.floor((e.clientX - rect.left) * (canvas.width / rect.width))
    const y = Math.floor((e.clientY - rect.top) * (canvas.height / rect.height))
    if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const pixel = ctx.getImageData(x, y, 1, 1).data
    const newColor = { r: pixel[0], g: pixel[1], b: pixel[2], hex: rgbToHex(pixel[0], pixel[1], pixel[2]) }
    setPalette(prev => [newColor, ...prev.slice(0, 19)])
  }, [])

  const rgbToHsl = (r: number, g: number, b: number) => {
    r /= 255; g /= 255; b /= 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    let h = 0, s = 0, l = (max + min) / 2
    if (max !== min) {
      const d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break
        case g: h = ((b - r) / d + 2) / 6; break
        case b: h = ((r - g) / d + 4) / 6; break
      }
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
  }

  const { r, g, b, a } = color
  const hex = rgbToHex(r, g, b)
  const hsl = rgbToHsl(r, g, b)

  const clearPalette = () => setPalette([])

  return (
    <div className="flex gap-6 h-full">
      {/* Canvas area */}
      <div className="flex-1 flex flex-col gap-3 min-h-0">
        {!imageSrc ? (
          <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed gr-theme-border rounded-xl cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-3 gr-theme-text-dim">
              <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="M21 15l-5-5L5 21" />
            </svg>
            <div className="text-sm gr-theme-text-muted">上传一张图片</div>
            <div className="text-xs gr-theme-text-dim mt-1">点击或拖拽图片到此处</div>
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
        ) : (
          <div ref={containerRef} className="flex-1 relative rounded-xl overflow-hidden bg-black/40 border gr-theme-border min-h-0">
            <canvas
              ref={canvasRef}
              onClick={handleCanvasClick}
              onMouseMove={handleCanvasMouseMove}
              className="w-full h-full cursor-crosshair"
            />
          </div>
        )}
      </div>

      {/* Color panel */}
      <div className="w-64 shrink-0 flex flex-col gap-4 min-h-0">
        {/* Current color */}
        <div className="gr-theme-surface rounded-xl p-4 shrink-0">
          <div className="text-xs gr-theme-text-dim mb-3">当前颜色</div>
          <div
            className="w-full h-20 rounded-lg mb-3 border gr-theme-border"
            style={{ backgroundColor: `rgba(${r},${g},${b},${a/255})` }}
          />
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gr-theme-text-muted"><span>HEX</span><span className="gr-theme-text font-mono">{hex.toUpperCase()}</span></div>
            <div className="flex justify-between gr-theme-text-muted"><span>RGB</span><span className="gr-theme-text font-mono">{r}, {g}, {b}</span></div>
            <div className="flex justify-between gr-theme-text-muted"><span>RGBA</span><span className="gr-theme-text font-mono">{r}, {g}, {b}, {a}</span></div>
            <div className="flex justify-between gr-theme-text-muted"><span>HSL</span><span className="gr-theme-text font-mono">{hsl.h}°, {hsl.s}%, {hsl.l}%</span></div>
          </div>
          <button
            onClick={() => navigator.clipboard.writeText(hex)}
            className="mt-3 w-full py-1.5 rounded-lg gr-theme-surface hover:gr-theme-surface text-xs gr-theme-text-muted transition-colors"
          >
            复制 HEX 值
          </button>
        </div>

        {/* Palette - always visible */}
        <div className="gr-theme-surface rounded-xl p-4 flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <span className="text-xs gr-theme-text-dim">采集色板 ({palette.length}/20)</span>
            {palette.length > 0 && (
              <button onClick={clearPalette} className="text-[10px] gr-theme-text-dim hover:text-red-400 transition-colors shrink-0 ml-2">清空</button>
            )}
          </div>
          {palette.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs gr-theme-text-dim">
              点击图片拾取颜色
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
              {palette.map((c, i) => (
                <div key={i} className="flex items-center gap-3 cursor-pointer hover:gr-theme-hover rounded-lg px-2 py-1 transition-colors" onClick={() => navigator.clipboard.writeText(c.hex)}>
                  <div className="w-8 h-8 rounded-lg shrink-0 border gr-theme-border" style={{ backgroundColor: c.hex }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs gr-theme-text font-mono">{c.hex.toUpperCase()}</div>
                    <div className="text-[10px] gr-theme-text-dim">RGB: {c.r}, {c.g}, {c.b}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function rgbToHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')
}
