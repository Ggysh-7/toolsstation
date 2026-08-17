import { useState, useRef, useCallback } from 'react'

interface BpmResult {
  bpm: number
  confidence: string
  beatTimes: number[]
  duration: number
}

function detectBpm(buffer: AudioBuffer): BpmResult {
  const data = buffer.getChannelData(0)
  const sampleRate = buffer.sampleRate
  const frameSize = Math.floor(sampleRate * 0.02) // 20ms windows
  const hopSize = Math.floor(frameSize / 2)
  const numFrames = Math.floor((data.length - frameSize) / hopSize)

  // Compute short-time energy
  const energy: number[] = []
  for (let i = 0; i < numFrames; i++) {
    let sum = 0
    for (let j = 0; j < frameSize; j++) {
      const val = data[i * hopSize + j]
      sum += val * val
    }
    energy.push(Math.sqrt(sum / frameSize))
  }

  // Onset detection: compute spectral flux (difference between consecutive energy frames)
  const onset: number[] = []
  for (let i = 0; i < energy.length; i++) {
    const prev = i > 0 ? energy[i - 1] : energy[0]
    const diff = Math.max(0, energy[i] - prev)
    onset.push(diff)
  }

  // Compute autocorrelation of onset envelope to find beat period
  const maxLag = Math.floor(onset.length * 0.9)
  const minLag = Math.floor(onset.length * 0.1)
  let bestLag = maxLag
  let bestCorr = -Infinity

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0
    let count = 0
    for (let i = lag; i < onset.length; i++) {
      corr += onset[i] * onset[i - lag]
      count++
    }
    if (count > 0 && corr / count > bestCorr) {
      bestCorr = corr / count
      bestLag = lag
    }
  }

  // Convert lag to BPM
  const beatInterval = bestLag * (hopSize / sampleRate) // seconds per beat
  const bpm = Math.round(60 / beatInterval)
  const clampedBpm = Math.max(40, Math.min(240, bpm))

  // Collect beat times
  const beatTimes: number[] = []
  const beatIntervalSec = 60 / clampedBpm
  for (let t = 0; t < buffer.duration; t += beatIntervalSec) {
    beatTimes.push(parseFloat(t.toFixed(3)))
  }

  // Estimate confidence based on onset envelope regularity
  const meanOnset = onset.reduce((a, b) => a + b, 0) / onset.length
  const variance = onset.reduce((sum, v) => sum + (v - meanOnset) ** 2, 0) / onset.length
  const cv = Math.sqrt(variance) / (meanOnset || 1)
  let confidence: string
  if (cv < 0.5) confidence = '高'
  else if (cv < 1.0) confidence = '中'
  else confidence = '低'

  return { bpm: clampedBpm, confidence, beatTimes, duration: buffer.duration }
}

export default function BpmDetectWorkspace() {
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState<BpmResult | null>(null)
  const [processing, setProcessing] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const audioRef = useRef<HTMLAudioElement>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animFrameRef = useRef<number>(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    setAudioUrl(url)
    setFileName(file.name)
    setResult(null)
    setCurrentTime(0)
    setIsPlaying(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer?.files?.[0]
    if (file && file.type.startsWith('audio/')) {
      const url = URL.createObjectURL(file)
      setAudioUrl(url)
      setFileName(file.name)
      setResult(null)
      setCurrentTime(0)
      setIsPlaying(false)
    }
  }, [])

  const handleDetect = useCallback(async () => {
    if (!audioUrl) return
    setProcessing(true)
    setResult(null)
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)()
      const resp = await fetch(audioUrl)
      const arrayBuffer = await resp.arrayBuffer()
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
      const bpmResult = detectBpm(audioBuffer)
      setResult(bpmResult)
    } catch (err) {
      console.error(err)
    } finally {
      setProcessing(false)
    }
  }, [audioUrl])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
      cancelAnimationFrame(animFrameRef.current)
      setIsPlaying(false)
    } else {
      audio.play()
      setIsPlaying(true)
      const tick = () => {
        if (audio.paused) { setIsPlaying(false); return }
        setCurrentTime(audio.currentTime)
        animFrameRef.current = requestAnimationFrame(tick)
      }
      tick()
      audio.addEventListener('ended', () => { setIsPlaying(false); setCurrentTime(0) })
    }
  }, [isPlaying])

  const handleReset = useCallback(() => {
    if (audioUrl) URL.revokeObjectURL(audioUrl)
    const audio = audioRef.current
    if (audio) { audio.pause(); audio.currentTime = 0 }
    cancelAnimationFrame(animFrameRef.current)
    setAudioUrl(null)
    setFileName('')
    setResult(null)
    setCurrentTime(0)
    setIsPlaying(false)
    setPlaybackRate(1)
  }, [audioUrl])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${String(sec).padStart(2, '0')}`
  }

  return (
    <div className="flex flex-col gap-4 max-w-xl">
      {/* Upload area */}
      {!audioUrl ? (
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.stopPropagation() }}
          onDrop={handleDrop}
          className="border-2 border-dashed gr-theme-border rounded-xl p-10 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all"
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mx-auto mb-3 gr-theme-text-dim">
            <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
          </svg>
          <div className="text-sm gr-theme-text-muted">点击或拖拽音频文件到此区域</div>
          <div className="text-xs gr-theme-text-dim mt-1">支持 MP3、WAV、OGG、FLAC</div>
          <input ref={inputRef} type="file" accept="audio/*" className="hidden" onChange={handleFile} />
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden border gr-theme-border gr-theme-surface">
          <div className="px-5 py-4 flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full gr-theme-brand/20 hover:gr-theme-brand-hover/30 flex items-center justify-center gr-theme-text-brand transition-colors shrink-0"
            >
              {isPlaying ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
              )}
            </button>
            <div className="flex-1 min-w-0">
              <div className="text-sm gr-theme-text truncate">{fileName}</div>
              <div className="text-xs gr-theme-text-dim font-mono">{formatTime(currentTime)} / {result ? formatTime(result.duration) : '...'}</div>
            </div>
            <select
              value={playbackRate}
              onChange={e => { setPlaybackRate(Number(e.target.value)); if (audioRef.current) audioRef.current.playbackRate = Number(e.target.value) }}
              className="text-xs gr-theme-surface border gr-theme-border rounded-lg px-2 py-1.5 gr-theme-text-muted focus:outline-none"
            >
              <option value={0.5}>0.5×</option>
              <option value={0.75}>0.75×</option>
              <option value={1}>1×</option>
              <option value={1.25}>1.25×</option>
              <option value={1.5}>1.5×</option>
              <option value={2}>2×</option>
            </select>
            <button
              onClick={handleReset}
              className="px-2 py-1 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border rounded-lg transition-colors shrink-0"
            >
              换文件
            </button>
          </div>
          <audio
            ref={audioRef}
            src={audioUrl}
            onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
            onEnded={() => { setIsPlaying(false); setCurrentTime(0) }}
          />
        </div>
      )}

      {/* Detect button */}
      {audioUrl && (
        <button
          onClick={handleDetect}
          disabled={processing}
          className="w-full py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors"
        >
          {processing ? '检测中...' : '检测 BPM'}
        </button>
      )}

      {/* Result */}
      {result && (
        <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-5">
          <div className="flex items-center gap-6">
            <div className="text-center shrink-0">
              <div className="text-5xl font-bold text-green-400 leading-none">{result.bpm}</div>
              <div className="text-xs text-green-400/60 mt-1">BPM</div>
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="gr-theme-text-dim">置信度</span>
                <span className={`font-medium ${
                  result.confidence === '高' ? 'text-green-400' : result.confidence === '中' ? 'text-yellow-400' : 'text-orange-400'
                }`}>
                  {result.confidence}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="gr-theme-text-dim">时长</span>
                <span className="gr-theme-text-muted font-mono">{formatTime(result.duration)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="gr-theme-text-dim">节拍间隔</span>
                <span className="gr-theme-text-muted font-mono">{(60 / result.bpm).toFixed(3)}s</span>
              </div>
            </div>
          </div>

          {/* Beat visual indicator */}
          <div className="mt-4 pt-4 border-t gr-theme-border">
            <div className="text-xs gr-theme-text-dim mb-2">节拍预览（点击播放可跟随节奏）</div>
            <div className="flex gap-1 flex-wrap">
              {result.beatTimes.slice(0, 20).map((t, i) => (
                <button
                  key={i}
                  onClick={() => {
                    const audio = audioRef.current
                    if (audio) {
                      audio.currentTime = t
                      if (!isPlaying) togglePlay()
                    }
                  }}
                  className={`px-2 py-1 text-[10px] rounded font-mono transition-colors ${
                    Math.abs(currentTime - t) < 0.15
                      ? 'bg-green-500/30 text-green-300'
                      : 'gr-theme-surface gr-theme-text-dim hover:gr-theme-surface hover:gr-theme-text-muted'
                  }`}
                >
                  {formatTime(t)}
                </button>
              ))}
              {result.beatTimes.length > 20 && (
                <span className="text-xs gr-theme-text-dim self-center">+{result.beatTimes.length - 20}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
