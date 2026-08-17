import { useState } from 'react'
import FileUpload from '../../components/FileUpload'
import { PDFDocument } from 'pdf-lib'

export default function PdfCompressWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [processing, setProcessing] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState('')
  const [error, setError] = useState<string>('')
  const [originalSize, setOriginalSize] = useState(0)
  const [compressedSize, setCompressedSize] = useState(0)
  const [debugInfo, setDebugInfo] = useState<string>('')

  const handleFile = (f: File | null) => {
    if (f && f.type === 'application/pdf') {
      setFile(f)
      setOriginalSize(f.size)
      setResultUrl(null)
      setResultName('')
      setError('')
      setCompressedSize(0)
      setDebugInfo('')
    }
  }

  const handleCompress = async () => {
    if (!file) return
    setProcessing(true)
    setResultUrl(null)
    setError('')
    const log: string[] = []
    log.push(`[1] 文件: ${file.name}, 大小: ${file.size} bytes`)
    try {
      const { PDFDocument: PDFDoc } = await import('pdf-lib')
      const arrayBuffer = await file.arrayBuffer()
      log.push(`[2] 原始 size: ${arrayBuffer.byteLength}`)

      const pdfDoc = await PDFDoc.load(arrayBuffer, { ignoreEncryption: true })
      const pageCount = pdfDoc.getPageCount()
      log.push(`[3] PDF 页数: ${pageCount}`)

      const bytes1 = await pdfDoc.save({ useObjectStreams: false })
      log.push(`[4] save(useObjectStreams=false): ${bytes1.byteLength} bytes`)

      const bytes2 = await pdfDoc.save({ useObjectStreams: true })
      log.push(`[5] save(useObjectStreams=true): ${bytes2.byteLength} bytes`)

      const bytes3 = await pdfDoc.save({ addDefaultPage: false, useObjectStreams: true })
      log.push(`[6] save(addDefaultPage=false): ${bytes3.byteLength} bytes`)

      const smallest = Math.min(bytes1.byteLength, bytes2.byteLength, bytes3.byteLength)
      log.push(`[7] 最小结果: ${smallest} bytes, 压缩率: ${Math.round((1 - smallest / arrayBuffer.byteLength) * 100)}%`)

      setDebugInfo(log.join('\n'))

      const bestBytes = bytes1.byteLength <= bytes2.byteLength && bytes1.byteLength <= bytes3.byteLength
        ? bytes1 : bytes2.byteLength <= bytes3.byteLength ? bytes2 : bytes3

      const blob = new Blob([bestBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultName('压缩_' + file.name)
      setCompressedSize(blob.size)
    } catch (e) {
      console.error(e)
      const logMsg = e instanceof Error ? e.message : String(e)
      log.push(`[ERROR] ${logMsg}`)
      setDebugInfo(log.join('\n'))
      setError('压缩失败：' + logMsg)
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

  const handleReset = () => {
    setFile(null)
    setResultUrl(null)
    setResultName('')
    setError('')
    setOriginalSize(0)
    setCompressedSize(0)
    setDebugInfo('')
  }

  const savings = originalSize > 0 && compressedSize > 0
    ? Math.max(0, Math.round((1 - compressedSize / originalSize) * 100))
    : 0

  return (
    <div className="flex flex-col gap-4 max-w-lg">
      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">选择 PDF 文件</label>
        <FileUpload accept=".pdf" buttonText="选择文件" onChange={handleFile} />
        {file && (
          <div className="text-xs gr-theme-text-dim">
            {file.name} · {(originalSize / 1024 / 1024).toFixed(2)} MB
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="gr-theme-surface rounded-xl p-3 text-center">
          <div className="text-xs gr-theme-text-dim mb-1">原始大小</div>
          <div className="text-lg font-semibold gr-theme-text">{(originalSize / 1024 / 1024).toFixed(2)} MB</div>
        </div>
        <div className="gr-theme-surface rounded-xl p-3 text-center">
          <div className="text-xs gr-theme-text-dim mb-1">压缩后</div>
          <div className={`text-lg font-semibold ${compressedSize > 0 ? (savings > 0 ? 'text-green-400' : 'text-yellow-400') : 'gr-theme-text-dim'}`}>
            {compressedSize > 0 ? `${(compressedSize / 1024 / 1024).toFixed(2)} MB` : '—'}
          </div>
        </div>
      </div>

      {compressedSize > 0 && savings > 0 && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 text-sm text-green-300 text-center">
          节省 {savings}% · 减少 {(originalSize - compressedSize) / 1024 / 1024.0 < 1
            ? `${((originalSize - compressedSize) / 1024).toFixed(0)} KB`
            : `${((originalSize - compressedSize) / 1024 / 1024).toFixed(2)} MB`}
        </div>
      )}

      {compressedSize > 0 && savings === 0 && (
        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl px-4 py-3 text-sm text-yellow-300 text-center">
          该 PDF 可能已经过压缩，无法进一步减小
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {debugInfo && (
        <details className="gr-theme-surface border gr-theme-border rounded-xl overflow-hidden">
          <summary className="px-4 py-2 text-xs gr-theme-text-muted cursor-pointer hover:gr-theme-text transition-colors">
            调试日志
          </summary>
          <pre className="px-4 pb-3 text-[11px] gr-theme-text-dim font-mono whitespace-pre-wrap break-all">
            {debugInfo}
          </pre>
        </details>
      )}

      <div className="flex gap-3">
        <button onClick={handleCompress} disabled={!file || processing}
          className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
          {processing ? '压缩中...' : '开始压缩'}
        </button>
        <button onClick={handleReset}
          className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">
          重置
        </button>
      </div>

      {resultUrl && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 text-center">
          <div className="text-sm text-green-300 mb-3">压缩完成 ✓</div>
          <button onClick={handleDownload}
            className="px-6 py-2 bg-green-500 hover:bg-green-400 gr-theme-text text-sm font-medium rounded-lg transition-colors">
            下载压缩后的 PDF
          </button>
        </div>
      )}
    </div>
  )
}
