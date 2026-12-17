import { Globe2, Heart, GitCompareArrows, Sparkles } from 'lucide-react';
import SearchBar from './SearchBar';

export default function Navbar({
  onSelectCountry,
  onSelectCity,
  onOpenFavourites,
  onOpenCompare,
  onToggleAI,
  favouritesCount = 0,
  aiOpen = false,
}) {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 p-3 sm:p-4 pointer-events-none">
      <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="glass-panel px-3.5 py-2 rounded-2xl flex items-center gap-2.5 pointer-events-auto shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-violet-500 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Globe2 className="w-4 h-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-semibold tracking-tight text-white leading-tight">
              Explore Earth
            </h1>
            <p className="text-[10px] text-slate-400 leading-tight">3D Travel Explorer</p>
          </div>
        </div>

        {/* Search */}
        <div className="flex-1 min-w-[200px] max-w-md pointer-events-auto order-3 sm:order-2 w-full sm:w-auto">
          <SearchBar onSelectCountry={onSelectCountry} onSelectCity={onSelectCity} />
        </div>

        {/* Action Buttons */}
        <nav
          aria-label="Primary actions"
          className="flex items-center gap-2 pointer-events-auto order-2 sm:order-3"
        >
          <button
            type="button"
            onClick={onOpenCompare}
            className="glass-panel px-3 py-2 rounded-2xl text-xs font-medium text-slate-200 hover:text-white hover:border-sky-400/40 transition flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            title="Compare two countries"
          >
            <GitCompareArrows className="w-4 h-4 text-sky-400" />
            <span className="hidden md:inline">Compare</span>
          </button>

          <button
            type="button"
            onClick={onOpenFavourites}
            className="glass-panel px-3 py-2 rounded-2xl text-xs font-medium text-slate-200 hover:text-white hover:border-violet-400/40 transition flex items-center gap-1.5 relative focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
            title="Favourites & Recommendations"
          >
            <Heart className="w-4 h-4 text-rose-400" />
            <span className="hidden md:inline">Saved</span>
            {favouritesCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-violet-500/30 text-violet-200 font-semibold">
                {favouritesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleAI}
            aria-pressed={aiOpen}
            className={`px-3.5 py-2 rounded-2xl text-xs font-medium transition flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
              aiOpen
                ? 'bg-gradient-to-r from-sky-500 to-violet-500 text-white shadow-lg shadow-violet-500/25'
                : 'glass-panel text-slate-200 hover:text-white hover:border-violet-400/50'
            }`}
            title="AI Travel Assistant"
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden sm:inline">AI Guide</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
