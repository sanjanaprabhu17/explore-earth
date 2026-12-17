import { useEffect, useState, useCallback } from 'react';
import {
  Camera,
  Utensils,
  BedDouble,
  Train,
  ShieldAlert,
  CalendarClock,
  Compass,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { fetchWikivoyageData } from '../../services/api';
import { LoadingSkeleton, ErrorState, EmptyState } from '../StateBlocks';

const SECTION_META = [
  {
    key: 'understand',
    title: 'Best Time & Overview',
    icon: CalendarClock,
    badge: 'bg-sky-500/15 text-sky-400 border-sky-400/25',
  },
  {
    key: 'see',
    title: 'Top Attractions',
    icon: Camera,
    badge: 'bg-violet-500/15 text-violet-400 border-violet-400/25',
  },
  {
    key: 'do',
    title: 'Activities & Experiences',
    icon: Compass,
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/25',
  },
  {
    key: 'eat',
    title: 'Food & Cuisine',
    icon: Utensils,
    badge: 'bg-amber-500/15 text-amber-400 border-amber-400/25',
  },
  {
    key: 'sleep',
    title: 'Where to Stay',
    icon: BedDouble,
    badge: 'bg-indigo-500/15 text-indigo-400 border-indigo-400/25',
  },
  {
    key: 'getAround',
    title: 'Getting Around',
    icon: Train,
    badge: 'bg-cyan-500/15 text-cyan-400 border-cyan-400/25',
  },
  {
    key: 'goNext',
    title: 'Nearby Places',
    icon: Compass,
    badge: 'bg-pink-500/15 text-pink-400 border-pink-400/25',
  },
  {
    key: 'tips',
    title: 'Travel Tips & Safety',
    icon: ShieldAlert,
    badge: 'bg-rose-500/15 text-rose-400 border-rose-400/25',
  },
];

function TravelSectionCard({ title, icon: Icon, badge, blocks }) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = blocks.length > 2;
  const visibleBlocks = expanded ? blocks : blocks.slice(0, 2);

  return (
    <section className="glass-card rounded-2xl p-4 sm:p-5 space-y-3 border border-slate-800/80 hover:border-slate-700/80 transition">
      <div className="flex items-center gap-2.5">
        <div
          className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${badge}`}
        >
          <Icon className="w-4 h-4" />
        </div>
        <h3 className="text-sm font-semibold text-white tracking-tight">{title}</h3>
      </div>

      <div className="space-y-2.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed">
        {visibleBlocks.map((block, idx) =>
          block.isBullet ? (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400/80 mt-2 shrink-0" />
              <p className="flex-1">{block.text}</p>
            </div>
          ) : (
            <p key={idx}>{block.text}</p>
          )
        )}
      </div>

      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-400 hover:text-sky-300 transition pt-0.5"
        >
          {expanded ? (
            <>
              Show less <ChevronUp className="w-3.5 h-3.5" />
            </>
          ) : (
            <>
              Read {blocks.length - 2} more point{blocks.length - 2 > 1 ? 's' : ''}{' '}
              <ChevronDown className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      )}
    </section>
  );
}

export default function TravelTab({ country, selectedCity }) {
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadGuide = useCallback(() => {
    if (!country) return;
    const placeName = selectedCity ? selectedCity.name : country.name;
    setLoading(true);
    setError(null);

    fetchWikivoyageData(placeName)
      .then((res) => {
        if (
          (!res || res.missing || Object.keys(res.sections || {}).length === 0) &&
          selectedCity
        ) {
          return fetchWikivoyageData(country.name);
        }
        return res;
      })
      .then((res) => setGuide(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [country, selectedCity]);

  useEffect(() => {
    loadGuide();
  }, [loadGuide]);

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-5">
        <LoadingSkeleton rows={7} />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Travel guide unavailable"
        message={error}
        onRetry={loadGuide}
      />
    );
  }

  const sections = guide?.sections || {};
  const availableSections = SECTION_META.filter(
    (m) => Array.isArray(sections[m.key]) && sections[m.key].length > 0
  );

  if (!guide || guide.missing || availableSections.length === 0) {
    return (
      <EmptyState
        title="No Wikivoyage travel guide found"
        message={`Wikivoyage does not yet have detailed sections for ${
          selectedCity ? selectedCity.name : country.name
        }. Try asking the AI Guide for curated recommendations!`}
      />
    );
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
        <span>Curated guide · {guide.title}</span>
        {guide.url && (
          <a
            href={guide.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-400 hover:text-sky-300 inline-flex items-center gap-1 font-medium"
          >
            Wikivoyage <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {availableSections.map(({ key, title, icon, badge }) => (
        <TravelSectionCard
          key={key}
          title={title}
          icon={icon}
          badge={badge}
          blocks={sections[key]}
        />
      ))}
    </div>
  );
}
