import { X, Heart, Clock, Sparkles, Trash2, Compass } from 'lucide-react';
import { getRecommendations } from '../utils/storage';

export default function FavouritesDrawer({
  isOpen,
  onClose,
  favourites,
  recent,
  onSelectCountry,
  onSelectCity,
  onToggleFavourite,
  onClearRecent,
}) {
  if (!isOpen) return null;

  const recommendations = getRecommendations(favourites, 6);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Saved places and recommendations"
      className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex justify-end"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full glass-panel rounded-none sm:rounded-l-3xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Heart className="w-5 h-5 text-rose-400" />
            <h2 className="text-base font-bold text-white font-display">
              Saved & Explored
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
            aria-label="Close saved places drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Favourites */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-rose-400" />
              Favourites ({favourites.length})
            </h3>
            {favourites.length === 0 ? (
              <div className="glass-card rounded-2xl p-4 text-xs text-slate-400">
                Click the heart icon on any destination to save it to your favourites.
              </div>
            ) : (
              <div className="space-y-2">
                {favourites.map((c) => (
                  <div
                    key={c.cca3}
                    className="glass-card rounded-xl p-2.5 flex items-center justify-between gap-2 hover:border-sky-400/30 transition"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectCountry(c);
                        onClose();
                      }}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left"
                    >
                      <span className="text-xl shrink-0">{c.flag}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{c.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {c.capital ? `${c.capital} · ` : ''}
                          {c.region}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavourite(c)}
                      className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 transition"
                      aria-label={`Remove ${c.name} from favourites`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recommendations based on Favourites */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              Recommended For You
            </h3>
            {recommendations.length === 0 ? (
              <div className="glass-card rounded-2xl p-4 text-xs text-slate-400 flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-400 shrink-0" />
                Save at least one favourite country to unlock personalized recommendations.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2">
                {recommendations.map(({ country, reason }) => (
                  <button
                    key={country.cca3}
                    type="button"
                    onClick={() => {
                      onSelectCountry(country);
                      onClose();
                    }}
                    className="glass-card rounded-xl p-3 flex items-center justify-between gap-3 text-left hover:border-violet-400/40 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xl shrink-0">{country.flag}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {country.name}
                        </p>
                        <p className="text-[11px] text-violet-300 truncate">{reason}</p>
                      </div>
                    </div>
                    <span className="text-[11px] text-sky-400 shrink-0">Explore →</span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Recently Explored */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-sky-400" />
                Recently Explored
              </h3>
              {recent.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="text-[11px] text-slate-400 hover:text-white transition"
                >
                  Clear
                </button>
              )}
            </div>

            {recent.length === 0 ? (
              <div className="glass-card rounded-2xl p-4 text-xs text-slate-400">
                Places you explore on the globe will appear here.
              </div>
            ) : (
              <div className="space-y-2">
                {recent.map((item, idx) => (
                  <button
                    key={`${item.country.cca3}-${item.city?.id || idx}`}
                    type="button"
                    onClick={() => {
                      if (item.city) {
                        onSelectCity(item.city);
                      } else {
                        onSelectCountry(item.country);
                      }
                      onClose();
                    }}
                    className="w-full glass-card rounded-xl p-2.5 flex items-center gap-3 text-left hover:border-sky-400/30 transition"
                  >
                    <span className="text-xl shrink-0">{item.country.flag}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">
                        {item.city ? `${item.city.name}, ${item.country.name}` : item.country.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {item.country.region}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
