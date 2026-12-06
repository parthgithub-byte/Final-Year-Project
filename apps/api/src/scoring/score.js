import { readFileSync, existsSync } from "node:fs";
import { EVENT_TYPES } from "@fraud/shared";
import { config } from "../config.js";
import { extractFeatures, toVector, FEATURES } from "./features.js";
import { ruleScore } from "./rules.js";
import { score as forestScore } from "./isolationForest.js";
import { Transaction } from "../modules/transactions/model.js";
import { Customer } from "../modules/customers/model.js";
import { Case } from "../modules/cases/model.js";
import { publish } from "../events/bus.js";
import { audit } from "../security/audit.js";

export const MODEL_PATH = new URL("../../models/iforest.json", import.meta.url);

// Aggregation weights (report: rule 0.4, anomaly 0.4, network 0.2 later).
// Only the scores we actually have are averaged, so a missing model does not drag R down.
const WEIGHTS = { rule: 0.4, anomaly: 0.4 };

let model; // undefined = not loaded yet, null = unusable (rules-only mode)

export function loadModel(path = MODEL_PATH) {
  model = null;
  if (!existsSync(path)) {
    console.warn("[scoring] no Isolation Forest model found, running rules-only");
    return model;
  }
  const m = JSON.parse(readFileSync(path, "utf8"));
  if (JSON.stringify(m.features) !== JSON.stringify(FEATURES)) {
    console.warn("[scoring] model features do not match, running rules-only");
    return model;
  }
  model = m;
  return model;
}

export function setModel(m) {
  model = m;
}

// R = sum(w_j * x_j) / sum(w_j) over the available scores
export function aggregate(scores) {
  let num = 0;
  let den = 0;
  for (const [name, value] of Object.entries(scores)) {
    if (value == null) continue;
    num += WEIGHTS[name] * value;
    den += WEIGHTS[name];
  }
  return den ? Math.round((num / den) * 1000) / 1000 : 0;
}

// Pure part: no database, easy to unit test.
export function computeRisk(txn, customer, history) {
  if (model === undefined) loadModel();
  const features = extractFeatures(txn, customer, history);
  const rules = ruleScore(features);
  const anomaly = model ? forestScore(model, toVector(features)) : null;
  return {
    riskScore: aggregate({ rule: rules.score, anomaly }),
    ruleScore: rules.score,
    anomalyScore: anomaly,
    flags: rules.flags,
    scoring: {
      rules: rules.breakdown,
      features,
      modelVersion: model?.version ?? null,
      degraded: !model, // rules-only mode is visible on the transaction
      threshold: config.RISK_THRESHOLD,
    },
  };
}

// Algorithm 1: score, save, publish txn.scored, and open a case when R >= tau.
export async function scoreTransaction(txnId) {
  const txn = await Transaction.findById(txnId);
  if (!txn) return null;
  const customer = await Customer.findOne({ customerId: txn.customerId }).lean();
  const since = new Date(new Date(txn.timestamp).getTime() - 24 * 3600 * 1000);
  const history = await Transaction.find({
    customerId: txn.customerId,
    _id: { $ne: txn._id },
    timestamp: { $gte: since, $lt: txn.timestamp },
  }).lean();

  const risk = computeRisk(txn, customer, history);
  txn.set({ ...risk, flagged: risk.riskScore >= config.RISK_THRESHOLD });
  await txn.save();
  await publish(
    EVENT_TYPES.TXN_SCORED,
    { txnId: String(txn._id), riskScore: risk.riskScore, ruleScore: risk.ruleScore, anomalyScore: risk.anomalyScore, flags: risk.flags },
    "scoring",
  );

  if (!txn.flagged) return txn;

  // A burst of flagged payments (e.g. a mule's outflows) belongs in one case, not five:
  // attach to the customer's open auto-case from the last 24h if there is one.
  const open = await Case.findOne({
    customerId: txn.customerId,
    source: "auto",
    status: "open",
    createdAt: { $gte: new Date(Date.now() - 24 * 3600 * 1000) },
  });
  if (open) {
    open.transactionIds.push(txn._id);
    open.riskScore = Math.max(open.riskScore, risk.riskScore);
    if (open.riskScore >= 0.85) open.priority = "high";
    await open.save();
    txn.caseId = open._id;
    await txn.save();
    await audit.log({
      actor: "scoring",
      action: "case.updated",
      entityType: "case",
      entityId: open._id,
      details: { ref: open.ref, addedTxnId: String(txn._id), riskScore: risk.riskScore },
    });
    return txn;
  }

  const doc = await Case.create({
    customerId: txn.customerId,
    transactionIds: [txn._id],
    riskScore: risk.riskScore,
    priority: risk.riskScore >= 0.85 ? "high" : "medium",
    source: "auto",
    createdBy: "scoring",
    summary: `Auto-created: risk ${risk.riskScore} (rules ${risk.ruleScore}, anomaly ${risk.anomalyScore ?? "n/a"}). Flags: ${risk.flags.join(", ") || "none"}.`,
  });
  txn.caseId = doc._id;
  await txn.save();
  await publish(
    EVENT_TYPES.CASE_CREATED,
    { caseId: String(doc._id), ref: doc.ref, txnId: String(txn._id), riskScore: risk.riskScore },
    "scoring",
  );
  await audit.log({
    actor: "scoring",
    action: "case.created",
    entityType: "case",
    entityId: doc._id,
    details: { ref: doc.ref, source: "auto", txnId: String(txn._id), riskScore: risk.riskScore },
  });
  return txn;
}
