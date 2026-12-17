import { useState, useCallback, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import EarthGlobe from './components/EarthGlobe';
import Navbar from './components/Navbar';
import DestinationDashboard from './components/DestinationDashboard';
import AIAssistant from './components/AIAssistant';
import FavouritesDrawer from './components/FavouritesDrawer';
import CompareModal from './components/CompareModal';
import { getCountryByCode, getCountryByName } from './utils/countries';
import {
  loadFavourites,
  saveFavouriteCodes,
  loadRecent,
  saveRecentItems,
} from './utils/storage';

function ExploreApp() {
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedCountry, setSelectedCountry] = useState(null);
  const [selectedCity, setSelectedCity] = useState(null);
  const [focusTarget, setFocusTarget] = useState(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [favOpen, setFavOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(location.pathname === '/compare');
  const [compareInitialCountry, setCompareInitialCountry] = useState(null);

  const [favourites, setFavourites] = useState(() => loadFavourites());
  const [recent, setRecent] = useState(() => loadRecent());

  useEffect(() => {
    setCompareOpen(location.pathname === '/compare');
  }, [location.pathname]);

  const recordRecent = useCallback((country, city = null) => {
    if (!country) return;
    setRecent((prev) => {
      const filtered = prev.filter(
        (item) =>
          !(item.country.cca3 === country.cca3 && item.city?.id === city?.id)
      );
      const next = [{ country, city, visitedAt: Date.now() }, ...filtered].slice(0, 8);
      saveRecentItems(next);
      return next;
    });
  }, []);

  const handleSelectCountry = useCallback(
    (country) => {
      setSelectedCountry(country);
      setSelectedCity(null);
      if (country?.latlng) {
        setFocusTarget({
          lat: country.latlng[0],
          lng: country.latlng[1],
          altitude: 1.05,
          _ts: Date.now(),
        });
      }
      recordRecent(country, null);
    },
    [recordRecent]
  );

  const handleSelectCity = useCallback(
    (city) => {
      setSelectedCity(city);
      const parentCountry =
        getCountryByCode(city.countryCode) || getCountryByName(city.country);
      if (parentCountry) {
        setSelectedCountry(parentCountry);
        recordRecent(parentCountry, city);
      }
      setFocusTarget({
        lat: city.lat,
        lng: city.lng,
        altitude: 0.55,
        _ts: Date.now(),
      });
    },
    [recordRecent]
  );

  const handleToggleFavourite = useCallback((country) => {
    if (!country) return;
    setFavourites((prev) => {
      const exists = prev.some((f) => f.cca3 === country.cca3);
      const next = exists
        ? prev.filter((f) => f.cca3 !== country.cca3)
        : [country, ...prev];
      saveFavouriteCodes(next.map((c) => c.cca3));
      return next;
    });
  }, []);

  const handleClearRecent = useCallback(() => {
    setRecent([]);
    saveRecentItems([]);
  }, []);

  const handleOpenCompare = useCallback(
    (country = null) => {
      setCompareInitialCountry(country || selectedCountry || null);
      setCompareOpen(true);
      navigate('/compare');
    },
    [navigate, selectedCountry]
  );

  const handleCloseCompare = useCallback(() => {
    setCompareOpen(false);
    if (location.pathname === '/compare') {
      navigate('/');
    }
  }, [location.pathname, navigate]);

  const isSelectedFavourite = Boolean(
    selectedCountry && favourites.some((f) => f.cca3 === selectedCountry.cca3)
  );

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#030712]">
      <Navbar
        onSelectCountry={handleSelectCountry}
        onSelectCity={handleSelectCity}
        onOpenCompare={() => handleOpenCompare(selectedCountry)}
        onOpenFavourites={() => setFavOpen(true)}
        onToggleAI={() => setAiOpen((v) => !v)}
        favouritesCount={favourites.length}
        aiOpen={aiOpen}
      />

      <EarthGlobe
        selectedCountry={selectedCountry}
        selectedCity={selectedCity}
        onSelectCountry={handleSelectCountry}
        focusTarget={focusTarget}
      />

      {!selectedCountry && (
        <div className="pointer-events-none fixed bottom-8 left-1/2 -translate-x-1/2 z-10 hidden sm:flex items-center gap-2 glass-panel px-4 py-2 rounded-full text-xs text-slate-300">
          <span>Click any country on the globe or search above to begin exploring</span>
        </div>
      )}

      {selectedCountry && (
        <DestinationDashboard
          country={selectedCountry}
          selectedCity={selectedCity}
          isFavourite={isSelectedFavourite}
          onToggleFavourite={handleToggleFavourite}
          onCompareWith={(c) => handleOpenCompare(c)}
          onClose={() => {
            setSelectedCountry(null);
            setSelectedCity(null);
          }}
        />
      )}

      <AIAssistant
        isOpen={aiOpen}
        onClose={() => setAiOpen(false)}
        selectedCountry={selectedCountry}
        selectedCity={selectedCity}
      />

      <FavouritesDrawer
        isOpen={favOpen}
        onClose={() => setFavOpen(false)}
        favourites={favourites}
        recent={recent}
        onSelectCountry={handleSelectCountry}
        onSelectCity={handleSelectCity}
        onToggleFavourite={handleToggleFavourite}
        onClearRecent={handleClearRecent}
      />

      <CompareModal
        isOpen={compareOpen}
        onClose={handleCloseCompare}
        initialCountry={compareInitialCountry}
      />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<ExploreApp />} />
      <Route path="/compare" element={<ExploreApp />} />
      <Route path="*" element={<ExploreApp />} />
    </Routes>
  );
}
