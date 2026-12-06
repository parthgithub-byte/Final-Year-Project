import { createHash } from "node:crypto";
import { AuditEntry } from "../modules/audit/model.js";

const GENESIS = "0".repeat(64);

// JSON with sorted keys at every level, so the same entry always hashes the same way.
export function canonicalJSON(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJSON).join(",")}]`;
  if (value && typeof value === "object") {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJSON(value[k])}`).join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

// h_n = SHA256(h_{n-1} || canon(e_n))
export function hashEntry(prevHash, entry) {
  const { seq, ts, actor, action, entityType, entityId, details } = entry;
  const body = canonicalJSON({
    seq,
    ts,
    actor,
    action,
    entityType,
    entityId: entityId ?? null,
    details: details ?? {},
  });
  return createHash("sha256")
    .update(prevHash + body)
    .digest("hex");
}

// Writes are chained one after another; two parallel writes must not grab the same seq.
let queue = Promise.resolve();

async function append({ actor = "system", action, entityType, entityId, details = {} }) {
  const last = await AuditEntry.findOne().sort({ seq: -1 }).lean();
  const entry = {
    seq: last ? last.seq + 1 : 0,
    ts: new Date().toISOString(),
    actor,
    action,
    entityType,
    entityId: entityId ? String(entityId) : undefined,
    // round-trip through JSON so ObjectIds and Dates hash the same way they are stored
    details: JSON.parse(JSON.stringify(details)),
  };
  entry.prevHash = last ? last.hash : GENESIS;
  entry.hash = hashEntry(entry.prevHash, entry);
  return AuditEntry.create(entry);
}

// Recomputes the whole chain. Any edited, removed or reordered entry breaks it from that point on.
export async function verifyChain() {
  const entries = await AuditEntry.find().sort({ seq: 1 }).lean();
  let prevHash = GENESIS;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.seq !== i) return { valid: false, brokenAt: i, reason: "missing entry", checked: i };
    if (e.prevHash !== prevHash)
      return { valid: false, brokenAt: e.seq, reason: "previous hash mismatch", checked: i };
    if (hashEntry(prevHash, e) !== e.hash)
      return { valid: false, brokenAt: e.seq, reason: "entry was modified", checked: i };
    prevHash = e.hash;
  }
  return { valid: true, brokenAt: null, checked: entries.length };
}

export const audit = {
  log(entry) {
    const run = queue.then(() => append(entry));
    queue = run.catch(() => {}); // a failed write must not block the ones after it
    return run;
  },
};
