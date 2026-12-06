// PII masking (report 7.x): before any model call, names, account numbers, phone numbers,
// emails and IP addresses become stable tokens like [ACCT_1]. The same value always gets
// the same token within one run, so the model can still reason ("the same account twice").
// The map lives only in memory for that run; unmask() restores values for display.

const PATTERNS = [
  // order matters: emails before anything else that could match inside them
  ["EMAIL", /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g],
  ["IP", /\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
  ["CARD", /\b(?:\d{4}[ -]?){3}\d{4}\b/g],
  ["AADHAAR", /\b\d{4}[ -]\d{4}[ -]\d{4}\b/g],
  ["PHONE", /(?:\+91[ -]?)?\b[6-9]\d{9}\b/g],
  ["ACCT", /\b\d{9,18}\b/g],
  ["PAN", /\b[A-Z]{5}\d{4}[A-Z]\b/g],
];

// map: { values: Map(original -> token), counters: { KIND: n } }
export function createPiiMap() {
  return { values: new Map(), counters: {} };
}

function tokenFor(map, kind, value) {
  const key = value.trim();
  if (!map.values.has(key)) {
    map.counters[kind] = (map.counters[kind] ?? 0) + 1;
    map.values.set(key, `[${kind}_${map.counters[kind]}]`);
  }
  return map.values.get(key);
}

// Names are not found by regex: the caller registers the ones it knows (customer name etc.).
export function registerNames(map, names) {
  for (const n of names.filter(Boolean)) tokenFor(map, "NAME", n);
}

export function maskPII(text, map = createPiiMap()) {
  if (text == null) return text;
  let out = String(text);
  // known names first, longest first so "Riya Kulkarni" wins over "Riya"
  const names = [...map.values.entries()]
    .filter(([, t]) => t.startsWith("[NAME_"))
    .sort((a, b) => b[0].length - a[0].length);
  for (const [name, token] of names) out = out.replace(new RegExp(escape(name), "gi"), token);
  for (const [kind, re] of PATTERNS) out = out.replace(re, (m) => tokenFor(map, kind, m));
  return out;
}

// Masks every string inside an object or array (for JSON tool results).
export function maskDeep(value, map) {
  if (typeof value === "string") return maskPII(value, map);
  if (Array.isArray(value)) return value.map((v) => maskDeep(v, map));
  if (value && typeof value === "object" && !(value instanceof Date)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, maskDeep(v, map)]));
  }
  return value;
}

export function unmask(text, map) {
  if (text == null) return text;
  let out = String(text);
  for (const [value, token] of map.values) out = out.split(token).join(value);
  return out;
}

export function unmaskDeep(value, map) {
  if (typeof value === "string") return unmask(value, map);
  if (Array.isArray(value)) return value.map((v) => unmaskDeep(v, map));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, unmaskDeep(v, map)]));
  }
  return value;
}

function escape(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
