export interface Tool {
  id: string
  name: string
  description: string
  icon: string
  category: ToolCategory
  /** If true, opens a full workspace panel instead of a quick-action card */
  hasWorkspace?: boolean
}

export type ToolCategory = 'pdf' | 'image' | 'doc' | 'video' | 'utils'

export const CATEGORIES: { id: ToolCategory; name: string; color: string; icon: string }[] = [
  { id: 'pdf',     name: 'PDF 工具',    color: '#ef4444', icon: 'file-text' },
  { id: 'image',   name: '图片工具',    color: '#22c55e', icon: 'image' },
  { id: 'doc',     name: '文档工具',    color: '#3b82f6', icon: 'file' },
  { id: 'video',   name: '视频工具',    color: '#a855f7', icon: 'video' },
  { id: 'utils',   name: '实用工具',    color: '#f59e0b', icon: 'wrench' },
]

export const TOOLS: Tool[] = [
  // PDF
  { id: 'pdf-merge',      name: 'PDF 合并',      description: '将多个 PDF 文件合并为一个',    icon: 'combine',    category: 'pdf',    hasWorkspace: true },
  { id: 'pdf-split',      name: 'PDF 拆分',      description: '按页拆分 PDF 为多个文件',       icon: 'split',      category: 'pdf',    hasWorkspace: true },
  { id: 'pdf-encrypt',    name: 'PDF 加密',      description: '为 PDF 添加密码保护',           icon: 'lock',       category: 'pdf',    hasWorkspace: true },
  { id: 'pdf-decrypt',    name: 'PDF 解密',      description: '移除 PDF 密码保护',             icon: 'unlock',     category: 'pdf',    hasWorkspace: true },
  { id: 'pdf-to-image',   name: 'PDF 转图片',    description: '将 PDF 页面转为 PNG/JPG',       icon: 'scan',       category: 'pdf',    hasWorkspace: true },
  { id: 'pdf-compress',   name: 'PDF 压缩',      description: '减小 PDF 文件大小',             icon: 'compress',   category: 'pdf',    hasWorkspace: true },
  { id: 'pdf-rotate',     name: 'PDF 旋转',      description: '旋转 PDF 页面方向',             icon: 'rotate-cw',  category: 'pdf',    hasWorkspace: true },
  { id: 'pdf-reorder',    name: 'PDF 重排',      description: '重新排列 PDF 页面顺序',         icon: 'merge',      category: 'pdf',    hasWorkspace: true },
  // Image
  { id: 'img-compress',   name: '图片压缩',      description: '压缩图片体积，支持批量',        icon: 'minimize-2', category: 'image',  hasWorkspace: true },
  { id: 'img-convert',    name: '图片格式转换',  description: 'PNG/JPG/WebP/HEIC 互转',      icon: 'arrow-right-left', category: 'image', hasWorkspace: true },
  { id: 'img-color-picker', name: '颜色吸管',    description: '提取图片颜色，支持 RGBA/HEX/HSL', icon: 'droplet',    category: 'image',  hasWorkspace: true },
  { id: 'img-crop',       name: '图片裁剪',      description: '自由裁剪图片尺寸',             icon: 'crop',       category: 'image',  hasWorkspace: true },
  { id: 'img-watermark',  name: '图片水印',      description: '为图片添加文字或图片水印',      icon: 'stamp',      category: 'image',  hasWorkspace: true },
  { id: 'img-batch',      name: '批量处理',      description: '批量缩放、格式转换、重命名',    icon: 'layers',     category: 'image',  hasWorkspace: true },
  // Doc
  { id: 'doc-convert',    name: 'Word 转换',     description: 'Word/Excel/PPT 互转',           icon: 'file-text',  category: 'doc',    hasWorkspace: true },
  { id: 'doc-ocr',        name: 'OCR 文字识别',  description: '图片转文字，支持中文',           icon: 'eye',        category: 'doc',    hasWorkspace: true },
  { id: 'doc-pptx-gen',   name: 'PPT 生成',      description: '用数据生成演示文稿',            icon: 'presentation', category: 'doc', hasWorkspace: true },
  // Video
  { id: 'video-frame',    name: '视频抽帧',      description: '从视频中提取单帧图片',          icon: 'film',       category: 'video',  hasWorkspace: true },
  { id: 'video-gif',      name: '视频转 GIF',    description: '将视频片段转为 GIF 动图',       icon: 'sparkles',   category: 'video',  hasWorkspace: true },
  { id: 'video-convert',  name: '视频格式转换',  description: 'MP4/AVI/MOV/GIF 互转',          icon: 'rotate-ccw', category: 'video',  hasWorkspace: true },
  { id: 'video-audio',    name: '音频提取',      description: '从视频中分离音频轨道',          icon: 'audio-waveform', category: 'video', hasWorkspace: true },
  // Utils
  { id: 'color-picker',   name: '颜色选择器',    description: 'HEX/RGB/HSV 互转，色板预览',     icon: 'palette',    category: 'utils',  hasWorkspace: true },
  { id: 'password-gen',   name: '密码生成',      description: '高强度随机密码，可自定义规则',    icon: 'key',        category: 'utils',  hasWorkspace: true },
  { id: 'typetest',       name: '打字测试',      description: '测试打字速度和准确率',            icon: 'keyboard',   category: 'utils',  hasWorkspace: true },
  { id: 'bpm-detect',     name: 'BPM 检测',      description: '检测音频节奏速度',               icon: 'music',      category: 'utils',  hasWorkspace: true },
]






