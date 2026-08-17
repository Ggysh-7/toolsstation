import { useState, useEffect } from 'react'
import { Tool } from '../types'
import PdfMergeWorkspace from '../tools/pdf/PdfMergeWorkspace'
import PdfSplitWorkspace from '../tools/pdf/PdfSplitWorkspace'
import PdfEncryptWorkspace from '../tools/pdf/PdfEncryptWorkspace'
import PdfToImageWorkspace from '../tools/pdf/PdfToImageWorkspace'
import PdfDecryptWorkspace from '../tools/pdf/PdfDecryptWorkspace'
import PdfCompressWorkspace from '../tools/pdf/PdfCompressWorkspace'
import PdfRotateWorkspace from '../tools/pdf/PdfRotateWorkspace'
import PdfReorderWorkspace from '../tools/pdf/PdfReorderWorkspace'
import WordConvertWorkspace from '../tools/doc/WordConvertWorkspace'
import OcrWorkspace from '../tools/doc/OcrWorkspace'
import PptxGenWorkspace from '../tools/doc/PptxGenWorkspace'
import ImageCompressWorkspace from '../tools/image/ImageCompressWorkspace'
import ImageConvertWorkspace from '../tools/image/ImageConvertWorkspace'
import ImageColorPickerWorkspace from '../tools/image/ImageColorPickerWorkspace'
import ColorPickerWorkspace from '../tools/utils/ColorPickerWorkspace'
import PasswordGenWorkspace from '../tools/utils/PasswordGenWorkspace'
import TypetestWorkspace from '../tools/utils/TypetestWorkspace'
import ImageCropWorkspace from '../tools/image/ImageCropWorkspace'
import ImageWatermarkWorkspace from '../tools/image/ImageWatermarkWorkspace'
import ImageBatchWorkspace from '../tools/image/ImageBatchWorkspace'
import VideoFrameWorkspace from '../tools/video/VideoFrameWorkspace'
import BpmDetectWorkspace from '../tools/utils/BpmDetectWorkspace'
import VideoGifWorkspace from '../tools/video/VideoGifWorkspace'

interface ToolWorkspaceProps {
  tool: Tool
}

const WORKSPACES: Record<string, React.ComponentType<any>> = {
  'pdf-merge':      PdfMergeWorkspace,
  'pdf-split':      PdfSplitWorkspace,
  'pdf-encrypt':    PdfEncryptWorkspace,
  'pdf-to-image':   PdfToImageWorkspace,
  'pdf-decrypt':    PdfDecryptWorkspace,
  'pdf-compress':   PdfCompressWorkspace,
  'pdf-rotate':     PdfRotateWorkspace,
  'pdf-reorder':    PdfReorderWorkspace,
  'doc-convert':    WordConvertWorkspace,
  'doc-ocr':        OcrWorkspace,
  'doc-pptx-gen':   PptxGenWorkspace,
  'img-compress':   ImageCompressWorkspace,
  'img-convert':    ImageConvertWorkspace,
  'img-color-picker': ImageColorPickerWorkspace,
  'color-picker':   ColorPickerWorkspace,
  'password-gen':   PasswordGenWorkspace,
  'typetest':       TypetestWorkspace,
  'img-crop':       ImageCropWorkspace,
  'img-watermark':  ImageWatermarkWorkspace,
  'img-batch':      ImageBatchWorkspace,
  'video-frame':    VideoFrameWorkspace,
  'bpm-detect':     BpmDetectWorkspace,
  'video-gif':      VideoGifWorkspace,
}

export default function ToolWorkspace({ tool }: ToolWorkspaceProps) {
  const Workspace = WORKSPACES[tool.id]
  const [key, setKey] = useState(0)

  useEffect(() => {
    setKey(k => k + 1)
  }, [tool.id])

  const handleReset = () => setKey(k => k + 1)

  return (
    <div className="animate-fade-in h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5 shrink-0">
        <div className="w-8 h-8 rounded-lg gr-theme-brand-bg flex items-center justify-center gr-theme-text-brand">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
        </div>
        <div>
          <h1 className="text-lg font-semibold gr-theme-text">{tool.name}</h1>
          <p className="text-xs gr-theme-text-muted">{tool.description}</p>
        </div>
        <div className="flex-1" />
        <button
          onClick={handleReset}
          className="px-3 py-1.5 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border hover:gr-theme-border-hover rounded-lg transition-all"
        >
          重置
        </button>
      </div>

      {/* Workspace */}
      <div className="flex-1 min-h-0">
        {Workspace ? (
          <Workspace key={key} />
        ) : (
          <div className="flex items-center justify-center h-full gr-theme-text-muted text-sm">
            该工具正在开发中...
          </div>
        )}
      </div>
    </div>
  )
}
