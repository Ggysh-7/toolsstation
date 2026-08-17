import { useState, useRef } from 'react'
import { PDFDocument } from 'pdf-lib'

interface PdfFile {
  file: File
  index: number
}

export default function PdfMergeWorkspace() {
  const [files, setFiles] = useState<PdfFile[]>([])
  const [processing, setProcessing] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState<string>('')
  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(e.target.files || []).filter(f => f.type === 'application/pdf')
    setFiles(prev => [...prev, ...newFiles.map((file, i) => ({ file, index: prev.length + i }))])
    setResultUrl(null)
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
    setResultUrl(null)
  }

  const moveFile = (index: number, dir: -1 | 1) => {
    setFiles(prev => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return next
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
    setResultUrl(null)
  }

  const handleMerge = async () => {
    if (files.length < 2) return
    setProcessing(true)
    setResultUrl(null)
    try {
      const mergedPdf = await PDFDocument.create()
      for (const { file } of files) {
        const arrayBuffer = await file.arrayBuffer()
        const pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices())
        pages.forEach(page => mergedPdf.addPage(page))
      }
      const pdfBytes = await mergedPdf.save()
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultName('合并_' + files.length + '个文件.pdf')
    } catch (e) {
      console.error(e)
      alert('合并失败：' + (e as Error).message)
    } finally {
      setProcessing(false)
    }
  }

  const handleDownload = () => {
    if (!resultUrl) return
    const a = document.createElement('a')
    a.href = resultUrl
    a.download = resultName
    a.click()
  }

  return (
    <div className="flex flex-col gap-4">
      <canvas ref={canvasRef} className="hidden" />
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
        onDrop={(e) => { e.preventDefault(); e.stopPropagation(); const f = Array.from(e.dataTransfer?.files || []).filter(x => x.type === "application/pdf"); if (f.length) setFiles(prev => [...prev, ...f.map((file, i) => ({ file, index: prev.length + i }))]); setResultUrl(null); }}
        className="border-2 border-dashed gr-theme-border rounded-xl p-8 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all"
      >
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-3 gr-theme-text-dim">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        <div className="text-sm gr-theme-text-muted">点击或拖拽 PDF 文件到此区域</div>
        <div className="text-xs gr-theme-text-dim mt-1">支持多选，按顺序合并</div>
        <input ref={inputRef} type="file" accept=".pdf" multiple className="hidden" onChange={handleFiles} />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs gr-theme-text-dim mb-2">已添加 {files.length} 个文件</div>
          {files.map((item, i) => (
            <div key={i} className="flex items-center gap-3 gr-theme-surface rounded-lg px-4 py-3">
              <span className="text-xs gr-theme-text-brand font-mono w-6">{String(i + 1).padStart(2, '0')}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" className="shrink-0">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" />
              </svg>
              <span className="flex-1 text-sm gr-theme-text truncate">{item.file.name}</span>
              <span className="text-xs gr-theme-text-dim">{(item.file.size / 1024 / 1024).toFixed(1)} MB</span>
              <div className="flex gap-1">
                <button onClick={() => moveFile(i, -1)} disabled={i === 0} className="p-1 hover:gr-theme-surface rounded disabled:opacity-30">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="18 15 12 9 6 15" /></svg>
                </button>
                <button onClick={() => moveFile(i, 1)} disabled={i === files.length - 1} className="p-1 hover:gr-theme-surface rounded disabled:opacity-30">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>
                </button>
                <button onClick={() => removeFile(i)} className="p-1 hover:bg-red-500/20 rounded text-red-400">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <button
          onClick={handleMerge}
          disabled={files.length < 2 || processing}
          className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors"
        >
          {processing ? '合并中...' : `合并 ${files.length} 个 PDF`}
        </button>
        <button onClick={() => { setFiles([]); setResultUrl(null) }} className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">
          清空
        </button>
      </div>

      {resultUrl && (
        <div className="mt-2 p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
          <span className="text-sm text-green-300 flex-1 truncate">{resultName}</span>
          <button onClick={handleDownload} className="px-3 py-1.5 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors">下载</button>
        </div>
      )}
    </div>
  )
}
