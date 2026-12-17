const memoryCache = new Map();

/**
 * Fetch and cache async results in memory (and optionally sessionStorage) with TTL.
 */
export async function cachedFetch(key, fetcher, ttlMs = 15 * 60 * 1000) {
  const now = Date.now();

  if (memoryCache.has(key)) {
    const entry = memoryCache.get(key);
    if (now < entry.expiresAt) {
      return entry.data;
    }
    memoryCache.delete(key);
  }

  try {
    const raw = sessionStorage.getItem(`ee_cache_${key}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (now < parsed.expiresAt) {
        memoryCache.set(key, parsed);
        return parsed.data;
      }
      sessionStorage.removeItem(`ee_cache_${key}`);
    }
  } catch {
    // Ignore storage quota or serialization issues
  }

  const data = await fetcher();
  const entry = { data, expiresAt: now + ttlMs };
  memoryCache.set(key, entry);

  try {
    sessionStorage.setItem(`ee_cache_${key}`, JSON.stringify(entry));
  } catch {
    // Ignore sessionStorage quota errors
  }

  return data;
}
