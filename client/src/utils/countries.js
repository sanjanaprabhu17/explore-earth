import worldCountries from 'world-countries';

/**
 * Normalize world-countries data into a clean, consistent shape.
 * No invented data: every field comes directly from `world-countries`.
 */
export const ALL_COUNTRIES = worldCountries
  .filter((c) => c.cca3 && c.name?.common)
  .map((c) => {
    const currencies = c.currencies
      ? Object.entries(c.currencies).map(([code, info]) => ({
          code,
          name: info.name,
          symbol: info.symbol || '',
        }))
      : [];

    const languages = c.languages ? Object.values(c.languages) : [];

    return {
      cca2: c.cca2 || '',
      cca3: c.cca3,
      ccn3: c.ccn3 || '',
      name: c.name.common,
      officialName: c.name.official || c.name.common,
      capital: Array.isArray(c.capital) && c.capital.length > 0 ? c.capital[0] : null,
      latlng: Array.isArray(c.latlng) && c.latlng.length === 2 ? c.latlng : [0, 0],
      region: c.region || 'Other',
      subregion: c.subregion || '',
      languages,
      currencies,
      area: typeof c.area === 'number' ? c.area : null,
      borders: Array.isArray(c.borders) ? c.borders : [],
      landlocked: Boolean(c.landlocked),
      flag: c.flag || '',
      flagUrl: c.cca2 ? `https://flagcdn.com/w160/${c.cca2.toLowerCase()}.png` : null,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

const byCca3 = new Map(ALL_COUNTRIES.map((c) => [c.cca3.toUpperCase(), c]));
const byCca2 = new Map(ALL_COUNTRIES.filter((c) => c.cca2).map((c) => [c.cca2.toUpperCase(), c]));
const byCcn3 = new Map(ALL_COUNTRIES.filter((c) => c.ccn3).map((c) => [String(c.ccn3), c]));
const byName = new Map(ALL_COUNTRIES.map((c) => [c.name.toLowerCase(), c]));

export function getCountryByCode(code) {
  if (!code) return null;
  const upper = String(code).toUpperCase().trim();
  return byCca3.get(upper) || byCca2.get(upper) || byCcn3.get(String(code).padStart(3, '0')) || null;
}

export function getCountryByName(name) {
  if (!name) return null;
  const lower = name.toLowerCase().trim();
  if (byName.has(lower)) return byName.get(lower);
  return (
    ALL_COUNTRIES.find(
      (c) =>
        c.officialName.toLowerCase() === lower ||
        c.name.toLowerCase().includes(lower) ||
        lower.includes(c.name.toLowerCase())
    ) || null
  );
}

/**
 * Match a GeoJSON feature (from Natural Earth / world-atlas) to a world-countries entry.
 */
export function matchGeoFeatureToCountry(feature) {
  if (!feature) return null;
  const props = feature.properties || {};
  const candidates = [
    props.ISO_A3,
    props.ADM0_A3,
    props.iso_a3,
    props.ISO_A2,
    props.iso_a2,
    feature.id,
  ];
  for (const code of candidates) {
    if (code && code !== '-99') {
      const match = getCountryByCode(code);
      if (match) return match;
    }
  }
  const nameCandidates = [props.NAME, props.ADMIN, props.name, props.NAME_LONG];
  for (const n of nameCandidates) {
    if (n) {
      const match = getCountryByName(n);
      if (match) return match;
    }
  }
  return null;
}

export function formatArea(area) {
  if (area == null) return 'Not available';
  return `${new Intl.NumberFormat('en-US').format(Math.round(area))} km²`;
}

export function formatPopulation(pop) {
  if (pop == null) return 'Not available';
  if (pop >= 1_000_000_000) return `${(pop / 1_000_000_000).toFixed(2)}B`;
  if (pop >= 1_000_000) return `${(pop / 1_000_000).toFixed(2)}M`;
  return new Intl.NumberFormat('en-US').format(pop);
}
