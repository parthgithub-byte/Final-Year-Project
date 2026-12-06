// Retrieval evaluation: 20 questions with a known answer passage (scripts/kb-seed/eval-questions.json).
// For each mode (vector, keyword, hybrid) it reports hit@1, hit@3, hit@5 and MRR.
//   npm run seed:kb && npm run eval:rag
//
// A result counts as relevant only if it comes from the expected file AND contains the
// expected phrase, so "right document, wrong passage" is a miss. The looser file-level
// numbers are printed too.
import { readFileSync } from "node:fs";
import { config } from "../apps/api/src/config.js";
import { connectDB, disconnectDB } from "../apps/api/src/db.js";
import { searchKb } from "../apps/api/src/rag/search.js";

const questions = JSON.parse(readFileSync(new URL("./kb-seed/eval-questions.json", import.meta.url), "utf8"));
const MODES = ["vector", "keyword", "hybrid"];
const K = 5;
const norm = (s) => s.toLowerCase().replace(/\s+/g, " ");

function score(results, q, strict) {
  const rank = results.findIndex(
    (r) => r.source === q.file && (!strict || norm(r.text).includes(norm(q.phrase))),
  );
  return rank === -1 ? null : rank + 1;
}

function summarise(ranks) {
  const n = ranks.length;
  const hit = (k) => ranks.filter((r) => r && r <= k).length / n;
  const mrr = ranks.reduce((s, r) => s + (r ? 1 / r : 0), 0) / n;
  return { "hit@1": hit(1), "hit@3": hit(3), "hit@5": hit(5), MRR: mrr };
}

async function main() {
  await connectDB(config.MONGO_URI);
  console.log(
    `${questions.length} questions, embeddings: ${config.EMBEDDINGS === "hash" ? "hash (offline)" : config.EMBEDDING_MODEL}\n`,
  );

  const rows = [];
  const misses = [];
  for (const mode of MODES) {
    const strict = [];
    const loose = [];
    for (const q of questions) {
      const results = await searchKb({ query: q.q, mode, k: K });
      if (!results.length) throw new Error("The knowledge base is empty, run `npm run seed:kb` first");
      strict.push(score(results, q, true));
      loose.push(score(results, q, false));
      if (mode === "hybrid" && !strict.at(-1))
        misses.push(
          `${q.q}\n    expected ${q.file}, got ${results
            .slice(0, 3)
            .map((r) => r.source)
            .join(", ")}`,
        );
    }
    rows.push({ mode, level: "passage", ...summarise(strict) });
    rows.push({ mode, level: "file", ...summarise(loose) });
  }

  const fmt = (x) => (typeof x === "number" ? x.toFixed(2) : x);
  console.log("mode     level    hit@1  hit@3  hit@5  MRR");
  for (const r of rows) {
    console.log(
      `${r.mode.padEnd(8)} ${r.level.padEnd(8)} ${["hit@1", "hit@3", "hit@5", "MRR"].map((k) => fmt(r[k]).padStart(5)).join("  ")}`,
    );
  }
  if (misses.length) console.log(`\nhybrid passage misses:\n  ${misses.join("\n  ")}`);
  await disconnectDB();
}

main().catch(async (err) => {
  console.error("eval:rag failed:", err.message);
  await disconnectDB();
  process.exit(1);
});
