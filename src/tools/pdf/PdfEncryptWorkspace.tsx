import { useState } from 'react'
import FileUpload from '../../components/FileUpload'
import { PDFDocument } from 'pdf-lib'

type Mode = 'encrypt' | 'decrypt'

export default function PdfEncryptWorkspace() {
  const [mode, setMode] = useState<Mode>('encrypt')
  const [file, setFile] = useState<File | null>(null)
  const [userPassword, setUserPassword] = useState('')
  const [ownerPassword, setOwnerPassword] = useState('')
  const [processing, setProcessing] = useState(false)
  const [resultUrl, setResultUrl] = useState<string | null>(null)
  const [resultName, setResultName] = useState('')
  const [error, setError] = useState<string>('')

  const handleFile = (f: File | null) => {
    if (f && f.type === 'application/pdf') {
      setFile(f)
      setResultUrl(null)
      setError('')
    }
  }

  const handleAction = async () => {
    if (!file) return
    if (mode === 'encrypt' && !userPassword) {
      setError('请输入用户密码')
      return
    }
    setProcessing(true)
    setResultUrl(null)
    setError('')
    try {
      const arrayBuffer = await file.arrayBuffer()

      let pdf: any
      if (mode === 'decrypt') {
        pdf = await PDFDocument.load(arrayBuffer, { password: userPassword, ignoreEncryption: false })
      } else {
        pdf = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true })
      }

      if (mode === 'encrypt') {
        await pdf.encrypt({ userPassword, ownerPassword: ownerPassword || userPassword })
      }

      const pdfBytes = await pdf.save()
      const blob = new Blob([pdfBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setResultUrl(url)
      setResultName(mode === 'encrypt' ? `${file.name.replace(/\.pdf$/i, '')}_加密.pdf` : `${file.name.replace(/\.pdf$/i, '')}_解密.pdf`)
    } catch (e) {
      console.error(e)
      setError((e as Error).message || '操作失败')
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
      <div className="flex gap-2 p-1 gr-theme-surface rounded-lg w-fit">
        <button onClick={() => { setMode('encrypt'); setResultUrl(null); setError('') }} className={`px-4 py-1.5 rounded-md text-sm transition-all ${mode === 'encrypt' ? 'gr-theme-brand gr-theme-text' : 'REPLACED hover:gr-theme-text'}`}>加密</button>
        <button onClick={() => { setMode('decrypt'); setResultUrl(null); setError('') }} className={`px-4 py-1.5 rounded-md text-sm transition-all ${mode === 'decrypt' ? 'gr-theme-brand gr-theme-text' : 'REPLACED hover:gr-theme-text'}`}>解密</button>
      </div>

      <div className="space-y-2">
        <label className="text-sm gr-theme-text-muted">{mode === 'encrypt' ? '选择要加密的 PDF 文件' : '选择要解密的 PDF 文件'}</label>
        <FileUpload accept=".pdf" buttonText="选择文件" onChange={handleFile} />
        {file && <div className="text-xs gr-theme-text-dim">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</div>}
      </div>

      {mode === 'encrypt' ? (
        <>
          <div className="space-y-2">
            <label className="text-sm gr-theme-text-muted">用户密码（打开文件需要）</label>
            <input type="password" value={userPassword} onChange={e => setUserPassword(e.target.value)} placeholder="输入密码" className="w-full px-4 py-2.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
          </div>
          <div className="space-y-2">
            <label className="text-sm gr-theme-text-muted">所有者密码（可选，权限控制）</label>
            <input type="password" value={ownerPassword} onChange={e => setOwnerPassword(e.target.value)} placeholder="留空则与用户密码相同" className="w-full px-4 py-2.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
          </div>
        </>
      ) : (
        <div className="space-y-2">
          <label className="text-sm gr-theme-text-muted">输入密码</label>
          <input type="password" value={userPassword} onChange={e => setUserPassword(e.target.value)} placeholder="输入 PDF 密码" className="w-full px-4 py-2.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover" />
        </div>
      )}

      {error && <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</div>}

      <button onClick={handleAction} disabled={!file || processing || (mode === 'encrypt' && !userPassword)} className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors">
        {processing ? '处理中...' : mode === 'encrypt' ? '加密 PDF' : '解密 PDF'}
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
