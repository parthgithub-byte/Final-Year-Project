import mongoose from "mongoose";
import { CASE_STATUSES, PRIORITIES } from "@fraud/shared";

const caseSchema = new mongoose.Schema(
  {
    // short readable id for the UI, e.g. CR-M3K9Q2
    ref: { type: String, unique: true, default: newRef },
    customerId: { type: String, required: true, index: true },
    transactionIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Transaction" }],
    status: { type: String, enum: CASE_STATUSES, default: "open", index: true },
    priority: { type: String, enum: PRIORITIES, default: "medium", index: true },
    riskScore: { type: Number, default: 0 },
    summary: String,
    source: { type: String, enum: ["auto", "manual"], default: "manual" },
    createdBy: String,
    // filled by the decision engine after an investigation
    decision: { type: Object, default: null }, // { outcome, requiresApproval, ruleId, ruleVersion, reasons, decidedAt }
    approval: { type: Object, default: null }, // { approved, by, comment, at }
    resolution: { type: String, default: null }, // what the simulated action did
  },
  { timestamps: true },
);

function newRef() {
  const t = Date.now().toString(36).slice(-4);
  const r = Math.random().toString(36).slice(2, 4);
  return `CR-${(t + r).toUpperCase()}`;
}

export const Case = mongoose.model("Case", caseSchema);
