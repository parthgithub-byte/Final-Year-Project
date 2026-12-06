// Trains the Isolation Forest on synthetic normal behaviour and saves it as versioned JSON.
// No database needed. Same seed => same model file (test T2).
//   npm run train:iforest
import { writeFileSync, mkdirSync } from "node:fs";
import { train, score } from "../apps/api/src/scoring/isolationForest.js";
import { extractFeatures, toVector, FEATURES } from "../apps/api/src/scoring/features.js";
import { makeRandom, makeCustomers, normalHistory } from "./lib/synthetic.js";

const SEED = 42;
const VERSION = "1.0.0";
const OUT = new URL("../apps/api/models/iforest.json", import.meta.url);

const r = makeRandom(SEED);
const end = Date.UTC(2026, 9, 1);
const rows = [];
for (const c of makeCustomers(200, r)) {
  const history = normalHistory(c, 30, 3, end, r);
  history.forEach((t, i) => rows.push(toVector(extractFeatures(t, c, history.slice(0, i)))));
}

const model = train(rows, { trees: 100, sampleSize: 256, seed: SEED, features: FEATURES, version: VERSION });
model.trainedOn = rows.length;

mkdirSync(new URL(".", OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(model));

// quick sanity check: a typical row vs an obvious takeover-style row
const normal = score(model, rows[0]);
const odd = score(model, [Math.log1p(8), 4, 6, 1, 1, 2, 1]);
console.log(`trained on ${rows.length} rows, ${model.trees} trees, psi=${model.sampleSize}`);
console.log(`score(normal)=${normal}  score(takeover-like)=${odd}`);
console.log("saved apps/api/models/iforest.json");
