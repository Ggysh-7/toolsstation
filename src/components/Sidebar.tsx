import { CATEGORIES, ToolCategory, TOOLS } from '../types'

interface SidebarProps {
  view: 'home' | 'category' | 'workspace'
  activeCategory: ToolCategory | null
  onNavigate: (catId: ToolCategory) => void
  onHome: () => void
}

const CAT_ICONS: Record<ToolCategory, string> = {
  pdf:   'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z M14 2v6h6',
  image: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  doc:   'M9 12h6M9 16h6M9 8h6M3 5a2 2 0 012-2h10a2 2 0 012 2v14l-7-4-7 4V5z',
  video: 'M23 7l-7 5 7 5V7z M14 5H3a2 2 0 00-2 2v10a2 2 0 002 2h11a2 2 0 002-2V7a2 2 0 00-2-2z',
  utils: 'M14.7 6.3a2 2 0 000 2.8l-5.4 5.4a2 2 0 01-2.8 0l-1.4-1.4a2 2 0 010-2.8l5.4-5.4a2 2 0 012.8 0l1.4 1.4z',
}

export default function Sidebar({ view, activeCategory, onNavigate, onHome }: SidebarProps) {
  const isActive = (catId: ToolCategory) => activeCategory === catId

  return (
    <aside className="w-52 shrink-0 flex flex-col border-r gr-theme-sidebar gr-theme-border">
      {/* Logo */}
      <div
        onClick={onHome}
        className="h-12 flex items-center gap-2.5 px-4 cursor-pointer hover:gr-theme-hover transition-colors"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <defs>
            <linearGradient id="logo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="4" fill="url(#logo-grad)" opacity="0.15" />
          <rect x="2" y="2" width="20" height="20" rx="4" stroke="url(#logo-grad)" strokeWidth="1.5" fill="none" />
          <path d="M7 7h10M7 12h7M7 17h10" stroke="url(#logo-grad)" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <div>
          <div className="text-sm font-semibold gr-theme-text tracking-wide">工具站</div>
          <div className="text-[10px] gr-theme-text-dim -mt-0.5">本地工具箱</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-2 space-y-0.5">
        {/* Home */}
        <button
          onClick={onHome}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-all duration-150 ${
            view === 'home'
              ? 'gr-theme-selected gr-theme-text'
              : 'gr-theme-text-muted hover:gr-theme-text hover:gr-theme-hover'
          }`}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
          首页
        </button>

        {/* Categories */}
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => onNavigate(cat.id)}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm transition-all duration-150 ${
              isActive(cat.id)
                ? 'gr-theme-selected gr-theme-text'
                : 'gr-theme-text-muted hover:gr-theme-text hover:gr-theme-hover'
            }`}
            style={isActive(cat.id) ? { borderLeft: `2px solid ${cat.color}` } : undefined}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={cat.color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={CAT_ICONS[cat.id]} />
            </svg>
            {cat.name}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t gr-theme-border">
        <div className="text-[11px] gr-theme-text-dim text-center">
          {TOOLS.length} 个工具 · 全本地运行
        </div>
      </div>
    </aside>
  )
}
