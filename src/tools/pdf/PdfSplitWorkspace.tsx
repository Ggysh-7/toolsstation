import { useState, useRef } from 'react'
import { PDFDocument } from 'pdf-lib'

interface SplitResult {
  name: string
  url: string
  pageCount: number
  size: number
}

export default function PdfSplitWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [range, setRange] = useState('')
  const [results, setResults] = useState<SplitResult[]>([])
  const [processing, setProcessing] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const parseRange = (input: string): number[] => {
    const pages: number[] = []
    const parts = input.split(',').map(s => s.trim()).filter(Boolean)
    for (const part of parts) {
      if (part.includes('-')) {
        const [start, end] = part.split('-').map(s => parseInt(s.trim()))
        if (!isNaN(start) && !isNaN(end)) {
          for (let i = start; i <= end; i++) pages.push(i)
        }
      } else {
        const n = parseInt(part)
        if (!isNaN(n)) pages.push(n)
      }
    }
    return [...new Set(pages)].sort((a, b) => a - b)
  }

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f && f.type === 'application/pdf') {
      setFile(f)
      setResults([])
    }
  }

  const handleSplit = async () => {
    if (!file || !range) return
    const pageIndices = parseRange(range)
    if (pageIndices.length === 0) return
    setProcessing(true)
    setResults([])
    try {
      const arrayBuffer = await file.arrayBuffer()
      const srcPdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
      const total = srcPdf.getPageCount()
      const validIndices = pageIndices.map(p => p - 1).filter(i => i >= 0 && i < total)
      if (validIndices.length === 0) { alert(`无效页面范围，请确认范围在 1-${total} 之间`); setProcessing(false); return }

      const results: SplitResult[] = []
      for (const idx of validIndices) {
        const destPdf = await PDFDocument.create()
        const pages = await destPdf.copyPages(srcPdf, [idx])
        pages.forEach(p => destPdf.addPage(p))
        const pdfBytes = await destPdf.save()
        const blob = new Blob([pdfBytes], { type: 'application/pdf' })
        const url = URL.createObjectURL(blob)
        results.push({
          name: `${file.name.replace(/\.pdf$/i, '')}_第${idx + 1}页.pdf`,
          url,
          pageCount: 1,
          size: blob.size,
        })
      }
      setResults(results)
    } catch (e) {
      console.error(e)
      alert('拆分失败：' + (e as Error).message)
    } finally {
      setProcessing(false)
    }
  }

  const handleDownload = (result: SplitResult) => {
    const a = document.createElement('a')
    a.href = result.url
    a.download = result.name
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
        <div
  onClick={() => inputRef.current?.click()}
  onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
  onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer?.files?.[0]; if (f && f.type === "application/pdf") { setFile(f); setResults([]); } }}
  className="border-2 border-dashed gr-theme-border rounded-xl p-8 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all"
>
  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-3 gr-theme-text-dim">
    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
  </svg>
  <div className="text-sm gr-theme-text-muted">点击或拖拽 PDF 文件到此区域</div>
  <div className="text-xs gr-theme-text-dim mt-1">支持单文件拆分</div>
  <input ref={inputRef} type="file" accept=".pdf" className="hidden" onChange={handleFile} />
</div>
        {file && <div className="text-xs gr-theme-text-dim">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</div>}
      </div>

      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">页面范围</label>
        <input
          type="text"
          value={range}
          onChange={e => setRange(e.target.value)}
          placeholder="例如: 1-3, 5, 8-10"
          className="w-full px-4 py-2.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover"
        />
        <div className="text-xs gr-theme-text-dim">支持格式：1-5 / 1,3,5 / 2- 表示从第2页到末尾</div>
      </div>

      <button onClick={handleSplit} disabled={!file || !range || processing} className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
        {processing ? '拆分中...' : '开始拆分'}
      </button>

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs gr-theme-text-muted">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
            已拆分 {results.length} 个文件
            <div className="flex-1" />
            <button onClick={handleDownloadAll} className="px-2 py-1 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded transition-colors">全部下载</button>
          </div>
          {results.map((r, i) => (
            <div key={i} className="flex items-center gap-3 gr-theme-surface rounded-xl px-4 py-3">
              <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center text-red-400 text-xs shrink-0 font-mono">PDF</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm gr-theme-text truncate">{r.name}</div>
                <div className="text-xs gr-theme-text-dim">{r.pageCount} 页 · {(r.size / 1024).toFixed(0)} KB</div>
              </div>
              <button onClick={() => handleDownload(r)} className="px-3 py-1.5 text-xs gr-theme-brand hover:gr-theme-brand-hover gr-theme-text rounded-lg transition-colors">下载</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
