import { EVENT_TYPES } from "@fraud/shared";
import { subscribe } from "./bus.js";
import { scoreTransaction } from "../scoring/score.js";
import { onAssessment } from "../agent/investigate.js";
import { applyDecision } from "../decision/service.js";

// Wires the modules together. Called once when the app is created.
let started = false;

export function startConsumers() {
  if (started) return;
  started = true;
  subscribe(EVENT_TYPES.TXN_CREATED, ({ txnId }) => scoreTransaction(txnId));
  // agent assessment -> deterministic rules -> approval or simulated action
  onAssessment(applyDecision);
}
