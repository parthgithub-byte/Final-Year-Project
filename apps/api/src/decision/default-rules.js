import { Rule } from "../modules/rules/model.js";

// The starting rule set. Signal-based rules come first, so a takeover is held on the
// scorer's evidence even if the model was fooled; closing needs both the model's view
// AND a low risk score, so text alone can never close a risky case.
export const DEFAULT_RULES = [
  {
    ruleId: "R-ATO-SIGNALS",
    name: "Takeover signals: hold",
    description: "New device plus a high amount to a new payee, with risk at or above 0.7.",
    priority: 10,
    conditions: [
      { field: "case.signals.newDevice", op: "eq", value: true },
      { field: "case.signals.newBeneficiaryHighAmount", op: "eq", value: true },
      { field: "case.riskScore", op: "gte", value: 0.7 },
    ],
    outcome: "hold",
    requiresApproval: true,
  },
  {
    ruleId: "R-ATO-ASSESSED",
    name: "Assessed takeover: hold",
    priority: 20,
    conditions: [
      { field: "assessment.fraudPattern", op: "eq", value: "account_takeover" },
      { field: "case.riskScore", op: "gte", value: 0.6 },
    ],
    outcome: "hold",
    requiresApproval: true,
  },
  {
    ruleId: "R-FRAUD-HOLD",
    name: "Beneficiary fraud or social engineering: hold",
    priority: 25,
    conditions: [
      { field: "assessment.fraudPattern", op: "in", value: ["beneficiary_fraud", "social_engineering"] },
    ],
    outcome: "hold",
    requiresApproval: true,
  },
  {
    ruleId: "R-INSUFFICIENT",
    name: "Not enough evidence: escalate",
    priority: 30,
    conditions: [{ field: "assessment.evidenceSufficiency", op: "eq", value: "insufficient" }],
    outcome: "escalate",
    requiresApproval: false,
  },
  {
    ruleId: "R-MULE",
    name: "Mule account: escalate",
    priority: 40,
    conditions: [{ field: "assessment.fraudPattern", op: "eq", value: "mule_account" }],
    outcome: "escalate",
    requiresApproval: false,
  },
  {
    ruleId: "R-CLEAR",
    name: "No fraud and low risk: close",
    priority: 50,
    conditions: [
      { field: "assessment.fraudPattern", op: "eq", value: "none" },
      { field: "assessment.recommendedAction", op: "eq", value: "close" },
      { field: "case.riskScore", op: "lte", value: 0.5 },
    ],
    outcome: "close",
    requiresApproval: false,
  },
];

export async function ensureDefaultRules() {
  if (await Rule.exists({})) return;
  await Rule.insertMany(DEFAULT_RULES.map((r) => ({ ...r, version: 1, active: true, createdBy: "system" })));
}
