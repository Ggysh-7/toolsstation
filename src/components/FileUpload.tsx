import React from 'react'

interface FileUploadProps {
  accept?: string
  multiple?: boolean
  onChange: (file: File | File[] | null) => void
  label?: string
  buttonText?: string
}

export default function FileUpload({
  accept,
  multiple,
  onChange,
  label = '选择文件',
  buttonText = '选择文件',
}: FileUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (multiple) {
      onChange(files ? Array.from(files) : [])
    } else {
      onChange(files?.[0] || null)
    }
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg gr-theme-brand hover:gr-theme-brand-hover text-white text-sm font-medium transition-colors cursor-pointer"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        {buttonText}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={handleChange}
        className="hidden"
      />
      {label && <span className="text-sm gr-theme-text-muted">{label}</span>}
    </div>
  )
}
