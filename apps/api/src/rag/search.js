// Hybrid search lives here (vector + keyword, merged with RRF).
// Ingest calls invalidateIndex() whenever chunks change, so the next search reloads them.
let cache = null;

export function invalidateIndex() {
  cache = null;
}

export function getCache() {
  return cache;
}
