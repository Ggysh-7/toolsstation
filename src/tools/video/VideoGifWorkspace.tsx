import { useState, useRef, useCallback } from 'react'
import GIF from 'gif.js'

interface GifResult {
  id: string
  url: string
  size: number
  width: number
  height: number
  fps: number
  duration: number
}

function genId() {
  return Math.random().toString(36).slice(2, 10)
}

export default function VideoGifWorkspace() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [startTime, setStartTime] = useState(0)
  const [endTime, setEndTime] = useState(2)
  const [fps, setFps] = useState(10)
  const [quality, setQuality] = useState(10)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [results, setResults] = useState<GifResult[]>([])
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setVideoUrl(url)
    setFileName(file.name)
    setResults([])
    setCurrentTime(0)
    setDuration(0)
    setLightboxUrl(null)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer?.files?.[0]
    if (file && file.type.startsWith('video/')) {
      const url = URL.createObjectURL(file)
      setVideoUrl(url)
      setFileName(file.name)
      setResults([])
      setCurrentTime(0)
      setDuration(0)
      setLightboxUrl(null)
    }
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!videoUrl || endTime <= startTime) return
    setProcessing(true)
    setProgress(0)

    try {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas) return

      await new Promise<void>((resolve) => {
        if (video.readyState >= 2) { resolve() }
        else { video.addEventListener('loadedmetadata', () => resolve(), { once: true }) }
      })

      const videoW = video.videoWidth
      const videoH = video.videoHeight
      canvas.width = videoW
      canvas.height = videoH
      const ctx = canvas.getContext('2d')
      if (!ctx) { setProcessing(false); return }

      const gif = new GIF({
        workers: 2,
        quality: quality,
        width: videoW,
        height: videoH,
        workerScript: '/gif.worker.js',
        repeat: 0,
      })

      const dur = endTime - startTime
      const frameCount = Math.max(1, Math.floor(dur * fps))

      video.currentTime = startTime
      await new Promise<void>((resolve) => {
        const onSeeked = () => { video.removeEventListener('seeked', onSeeked); resolve() }
        video.addEventListener('seeked', onSeeked)
      })

      for (let i = 0; i < frameCount; i++) {
        ctx.drawImage(video, 0, 0, videoW, videoH)
        gif.addFrame(ctx, { copy: true })
        if (i < frameCount - 1) {
          video.currentTime = startTime + (i + 1) * (dur / frameCount)
          await new Promise<void>((resolve) => {
            const onSeeked = () => { video.removeEventListener('seeked', onSeeked); resolve() }
            video.addEventListener('seeked', onSeeked)
          })
        }
        setProgress(Math.round(((i + 1) / frameCount) * 50))
      }

      gif.on('progress', (p: number) => {
        setProgress(Math.round(50 + p * 49))
      })

      gif.on('finished', (blob: Blob) => {
        const url = URL.createObjectURL(blob)
        setResults((prev) => [...prev, {
          id: genId(),
          url,
          size: blob.size,
          width: videoW,
          height: videoH,
          fps,
          duration: dur,
        }])
        setProcessing(false)
        setProgress(0)
      })

      gif.render()
    } catch (err) {
      console.error(err)
      setProcessing(false)
    }
  }, [videoUrl, startTime, endTime, fps, quality])

  const removeResult = useCallback((id: string) => {
    setResults((prev) => {
      const f = prev.find((x) => x.id === id)
      if (f) URL.revokeObjectURL(f.url)
      return prev.filter((x) => x.id !== id)
    })
  }, [])

  const handleDownload = useCallback((r: GifResult) => {
    const a = document.createElement('a')
    a.href = r.url
    a.download = `${fileName.replace(/\.[^.]+$/, '')}_${r.id}.gif`
    a.click()
  }, [fileName])

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  const formatSize = (bytes: number) => bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`

  const handleReset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl)
    results.forEach((r) => URL.revokeObjectURL(r.url))
    setVideoUrl(null)
    setFileName('')
    setResults([])
    setCurrentTime(0)
    setDuration(0)
    setLightboxUrl(null)
  }

  return (
    <div className="flex gap-4 h-full min-h-0">
      {/* Left: video + controls */}
      <div className="flex-1 flex flex-col min-w-0 gap-3">
        {!videoUrl ? (
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
            onDrop={handleDrop}
            className="border-2 border-dashed gr-theme-border rounded-xl p-8 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all flex-1 flex flex-col items-center justify-center min-h-0"
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-3 gr-theme-text-dim">
              <polygon points="23 7 16 12 23 17 23 7" /><rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
            <div className="text-sm gr-theme-text-muted">点击或拖拽视频文件</div>
            <div className="text-xs gr-theme-text-dim mt-1">支持 MP4、MOV、AVI、WebM</div>
            <input ref={inputRef} type="file" accept="video/*" className="hidden" onChange={handleFile} />
          </div>
        ) : (
          <div className="rounded-xl overflow-hidden bg-black/40 border gr-theme-border flex flex-col flex-shrink-0">
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full block"
              onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime || 0)}
              onLoadedMetadata={() => {
                const d = videoRef.current?.duration || 0
                setDuration(d)
                setEndTime(Math.min(d, 5))
              }}
              onEnded={(e) => {
                e.currentTarget.currentTime = 0
                setCurrentTime(0)
              }}
            />
            <div className="px-4 py-3 flex items-center gap-3 gr-theme-bg/60">
              <button
                onClick={() => { const v = videoRef.current; if (v) v.paused ? v.play() : v.pause() }}
                className="w-8 h-8 rounded-full gr-theme-surface hover:gr-theme-hover flex items-center justify-center transition-colors shrink-0"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
              </button>
              <input
                type="range" min={0} max={duration || 1} step={0.1} value={currentTime}
                onChange={(e) => { const v = videoRef.current; if (v) v.currentTime = parseFloat(e.target.value) }}
                className="flex-1 accent-brand-500"
              />
              <span className="text-xs gr-theme-text-muted w-28 text-right font-mono shrink-0">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              <button
                onClick={handleReset}
                className="px-2 py-1 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border rounded-lg transition-colors shrink-0"
              >
                换视频
              </button>
            </div>
          </div>
        )}

        {videoUrl && (
          <div className="rounded-xl border gr-theme-border gr-theme-surface p-4 flex flex-wrap gap-4 items-end flex-shrink-0">
            <div>
              <div className="text-xs gr-theme-text-dim mb-1">起始时间</div>
              <input type="number" min={0} max={duration} step={0.1} value={startTime}
                onChange={e => setStartTime(Math.min(parseFloat(e.target.value), endTime - 0.1))}
                className="w-20 px-2 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm font-mono" />
            </div>
            <div>
              <div className="text-xs gr-theme-text-dim mb-1">结束时间</div>
              <input type="number" min={0} max={duration} step={0.1} value={endTime}
                onChange={e => setEndTime(Math.max(parseFloat(e.target.value), startTime + 0.1))}
                className="w-20 px-2 py-1.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm font-mono" />
            </div>
            <div>
              <div className="text-xs gr-theme-text-dim mb-1">帧率: {fps} fps</div>
              <input type="range" min={5} max={30} value={fps} onChange={e => setFps(parseInt(e.target.value))} className="w-24 accent-brand-500" />
            </div>
            <div>
              <div className="text-xs gr-theme-text-dim mb-1">质量: {quality}</div>
              <input type="range" min={1} max={30} value={quality} onChange={e => setQuality(parseInt(e.target.value))} className="w-24 accent-brand-500" />
            </div>
            <div className="flex-1" />
            <button
              onClick={handleGenerate}
              disabled={processing || !videoUrl || endTime <= startTime}
              className="px-5 py-2 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors shrink-0"
            >
              {processing ? `生成中 ${progress}%` : '生成 GIF'}
            </button>
          </div>
        )}
      </div>

      {/* Right: results panel */}
      <div className="w-72 shrink-0 flex flex-col min-h-0 gap-2">
        <div className="text-xs gr-theme-text-dim uppercase tracking-widest font-semibold flex items-center gap-2 shrink-0">
          生成结果
          {results.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full gr-theme-brand/20 gr-theme-text-brand text-[10px]">{results.length}</span>
          )}
          <div className="flex-1" />
          {results.length > 1 && (
            <button
              onClick={() => results.forEach(r => handleDownload(r))}
              className="px-2 py-1 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border rounded transition-colors"
            >
              全部下载
            </button>
          )}
        </div>

        {results.length === 0 ? (
          <div className="flex-1 rounded-xl border gr-theme-border gr-theme-surface flex flex-col items-center justify-center gr-theme-text-dim gap-2 min-h-32">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-5-5L5 21" />
            </svg>
            <div className="text-xs text-center px-4">点击「生成 GIF」<br />结果将显示在这里</div>
          </div>
        ) : (
          <div
            className="flex-1 min-h-0 overflow-y-auto px-1 flex flex-col gap-3"
            style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.15) transparent' }}
          >
            {results.map((r) => (
              <div key={r.id} className="rounded-xl border gr-theme-border gr-theme-surface group relative">
                <button
                  onClick={() => removeResult(r.id)}
                  className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-black/60 hover:bg-red-500/80 flex items-center justify-center gr-theme-text transition-colors"
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
                <div
                  className="cursor-zoom-in overflow-hidden"
                  onClick={() => setLightboxUrl(r.url)}
                >
                  <img src={r.url} alt="gif" className="w-full block" />
                </div>
                <div className="px-3 py-2 flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs gr-theme-text font-mono truncate">{r.width}×{r.height}</div>
                    <div className="text-[10px] gr-theme-text-dim">
                      {r.fps}fps · {formatTime(r.duration)} · {formatSize(r.size)}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownload(r)}
                    className="p-1.5 rounded-lg gr-theme-surface hover:gr-theme-brand-hover/20 gr-theme-text-muted hover:gr-theme-text-brand transition-colors shrink-0"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-8"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 w-8 h-8 rounded-full gr-theme-surface hover:gr-theme-hover flex items-center justify-center gr-theme-text transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
          <img
            src={lightboxUrl}
            alt="preview"
            className="max-w-full max-h-full rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
    </div>
  )
}
