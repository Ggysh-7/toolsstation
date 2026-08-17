import { useState } from 'react'
import FileUpload from '../../components/FileUpload'
import { PDFDocument } from 'pdf-lib'

export default function PdfDecryptWorkspace() {
  const [file, setFile] = useState<File | null>(null)
  const [password, setPassword] = useState('')
  const [processing, setProcessing] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState('')
  const [error, setError] = useState<string>('')

  const handleFile = (f: File | null) => {
    if (f && f.type === 'application/pdf') {
      setFile(f)
      setResultUrl(null)
      setError('')
      setPassword('')
    }
  }

  const handleDecrypt = async () => {
    if (!file) return
    if (!password) { setError('请输入密码'); return }
    setProcessing(true)
    setResultUrl(null)
    setError('')
    try {
      const arrayBuffer = await file.arrayBuffer()
      const pdf = await PDFDocument.load(arrayBuffer, { password, ignoreEncryption: false })
      const pdfBytes = await pdf.save()
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultName(`${file.name.replace(/\.pdf$/i, '')}_已解密.pdf`)
    } catch (e) {
      console.error(e)
      setError((e as Error).message || '解密失败，请确认密码是否正确')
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
    <div className="flex flex-col gap-4 max-w-lg">
      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">选择已加密的 PDF 文件</label>
        <FileUpload accept=".pdf" buttonText="选择文件" onChange={handleFile} />
        {file && <div className="text-xs gr-theme-text-dim">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</div>}
      </div>

      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">输入密码</label>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="PDF 密码" className="w-full px-4 py-2.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
      </div>

      {error && <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</div>}

      <button onClick={handleDecrypt} disabled={!file || !password || processing} className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
        {processing ? '解密中...' : '解密 PDF'}
      </button>

      {resultUrl && (
        <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center gap-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
          <span className="text-sm text-green-300 flex-1 truncate">{resultName}</span>
          <button onClick={handleDownload} className="px-3 py-1.5 text-xs bg-green-500/20 hover:bg-green-500/30 text-green-300 rounded-lg transition-colors">下载</button>
        </div>
      )}
    </div>
  )
}
