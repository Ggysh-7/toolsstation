import { useState, useRef, useCallback } from 'react'
import { PDFDocument } from 'pdf-lib'

interface PageItem {
  index: number
  width: number
  height: number
}

export default function PdfReorderWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState<PageItem[]>([])
  const [processing, setProcessing] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState('')
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f || f.type !== 'application/pdf') return
    setFile(f)
    setPages([])
    setResultUrl(null)
    setResultName('')
    setError('')
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer?.files?.[0]
    if (f && f.type === 'application/pdf') {
      setFile(f)
      setPages([])
      setResultUrl(null)
      setResultName('')
      setError('')
    }
  }, [])

  const handleReorder = useCallback(async () => {
    if (!file) return
    setProcessing(true)
    setError('')
    try {
      const bytes = await file.arrayBuffer()
      const srcPdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const total = srcPdf.getPageCount()

      const items: PageItem[] = []
      for (let i = 0; i < total; i++) {
        const page = srcPdf.getPage(i)
        const { width, height } = page.getSize()
        items.push({ index: i, width: Math.round(width), height: Math.round(height) })
      }
      setPages(items)
    } catch (e) {
      setError((e as Error).message || '加载失败')
    } finally {
      setProcessing(false)
    }
  }, [file])

  const movePage = useCallback((fromIndex: number, toIndex: number) => {
    setPages(prev => {
      if (toIndex < 0 || toIndex >= prev.length) return prev
      const next = [...prev]
      const [item] = next.splice(fromIndex, 1)
      next.splice(toIndex, 0, item)
      return next
    })
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!file || pages.length === 0) return
    setProcessing(true)
    setResultUrl(null)
    setError('')
    try {
      const bytes = await file.arrayBuffer()
      const srcPdf = await PDFDocument.load(bytes, { ignoreEncryption: true })
      const destPdf = await PDFDocument.create()

      const indices = pages.map(p => p.index)
      const copiedPages = await destPdf.copyPages(srcPdf, indices)
      copiedPages.forEach(page => destPdf.addPage(page))

      const resultBytes = await destPdf.save()
      const blob = new Blob([resultBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultName(`${file.name.replace(/\.pdf$/i, '')}_重排.pdf`)
    } catch (e) {
      setError((e as Error).message || '生成失败')
    } finally {
      setProcessing(false)
    }
  }, [file, pages])

  const handleDownload = useCallback(() => {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = resultName
    a.click()
  }, [resultUrl, resultName])

  const handleReset = useCallback(() => {
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    setFile(null)
    setPages([])
    setResultUrl(null)
    setResultName('')
    setError('')
  }, [resultUrl])

  return (
    <div className="flex gap-4 h-full min-h-0">
      {/* Left: upload + controls */}
      <div className="flex-1 flex flex-col min-w-0 gap-3">
        {!file ? (
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); e.stopPropagation() }}
            onDrop={handleDrop}
            className="border-2 border-dashed gr-theme-border rounded-xl p-8 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all flex-1 flex flex-col items-center justify-center min-h-0"
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-3 gr-theme-text-dim">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
            <div className="text-sm gr-theme-text-muted">上传 PDF 文件</div>
            <div className="text-xs gr-theme-text-dim mt-1">点击或拖拽 PDF 到此处</div>
            <input ref={inputRef} type="file" accept=".pdf" className="hidden" onChange={handleFile} />
          </div>
        ) : (
          <div className="flex flex-col gap-3 flex-1 min-h-0">
            {/* File info bar */}
            <div className="flex items-center gap-3 gr-theme-surface rounded-xl px-4 py-3 shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" className="shrink-0">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span className="text-sm gr-theme-text truncate flex-1">{file.name}</span>
              <span className="text-xs gr-theme-text-dim shrink-0">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
              <button onClick={handleReset} className="px-2 py-1 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border rounded-lg transition-colors shrink-0">
                换文件
              </button>
            </div>

            {!pages.length ? (
              <div className="flex-1 flex items-center justify-center">
                <button
                  onClick={handleReorder}
                  disabled={processing}
                  className="px-6 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors"
                >
                  {processing ? '加载中...' : '加载页面'}
                </button>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col gap-3">
                <div className="text-xs gr-theme-text-dim uppercase tracking-widest font-semibold shrink-0">
                  页面顺序（拖拽排序）· {pages.length} 页
                </div>
                <div
                  className="flex-1 min-h-0 overflow-y-auto space-y-2 px-1"
                  style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.15) transparent' }}
                >
                  {pages.map((page, i) => (
                    <div
                      key={i}
                      draggable
                      onDragStart={e => {
                        e.dataTransfer.setData('text/plain', String(i))
                        e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragOver={e => {
                        e.preventDefault()
                        e.dataTransfer.dropEffect = 'move'
                      }}
                      onDrop={e => {
                        e.preventDefault()
                        const from = parseInt(e.dataTransfer.getData('text/plain'))
                        movePage(from, i)
                      }}
                      className="flex items-center gap-3 gr-theme-surface hover:gr-theme-surface rounded-xl px-4 py-3 cursor-move transition-colors group"
                    >
                      <span className="text-xs gr-theme-text-brand font-mono w-6 shrink-0">{i + 1}</span>
                      {/* Page thumbnail placeholder */}
                      <div className="w-12 h-16 rounded-lg gr-theme-surface border gr-theme-border flex items-center justify-center shrink-0">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="gr-theme-text-dim">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm gr-theme-text">第 {page.index + 1} 页</div>
                        <div className="text-xs gr-theme-text-dim">{page.width} × {page.height} px</div>
                      </div>
                      {/* Drag handle + move buttons */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          onClick={() => movePage(i, i - 1)}
                          disabled={i === 0}
                          className="p-1.5 rounded hover:gr-theme-surface disabled:opacity-30 transition-colors"
                          title="上移"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="18 15 12 9 6 15" />
                          </svg>
                        </button>
                        <button
                          onClick={() => movePage(i, i + 1)}
                          disabled={i === pages.length - 1}
                          className="p-1.5 rounded hover:gr-theme-surface disabled:opacity-30 transition-colors"
                          title="下移"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="6 9 12 15 18 9" />
                          </svg>
                        </button>
                      </div>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="gr-theme-text-dim shrink-0">
                        <circle cx="9" cy="6" r="1.5" />
                        <circle cx="15" cy="6" r="1.5" />
                        <circle cx="9" cy="12" r="1.5" />
                        <circle cx="15" cy="12" r="1.5" />
                        <circle cx="9" cy="18" r="1.5" />
                        <circle cx="15" cy="18" r="1.5" />
                      </svg>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: action panel */}
      <div className="w-64 shrink-0 flex flex-col gap-3 min-h-0">
        <div className="text-xs gr-theme-text-dim uppercase tracking-widest font-semibold shrink-0">操作</div>

        {pages.length > 0 && (
          <>
            <button
              onClick={handleGenerate}
              disabled={processing}
              className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors shrink-0"
            >
              {processing ? '生成中...' : '生成重排 PDF'}
            </button>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2 shrink-0">
                {error}
              </div>
            )}

            {resultUrl && (
              <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex flex-col gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span className="text-xs text-green-300">生成成功</span>
                </div>
                <div className="text-xs gr-theme-text-muted truncate">{resultName}</div>
                <button
                  onClick={handleDownload}
                  className="w-full py-2 rounded-lg bg-green-500/20 hover:bg-green-500/30 text-green-300 text-sm transition-colors"
                >
                  下载 PDF
                </button>
              </div>
            )}
          </>
        )}

        {!pages.length && file && (
          <div className="flex-1 rounded-xl border gr-theme-border gr-theme-surface flex flex-col items-center justify-center gr-theme-text-dim gap-2 min-h-32">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M4 6h16M4 12h16M4 18h12" />
            </svg>
            <div className="text-xs text-center px-4">
              点击「加载页面」
              <br />
              查看并排列页面顺序
            </div>
          </div>
        )}

        {!file && (
          <div className="flex-1 rounded-xl border gr-theme-border gr-theme-surface flex flex-col items-center justify-center gr-theme-text-dim gap-2 min-h-32">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            <div className="text-xs text-center px-4">上传 PDF 文件开始</div>
          </div>
        )}
      </div>
    </div>
  )
}
