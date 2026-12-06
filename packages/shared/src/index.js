import { z } from "zod";

// Shared contracts used by the API, the agent and the web app.
// Contracts are frozen after Day 1: changes go through P1 and must update docs/contracts.md too.

// ---------- constants ----------

export const ROLES = ["user", "investigator"];
export const CHANNELS = ["UPI", "NETBANKING", "CARD"];
export const CASE_STATUSES = ["open", "investigating", "pending_approval", "closed"];
export const PRIORITIES = ["low", "medium", "high"];
export const OUTCOMES = ["hold", "escalate", "close"];
export const FRAUD_PATTERNS = [
  "account_takeover",
  "mule_account",
  "beneficiary_fraud",
  "social_engineering",
  "none",
  "unknown",
];
export const EVIDENCE_LEVELS = ["sufficient", "partial", "insufficient"];
export const INVESTIGATION_STATUSES = ["queued", "running", "completed", "failed"];

export const EVENT_TYPES = {
  TXN_CREATED: "txn.created",
  TXN_SCORED: "txn.scored",
  CASE_CREATED: "case.created",
  INVESTIGATION_STARTED: "investigation.started",
  INVESTIGATION_COMPLETED: "investigation.completed",
  INVESTIGATION_FAILED: "investigation.failed",
  DECISION_MADE: "decision.made",
  ACTION_EXECUTED: "action.executed",
};

// ---------- request bodies (what clients may send) ----------

export const Login = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const CustomerInput = z.object({
  customerId: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  accountNumber: z.string().optional(),
  segment: z.enum(["retail", "salaried", "business", "student"]).default("retail"),
  accountAgeDays: z.number().int().nonnegative().default(365),
  riskTier: z.enum(["low", "medium", "high"]).default("low"),
  homeCity: z.string().default("Pune"),
  avgAmount: z.number().nonnegative().default(5000),
  devices: z.array(z.string()).default([]),
  knownBeneficiaries: z.array(z.string()).default([]),
});

export const TransactionInput = z.object({
  customerId: z.string().min(1),
  amount: z.number().positive(),
  currency: z.string().length(3).default("INR"),
  channel: z.enum(CHANNELS),
  beneficiaryId: z.string().min(1),
  deviceId: z.string().min(1),
  ip: z.string().default("0.0.0.0"),
  ipCity: z.string().optional(),
  note: z.string().max(500).optional(), // free text from the customer: always treated as untrusted
  timestamp: z.coerce.date().optional(),
});

export const CaseInput = z.object({
  customerId: z.string().min(1),
  transactionIds: z.array(z.string()).default([]),
  priority: z.enum(PRIORITIES).default("medium"),
  riskScore: z.number().min(0).max(1).default(0),
  summary: z.string().max(2000).optional(),
});

export const CaseUpdate = z.object({
  priority: z.enum(PRIORITIES).optional(),
  summary: z.string().max(2000).optional(),
  status: z.enum(["open", "closed"]).optional(), // other statuses are driven by the workflow, not by hand
});

export const RuleCondition = z.object({
  field: z.string(), // e.g. "assessment.fraudPattern" or "case.riskScore"
  op: z.enum(["eq", "neq", "gte", "lte", "in"]),
  value: z.any(),
});

export const RuleInput = z.object({
  name: z.string().min(1),
  priority: z.number().int().min(1), // lower number is checked first
  conditions: z.array(RuleCondition).min(1), // all must hold
  outcome: z.enum(OUTCOMES),
  requiresApproval: z.boolean().default(false),
});

export const ApprovalInput = z.object({
  comment: z.string().max(500).optional(),
});

// ---------- objects produced by the system ----------

export const Citation = z.object({
  chunkId: z.string(),
  quote: z.string(),
});

// What the agent returns. The LLM fills it, Zod checks it, decide() acts on it.
export const Assessment = z.object({
  fraudPattern: z.enum(FRAUD_PATTERNS),
  priority: z.enum(PRIORITIES),
  evidenceSufficiency: z.enum(EVIDENCE_LEVELS),
  recommendedAction: z.enum(OUTCOMES),
  summary: z.string(),
  citations: z.array(Citation),
  confidence: z.number().min(0).max(1),
});

// Used when the model output cannot be trusted (invalid twice, or the run is cut short).
export const FALLBACK_ASSESSMENT = {
  fraudPattern: "unknown",
  priority: "medium",
  evidenceSufficiency: "insufficient",
  recommendedAction: "escalate",
  summary: "The model output could not be validated, so the case is escalated for manual review.",
  citations: [],
  confidence: 0,
};

export const Chunk = z.object({
  chunkId: z.string(),
  text: z.string(),
  source: z.string(),
  page: z.number().int(),
  score: z.number(),
});

export const Decision = z.object({
  outcome: z.enum(OUTCOMES),
  requiresApproval: z.boolean(),
  ruleId: z.string().nullable(),
  ruleVersion: z.number().int().nullable(),
  reasons: z.array(z.string()),
});

export const AuditEntry = z.object({
  seq: z.number().int().nonnegative(),
  ts: z.string(),
  actor: z.string(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().optional(),
  details: z.record(z.unknown()),
  prevHash: z.string(),
  hash: z.string(),
});
