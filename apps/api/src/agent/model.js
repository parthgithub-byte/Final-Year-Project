import mongoose from "mongoose";
import { INVESTIGATION_STATUSES } from "@fraud/shared";

// One run of the agent on a case. `steps` is the trace the UI draws as a timeline:
// one entry per graph node, written live as the run goes.
const stepSchema = new mongoose.Schema(
  {
    id: String, // e.g. "3-searchPolicies"
    node: String,
    label: String,
    group: String, // nodes that ran in parallel share a group
    kind: { type: String, enum: ["tool", "check", "llm", "rule"], default: "tool" },
    status: { type: String, enum: ["running", "done", "failed"], default: "running" },
    startedAt: Date,
    endedAt: Date,
    ms: Number,
    input: Object,
    findings: Object,
    decision: String,
    summary: String, // only for LLM steps
  },
  { _id: false, minimize: false },
);

const investigationSchema = new mongoose.Schema(
  {
    caseId: { type: mongoose.Schema.Types.ObjectId, ref: "Case", index: true, required: true },
    status: { type: String, enum: INVESTIGATION_STATUSES, default: "queued" },
    startedBy: String,
    model: String,
    maxSteps: Number,
    steps: [stepSchema],
    assessment: Object,
    llm: Object, // { valid, attempts, error? }
    retrievedChunkIds: [String],
    citationsDropped: [Object],
    injections: [Object],
    decision: Object,
    error: String,
    finishedAt: Date,
  },
  { timestamps: true, minimize: false },
);

export const Investigation = mongoose.model("Investigation", investigationSchema);
