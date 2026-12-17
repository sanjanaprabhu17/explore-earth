import { ALL_COUNTRIES, getCountryByCode } from './countries';

const FAV_KEY = 'explore_earth_favourites';
const RECENT_KEY = 'explore_earth_recent';

export function loadFavourites() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    if (!raw) return [];
    const codes = JSON.parse(raw);
    if (!Array.isArray(codes)) return [];
    return codes.map((c) => getCountryByCode(c)).filter(Boolean);
  } catch {
    return [];
  }
}

export function saveFavouriteCodes(codes) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(codes));
  } catch {
    // Ignore quota errors
  }
}

export function loadRecent() {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const items = JSON.parse(raw);
    if (!Array.isArray(items)) return [];
    return items
      .map((item) => {
        const country = getCountryByCode(item.cca3);
        if (!country) return null;
        return {
          country,
          city: item.city || null,
          visitedAt: item.visitedAt || Date.now(),
        };
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function saveRecentItems(items) {
  try {
    const serialized = items.slice(0, 8).map((item) => ({
      cca3: item.country.cca3,
      city: item.city || null,
      visitedAt: item.visitedAt,
    }));
    localStorage.setItem(RECENT_KEY, JSON.stringify(serialized));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Recommend destinations based on saved favourites (region, subregion, shared languages, borders).
 */
export function getRecommendations(favourites, limit = 6) {
  if (!favourites || favourites.length === 0) return [];

  const favCodes = new Set(favourites.map((f) => f.cca3));
  const favRegions = new Set(favourites.map((f) => f.region).filter(Boolean));
  const favSubregions = new Set(favourites.map((f) => f.subregion).filter(Boolean));
  const favLanguages = new Set(favourites.flatMap((f) => f.languages || []));
  const favBorders = new Set(favourites.flatMap((f) => f.borders || []));

  const scored = ALL_COUNTRIES.filter((c) => !favCodes.has(c.cca3))
    .map((candidate) => {
      let score = 0;
      const reasons = [];

      if (favBorders.has(candidate.cca3)) {
        score += 4;
        reasons.push('Neighbouring country');
      }
      if (candidate.subregion && favSubregions.has(candidate.subregion)) {
        score += 3;
        reasons.push(candidate.subregion);
      } else if (candidate.region && favRegions.has(candidate.region)) {
        score += 1.5;
        reasons.push(candidate.region);
      }

      const sharedLang = (candidate.languages || []).find((l) => favLanguages.has(l));
      if (sharedLang) {
        score += 2;
        reasons.push(`Speaks ${sharedLang}`);
      }

      return {
        country: candidate,
        score,
        reason: reasons.slice(0, 2).join(' · ') || candidate.region,
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
}
