import { useState } from 'react'

export default function ColorPickerWorkspace() {
  const [h, setH] = useState(240)
  const [s, setS] = useState(80)
  const [l, setL] = useState(55)
  const [a, setA] = useState(100)

  const toHex = (h: number, s: number, l: number) => {
    const sn = s / 100
    const ln = l / 100
    const a2 = sn * Math.min(ln, 1 - ln)
    const f = (n: number) => {
      const k = (n + h / 30) % 12
      const color = ln - a2 * Math.max(Math.min(k - 3, 9 - k, 1), -1)
      return Math.round(255 * color).toString(16).padStart(2, '0')
    }
    return `#${f(0)}${f(8)}${f(4)}`
  }

  const hslToRgb = (h: number, s: number, l: number): number[] => {
    const sn = s / 100
    const ln = l / 100
    const a2 = sn * Math.min(ln, 1 - ln)
    const f = (n: number) => {
      const k = (n + h / 30) % 12
      return Math.round(255 * (ln - a2 * Math.max(Math.min(k - 3, 9 - k, 1), -1)))
    }
    return [f(0), f(8), f(4)]
  }
  const hex = toHex(h, s, l)
  const rgba = `rgba(${hslToRgb(h, s, l).join(', ')}, ${a / 100})`
  const hslStr = `hsl(${h}, ${s}%, ${l}%)`
  const hslaStr = `hsla(${h}, ${s}%, ${l}%, ${a / 100})`



  const [copied, setCopied] = useState('')
  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(''), 1500)
  }

  return (
    <div className="flex gap-8 max-w-2xl">
      {/* Hue / Saturation slider */}
      <div className="w-48 shrink-0 flex flex-col gap-4">
        <div
          className="w-40 h-40 rounded-xl cursor-crosshair relative"
          style={{ background: `linear-gradient(to bottom, transparent, #000), linear-gradient(to right, #fff, hsl(${h},100%,50%))` }}
          onClick={e => {
            const rect = e.currentTarget.getBoundingClientRect()
            const x = ((e.clientX - rect.left) / rect.width) * 100
            const y = ((e.clientY - rect.top) / rect.height) * 100
            setS(Math.max(0, Math.min(100, Math.round(x))))
            setL(Math.max(0, Math.min(100, Math.round(100 - y))))
          }}
        >
          <div
            className="absolute w-4 h-4 rounded-full border-2 border-white shadow-lg pointer-events-none"
            style={{ left: `${s}%`, top: `${100 - l}%`, transform: 'translate(-50%, -50%)', backgroundColor: hex }}
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-xs gr-theme-text-dim"><span>色相</span><span className="gr-theme-text">{h}°</span></div>
          <input type="range" min={0} max={360} value={h} onChange={e => setH(Number(e.target.value))} className="w-full accent-brand-500" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs gr-theme-text-dim"><span>饱和度</span><span className="gr-theme-text">{s}%</span></div>
          <input type="range" min={0} max={100} value={s} onChange={e => setS(Number(e.target.value))} className="w-full accent-brand-500" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs gr-theme-text-dim"><span>亮度</span><span className="gr-theme-text">{l}%</span></div>
          <input type="range" min={0} max={100} value={l} onChange={e => setL(Number(e.target.value))} className="w-full accent-brand-500" />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-xs gr-theme-text-dim"><span>透明度</span><span className="gr-theme-text">{a}%</span></div>
          <input type="range" min={0} max={100} value={a} onChange={e => setA(Number(e.target.value))} className="w-full accent-brand-500" />
        </div>
      </div>

      {/* Values */}
      <div className="flex-1 space-y-3">
        <div className="w-full h-32 rounded-xl border gr-theme-border" style={{ backgroundColor: hex }} />
        {[
          { label: 'HEX', value: hex.toUpperCase() },
          { label: 'RGB', value: hslToRgb(h, s, l).join(', ') },
          { label: 'RGBA', value: rgba },
          { label: 'HSL', value: hslStr },
          { label: 'HSLA', value: hslaStr },
        ].map(({ label, value }) => (
          <div key={label} className="flex items-center gap-3 gr-theme-surface rounded-lg px-4 py-3">
            <span className="text-xs gr-theme-text-dim w-16 shrink-0">{label}</span>
            <span className="flex-1 text-sm gr-theme-text font-mono">{value}</span>
            <button
              onClick={() => copy(value, label)}
              className="p-1.5 rounded hover:gr-theme-surface gr-theme-text-dim hover:gr-theme-text transition-colors"
              title="复制"
            >
              {copied === label ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
              )}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
