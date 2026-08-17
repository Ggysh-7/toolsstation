import { useState, useCallback, useEffect } from 'react'

const SAMPLE_TEXTS = [
  '编程是一种思维方式，它教会我们如何把复杂的问题分解成简单的步骤。每一行代码都是逻辑的结晶，每一个算法都是智慧的体现。在数字世界里，程序员用键盘创造未来，用逻辑构建秩序。',
  '工具站是一款本地效率工具箱，集成了 PDF 处理、图片编辑、文档转换等多种实用工具。所有功能均在本地运行，文件不会上传到任何服务器，保护您的隐私安全。',
  '好的代码像好的散文，简洁、清晰、有力。优秀的开发者不仅写代码，更是在解决问题，在创造价值。每一次调试都是一次学习，每一次重构都是一次成长。',
]

export default function TypetestWorkspace() {
  const [textIndex, setTextIndex] = useState(0)
  const [input, setInput] = useState('')
  const [startTime, setStartTime] = useState<number | null>(null)
  const [wpm, setWpm] = useState(0)
  const [accuracy, setAccuracy] = useState(100)
  const [finished, setFinished] = useState(false)
  const [timeLeft, setTimeLeft] = useState(60)
  const [isRunning, setIsRunning] = useState(false)

  const text = SAMPLE_TEXTS[textIndex]

  const startTest = useCallback(() => {
    setInput('')
    setStartTime(Date.now())
    setWpm(0)
    setAccuracy(100)
    setFinished(false)
    setIsRunning(true)
    setTimeLeft(60)
  }, [])

  useEffect(() => {
    if (!isRunning || !startTime) return
    const interval = setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000 / 60 // minutes
      const chars = input.length
      const rawWpm = Math.round(chars / 5 / elapsed) || 0
      setWpm(rawWpm)

      let correct = 0
      for (let i = 0; i < input.length; i++) {
        if (input[i] === text[i]) correct++
      }
      setAccuracy(input.length > 0 ? Math.round((correct / input.length) * 100) : 100)
    }, 200)
    return () => clearInterval(interval)
  }, [isRunning, startTime, input, text])

  // Countdown
  useEffect(() => {
    if (!isRunning || timeLeft <= 0) {
      if (timeLeft <= 0) setIsRunning(false)
      return
    }
    const t = setTimeout(() => setTimeLeft(prev => prev - 1), 1000)
    return () => clearTimeout(t)
  }, [isRunning, timeLeft])

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value
    setInput(val)
    if (val.length >= text.length) {
      setFinished(true)
      setIsRunning(false)
    }
  }

  const handleChangeText = () => {
    setTextIndex(prev => (prev + 1) % SAMPLE_TEXTS.length)
    startTest()
  }

  return (
    <div className="flex flex-col gap-5 max-w-2xl">
      {/* Stats */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: '速度', value: `${wpm} WPM`, color: 'gr-theme-text-brand' },
          { label: '准确率', value: `${accuracy}%`, color: accuracy >= 90 ? 'text-green-400' : accuracy >= 70 ? 'text-yellow-400' : 'text-red-400' },
          { label: '时间', value: `${timeLeft}s`, color: timeLeft <= 10 ? 'text-red-400' : 'gr-theme-text' },
          { label: '字符', value: `${input.length}/${text.length}`, color: 'gr-theme-text-muted' },
        ].map(({ label, value, color }) => (
          <div key={label} className="gr-theme-surface rounded-xl p-3 text-center">
            <div className="text-xs gr-theme-text-dim mb-1">{label}</div>
            <div className={`text-xl font-bold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Text display */}
      <div className="gr-theme-surface rounded-xl p-5 relative">
        <div className="text-sm leading-relaxed gr-theme-text-dim select-none">
          {text.split('').map((char, i) => {
            let color = 'gr-theme-text-dim'
            if (i < input.length) {
              color = input[i] === char ? 'text-green-400' : 'text-red-400'
            }
            if (i === input.length) color = 'gr-theme-text-brand gr-theme-brand/20'
            return <span key={i} className={color}>{char}</span>
          })}
        </div>
      </div>

      {/* Input */}
      <textarea
        value={input}
        onChange={handleInput}
        disabled={!isRunning && !finished}
        placeholder={finished ? '测试完成！点击"重新开始"' : isRunning ? '开始打字...' : '点击"开始测试"'}
        className="w-full h-32 rounded-xl gr-theme-surface border gr-theme-border gr-theme-text text-sm p-4 resize-none focus:outline-none focus:gr-theme-brand-hover disabled:opacity-50 placeholder:gr-theme-text-dim"
      />

      {/* Buttons */}
      <div className="flex gap-3">
        <button
          onClick={startTest}
          className="flex-1 py-2.5 rounded-lg gr-theme-brand hover:gr-theme-brand-hover gr-theme-text text-sm font-medium transition-colors"
        >
          {isRunning ? '重新开始' : '开始测试'}
        </button>
        <button
          onClick={handleChangeText}
          className="px-4 py-2.5 rounded-lg border gr-theme-border gr-theme-text-muted hover:gr-theme-text hover:gr-theme-border-hover text-sm transition-colors"
        >
          换一段
        </button>
      </div>

      {finished && (
        <div className="text-center text-sm text-green-400 animate-fade-in">
          完成！打字速度 <strong>{wpm} WPM</strong>，准确率 <strong>{accuracy}%</strong>
        </div>
      )}
    </div>
  )
}
