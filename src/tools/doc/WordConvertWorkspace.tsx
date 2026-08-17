import { useState, useRef, useCallback } from 'react'
import FileUpload from '../../components/FileUpload'

type OutputFormat = 'html' | 'txt' | 'pdf'

const FORMAT_OPTIONS: { value: OutputFormat; label: string }[] = [
  { value: 'html', label: 'HTML' },
  { value: 'txt', label: '纯文本' },
  { value: 'pdf', label: 'PDF' },
]

export default function WordConvertWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [format, setFormat] = useState<OutputFormat>('html')
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState('')
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState<string>('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = (f: File | null) => {
    if (f && (f.name.endsWith('.docx') || f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')) {
      setFile(f)
      setResultUrl(null)
      setResultName('')
      setError('')
    }
  }

  const handleConvert = useCallback(async () => {
    if (!file) return
    const mammoth = (window as any).mammoth
    if (!mammoth) {
      setError('mammoth 库未加载，请刷新页面重试')
      return
    }
    setProcessing(true)
    setError('')
    try {
      const buffer = await file.arrayBuffer()

      if (format === 'html') {
        const result = await mammoth.convertToHtml({ arrayBuffer: buffer })
        const blob = new Blob([result.value], { type: 'text/html' })
        const url = URL.createObjectURL(blob)
        setResultUrl(url)
        setResultName(file.name.replace(/\.docx$/i, '') + '.html')
      } else if (format === 'txt') {
        const result = await mammoth.extractRawText({ arrayBuffer: buffer })
        const blob = new Blob([result.value], { type: 'text/plain' })
        const url = URL.createObjectURL(blob)
        setResultUrl(url)
        setResultName(file.name.replace(/\.docx$/i, '') + '.txt')
      } else if (format === 'pdf') {
        const { jsPDF } = (window as any).jspdf
        if (!jsPDF) {
          setError('jsPDF 库未加载，请刷新页面重试')
          setProcessing(false)
          return
        }

        const textResult = await mammoth.extractRawText({ arrayBuffer: buffer })
        const text = textResult.value

        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
        })

        const pageWidth = pdf.internal.pageSize.getWidth()
        const pageHeight = pdf.internal.pageSize.getHeight()
        const lineHeight = 6
        const margin = 15
        const maxLineWidth = pageWidth - margin * 2

        const words = text.split(' ')
        let currentLine = ''
        let y = margin
        let page = 1

        for (const word of words) {
          const testLine = currentLine ? currentLine + ' ' + word : word
          const metrics = pdf.getTextDimensions(testLine)
          const testWidth = metrics.w

          if (testWidth > maxLineWidth && currentLine) {
            pdf.text(currentLine, margin, y)
            y += lineHeight
            currentLine = word
          } else {
            currentLine = testLine
          }

          if (y + lineHeight > pageHeight - margin) {
            pdf.addPage()
            page++
            y = margin
          }
        }

        if (currentLine) {
          pdf.text(currentLine, margin, y)
        }

        const pdfBlob = pdf.output('blob')
        const url = URL.createObjectURL(pdfBlob)
        setResultUrl(url)
        setResultName(file.name.replace(/\.docx$/i, '') + '.pdf')
      }
    } catch (e) {
      console.error('[WordConvert] Error:', e)
      setError('转换失败：' + (e as Error).message)
    } finally {
      setProcessing(false)
    }
  }, [file, format])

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
    setFormat('html')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-4 max-w-lg">
      {/* Upload */}
      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">选择 Word 文件 (.docx)</label>
        <FileUpload accept=".docx" buttonText="选择文件" onChange={handleFile} />
        {file && (
          <div className="text-xs gr-theme-text-dim">
            {file.name} · {(file.size / 1024).toFixed(1)} KB
          </div>
        )}
      </div>

      {/* Format selector */}
      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">转换格式</label>
        <div className="grid grid-cols-3 gap-2">
          {FORMAT_OPTIONS.map(opt => (
            <button key={opt.value} onClick={() => setFormat(opt.value)}
              className={`py-2.5 rounded-lg text-sm font-medium border transition-all ${format === opt.value
                ? 'gr-theme-brand gr-theme-brand/20 gr-theme-text-brand'
                : 'gr-theme-border gr-theme-text-muted hover:gr-theme-border-hover hover:gr-theme-text'}`}>
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Convert button */}
      <button onClick={handleConvert} disabled={!file || processing}
        className="py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
        {processing ? '转换中...' : `转换为 ${format === 'html' ? 'HTML' : format === 'txt' ? '纯文本' : 'PDF'}`}
      </button>

      {/* Result */}
      {resultUrl && (
        <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 text-center">
          <div className="text-sm text-green-300 mb-3">转换完成 ✓</div>
          <button onClick={handleDownload}
            className="px-6 py-2 bg-green-500 hover:bg-green-400 gr-theme-text text-sm font-medium rounded-lg transition-colors">
            下载 {resultName}
          </button>
        </div>
      )}
    </div>
  )
}
