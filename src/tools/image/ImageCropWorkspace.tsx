import { useState, useRef, useCallback, useEffect } from 'react'

interface Selection {
  x: number
  y: number
  w: number
  h: number
}

interface CropState {
  rotation: number
  flipH: boolean
  flipV: boolean
}

interface RatioOption {
  label: string
  ratio: number | null
}

const RATIO_OPTIONS: RatioOption[] = [
  { label: '原始', ratio: null },
  { label: '1:1', ratio: 1 },
  { label: '4:3', ratio: 4 / 3 },
  { label: '3:4', ratio: 3 / 4 },
  { label: '3:2', ratio: 3 / 2 },
  { label: '2:3', ratio: 2 / 3 },
  { label: '16:9', ratio: 16 / 9 },
  { label: '9:16', ratio: 9 / 16 },
  { label: '自由', ratio: null },
]

type DragMode = 'move' | 'tl' | 'tm' | 'tr' | 'mr' | 'br' | 'bm' | 'bl' | 'ml' | null

export default function ImageCropWorkspace() {
  const containerRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragRef = useRef<{ mode: DragMode; startX: number; startY: number; startSel: Selection } | null>(null)

  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [imgNatural, setImgNatural] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [imgDisplay, setImgDisplay] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [selection, setSelection] = useState<Selection | null>(null)
  const [cropState, setCropState] = useState<CropState>({ rotation: 0, flipH: false, flipV: false })
  const [activeRatio, setActiveRatio] = useState<number | null>(null)
  const [isAfterCrop, setIsAfterCrop] = useState(false)
  const [dragging, setDragging] = useState<DragMode>(null)
  const [croppedDisplay, setCroppedDisplay] = useState<string | null>(null)

  const scale = imgDisplay.w > 0 && imgNatural.w > 0 ? imgNatural.w / imgDisplay.w : 1

  // Print selection whenever it changes — only show physical (real-pixel) size
  useEffect(() => {
    if (!selection) return
    console.log('[SELECTION]', {
      state: isAfterCrop ? 'AFTER CROP' : 'PRE-CROP',
      display: imgDisplay,
      natural: imgNatural,
      scale,
      sel: selection,
      realPx: { w: Math.round(selection.w * scale), h: Math.round(selection.h * scale) },
    })
  }, [selection])

  const handleImgLoad = useCallback(() => {
    if (!imgRef.current) return
    setImgNatural({ w: imgRef.current.naturalWidth, h: imgRef.current.naturalHeight })
  }, [])

  useEffect(() => {
    if (!imgDisplay.w || selection) return
    setSelection({ x: 0, y: 0, w: imgDisplay.w, h: imgDisplay.h })
  }, [imgDisplay])

  useEffect(() => {
    if (!selection || activeRatio === null || activeRatio <= 0) return
    const { x, y, w } = selection
    const targetH = w / activeRatio
    if (targetH >= 20 && y + targetH <= imgDisplay.h) {
      setSelection({ ...selection, h: Math.round(targetH) })
    } else if (activeRatio < 1) {
      const constrainedH = imgDisplay.h - y
      const newW = constrainedH * activeRatio
      if (newW >= 20 && x + newW <= imgDisplay.w) {
        setSelection({ ...selection, w: Math.round(newW), h: constrainedH })
      }
    } else {
      const constrainedW = imgDisplay.w - x
      const newH = constrainedW / activeRatio
      if (newH >= 20 && y + newH <= imgDisplay.h) {
        setSelection({ ...selection, w: constrainedW, h: Math.round(newH) })
      }
    }
  }, [activeRatio])

  useEffect(() => {
    if (!containerRef.current || !imgNatural.w) return
    const observer = new ResizeObserver(() => {
      if (!containerRef.current || !imgRef.current) return
      const container = containerRef.current
      const maxW = container.clientWidth
      const maxH = container.clientHeight
      const natW = imgNatural.w
      const natH = imgNatural.h
      const effectiveW = cropState.rotation % 180 === 0 ? natW : natH
      const effectiveH = cropState.rotation % 180 === 0 ? natH : natW
      const ratio = effectiveW / effectiveH
      let w = maxW
      let h = Math.round(maxW / ratio)
      if (h > maxH) { h = maxH; w = Math.round(maxH * ratio) }
      setImgDisplay({ w, h })
    })
    observer.observe(containerRef.current)
    return () => observer.disconnect()
  }, [imgNatural, cropState.rotation])

  const calcDisplaySize = (natW: number, natH: number, rot: number, maxW: number, maxH: number) => {
    const effectiveW = rot % 180 === 0 ? natW : natH
    const effectiveH = rot % 180 === 0 ? natH : natW
    const ratio = effectiveW / effectiveH
    let w = maxW
    let h = Math.round(maxW / ratio)
    if (h > maxH) { h = maxH; w = Math.round(maxH * ratio) }
    return { w, h }
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      setImageSrc(ev.target?.result as string)
      setCroppedDisplay(null)
      setSelection(null)
      setIsAfterCrop(false)
      setCropState({ rotation: 0, flipH: false, flipV: false })
      setActiveRatio(null)
    }
    reader.readAsDataURL(file)
  }

  const getImgPos = (clientX: number, clientY: number): { x: number; y: number } => {
    const img = imgRef.current
    if (!img) return { x: 0, y: 0 }
    const rect = img.getBoundingClientRect()
    return { x: clientX - rect.left, y: clientY - rect.top }
  }

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val))

  const handleMouseDown = useCallback((e: MouseEvent, mode: DragMode) => {
    e.preventDefault(); e.stopPropagation()
    if (!selection) return
    const pos = getImgPos(e.clientX, e.clientY)
    dragRef.current = { mode, startX: pos.x, startY: pos.y, startSel: { ...selection } }
    setDragging(mode)
  }, [selection])

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragRef.current || !selection) return
    const pos = getImgPos(e.clientX, e.clientY)
    const { mode, startX, startY, startSel } = dragRef.current
    const dx = pos.x - startX
    const dy = pos.y - startY
    let { x, y, w, h } = startSel

    if (mode === 'move') {
      x = clamp(startSel.x + dx, 0, imgDisplay.w - startSel.w)
      y = clamp(startSel.y + dy, 0, imgDisplay.h - startSel.h)
    } else if (mode === 'br') {
      w = clamp(startSel.w + dx, 20, imgDisplay.w - x); h = clamp(startSel.h + dy, 20, imgDisplay.h - y)
    } else if (mode === 'bl') {
      const newW = clamp(startSel.w - dx, 20, startSel.x + startSel.w); x = startSel.x + startSel.w - newW; w = newW
      h = clamp(startSel.h + dy, 20, imgDisplay.h - y)
    } else if (mode === 'tr') {
      w = clamp(startSel.w + dx, 20, imgDisplay.w - x)
      const newH = clamp(startSel.h - dy, 20, startSel.y + startSel.h); y = startSel.y + startSel.h - newH; h = newH
    } else if (mode === 'tl') {
      const newW = clamp(startSel.w - dx, 20, startSel.x + startSel.w); const newH = clamp(startSel.h - dy, 20, startSel.y + startSel.h)
      x = startSel.x + startSel.w - newW; y = startSel.y + startSel.h - newH; w = newW; h = newH
    } else if (mode === 'tm') { const newH = clamp(startSel.h - dy, 20, startSel.y + startSel.h); y = startSel.y + startSel.h - newH; h = newH }
    else if (mode === 'bm') { h = clamp(startSel.h + dy, 20, imgDisplay.h - y) }
    else if (mode === 'ml') { const newW = clamp(startSel.w - dx, 20, startSel.x + startSel.w); x = startSel.x + startSel.w - newW; w = newW }
    else if (mode === 'mr') { w = clamp(startSel.w + dx, 20, imgDisplay.w - x) }

    if (activeRatio !== null && activeRatio > 0) {
      if (mode === 'move' || mode === 'ml' || mode === 'mr') { h = w / activeRatio }
      else { const targetH = w / activeRatio; if (targetH >= 20 && targetH <= imgDisplay.h - y) { h = targetH } }
    }
    setSelection({ x: clamp(x, 0, imgDisplay.w), y: clamp(y, 0, imgDisplay.h), w, h })
  }, [selection, imgDisplay, activeRatio])

  const handleMouseUp = useCallback(() => { dragRef.current = null; setDragging(null) }, [])

  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('mousemove', handleMouseMove)
    return () => { window.removeEventListener('mouseup', handleMouseUp); window.removeEventListener('mousemove', handleMouseMove) }
  }, [handleMouseUp, handleMouseMove])

  const handleCrop = () => {
    if (!selection || !canvasRef.current || !imgRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const img = imgRef.current
    const sx = selection.x * scale, sy = selection.y * scale, sw = selection.w * scale, sh = selection.h * scale
    canvas.width = Math.round(sw); canvas.height = Math.round(sh)
    ctx.save()
    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate((cropState.rotation * Math.PI) / 180)
    ctx.scale(cropState.flipH ? -1 : 1, cropState.flipV ? -1 : 1)
    ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh)
    ctx.restore()
    const url = canvas.toDataURL('image/png')
    const cw = canvas.width, ch = canvas.height
    setImgNatural({ w: cw, h: ch })
    setCroppedDisplay(url)
    setIsAfterCrop(true)
    setActiveRatio(null)
  }

  const handleRotateRight = () => setCropState(prev => ({ ...prev, rotation: (prev.rotation + 90) % 360 }))
  const handleRotateLeft = () => setCropState(prev => ({ ...prev, rotation: (prev.rotation + 270) % 360 }))
  const handleFlipH = () => setCropState(prev => ({ ...prev, flipH: !prev.flipH }))
  const handleFlipV = () => setCropState(prev => ({ ...prev, flipV: !prev.flipV }))

  const handleDownload = () => {
    if (!croppedDisplay) return
    const a = document.createElement('a')
    a.href = croppedDisplay; a.download = 'cropped.png'; a.click()
  }

  const handleResetSelection = () => {
    if (!imgDisplay.w || !containerRef.current) return
    setCroppedDisplay(null)
    setIsAfterCrop(false)
    setCropState({ rotation: 0, flipH: false, flipV: false })
    setActiveRatio(null)
    setSelection(null)
    // Only clear imgDisplay when returning from a cropped image (src is changing)
    // When no crop happened, keep display so the image stays visible
    if (isAfterCrop) {
      setImgDisplay({ w: 0, h: 0 });
    } else {
      // Force reload to recalculate display size
      var src = imageSrc;
      setCroppedDisplay(null);
      setIsAfterCrop(false);
      setCropState({ rotation: 0, flipH: false, flipV: false });
      setActiveRatio(null);
      setSelection(null);
      if (imgRef.current) imgRef.current.src = src;
    }
  }

  const handleSwitchImage = () => { fileInputRef.current?.click() }

  const sel = selection
  const selLeft = sel?.x ?? 0, selTop = sel?.y ?? 0, selW = sel?.w ?? 0, selH = sel?.h ?? 0

  const getCursor = (mode: DragMode) => {
    if (!mode) return 'default'
    const cursors: Record<string, string> = { move: 'move', tl: 'nw-resize', tm: 'n-resize', tr: 'ne-resize', mr: 'e-resize', br: 'se-resize', bm: 's-resize', bl: 'sw-resize', ml: 'w-resize' }
    return cursors[mode] || 'default'
  }

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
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
                setImageSrc(ev.target?.result as string)
                setCroppedDisplay(null)
                setSelection(null)
                setIsAfterCrop(false)
                setCropState({ rotation: 0, flipH: false, flipV: false })
                setActiveRatio(null)
              }
              reader.readAsDataURL(f)
            }
          }}
          className="flex-1 flex flex-col items-center justify-center border-2 border-dashed gr-theme-border rounded-xl cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all min-h-0"
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-4 gr-theme-text-dim">
            <path d="M6 2v4H2M22 6h-4M6 22v-4H2M22 18h-4" /><path d="M6 6h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V8a2 2 0 012-2z" />
          </svg>
          <div className="text-sm gr-theme-text-muted">点击或拖拽图片到此处</div>
          <div className="text-xs gr-theme-text-dim mt-1">PNG / JPEG / WebP / BMP / GIF</div>
        </div>
      ) : (
        <div className="flex gap-4 flex-1 min-h-0">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 gap-3">
            <div ref={containerRef} className="flex-1 relative rounded-xl overflow-hidden gr-theme-bg border gr-theme-border flex items-center justify-center select-none" style={{ minHeight: 0 }}>
              <div className="relative" style={{ width: imgDisplay.w, height: imgDisplay.h }}>
                <img
                  ref={imgRef}
                  src={isAfterCrop && croppedDisplay ? croppedDisplay : imageSrc}
                  alt="crop"
                  className="block"
                  onLoad={handleImgLoad}
                  style={{
                    width: imgDisplay.w, height: imgDisplay.h, objectFit: 'contain',
                    transform: `rotate(${cropState.rotation}deg) scaleX(${cropState.flipH ? -1 : 1}) scaleY(${cropState.flipV ? -1 : 1})`,
                    transformOrigin: 'center center', display: 'block', pointerEvents: 'none',
                  }}
                />
                {!isAfterCrop && sel && sel.w >= 2 && sel.h >= 2 && (
                  <>
                    <div
                      className="absolute pointer-events-none"
                      style={{
                        left: 0, top: 0, width: imgDisplay.w, height: imgDisplay.h,
                        background: 'rgba(0,0,0,0.55)',
                        clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${selLeft}px ${selTop}px, ${selLeft + selW}px ${selTop}px, ${selLeft + selW}px ${selTop + selH}px, ${selLeft}px ${selTop + selH}px)`,
                      }}
                    />
                    <div
                      className="absolute"
                      style={{
                        left: selLeft, top: selTop, width: selW, height: selH,
                        border: '2px solid rgba(99,102,241,0.9)', cursor: dragging === 'move' ? 'move' : 'default',
                      }}
                      onMouseDown={e => handleMouseDown(e as unknown as MouseEvent, 'move')}
                    >
                      <div className="w-full h-full grid grid-cols-3 grid-rows-3">
                        {Array.from({ length: 9 }).map((_, i) => <div key={i} className="border gr-theme-border-hover" />)}
                      </div>
                      {(['tl', 'tm', 'tr', 'mr', 'br', 'bm', 'bl', 'ml'] as const).map(pos => (
                        <div key={pos} className="absolute" style={{
                          width: 10, height: 10, background: '#6366f1', border: '2px solid #fff', borderRadius: '50%',
                          cursor: getCursor(pos),
                          ...(pos === 'tl' && { top: -5, left: -5 }),
                          ...(pos === 'tm' && { top: -5, left: '50%', transform: 'translateX(-50%)' }),
                          ...(pos === 'tr' && { top: -5, right: -5 }),
                          ...(pos === 'mr' && { right: -5, top: '50%', transform: 'translateY(-50%)' }),
                          ...(pos === 'br' && { bottom: -5, right: -5 }),
                          ...(pos === 'bm' && { bottom: -5, left: '50%', transform: 'translateX(-50%)' }),
                          ...(pos === 'bl' && { bottom: -5, left: -5 }),
                          ...(pos === 'ml' && { left: -5, top: '50%', transform: 'translateY(-50%)' }),
                        }} onMouseDown={e => { e.stopPropagation(); handleMouseDown(e as unknown as MouseEvent, pos) }} />
                      ))}
                      <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 text-[11px] font-mono whitespace-nowrap" style={{ color: '#818cf8', background: 'rgba(15,23,42,0.85)', padding: '1px 6px', borderRadius: 4 }}>
                        {Math.round(sel.w * scale)} × {Math.round(sel.h * scale)} px
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={handleCrop} disabled={isAfterCrop || !sel || sel.w < 3 || sel.h < 3} className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">裁剪</button>
              <button onClick={handleResetSelection} disabled={!sel || !imageSrc} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors disabled:opacity-40" title="恢复为图片原始范围">重选</button>
              <button onClick={handleSwitchImage} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">换图</button>
            </div>
          </div>
          <div className="w-64 shrink-0 flex flex-col gap-3" style={{ maxHeight: '100%', overflowY: 'auto' }}>
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">比例</div>
              <div className="grid grid-cols-3 gap-1.5">
                {RATIO_OPTIONS.map(opt => (
                  <button key={opt.label} onClick={() => setActiveRatio(activeRatio === opt.ratio ? null : opt.ratio)}
                    className={`py-1.5 rounded-lg text-xs font-medium transition-all ${activeRatio === opt.ratio ? 'gr-theme-brand/25 gr-theme-text-brand border gr-theme-brand-hover' : 'gr-theme-surface gr-theme-text-muted border gr-theme-border hover:gr-theme-border-hover hover:gr-theme-text'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">变换</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button onClick={handleRotateLeft} className="flex items-center justify-center gap-1.5 py-2 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text-muted hover:gr-theme-brand/40 hover:gr-theme-text text-xs transition-all">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg>
                  左旋 90°
                </button>
                <button onClick={handleRotateRight} className="flex items-center justify-center gap-1.5 py-2 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text-muted hover:gr-theme-brand/40 hover:gr-theme-text text-xs transition-all">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.13-9.36L23 10" /></svg>
                  右旋 90°
                </button>
                <button onClick={handleFlipH} className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs transition-all border ${cropState.flipH ? 'gr-theme-brand/20 gr-theme-brand-hover gr-theme-text-brand' : 'gr-theme-surface gr-theme-border gr-theme-text-muted hover:gr-theme-border-hover hover:gr-theme-text'}`}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 21V3M8 7l-4 4 4 4M16 7l4 4-4 4" /></svg>
                  水平翻转
                </button>
                <button onClick={handleFlipV} className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs transition-all border ${cropState.flipV ? 'gr-theme-brand/20 gr-theme-brand-hover gr-theme-text-brand' : 'gr-theme-surface gr-theme-border gr-theme-text-muted hover:gr-theme-border-hover hover:gr-theme-text'}`}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M21 12H3M17 8l-4 4-4-4M17 16l-4-4-4 4" /></svg>
                  垂直翻转
                </button>
              </div>
            </div>
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">尺寸</div>
              {imgNatural.w > 0 && (
                <>
                  <div className="flex justify-between text-xs"><span className="gr-theme-text-dim">原图</span><span className="gr-theme-text-muted font-mono">{imgNatural.w} × {imgNatural.h}</span></div>
                  {!isAfterCrop && sel && sel.w >= 3 && <><div className="h-px gr-theme-surface" /><div className="flex justify-between text-xs"><span className="gr-theme-text-dim">选区</span><span className="gr-theme-text-brand font-mono">{Math.round(sel.w * scale)} × {Math.round(sel.h * scale)}</span></div></>}
                  {isAfterCrop && croppedDisplay && <><div className="h-px gr-theme-surface" /><div className="flex justify-between text-xs"><span className="gr-theme-text-dim">结果</span><span className="text-green-400 font-mono">{imgNatural.w} × {imgNatural.h}</span></div></>}
                </>
              )}
            </div>
            {isAfterCrop && croppedDisplay && (
              <div className="flex gap-1.5">
                <button onClick={handleDownload} className="flex-1 py-2 rounded-lg bg-green-600 hover:bg-green-500 gr-theme-text text-xs font-medium transition-colors">下载 PNG</button>
                <button onClick={handleResetSelection} className="px-3 py-2 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-xs transition-colors">重裁</button>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}
    </div>
  )
}
