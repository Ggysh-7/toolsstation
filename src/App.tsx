import { useState, useCallback, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ToolGrid from "./components/ToolGrid";
import ToolWorkspace from "./components/ToolWorkspace";
import { Tool, CATEGORIES, TOOLS, ToolCategory } from "./types";
import { useLocalStorage } from "./lib/hooks";

type View = "home" | "category" | "workspace";
type ActiveCategory = ToolCategory | null;
type Theme = "dark" | "light";

export default function App() {
  const [view, setView] = useState<View>("home");
  const [activeCategory, setActiveCategory] = useState<ActiveCategory>(null);
  const [activeTool, setActiveTool] = useState<Tool | null>(null);
  const [favorites, setFavorites] = useLocalStorage<string[]>(
    "ts-favorites",
    [],
  );
  const [theme, setTheme] = useLocalStorage<Theme>("ts-theme", "dark");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleFavorite = useCallback(
    (toolId: string) => {
      setFavorites((prev) =>
        prev.includes(toolId)
          ? prev.filter((id) => id !== toolId)
          : [...prev, toolId],
      );
    },
    [setFavorites],
  );

  const openTool = useCallback((tool: Tool) => {
    setActiveTool(tool);
    setView("workspace");
  }, []);

  const openCategory = useCallback((catId: import("./types").ToolCategory) => {
    setActiveCategory(catId);
    setView("category");
  }, []);

  const goHome = useCallback(() => {
    setView("home");
    setActiveCategory(null);
    setActiveTool(null);
  }, []);

  const goBack = useCallback(() => {
    if (view === "workspace") {
      setActiveTool(null);
      setView(activeCategory ? "category" : "home");
    } else if (view === "category") {
      setActiveCategory(null);
      setView("home");
    }
  }, [view, activeCategory]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, [setTheme]);

  const favoritesTools = TOOLS.filter((t) => favorites.includes(t.id));
  const categoryTools = activeCategory
    ? TOOLS.filter((t) => t.category === activeCategory)
    : [];

  return (
    <div className="flex h-screen w-screen overflow-hidden gr-theme-bg">
      <Sidebar
        view={view}
        activeCategory={activeCategory}
        onNavigate={openCategory}
        onHome={goHome}
      />

      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center h-14 px-6 border-b shrink-0 gr-theme-header-bg gr-theme-border">
          {view !== "home" && (
            <button
              onClick={goBack}
              className="flex items-center gap-1.5 text-sm transition-colors mr-4 gr-theme-text-muted hover:gr-theme-text"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              返回
            </button>
          )}
          <div className="flex-1" />
          <button
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors gr-theme-text-muted hover:gr-theme-bg hover:gr-theme-text"
            title={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
          >
            {theme === "dark" ? (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
            <span className="text-xs">
              {theme === "dark" ? "浅色" : "深色"}
            </span>
          </button>
          <div className="text-xs ml-4 gr-theme-text-dim">
            v0.1.0 · 本地运行 · 无需联网
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-6">
          {view === "home" && (
            <ToolGrid
              tools={
                favoritesTools.length > 0 ? favoritesTools : TOOLS.slice(0, 8)
              }
              allTools={TOOLS}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              onOpen={openTool}
              showFavorites={favoritesTools.length > 0}
            />
          )}

          {view === "category" && (
            <div className="animate-fade-in">
              <h2 className="text-xl font-semibold mb-5 gr-theme-text">
                {CATEGORIES.find((c) => c.id === activeCategory)?.name}
              </h2>
              <ToolGrid
                tools={categoryTools}
                allTools={TOOLS}
                favorites={favorites}
                onToggleFavorite={toggleFavorite}
                onOpen={openTool}
                showFavorites={false}
              />
            </div>
          )}

          {view === "workspace" && activeTool && (
            <ToolWorkspace tool={activeTool} />
          )}
        </div>
      </main>
    </div>
  );
}
