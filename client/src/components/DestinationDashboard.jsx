import { lazy, Suspense, useState, useEffect, useCallback } from 'react';
import {
  X,
  Heart,
  GitCompareArrows,
  ChevronUp,
  ChevronDown,
  Info,
  Compass,
  CloudSun,
  Image as ImageIcon,
} from 'lucide-react';
import { fetchWeather } from '../services/api';
import { LoadingSkeleton } from './StateBlocks';

const OverviewTab = lazy(() => import('./tabs/OverviewTab'));
const TravelTab = lazy(() => import('./tabs/TravelTab'));
const WeatherTab = lazy(() => import('./tabs/WeatherTab'));
const GalleryMapTab = lazy(() => import('./tabs/GalleryMapTab'));

const TABS = [
  { id: 'overview', label: 'Overview', icon: Info },
  { id: 'travel', label: 'Travel', icon: Compass },
  { id: 'weather', label: 'Weather', icon: CloudSun },
  { id: 'gallery', label: 'Gallery & Map', icon: ImageIcon },
];

export default function DestinationDashboard({
  country,
  selectedCity,
  isFavourite,
  onToggleFavourite,
  onCompareWith,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileExpanded, setMobileExpanded] = useState(true);

  const [weatherData, setWeatherData] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState(null);

  const lat = selectedCity ? selectedCity.lat : country?.latlng?.[0];
  const lng = selectedCity ? selectedCity.lng : country?.latlng?.[1];

  const loadWeather = useCallback(() => {
    if (lat == null || lng == null) return;
    setWeatherLoading(true);
    setWeatherError(null);
    fetchWeather(lat, lng)
      .then((res) => setWeatherData(res))
      .catch((err) => setWeatherError(err.message))
      .finally(() => setWeatherLoading(false));
  }, [lat, lng]);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  if (!country) return null;

  const title = selectedCity ? selectedCity.name : country.name;
  const subtitle = selectedCity
    ? `${country.name} · ${country.region}`
    : country.officialName !== country.name
    ? country.officialName
    : country.region;

  return (
    <aside
      aria-label={`Destination details for ${title}`}
      className={`fixed z-20 glass-panel overflow-hidden flex flex-col transition-all duration-300
        bottom-0 left-0 right-0 rounded-t-3xl border-b-0
        ${mobileExpanded ? 'h-[78vh]' : 'h-[140px]'}
        lg:top-20 lg:bottom-4 lg:right-4 lg:left-auto lg:w-[460px] xl:w-[500px] lg:h-auto lg:rounded-3xl lg:border-b
      `}
    >
      {/* Subtle top accent line */}
      <div className="h-0.5 w-full bg-gradient-to-r from-sky-400/60 via-violet-500/60 to-transparent shrink-0" />
      {/* Mobile drag/expand handle */}
      <div className="lg:hidden flex justify-center pt-2 pb-1">
        <button
          type="button"
          onClick={() => setMobileExpanded((v) => !v)}
          className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-white px-4 py-1 rounded-full bg-white/5"
          aria-label={mobileExpanded ? 'Collapse panel' : 'Expand panel'}
        >
          {mobileExpanded ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Collapse
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Expand details
            </>
          )}
        </button>
      </div>

      {/* Header */}
      <div className="px-5 pt-3 lg:pt-5 pb-3 border-b border-slate-800/80 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {country.flagUrl ? (
            <img
              src={country.flagUrl}
              alt={`${country.name} flag`}
              className="w-11 h-8 object-cover rounded-lg border border-white/15 shrink-0"
            />
          ) : (
            <span className="text-3xl shrink-0">{country.flag}</span>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-white truncate font-display">{title}</h2>
            <p className="text-xs text-slate-400 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavourite(country)}
            aria-label={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
            aria-pressed={isFavourite}
            className={`p-2 rounded-xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 ${
              isFavourite
                ? 'bg-rose-500/20 text-rose-400'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
            title={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
          >
            <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onCompareWith(country)}
            className="p-2 rounded-xl text-slate-400 hover:text-sky-300 hover:bg-white/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            title="Compare with another country"
            aria-label="Compare with another country"
          >
            <GitCompareArrows className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            title="Close panel"
            aria-label="Close destination panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Destination sections"
        className="px-4 py-2.5 border-b border-slate-800/80 flex items-center gap-1 overflow-x-auto shrink-0"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setMobileExpanded(true);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                active
                  ? 'bg-gradient-to-r from-sky-500/25 to-violet-500/25 text-white border border-sky-400/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        <Suspense
          fallback={
            <div className="glass-card rounded-2xl p-4">
              <LoadingSkeleton rows={6} />
            </div>
          }
        >
          {activeTab === 'overview' && (
            <OverviewTab
              country={country}
              selectedCity={selectedCity}
              weatherData={weatherData}
            />
          )}
          {activeTab === 'travel' && (
            <TravelTab country={country} selectedCity={selectedCity} />
          )}
          {activeTab === 'weather' && (
            <WeatherTab
              weatherData={weatherData}
              loading={weatherLoading}
              error={weatherError}
              onRetry={loadWeather}
              locationLabel={title}
            />
          )}
          {activeTab === 'gallery' && (
            <GalleryMapTab country={country} selectedCity={selectedCity} />
          )}
        </Suspense>
      </div>
    </aside>
  );
}
