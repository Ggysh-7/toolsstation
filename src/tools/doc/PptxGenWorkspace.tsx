import { useState, useRef, useCallback } from 'react'
import PptxGenJS from 'pptxgenjs'

interface SlideData {
  id: string
  title: string
  content: string
  bgColor: string
  titleColor: string
  textColor: string
  fontSize: number
  bold: boolean
  italic: boolean
  images: string[]
}

const DEFAULT_BG = '#1e293b'
const DEFAULT_TITLE_COLOR = '#f1f5f9'
const DEFAULT_TEXT_COLOR = '#cbd5e1'
const DEFAULT_FONT_SIZE = 18

function generateId() {
  return Math.random().toString(36).slice(2, 10)
}

const PRESET_COLORS = [
  '#1e293b', '#0f172a', '#172554', '#1a1a2e',
  '#fef3c7', '#fce7f3', '#dbeafe', '#d1fae5',
  '#ffffff', '#f8fafc', '#fbbf24', '#f97316',
]

export default function PptxGenWorkspace() {
  const [slides, setSlides] = useState<SlideData[]>([
    { id: generateId(), title: '标题页', content: '点击编辑内容', bgColor: DEFAULT_BG, titleColor: DEFAULT_TITLE_COLOR, textColor: DEFAULT_TEXT_COLOR, fontSize: DEFAULT_FONT_SIZE, bold: false, italic: false, images: [] },
  ])
  const [activeSlideId, setActiveSlideId] = useState<string>(slides[0].id)
  const [generating, setGenerating] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const [downloadName, setDownloadName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)

  const activeSlide = slides.find(s => s.id === activeSlideId) || slides[0]

  const updateSlide = useCallback((id: string, updates: Partial<SlideData>) => {
    setSlides(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s))
  }, [])

  const addSlide = useCallback(() => {
    const newSlide: SlideData = {
      id: generateId(),
      title: '新幻灯片',
      content: '点击编辑内容',
      bgColor: DEFAULT_BG,
      titleColor: DEFAULT_TITLE_COLOR,
      textColor: DEFAULT_TEXT_COLOR,
      fontSize: DEFAULT_FONT_SIZE,
      bold: false,
      italic: false,
      images: [],
    }
    setSlides(prev => [...prev, newSlide])
    setActiveSlideId(newSlide.id)
    setDownloadUrl(null)
  }, [])

  const deleteSlide = useCallback((id: string) => {
    setSlides(prev => {
      if (prev.length <= 1) return prev
      const next = prev.filter(s => s.id !== id)
      if (id === activeSlideId) setActiveSlideId(next[0].id)
      return next
    })
    setDownloadUrl(null)
  }, [activeSlideId])

  const moveSlide = useCallback((id: string, direction: 'up' | 'down') => {
    setSlides(prev => {
      const idx = prev.findIndex(s => s.id === id)
      if (idx < 0) return prev
      const newIdx = direction === 'up' ? idx - 1 : idx + 1
      if (newIdx < 0 || newIdx >= prev.length) return prev
      const next = [...prev]
      ;[next[idx], next[newIdx]] = [next[newIdx], next[idx]]
      return next
    })
  }, [])

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !activeSlide) return
    const reader = new FileReader()
    reader.onload = ev => {
      const dataUrl = ev.target?.result as string
      updateSlide(activeSlide.id, { images: [...activeSlide.images, dataUrl] })
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }, [activeSlide, updateSlide])

  const removeImage = useCallback((imageIndex: number) => {
    if (!activeSlide) return
    updateSlide(activeSlide.id, { images: activeSlide.images.filter((_, i) => i !== imageIndex) })
  }, [activeSlide, updateSlide])

  const handleGenerate = useCallback(async () => {
    // PptxGenJS imported from pptxgenjs
    if (!PptxGen) {
      alert('pptxgenjs 库未加载，请刷新页面重试')
      return
    }
    setGenerating(true)
    try {
      const pptx = new PptxGen()
      pptx.author = 'Tools Station'
      pptx.title = '演示文稿'

      for (const slide of slides) {
        const s = pptx.addSlide()
        s.background = { color: slide.bgColor }

        // Title
        if (slide.title && slide.title !== '新幻灯片') {
          s.addText(slide.title, {
            x: 0.5, y: 0.3, w: 9, h: 0.8,
            fontSize: Math.min(slide.fontSize + 8, 44),
            color: slide.titleColor,
            bold: slide.bold,
            italic: slide.italic,
            align: 'left',
          })
        }

        // Content
        if (slide.content && slide.content !== '点击编辑内容') {
          s.addText(slide.content, {
            x: 0.5, y: slide.title && slide.title !== '新幻灯片' ? 1.3 : 0.5,
            w: 9, h: 3.5,
            fontSize: slide.fontSize,
            color: slide.textColor,
            bold: slide.bold,
            italic: slide.italic,
            align: 'left',
            valign: 'top',
          })
        }

        // Images
        for (let i = 0; i < slide.images.length; i++) {
          const imgData = slide.images[i]
          try {
            s.addImage({
              data: imgData,
              x: 7.5, y: 1.5 + i * 1.5, w: 2, h: 1.5,
            })
          } catch { /* skip invalid images */ }
        }
      }

      const buf = await pptx.writeFile({ fileName: 'presentation.pptx' })
      const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' })
      const url = URL.createObjectURL(blob)
      setDownloadUrl(url)
      setDownloadName('演示文稿.pptx')
    } catch (err) {
      console.error('[PPT] generate error:', err)
      alert('生成失败：' + (err as Error).message)
    } finally {
      setGenerating(false)
    }
  }, [slides])

  const handleReset = useCallback(() => {
    setSlides([{ id: generateId(), title: '标题页', content: '点击编辑内容', bgColor: DEFAULT_BG, titleColor: DEFAULT_TITLE_COLOR, textColor: DEFAULT_TEXT_COLOR, fontSize: DEFAULT_FONT_SIZE, bold: false, italic: false, images: [] }])
    setActiveSlideId(slides[0]?.id || '')
    setDownloadUrl(null)
    setDownloadName('')
  }, [slides])

  const handleDownload = useCallback(() => {
    if (!downloadUrl) return
    const a = document.createElement('a')
    a.href = downloadUrl
    a.download = downloadName
    a.click()
  }, [downloadUrl, downloadName])

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <input ref={fileInputRef} type="file" accept=".pptx" className="hidden" />
      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />

      <div className="flex gap-4 flex-1 min-h-0">
        {/* 左侧：幻灯片缩略图列表 */}
        <div className="w-48 shrink-0 flex flex-col gap-3 min-h-0">
          <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">幻灯片 ({slides.length})</div>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {slides.map((slide, idx) => (
              <div
                key={slide.id}
                onClick={() => { setActiveSlideId(slide.id); setDownloadUrl(null) }}
                className={`relative rounded-lg border-2 cursor-pointer transition-all ${
                  activeSlideId === slide.id ? 'gr-theme-brand gr-theme-surface' : 'gr-theme-border gr-theme-surface hover:gr-theme-border-hover'
                }`}
              >
                <div className="aspect-[4/3] flex items-center justify-center p-2 text-center">
                  <div className="text-[10px] gr-theme-text-muted truncate w-full">{slide.title || '无标题'}</div>
                </div>
                <div className="absolute top-1 left-1 text-[9px] gr-theme-text-dim gr-theme-bg/80 px-1 rounded">{idx + 1}</div>
                {slides.length > 1 && (
                  <button
                    onClick={e => { e.stopPropagation(); deleteSlide(slide.id) }}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500/20 hover:bg-red-500/40 text-red-400 text-[10px] flex items-center justify-center transition-colors"
                    title="删除幻灯片"
                  >
                    ✕
                  </button>
                )}
                <div className="absolute -left-5 top-1/2 -translate-y-1/2 flex flex-col gap-0.5">
                  <button
                    onClick={e => { e.stopPropagation(); moveSlide(slide.id, 'up') }}
                    disabled={idx === 0}
                    className="w-4 h-4 gr-theme-text-dim hover:gr-theme-text disabled:opacity-20 text-[8px] flex items-center justify-center"
                    title="上移"
                  >↑</button>
                  <button
                    onClick={e => { e.stopPropagation(); moveSlide(slide.id, 'down') }}
                    disabled={idx === slides.length - 1}
                    className="w-4 h-4 gr-theme-text-dim hover:gr-theme-text disabled:opacity-20 text-[8px] flex items-center justify-center"
                    title="下移"
                  >↓</button>
                </div>
              </div>
            ))}
          </div>
          <button
            onClick={addSlide}
            className="py-2 rounded-lg border border-dashed gr-theme-border-hover gr-theme-text-muted hover:gr-theme-text hover:gr-theme-brand-hover text-xs transition-all"
          >
            + 添加幻灯片
          </button>
        </div>

        {/* 中间：预览 + 编辑 */}
        <div className="flex-1 flex flex-col gap-3 min-w-0 min-h-0">
          {/* 预览区 */}
          <div className="flex-1 relative rounded-xl overflow-hidden gr-theme-bg border gr-theme-border flex items-center justify-center min-h-0">
            {activeSlide && (
              <div
                className="relative rounded-lg overflow-hidden"
                style={{ width: '100%', maxWidth: 560, aspectRatio: '16/9', backgroundColor: activeSlide.bgColor }}
              >
                {activeSlide.title && activeSlide.title !== '新幻灯片' && (
                  <div
                    className="px-4 pt-3"
                    style={{ color: activeSlide.titleColor, fontSize: 18, fontWeight: activeSlide.bold ? 'bold' : 'normal', fontStyle: activeSlide.italic ? 'italic' : 'normal' }}
                  >
                    {activeSlide.title}
                  </div>
                )}
                {activeSlide.content && activeSlide.content !== '点击编辑内容' && (
                  <div
                    className="px-4 py-2"
                    style={{ color: activeSlide.textColor, fontSize: activeSlide.fontSize, fontWeight: activeSlide.bold ? 'bold' : 'normal', fontStyle: activeSlide.italic ? 'italic' : 'normal' }}
                  >
                    {activeSlide.content.split('\n').map((line, i) => <div key={i}>{line}</div>)}
                  </div>
                )}
                {activeSlide.images.map((img, i) => (
                  <img key={i} src={img} alt="" className="absolute right-2 top-[50%]" style={{ width: 60, height: 45, objectFit: 'cover', borderRadius: 4 }} />
                ))}
              </div>
            )}
          </div>

          {/* 编辑区 */}
          {activeSlide && (
            <div className="gr-theme-bg border gr-theme-border rounded-xl p-3 flex flex-col gap-2.5 shrink-0">
              <div className="text-[11px] uppercase tracking-widest gr-theme-text-dim font-semibold">编辑幻灯片</div>
              <div className="space-y-2">
                <div>
                  <label className="text-xs gr-theme-text-dim block mb-1">标题</label>
                  <input
                    value={activeSlide.title}
                    onChange={e => updateSlide(activeSlide.id, { title: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm focus:outline-none focus:gr-theme-brand-hover"
                    placeholder="幻灯片标题"
                  />
                </div>
                <div>
                  <label className="text-xs gr-theme-text-dim block mb-1">正文内容（支持多行）</label>
                  <textarea
                    value={activeSlide.content}
                    onChange={e => updateSlide(activeSlide.id, { content: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm focus:outline-none focus:gr-theme-brand-hover resize-none"
                    rows={3}
                    placeholder="输入内容..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs gr-theme-text-dim block mb-1">背景色</label>
                  <div className="flex flex-wrap gap-1">
                    {PRESET_COLORS.map(c => (
                      <button
                        key={c}
                        onClick={() => updateSlide(activeSlide.id, { bgColor: c })}
                        className={`w-5 h-5 rounded border ${activeSlide.bgColor === c ? 'gr-theme-brand' : 'gr-theme-border-hover'}`}
                        style={{ backgroundColor: c }}
                        title={c}
                      />
                    ))}
                    <input
                      type="color"
                      value={activeSlide.bgColor}
                      onChange={e => updateSlide(activeSlide.id, { bgColor: e.target.value })}
                      className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs gr-theme-text-dim block mb-1">字体大小</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="range" min={10} max={48} value={activeSlide.fontSize}
                      onChange={e => updateSlide(activeSlide.id, { fontSize: Number(e.target.value) })}
                      className="flex-1 accent-brand-500"
                    />
                    <span className="text-xs gr-theme-text-brand w-6 text-right">{activeSlide.fontSize}</span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateSlide(activeSlide.id, { bold: !activeSlide.bold })}
                  className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${activeSlide.bold ? 'gr-theme-brand/25 gr-theme-brand-hover gr-theme-text-brand' : 'gr-theme-surface gr-theme-border gr-theme-text-muted hover:gr-theme-text'}`}
                >
                  <strong>B</strong>
                </button>
                <button
                  onClick={() => updateSlide(activeSlide.id, { italic: !activeSlide.italic })}
                  className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${activeSlide.italic ? 'gr-theme-brand/25 gr-theme-brand-hover gr-theme-text-brand' : 'gr-theme-surface gr-theme-border gr-theme-text-muted hover:gr-theme-text'}`}
                >
                  <em>I</em>
                </button>
                <div className="flex-1" />
                <button
                  onClick={() => imageInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-xs transition-colors"
                >
                  + 添加图片
                </button>
                {activeSlide.images.length > 0 && (
                  <span className="text-xs gr-theme-text-dim self-center">{activeSlide.images.length} 张图</span>
                )}
              </div>
              {activeSlide.images.length > 0 && (
                <div className="flex gap-1 flex-wrap">
                  {activeSlide.images.map((img, i) => (
                    <div key={i} className="relative group">
                      <img src={img} alt="" className="w-10 h-7 object-cover rounded border gr-theme-border" />
                      <button
                        onClick={() => removeImage(i)}
                        className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-500 gr-theme-text text-[8px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 操作按钮 */}
          <div className="flex gap-2 shrink-0">
            <button
              onClick={handleGenerate}
              disabled={generating}
              className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors"
            >
              {generating ? '生成中...' : '生成 PPT'}
            </button>
            <button
              onClick={handleReset}
              className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors"
              title="恢复默认值"
            >
              恢复
            </button>
          </div>

          {downloadUrl && (
            <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 flex items-center gap-3 shrink-0 animate-fade-in">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>
              <span className="text-sm text-green-300 flex-1">生成完成 · {slides.length} 张幻灯片</span>
              <button onClick={handleDownload} className="px-4 py-1.5 bg-green-500 hover:bg-green-400 gr-theme-text text-xs font-medium rounded-lg transition-colors">
                下载 {downloadName}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
