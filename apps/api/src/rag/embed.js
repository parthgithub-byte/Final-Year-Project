// Text -> 384-dim unit vector.
// "local": all-MiniLM-L6-v2 through transformers.js, running inside Node (one ~90 MB
//          download on first use, cached afterwards; no external API, no data leaves).
// "hash":  a tiny bag-of-words hash embedding. Not semantic, but deterministic and
//          offline, so the tests do not need the model download.
import { config } from "../config.js";

export const DIMS = 384;
let extractor; // the model is loaded once and reused

async function localEmbed(texts) {
  if (!extractor) {
    const { pipeline } = await import("@huggingface/transformers");
    extractor = pipeline("feature-extraction", config.EMBEDDING_MODEL, { dtype: "fp32" });
  }
  const model = await extractor;
  const out = await model(texts, { pooling: "mean", normalize: true });
  return out.tolist();
}

export function hashEmbed(text) {
  const v = new Array(DIMS).fill(0);
  const words = text.toLowerCase().match(/[a-z0-9-]{2,}/g) ?? [];
  for (const w of words) {
    let h = 2166136261;
    for (let i = 0; i < w.length; i++) h = Math.imul(h ^ w.charCodeAt(i), 16777619);
    v[(h >>> 0) % DIMS] += 1;
  }
  return normalize(v);
}

export async function embed(texts) {
  if (config.EMBEDDINGS === "hash") return texts.map(hashEmbed);
  const out = [];
  for (let i = 0; i < texts.length; i += 32) out.push(...(await localEmbed(texts.slice(i, i + 32))));
  return out;
}

export async function embedOne(text) {
  return (await embed([text]))[0];
}

function normalize(v) {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

// vectors are unit length, so the dot product is the cosine
export function cosine(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
