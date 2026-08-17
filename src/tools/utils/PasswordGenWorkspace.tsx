import { useState, useCallback } from 'react'

export default function PasswordGenWorkspace() {
  const [length, setLength] = useState(16)
  const [upper, setUpper] = useState(true)
  const [lower, setLower] = useState(true)
  const [numbers, setNumbers] = useState(true)
  const [symbols, setSymbols] = useState(true)
  const [exclude, setExclude] = useState('')
  const [passwords, setPasswords] = useState<string[]>([])
  const [count, setCount] = useState(5)
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null)

  const generate = useCallback(() => {
    let chars = ''
    if (upper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    if (lower) chars += 'abcdefghijklmnopqrstuvwxyz'
    if (numbers) chars += '0123456789'
    if (symbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?'
    if (!chars) return

    const excludeChars = exclude.split('')
    chars = chars.split('').filter(c => !excludeChars.includes(c)).join('')
    if (!chars) return

    const result: string[] = []
    for (let i = 0; i < count; i++) {
      let pw = ''
      for (let j = 0; j < length; j++) {
        pw += chars[Math.floor(Math.random() * chars.length)]
      }
      result.push(pw)
    }
    setPasswords(result)
  }, [length, upper, lower, numbers, symbols, exclude, count])

  const copyPw = (pw: string, idx: number) => {
    navigator.clipboard.writeText(pw)
    setCopiedIdx(idx)
    setTimeout(() => setCopiedIdx(null), 1500)
  }

  const strength = passwords[0]
    ? (length >= 16 ? '强' : length >= 12 ? '较强' : length >= 8 ? '一般' : '弱')
    : ''

  return (
    <div className="flex flex-col gap-5 max-w-lg">
      {/* Passwords display */}
      {passwords.length > 0 && (
        <div className="gr-theme-surface rounded-xl p-4 space-y-2">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs gr-theme-text-dim">生成结果</span>
            <span className={`text-xs font-medium ${strength === '强' ? 'text-green-400' : strength === '一般' ? 'text-yellow-400' : 'text-red-400'}`}>
              强度: {strength}
            </span>
          </div>
          {passwords.map((pw, i) => (
            <div key={i} className="flex items-center gap-3 bg-black/20 rounded-lg px-4 py-2.5">
              <span className="text-xs gr-theme-text-dim w-4">{i + 1}.</span>
              <span className="flex-1 text-sm gr-theme-text font-mono tracking-wider">{pw}</span>
              <button onClick={() => copyPw(pw, i)} className="gr-theme-text-dim hover:gr-theme-text transition-colors">
                {copiedIdx === i
                  ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
                  : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Controls */}
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm"><span className="gr-theme-text-muted">密码长度</span><span className="gr-theme-text-brand font-mono">{length}</span></div>
          <input type="range" min={4} max={64} value={length} onChange={e => setLength(Number(e.target.value))} className="w-full accent-brand-500" />
          <div className="flex justify-between text-xs gr-theme-text-dim"><span>4</span><span>64</span></div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm"><span className="gr-theme-text-muted">生成数量</span><span className="gr-theme-text-brand font-mono">{count}</span></div>
          <input type="range" min={1} max={20} value={count} onChange={e => setCount(Number(e.target.value))} className="w-full accent-brand-500" />
        </div>

        <div className="flex flex-wrap gap-3">
          {[
            { label: '大写字母', checked: upper, set: setUpper },
            { label: '小写字母', checked: lower, set: setLower },
            { label: '数字', checked: numbers, set: setNumbers },
            { label: '特殊符号', checked: symbols, set: setSymbols },
          ].map(({ label, checked, set }) => (
            <label key={label} className="flex items-center gap-2 text-sm gr-theme-text-muted cursor-pointer">
              <input type="checkbox" checked={checked} onChange={e => set(e.target.checked)} className="accent-brand-500" />
              {label}
            </label>
          ))}
        </div>

        <div className="space-y-2">
          <label className="text-sm gr-theme-text-muted">排除字符（可选）</label>
          <input
            type="text"
            value={exclude}
            onChange={e => setExclude(e.target.value)}
            placeholder="例如: 0OoIl1"
            className="w-full px-4 py-2.5 rounded-lg gr-theme-surface border gr-theme-border gr-theme-text text-sm placeholder:gr-theme-text-dim focus:outline-none focus:gr-theme-brand-hover font-mono"
          />
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={generate} className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover gr-theme-text text-sm font-medium transition-colors">
          生成密码
        </button>
        <button  className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors">
          重置
        </button>
      </div>
    </div>
  )
}
