import mongoose from "mongoose";
import { OUTCOMES } from "@fraud/shared";

// Versioned decision rules. Editing a rule never changes a stored version: it adds
// version + 1 and deactivates the old one, so every past decision can name the exact
// rule version that produced it.
const ruleSchema = new mongoose.Schema(
  {
    ruleId: { type: String, required: true }, // stable across versions, e.g. R-ATO-HOLD
    version: { type: Number, required: true },
    name: { type: String, required: true },
    description: String,
    priority: { type: Number, required: true },
    conditions: [{ field: String, op: String, value: mongoose.Schema.Types.Mixed, _id: false }],
    outcome: { type: String, enum: OUTCOMES, required: true },
    requiresApproval: { type: Boolean, default: false },
    active: { type: Boolean, default: true, index: true },
    createdBy: String,
  },
  { timestamps: true },
);
ruleSchema.index({ ruleId: 1, version: 1 }, { unique: true });

export const Rule = mongoose.model("Rule", ruleSchema);
