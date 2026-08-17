import { useState, useRef, useCallback } from "react";

interface FrameResult {
  id: string;
  url: string;
  time: string;
  format: string;
  width: number;
  height: number;
}

function genId() {
  return Math.random().toString(36).slice(2, 10);
}

export default function VideoFrameWorkspace() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [format, setFormat] = useState<"png" | "jpeg">("png");
  const [jpegQuality, setJpegQuality] = useState(92);
  const [frames, setFrames] = useState<FrameResult[]>([]);
  const [processing, setProcessing] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setFileName(file.name);
    setFrames([]);
    setCurrentTime(0);
    setDuration(0);
    setLightboxUrl(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("video/")) {
      const url = URL.createObjectURL(file);
      setVideoUrl(url);
      setFileName(file.name);
      setFrames([]);
      setCurrentTime(0);
      setDuration(0);
      setLightboxUrl(null);
    }
  }, []);

  const extractFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;
    setProcessing(true);
    const time = video.currentTime;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setProcessing(false);
      return;
    }
    ctx.drawImage(video, 0, 0);
    const mimeType = format === "png" ? "image/png" : "image/jpeg";
    const quality = format === "jpeg" ? jpegQuality / 100 : undefined;
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setProcessing(false);
          return;
        }
        const url = URL.createObjectURL(blob);
        const h = Math.floor(time / 3600);
        const m = Math.floor((time % 3600) / 60);
        const s = Math.floor(time % 60);
        const timeStr = `${h > 0 ? h + ":" : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
        setFrames((prev) => [
          ...prev,
          {
            id: genId(),
            url,
            time: timeStr,
            format: format.toUpperCase(),
            width: video.videoWidth,
            height: video.videoHeight,
          },
        ]);
        setProcessing(false);
      },
      mimeType,
      quality,
    );
  }, [format, jpegQuality]);

  const removeFrame = useCallback((id: string) => {
    setFrames((prev) => {
      const f = prev.find((x) => x.id === id);
      if (f) URL.revokeObjectURL(f.url);
      return prev.filter((x) => x.id !== id);
    });
  }, []);

  const handleDownload = useCallback(
    (frame: FrameResult) => {
      const ext = frame.format === "PNG" ? "png" : "jpg";
      const a = document.createElement("a");
      a.href = frame.url;
      a.download = `${fileName.replace(/\.[^.]+$/, "")}_帧_${frame.time}.${ext}`;
      a.click();
    },
    [fileName],
  );

  const handleDownloadAll = useCallback(() => {
    frames.forEach((f) => handleDownload(f));
  }, [frames, handleDownload]);

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = Math.floor(s % 60);
    return `${h > 0 ? h + ":" : ""}${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  };

  return (
    <div className="flex gap-4 h-full min-h-0">
      {/* Left: video + controls */}
      <div className="flex-1 flex flex-col min-w-0 gap-3">
        {!videoUrl ? (
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={handleDrop}
            className="border-2 border-dashed gr-theme-border rounded-xl p-8 text-center cursor-pointer hover:gr-theme-brand/40 hover:gr-theme-brand-hover/5 transition-all flex-1 flex flex-col items-center justify-center min-h-0"
          >
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              className="mb-3 gr-theme-text-dim"
            >
              <polygon points="23 7 16 12 23 17 23 7" />
              <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
            </svg>
            <div className="text-sm gr-theme-text-muted">
              点击或拖拽视频文件到此区域
            </div>
            <div className="text-xs gr-theme-text-dim mt-1">
              支持 MP4、MOV、AVI、WebM
            </div>
            <input
              ref={inputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={handleFile}
            />
          </div>
        ) : (
          <div className="rounded-xl overflow-hidden bg-black/40 border gr-theme-border flex flex-col flex-shrink-0">
            <video
              ref={videoRef}
              src={videoUrl}
              className="w-full block"
              onTimeUpdate={() =>
                setCurrentTime(videoRef.current?.currentTime || 0)
              }
              onLoadedMetadata={() =>
                setDuration(videoRef.current?.duration || 0)
              }
              onEnded={(e) => {
                e.currentTarget.currentTime = 0;
                setCurrentTime(0);
              }}
            />
            <div className="px-4 py-3 flex items-center gap-3 gr-theme-bg/60">
              <button
                onClick={() => {
                  const v = videoRef.current;
                  if (v) v.paused ? v.play() : v.pause();
                }}
                className="w-8 h-8 rounded-full gr-theme-surface hover:gr-theme-hover flex items-center justify-center transition-colors shrink-0"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </button>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={currentTime}
                onChange={(e) => {
                  const v = videoRef.current;
                  if (v) v.currentTime = parseFloat(e.target.value);
                }}
                className="flex-1 accent-brand-500"
              />
              <span className="text-xs gr-theme-text-muted w-28 text-right font-mono shrink-0">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
              <button
                onClick={() => {
                  URL.revokeObjectURL(videoUrl);
                  frames.forEach((f) => URL.revokeObjectURL(f.url));
                  setVideoUrl(null);
                  setFileName("");
                  setFrames([]);
                  setCurrentTime(0);
                  setDuration(0);
                  setLightboxUrl(null);
                }}
                className="px-2 py-1 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border rounded-lg transition-colors shrink-0"
              >
                换视频
              </button>
            </div>
          </div>
        )}

        {videoUrl && (
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs gr-theme-text-dim shrink-0">格式</span>
              {(["png", "jpeg"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${format === f ? "gr-theme-brand-hover gr-theme-brand/20 gr-theme-text-brand" : "gr-theme-border gr-theme-text-muted hover:gr-theme-text"}`}
                >
                  {f.toUpperCase()}
                </button>
              ))}
            </div>
            {format === "jpeg" && (
              <div className="flex items-center gap-2">
                <span className="text-xs gr-theme-text-dim shrink-0">质量</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={jpegQuality}
                  onChange={(e) => setJpegQuality(parseInt(e.target.value))}
                  className="w-24 accent-brand-500"
                />
                <span className="text-xs gr-theme-text-muted w-8 shrink-0">
                  {jpegQuality}%
                </span>
              </div>
            )}
            <div className="flex-1" />
            <button
              onClick={extractFrame}
              disabled={processing || !videoUrl}
              className="px-5 py-2 rounded-lg gr-theme-brand hover:gr-theme-brand-hover disabled:gr-theme-selected disabled:gr-theme-text-dim gr-theme-text text-sm font-medium transition-colors shrink-0"
            >
              {processing ? "提取中..." : "提取当前帧"}
            </button>
          </div>
        )}
      </div>

      {/* Right: results panel */}
      <div className="w-72 shrink-0 flex flex-col min-h-0 gap-2">
        <div className="text-xs gr-theme-text-dim uppercase tracking-widest font-semibold flex items-center gap-2 shrink-0">
          提取结果
          {frames.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full gr-theme-brand/20 gr-theme-text-brand text-[10px]">
              {frames.length}
            </span>
          )}
          <div className="flex-1" />
          {frames.length > 1 && (
            <button
              onClick={handleDownloadAll}
              className="px-2 py-1 text-xs gr-theme-text-muted hover:gr-theme-text border gr-theme-border rounded transition-colors"
            >
              全部下载
            </button>
          )}
        </div>

        {frames.length === 0 ? (
          <div className="flex-1 rounded-xl border gr-theme-border gr-theme-surface flex flex-col items-center justify-center gr-theme-text-dim gap-2 min-h-32">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-5-5L5 21" />
            </svg>
            <div className="text-xs text-center px-4">
              点击「提取当前帧」
              <br />
              结果将显示在这里
            </div>
          </div>
        ) : (
          <div
            className="flex-1 min-h-0 overflow-y-auto px-1 flex flex-col gap-3"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(255,255,255,0.15) transparent",
            }}
          >
            {frames.map((f) => (
              <div
                key={f.id}
                className="rounded-xl  border gr-theme-border gr-theme-surface group relative"
              >
                {/* Delete button */}
                <button
                  onClick={() => removeFrame(f.id)}
                  className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-black/60 hover:bg-red-500/80 flex items-center justify-center gr-theme-text transition-colors"
                >
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
                {/* Thumbnail */}
                <div
                  className="cursor-zoom-in overflow-hidden"
                  onClick={() => setLightboxUrl(f.url)}
                >
                  <img
                    src={f.url}
                    alt="frame"
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Info bar */}
                <div className="px-3 py-2 flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs gr-theme-text font-mono truncate">
                      {f.time}
                    </div>
                    <div className="text-[10px] gr-theme-text-dim">
                      {f.width}×{f.height} · {f.format}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownload(f)}
                    className="p-1.5 rounded-lg gr-theme-surface hover:gr-theme-brand-hover/20 gr-theme-text-muted hover:gr-theme-text-brand transition-colors shrink-0"
                  >
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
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
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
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
  );
}
