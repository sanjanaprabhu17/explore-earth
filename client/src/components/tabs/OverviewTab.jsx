import { useEffect, useState, useCallback } from 'react';
import {
  MapPin,
  Users,
  Languages,
  Coins,
  Clock,
  Landmark,
  BookOpen,
  ExternalLink,
  Compass,
  History,
  Sparkles,
} from 'lucide-react';
import { fetchPopulation, fetchWikipediaData } from '../../services/api';
import { formatPopulation, formatArea } from '../../utils/countries';
import { LoadingSkeleton, ErrorState, EmptyState } from '../StateBlocks';

function EditorialBlocks({ blocks }) {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;
  return (
    <div className="space-y-2.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed">
      {blocks.map((block, idx) =>
        block.isBullet ? (
          <div key={idx} className="flex items-start gap-2.5 pl-1">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400/80 mt-2 shrink-0" />
            <p className="flex-1">{block.text}</p>
          </div>
        ) : (
          <p key={idx}>{block.text}</p>
        )
      )}
    </div>
  );
}

export default function OverviewTab({ country, selectedCity, weatherData }) {
  const [population, setPopulation] = useState(null);
  const [popLoading, setPopLoading] = useState(false);
  const [popError, setPopError] = useState(null);

  const [wiki, setWiki] = useState(null);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiError, setWikiError] = useState(null);

  const loadData = useCallback(() => {
    if (!country) return;

    setPopLoading(true);
    setPopError(null);
    fetchPopulation(country.cca3)
      .then((res) => setPopulation(res))
      .catch((err) => setPopError(err.message))
      .finally(() => setPopLoading(false));

    const wikiQuery = selectedCity ? `${selectedCity.name}, ${country.name}` : country.name;
    setWikiLoading(true);
    setWikiError(null);
    fetchWikipediaData(wikiQuery)
      .catch(() => fetchWikipediaData(country.name))
      .then((res) => setWiki(res))
      .catch((err) => setWikiError(err.message))
      .finally(() => setWikiLoading(false));
  }, [country, selectedCity]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const coords = selectedCity
    ? [selectedCity.lat, selectedCity.lng]
    : country.latlng;

  const timezoneDisplay = weatherData?.timezone
    ? `${weatherData.timezone} (${weatherData.timezone_abbreviation || ''})`
    : selectedCity?.timezone || 'Loading via Open-Meteo…';

  const facts = [
    {
      icon: Landmark,
      label: 'Capital',
      value: country.capital || 'Not applicable',
    },
    {
      icon: Compass,
      label: 'Coordinates',
      value: `${Number(coords[0]).toFixed(2)}°, ${Number(coords[1]).toFixed(2)}°`,
    },
    {
      icon: Users,
      label: population ? `Population (${population.year})` : 'Population',
      value: popLoading
        ? 'Loading…'
        : popError
        ? 'Unavailable'
        : population
        ? formatPopulation(population.value)
        : 'Not available',
    },
    {
      icon: Clock,
      label: 'Time Zone',
      value: timezoneDisplay,
    },
    {
      icon: Languages,
      label: 'Languages',
      value:
        country.languages.length > 0
          ? country.languages.slice(0, 4).join(', ')
          : 'Not available',
    },
    {
      icon: Coins,
      label: 'Currency',
      value:
        country.currencies.length > 0
          ? country.currencies
              .map((c) => `${c.name} (${c.code}${c.symbol ? ` ${c.symbol}` : ''})`)
              .join(', ')
          : 'Not available',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Key Facts Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {facts.map((fact) => {
          const Icon = fact.icon;
          return (
            <div
              key={fact.label}
              className="glass-card rounded-xl p-3 flex items-start gap-2.5 border border-slate-800/80 hover:border-sky-500/25 transition"
            >
              <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-400/20 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                  {fact.label}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-slate-100 break-words mt-0.5">
                  {fact.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Area & Subregion strip */}
      <div className="glass-card rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 border border-slate-800/80">
        <span className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-violet-400" />
          {country.subregion || country.region}
        </span>
        <span className="text-slate-400">
          Area: <strong className="text-slate-200 font-medium">{formatArea(country.area)}</strong>
        </span>
      </div>

      {/* Wikipedia Description, History & Culture */}
      {wikiLoading ? (
        <div className="glass-card rounded-2xl p-4">
          <LoadingSkeleton rows={6} />
        </div>
      ) : wikiError ? (
        <ErrorState
          title="Wikipedia summary unavailable"
          message={wikiError}
          onRetry={loadData}
        />
      ) : !wiki ? (
        <EmptyState title="No overview available" />
      ) : (
        <div className="space-y-3.5">
          {wiki.extract && (
            <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-2.5 border border-slate-800/80">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-sky-500/15 border border-sky-400/25 flex items-center justify-center text-sky-400">
                    <BookOpen className="w-3.5 h-3.5" />
                  </span>
                  Overview
                </h3>
                {wiki.url && (
                  <a
                    href={wiki.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 font-medium"
                  >
                    Wikipedia <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {wiki.description && (
                <p className="text-xs text-violet-300 font-medium">{wiki.description}</p>
              )}
              <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                {wiki.extract}
              </p>
            </section>
          )}

          {Array.isArray(wiki.history) && wiki.history.length > 0 && (
            <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-2.5 border border-slate-800/80">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/25 flex items-center justify-center text-amber-400">
                  <History className="w-3.5 h-3.5" />
                </span>
                History
              </h3>
              <EditorialBlocks blocks={wiki.history} />
            </section>
          )}

          {Array.isArray(wiki.culture) && wiki.culture.length > 0 && (
            <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-2.5 border border-slate-800/80">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-400/25 flex items-center justify-center text-violet-400">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
                Culture & Society
              </h3>
              <EditorialBlocks blocks={wiki.culture} />
            </section>
          )}
        </div>
      )}
    </div>
  );
}
