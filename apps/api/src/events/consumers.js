import { EVENT_TYPES } from "@fraud/shared";
import { subscribe } from "./bus.js";
import { scoreTransaction } from "../scoring/score.js";

// Wires the modules together through events. Called once when the app is created.
let started = false;

export function startConsumers() {
  if (started) return;
  started = true;
  subscribe(EVENT_TYPES.TXN_CREATED, ({ txnId }) => scoreTransaction(txnId));
}
