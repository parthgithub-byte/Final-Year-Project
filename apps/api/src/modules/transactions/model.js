import mongoose from "mongoose";
import { CHANNELS } from "@fraud/shared";

const transactionSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    channel: { type: String, enum: CHANNELS, required: true },
    beneficiaryId: { type: String, required: true },
    deviceId: { type: String, required: true },
    ip: String,
    ipCity: String,
    note: String, // written by the customer, never trusted
    timestamp: { type: Date, default: Date.now, index: true },

    // filled in by the scorer after txn.created
    riskScore: { type: Number, default: null },
    ruleScore: { type: Number, default: null },
    anomalyScore: { type: Number, default: null },
    flags: { type: [String], default: [] },
    scoring: { type: Object, default: null }, // per-rule breakdown and model version
    flagged: { type: Boolean, default: false, index: true },
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", default: null },
  },
  { timestamps: true },
);

export const Transaction = mongoose.model("Transaction", transactionSchema);
