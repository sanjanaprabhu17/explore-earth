import { useState, useEffect } from 'react';
import { X, ArrowLeftRight, GitCompareArrows } from 'lucide-react';
import {
  ALL_COUNTRIES,
  formatArea,
  formatPopulation,
} from '../utils/countries';
import { fetchPopulation, fetchWeather } from '../services/api';
import { getWeatherInfo } from '../utils/weatherCodes';
import { LoadingSkeleton } from './StateBlocks';

function useCountryLiveStats(country) {
  const [stats, setStats] = useState({ pop: null, weather: null, loading: false });

  useEffect(() => {
    if (!country) return;
    let active = true;
    setStats({ pop: null, weather: null, loading: true });

    Promise.allSettled([
      fetchPopulation(country.cca3),
      fetchWeather(country.latlng[0], country.latlng[1]),
    ]).then(([popRes, weatherRes]) => {
      if (!active) return;
      setStats({
        pop: popRes.status === 'fulfilled' ? popRes.value : null,
        weather: weatherRes.status === 'fulfilled' ? weatherRes.value : null,
        loading: false,
      });
    });

    return () => {
      active = false;
    };
  }, [country]);

  return stats;
}

export default function CompareModal({ isOpen, onClose, initialCountry }) {
  const [countryA, setCountryA] = useState(
    () => initialCountry || ALL_COUNTRIES.find((c) => c.cca3 === 'JPN') || ALL_COUNTRIES[0]
  );
  const [countryB, setCountryB] = useState(
    () => ALL_COUNTRIES.find((c) => c.cca3 === 'FRA') || ALL_COUNTRIES[1]
  );

  useEffect(() => {
    if (initialCountry) {
      setCountryA(initialCountry);
      if (countryB?.cca3 === initialCountry.cca3) {
        const alt = ALL_COUNTRIES.find((c) => c.cca3 !== initialCountry.cca3);
        if (alt) setCountryB(alt);
      }
    }
  }, [initialCountry]);

  const statsA = useCountryLiveStats(isOpen ? countryA : null);
  const statsB = useCountryLiveStats(isOpen ? countryB : null);

  if (!isOpen) return null;

  const handleSwap = () => {
    setCountryA(countryB);
    setCountryB(countryA);
  };

  const rows = [
    {
      label: 'Capital',
      a: countryA?.capital || 'N/A',
      b: countryB?.capital || 'N/A',
    },
    {
      label: 'Region',
      a: countryA?.subregion || countryA?.region,
      b: countryB?.subregion || countryB?.region,
    },
    {
      label: 'Population (World Bank)',
      a: statsA.loading
        ? 'Loading…'
        : statsA.pop
        ? `${formatPopulation(statsA.pop.value)} (${statsA.pop.year})`
        : 'Unavailable',
      b: statsB.loading
        ? 'Loading…'
        : statsB.pop
        ? `${formatPopulation(statsB.pop.value)} (${statsB.pop.year})`
        : 'Unavailable',
    },
    {
      label: 'Area',
      a: formatArea(countryA?.area),
      b: formatArea(countryB?.area),
    },
    {
      label: 'Languages',
      a: countryA?.languages?.slice(0, 3).join(', ') || 'N/A',
      b: countryB?.languages?.slice(0, 3).join(', ') || 'N/A',
    },
    {
      label: 'Currency',
      a: countryA?.currencies?.map((c) => `${c.code} (${c.symbol || c.name})`).join(', ') || 'N/A',
      b: countryB?.currencies?.map((c) => `${c.code} (${c.symbol || c.name})`).join(', ') || 'N/A',
    },
    {
      label: 'Time Zone',
      a: statsA.loading ? 'Loading…' : statsA.weather?.timezone || 'Unavailable',
      b: statsB.loading ? 'Loading…' : statsB.weather?.timezone || 'Unavailable',
    },
    {
      label: 'Current Weather',
      a: statsA.loading
        ? 'Loading…'
        : statsA.weather?.current
        ? `${Math.round(statsA.weather.current.temperature_2m)}°C · ${
            getWeatherInfo(statsA.weather.current.weather_code).label
          }`
        : 'Unavailable',
      b: statsB.loading
        ? 'Loading…'
        : statsB.weather?.current
        ? `${Math.round(statsB.weather.current.temperature_2m)}°C · ${
            getWeatherInfo(statsB.weather.current.weather_code).label
          }`
        : 'Unavailable',
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Compare two countries"
      className="fixed inset-0 z-40 bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="glass-panel rounded-3xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <GitCompareArrows className="w-5 h-5 text-sky-400" />
            <h2 className="text-base sm:text-lg font-bold text-white font-display">
              Compare Countries
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
            aria-label="Close comparison"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Country Selectors */}
        <div className="p-4 sm:p-5 border-b border-slate-800/80 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          <select
            aria-label="Select first country"
            value={countryA?.cca3 || ''}
            onChange={(e) => {
              const found = ALL_COUNTRIES.find((c) => c.cca3 === e.target.value);
              if (found) setCountryA(found);
            }}
            className="w-full bg-slate-900/80 border border-slate-700/70 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
          >
            {ALL_COUNTRIES.map((c) => (
              <option key={c.cca3} value={c.cca3}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSwap}
            className="p-2.5 rounded-xl glass-card text-slate-300 hover:text-white hover:border-sky-400/40 transition"
            title="Swap countries"
            aria-label="Swap countries"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>

          <select
            aria-label="Select second country"
            value={countryB?.cca3 || ''}
            onChange={(e) => {
              const found = ALL_COUNTRIES.find((c) => c.cca3 === e.target.value);
              if (found) setCountryB(found);
            }}
            className="w-full bg-slate-900/80 border border-slate-700/70 rounded-xl px-3 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:ring-2 focus:ring-violet-400"
          >
            {ALL_COUNTRIES.map((c) => (
              <option key={c.cca3} value={c.cca3}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Comparison Table */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {statsA.loading && statsB.loading ? (
            <LoadingSkeleton rows={6} />
          ) : (
            <div className="divide-y divide-slate-800/70">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="py-3 grid grid-cols-1 sm:grid-cols-[140px_1fr_1fr] gap-1.5 sm:gap-4 items-center text-xs sm:text-sm"
                >
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-medium">
                    {row.label}
                  </span>
                  <span className="text-slate-100 font-medium">{row.a}</span>
                  <span className="text-slate-100 font-medium">{row.b}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
