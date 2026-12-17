import { cachedFetch } from '../utils/cache';

/**
 * 1. Open-Meteo Geocoding API — City search
 */
export async function searchCities(query) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  return cachedFetch(
    `geocoding_${trimmed.toLowerCase()}`,
    async () => {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        trimmed
      )}&count=8&language=en&format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('City search failed');
      const data = await res.json();
      return (data.results || []).map((item) => ({
        id: item.id,
        name: item.name,
        country: item.country || '',
        countryCode: item.country_code || '',
        admin1: item.admin1 || '',
        lat: item.latitude,
        lng: item.longitude,
        population: item.population || null,
        timezone: item.timezone || null,
      }));
    },
    10 * 60 * 1000
  );
}

/**
 * 2. World Bank API — Latest available population
 */
export async function fetchPopulation(cca3) {
  if (!cca3) return null;
  return cachedFetch(
    `wb_pop_${cca3.toUpperCase()}`,
    async () => {
      const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(
        cca3
      )}/indicator/SP.POP.TOTL?format=json&per_page=8`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('World Bank API error');
      const json = await res.json();
      const series = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
      const latest = series.find((entry) => entry && entry.value !== null);
      if (!latest) return null;
      return {
        value: latest.value,
        year: latest.date,
      };
    },
    60 * 60 * 1000
  );
}

/**
 * 3. Wikipedia API — Summary, description, history, culture
 */
function cleanWikiDocument(html) {
  if (!html) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const junkSelectors = [
    'style',
    'script',
    '.mw-editsection',
    '#toc',
    '.toc',
    'sup.reference',
    '.reference',
    '.noprint',
    '.mw-empty-elt',
    '.hatnote',
    '.shortdescription',
    'table.ambox',
    'table.metadata',
    'table.infobox',
    '.pp_cautionbox',
  ];
  for (const sel of junkSelectors) {
    doc.querySelectorAll(sel).forEach((el) => el.remove());
  }
  return doc;
}

function stripHtml(html) {
  const doc = cleanWikiDocument(html);
  if (!doc) return '';
  return (doc.body.textContent || '')
    .replace(/\[edit\s*\|\s*edit source\]/gi, '')
    .replace(/\[edit\]/gi, '')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCleanParagraphs(html, maxParagraphs = 5, maxChars = 1100) {
  const doc = cleanWikiDocument(html);
  if (!doc) return [];

  const blocks = [];
  let totalChars = 0;

  doc.querySelectorAll('p, li').forEach((el) => {
    if (blocks.length >= maxParagraphs || totalChars >= maxChars) return;
    // Skip nested list items or table cells
    if (el.closest('table') || el.closest('#toc') || el.closest('.toc')) return;
    const text = (el.textContent || '')
      .replace(/\[edit\s*\|\s*edit source\]/gi, '')
      .replace(/\[edit\]/gi, '')
      .replace(/\[\d+\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (text.length < 35) return;
    // Skip CSS-like strings if any slipped through
    if (text.startsWith('.mw-parser-output') || text.includes('{display:')) return;

    const isBullet = el.tagName.toLowerCase() === 'li';
    blocks.push({ text, isBullet });
    totalChars += text.length;
  });

  if (blocks.length === 0) {
    const fallback = stripHtml(html);
    if (fallback && fallback.length > 25) {
      return [{ text: fallback.slice(0, maxChars), isBullet: false }];
    }
  }
  return blocks;
}

export async function fetchWikipediaData(countryName) {
  if (!countryName) return null;
  return cachedFetch(
    `wiki_v2_${countryName.toLowerCase()}`,
    async () => {
      const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        countryName
      )}`;
      const summaryRes = await fetch(summaryUrl);
      if (!summaryRes.ok) throw new Error('Wikipedia summary unavailable');
      const summaryJson = await summaryRes.json();
      const title = summaryJson.title || countryName;

      // Fetch sections list via Action API
      const sectionsUrl = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
        title
      )}&prop=sections&format=json&origin=*`;
      const secRes = await fetch(sectionsUrl);
      const secJson = secRes.ok ? await secRes.json() : {};
      const sections = secJson?.parse?.sections || [];

      const findSection = (keywords) =>
        sections.find((s) =>
          keywords.some((kw) => s.line?.toLowerCase().includes(kw))
        );

      const historySec = findSection(['history']);
      const cultureSec = findSection(['culture', 'demographics', 'society']);

      const fetchSectionBlocks = async (sectionIndex) => {
        if (!sectionIndex) return [];
        const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(
          title
        )}&section=${sectionIndex}&prop=text&format=json&origin=*`;
        const r = await fetch(url);
        if (!r.ok) return [];
        const j = await r.json();
        const rawHtml = j?.parse?.text?.['*'] || '';
        return extractCleanParagraphs(rawHtml, 4, 950);
      };

      const [historyBlocks, cultureBlocks] = await Promise.all([
        fetchSectionBlocks(historySec?.index),
        fetchSectionBlocks(cultureSec?.index),
      ]);

      return {
        title,
        description: summaryJson.description || '',
        extract: summaryJson.extract || '',
        url: summaryJson.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
        history: historyBlocks,
        culture: cultureBlocks,
      };
    },
    30 * 60 * 1000
  );
}

/**
 * 4. Wikivoyage API — Travel guide, attractions, nearby, best time, food, stay, transport, tips
 */
export async function fetchWikivoyageData(placeName) {
  if (!placeName) return null;
  return cachedFetch(
    `wikivoyage_v2_${placeName.toLowerCase()}`,
    async () => {
      const sectionsUrl = `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(
        placeName
      )}&prop=sections&redirects=1&format=json&origin=*`;
      const secRes = await fetch(sectionsUrl);
      if (!secRes.ok) throw new Error('Wikivoyage unavailable');
      const secJson = await secRes.json();
      if (secJson.error) {
        return { missing: true, sections: {} };
      }

      const resolvedTitle = secJson.parse?.title || placeName;
      const sections = secJson.parse?.sections || [];

      const wanted = [
        { key: 'understand', match: ['understand', 'climate', 'when to visit'] },
        { key: 'see', match: ['see', 'attractions', 'landmarks'] },
        { key: 'do', match: ['do', 'activities'] },
        { key: 'eat', match: ['eat', 'food', 'cuisine'] },
        { key: 'sleep', match: ['sleep', 'stay', 'accommodation'] },
        { key: 'getAround', match: ['get around', 'transport'] },
        { key: 'tips', match: ['stay safe', 'respect', 'cope', 'stay healthy'] },
        { key: 'goNext', match: ['go next', 'nearby'] },
      ];

      const results = {};
      await Promise.all(
        wanted.map(async ({ key, match }) => {
          const found = sections.find((s) =>
            match.some((kw) => s.line?.toLowerCase().includes(kw))
          );
          if (!found) return;
          const url = `https://en.wikivoyage.org/w/api.php?action=parse&page=${encodeURIComponent(
            resolvedTitle
          )}&section=${found.index}&prop=text&format=json&origin=*`;
          const r = await fetch(url);
          if (!r.ok) return;
          const j = await r.json();
          const blocks = extractCleanParagraphs(j?.parse?.text?.['*'] || '', 5, 950);
          if (blocks.length > 0) {
            results[key] = blocks;
          }
        })
      );

      return {
        missing: false,
        title: resolvedTitle,
        url: `https://en.wikivoyage.org/wiki/${encodeURIComponent(resolvedTitle)}`,
        sections: results,
      };
    },
    30 * 60 * 1000
  );
}

/**
 * 5. Open-Meteo Forecast API — Current conditions, humidity, wind, timezone, 7-day forecast
 */
export async function fetchWeather(lat, lon) {
  if (lat == null || lon == null) return null;
  const key = `weather_${Number(lat).toFixed(2)}_${Number(lon).toFixed(2)}`;
  return cachedFetch(
    key,
    async () => {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,wind_direction_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Weather data unavailable');
      return res.json();
    },
    10 * 60 * 1000
  );
}

/**
 * 6. Wikimedia Commons API — Photos with attribution & license metadata
 */
export async function fetchCommonsPhotos(query) {
  if (!query) return [];
  return cachedFetch(
    `commons_${query.toLowerCase()}`,
    async () => {
      const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
        `${query} landmark landscape`
      )}&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=800&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Wikimedia Commons unavailable');
      const json = await res.json();
      const pages = Object.values(json?.query?.pages || {});

      return pages
        .map((p) => {
          const info = p.imageinfo?.[0];
          if (!info) return null;
          if (!info.mime?.startsWith('image/') || info.mime === 'image/svg+xml') {
            return null;
          }
          const meta = info.extmetadata || {};
          return {
            id: p.pageid,
            title: (p.title || '').replace(/^File:/, '').replace(/\.[^.]+$/, ''),
            thumbUrl: info.thumburl || info.url,
            fullUrl: info.url,
            descriptionUrl: info.descriptionurl || '',
            artist: stripHtml(meta.Artist?.value || 'Wikimedia Commons contributor'),
            license: meta.LicenseShortName?.value || 'CC / Public Domain',
          };
        })
        .filter(Boolean)
        .slice(0, 9);
    },
    30 * 60 * 1000
  );
}
