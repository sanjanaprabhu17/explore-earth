import { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Mic, MicOff, X, MapPin, Globe2, Loader2 } from 'lucide-react';
import { ALL_COUNTRIES } from '../utils/countries';
import { searchCities } from '../services/api';

export default function SearchBar({ onSelectCountry, onSelectCity }) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [cityError, setCityError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState(null);

  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  // Debounce search query (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Match countries locally
  const matchingCountries = useMemo(() => {
    const q = debouncedQuery.toLowerCase();
    if (q.length < 1) return [];
    return ALL_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.capital && c.capital.toLowerCase().includes(q)) ||
        c.region.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [debouncedQuery]);

  // Fetch matching cities from Open-Meteo Geocoding
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setCities([]);
      setCityError(null);
      return;
    }

    let active = true;
    setLoadingCities(true);
    setCityError(null);

    searchCities(debouncedQuery)
      .then((res) => {
        if (active) setCities(res);
      })
      .catch(() => {
        if (active) setCityError('City lookup unavailable');
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const combinedItems = useMemo(() => {
    const items = [];
    for (const c of matchingCountries) {
      items.push({ type: 'country', data: c });
    }
    for (const city of cities) {
      items.push({ type: 'city', data: city });
    }
    return items;
  }, [matchingCountries, cities]);

  const handleSelectItem = (item) => {
    if (item.type === 'country') {
      onSelectCountry(item.data);
      setQuery(item.data.name);
    } else {
      onSelectCity(item.data);
      setQuery(`${item.data.name}${item.data.country ? `, ${item.data.country}` : ''}`);
    }
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < combinedItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : combinedItems.length - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && combinedItems[activeIndex]) {
      e.preventDefault();
      handleSelectItem(combinedItems[activeIndex]);
    }
  };

  const toggleVoiceSearch = () => {
    setVoiceError(null);
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError('Voice search is not supported in this browser.');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error !== 'aborted') {
        setVoiceError('Could not hear clearly. Please try again.');
      }
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setQuery(transcript);
        setDebouncedQuery(transcript);
        setIsOpen(true);
        inputRef.current?.focus();
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="glass-panel rounded-2xl flex items-center px-3.5 py-2 gap-2 focus-within:ring-2 focus-within:ring-sky-400/70 transition">
        <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search countries or cities..."
          aria-label="Search countries or cities"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          role="combobox"
          className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
        />

        {loadingCities && (
          <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" aria-label="Searching" />
        )}

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setDebouncedQuery('');
              setCities([]);
              inputRef.current?.focus();
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={toggleVoiceSearch}
          className={`p-1.5 rounded-xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
            isListening
              ? 'bg-rose-500/20 text-rose-400 animate-pulse'
              : 'text-slate-400 hover:text-sky-300 hover:bg-white/10'
          }`}
          title={isListening ? 'Stop listening' : 'Voice search'}
          aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
      </div>

      {voiceError && (
        <div className="absolute left-0 right-0 mt-1.5 glass-panel rounded-xl px-3 py-2 text-xs text-rose-300 z-30">
          {voiceError}
        </div>
      )}

      {isOpen && debouncedQuery.length >= 1 && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-2 glass-panel rounded-2xl overflow-hidden z-30 max-h-80 overflow-y-auto divide-y divide-slate-800/70"
        >
          {combinedItems.length === 0 && !loadingCities ? (
            <div className="px-4 py-4 text-xs text-slate-400 text-center">
              {cityError ? cityError : `No countries or cities found for "${debouncedQuery}"`}
            </div>
          ) : (
            combinedItems.map((item, idx) => {
              const isSelected = idx === activeIndex;
              if (item.type === 'country') {
                const c = item.data;
                return (
                  <button
                    key={`country-${c.cca3}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectItem(item)}
                    className={`w-full px-4 py-2.5 flex items-center justify-between text-left transition ${
                      isSelected ? 'bg-sky-500/20' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-lg shrink-0">{c.flag || '🌍'}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{c.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {c.capital ? `Capital: ${c.capital} · ` : ''}
                          {c.region}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 shrink-0 flex items-center gap-1">
                      <Globe2 className="w-3 h-3" /> Country
                    </span>
                  </button>
                );
              }

              const city = item.data;
              return (
                <button
                  key={`city-${city.id}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectItem(item)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between text-left transition ${
                    isSelected ? 'bg-sky-500/20' : 'hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-sky-500/15 flex items-center justify-center text-sky-400 shrink-0">
                      <MapPin className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white truncate">{city.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {[city.admin1, city.country].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 shrink-0">
                    City
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
