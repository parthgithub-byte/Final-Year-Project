import MiniSearch from "minisearch";
import { Chunk } from "../modules/policies/model.js";
import { embedOne, cosine } from "./embed.js";

// Hybrid retrieval (report Algorithm 2):
//   vector search  - cosine between the query embedding and every active chunk
//   keyword search - BM25 over the chunk text (minisearch), good at exact codes like "SOP-02"
//   merge          - Reciprocal Rank Fusion. We fuse ranks, not scores, because cosine and
//                    BM25 live on different scales and cannot be added directly.

export const RRF_K = 60;
const CANDIDATES = 20; // how deep each list goes before fusion (at least k)

// The active chunks (with vectors) and the keyword index are kept in memory and rebuilt
// lazily after any ingest/archive. A few thousand chunks fit easily.
let cache = null;
let cacheCount = -1;

export function invalidateIndex() {
  cache = null;
}

async function loadIndex() {
  // The seed script and other API processes write chunks without calling invalidateIndex here,
  // so a cheap count check catches a knowledge base that changed under us.
  const count = await Chunk.countDocuments({ active: true });
  if (cache && cacheCount !== count) cache = null;
  cacheCount = count;
  if (!cache) {
    cache = (async () => {
      const chunks = await Chunk.find({ active: true }).select("+embedding").lean();
      const mini = new MiniSearch({
        idField: "chunkId",
        fields: ["text", "title", "section", "code"],
        storeFields: [],
        searchOptions: { boost: { code: 3, title: 2, section: 1.5 }, prefix: true, fuzzy: 0.1 },
      });
      mini.addAll(chunks);
      return { chunks, byId: new Map(chunks.map((c) => [c.chunkId, c])), mini };
    })().catch((err) => {
      cache = null; // let the next search try again
      throw err;
    });
  }
  return cache;
}

function matches(chunk, filters = {}) {
  for (const key of ["docType", "code", "slug"]) {
    if (filters[key] && chunk[key] !== filters[key]) return false;
  }
  return true;
}

async function vectorRank(index, query, filters, depth = CANDIDATES) {
  const q = await embedOne(query);
  return index.chunks
    .filter((c) => matches(c, filters))
    .map((c) => ({ id: c.chunkId, score: cosine(q, c.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, depth);
}

function keywordRank(index, query, filters, depth = CANDIDATES) {
  return index.mini
    .search(query, { filter: (r) => matches(index.byId.get(r.id), filters) })
    .slice(0, depth)
    .map((r) => ({ id: r.id, score: r.score }));
}

// RRF: score(d) = sum over lists of 1 / (k + rank), rank starting at 1.
// Lists are arrays of ids, best first. Returns [{ id, score, ranks }] best first.
export function rrf(lists, k = RRF_K) {
  const scores = new Map();
  lists.forEach((list, li) => {
    list.forEach((id, i) => {
      const entry = scores.get(id) ?? { id, score: 0, ranks: lists.map(() => null) };
      entry.score += 1 / (k + i + 1);
      entry.ranks[li] = i + 1;
      scores.set(id, entry);
    });
  });
  // ties broken by id so the order is stable
  return [...scores.values()].sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}

// The one function the agent and the /kb/search route use.
// Returns Chunk[]: { chunkId, text, source, page, score, ... } best first.
export async function searchKb({ query, filters = {}, k = 5, mode = "hybrid" }) {
  if (!query?.trim()) return [];
  const index = await loadIndex();
  const depth = Math.max(CANDIDATES, k);

  let ranked;
  if (mode === "vector") {
    ranked = (await vectorRank(index, query, filters, depth)).map((r) => ({ ...r, ranks: [1, null] }));
  } else if (mode === "keyword") {
    ranked = keywordRank(index, query, filters, depth).map((r) => ({ ...r, ranks: [null, 1] }));
  } else {
    const [vec, kw] = [
      await vectorRank(index, query, filters, depth),
      keywordRank(index, query, filters, depth),
    ];
    ranked = rrf([vec.map((r) => r.id), kw.map((r) => r.id)]);
  }

  return ranked.slice(0, k).map((r) => {
    const c = index.byId.get(r.id);
    return {
      chunkId: c.chunkId,
      text: c.text,
      source: c.source,
      page: c.page,
      score: Math.round(r.score * 10000) / 10000,
      title: c.title,
      section: c.section,
      code: c.code,
      docType: c.docType,
      ...(mode === "hybrid" && { vectorRank: r.ranks[0], keywordRank: r.ranks[1] }),
    };
  });
}
