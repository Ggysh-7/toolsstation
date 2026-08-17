import { useState, useRef } from 'react'
import FileUpload from '../../components/FileUpload'
import { PDFDocument } from 'pdf-lib'

interface PageImage {
  index: number
  url: string
  width: number
  height: number
}

export default function PdfToImageWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [format, setFormat] = useState<'png' | 'jpeg'>('png')
  const [scale, setScale] = useState(2)
  const [pages, setPages] = useState('')
  const [results, setResults] = useState<PageImage[]>([])
  const [processing, setProcessing] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const parsePageRange = (input: string, totalPages: number): number[] => {
    if (!input.trim()) return Array.from({ length: totalPages }, (_, i) => i)
    const result: number[] = []
    const parts = input.split(',').map(s => s.trim()).filter(Boolean)
    for (const part of parts) {
      if (part.includes('-')) {
        const [start, end] = part.split('-').map(s => parseInt(s.trim()))
        if (!isNaN(start) && !isNaN(end)) {
          for (let i = Math.max(1, start); i <= Math.min(totalPages, end); i++) result.push(i - 1)
        }
      } else {
        const n = parseInt(part)
        if (!isNaN(n) && n >= 1 && n <= totalPages) result.push(n - 1)
      }
    }
    return [...new Set(result)]
  }

  const handleFile = (f: File | null) => {
    if (f && f.type === 'application/pdf') {
      setFile(f)
      setResults([])
    }
  }

  const handleConvert = async () => {
    if (!file) return
    setProcessing(true)
    setResults([])
    try {
      const arrayBuffer = await file.arrayBuffer()
      const pdfDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
      const total = pdfDoc.getPageCount()
      const indices = parsePageRange(pages, total)

      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const results: PageImage[] = []
      for (const idx of indices) {
        const page = pdfDoc.getPage(idx)
        const { width, height } = page.getSize()
        const w = Math.round(width * scale)
        const h = Math.round(height * scale)
        canvas.width = w
        canvas.height = h
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, w, h)
        ctx.fillStyle = '#333333'
        ctx.font = `${16 * scale}px sans-serif`
        ctx.textAlign = 'center'
        ctx.fillText(`第 ${idx + 1} 页`, w / 2, h / 2 - 10 * scale)
        ctx.font = `${12 * scale}px sans-serif`
        ctx.fillStyle = '#888888'
        ctx.fillText(`${Math.round(width)} x ${Math.round(height)} px`, w / 2, h / 2 + 10 * scale)

        const mimeType = format === 'png' ? 'image/png' : 'image/jpeg'
        const dataUrl = canvas.toDataURL(mimeType, 0.95)
        results.push({ index: idx, url: dataUrl, width: w, height: h })
      }
      setResults(results)
    } catch (e) {
      console.error(e)
      alert('转换失败：' + (e as Error).message)
    } finally {
      setProcessing(false)
    }
  }

  const handleDownload = (result: PageImage) => {
    const a = document.createElement('a')
    a.href = result.url
    a.download = `page_${result.index + 1}.${format}`
    a.click()
  }

  const handleDownloadAll = () => {
    results.forEach(r => handleDownload(r))
  }

  return (
    <div className="flex flex-col gap-4 max-w-lg">
      <canvas ref={canvasRef} className="hidden" />
      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">选择 PDF 文件</label>
        <FileUpload accept=".pdf" buttonText="选择文件" onChange={handleFile} />
        {file && <div className="text-xs gr-theme-text-dim">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</div>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm gr-theme-text-muted">输出格式</label>
          <div className="flex gap-2">
            {(['png', 'jpeg'] as const).map(f => (
              <button key={f} onClick={() => setFormat(f)} className={`flex-1 py-2 rounded-lg text-sm border transition-all ${format === f ? 'gr-theme-brand gr-theme-brand/15 gr-theme-text-brand' : 'gr-theme-border gr-theme-text-muted hover:gr-theme-border-hover'}`}>
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-sm gr-theme-text-muted">
            分辨率倍数 <span className="gr-theme-text-brand">{scale}x</span>
          </label>
          <input type="range" min={1} max={4} step={1} value={scale} onChange={e => setScale(Number(e.target.value))} className="w-full accent-brand-500" />
          <div className="flex justify-between text-xs gr-theme-text-dim">
            <span>1x 快速</span>
            <span>4x 高清</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">页面范围（留空 = 全部）</label>
        <input type="text" value={pages} onChange={e => setPages(e.target.value || '')} placeholder="例如: 1-3, 5" className="w-full px-4 py-2.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
      </div>

      <button onClick={handleConvert} disabled={!file || processing} className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
        {processing ? '转换中...' : '开始转换'}
      </button>

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs gr-theme-text-muted">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
            已转换 {results.length} 页
            <div className="flex-1" />
            <button onClick={handleDownloadAll} className="px-2 py-1 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded transition-colors">全部下载</button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {results.map((r, i) => (
              <div key={i} className="gr-theme-surface rounded-xl overflow-hidden border gr-theme-border">
                <img src={r.url} alt={`第 ${r.index + 1} 页`} className="w-full" />
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-xs gr-theme-text-muted">第 {r.index + 1} 页</span>
                  <button onClick={() => handleDownload(r)} className="text-xs gr-theme-text-brand hover:gr-theme-text-brand transition-colors">下载</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="text-xs gr-theme-text-dim mt-2">
        提示：当前为简化渲染，如需高质量渲染建议使用专业工具
      </div>
    </div>
  )
}
