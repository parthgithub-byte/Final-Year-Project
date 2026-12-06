// The decision engine. A PURE function: same case facts + same assessment + same rules
// => same outcome and the same rule version, every time (test T4). No model, no I/O, no eval.
//
// Rules are data: { ruleId, version, priority, conditions: [{ field, op, value }], outcome, requiresApproval }.
// They are checked from the lowest priority number up; the first rule whose conditions ALL hold wins.
// If none matches, the safe default is to escalate to a person.

export const DEFAULT_DECISION = {
  outcome: "escalate",
  requiresApproval: false,
  ruleId: null,
  ruleVersion: null,
  reasons: ["No rule matched, so the case goes to a person (default escalate)."],
};

// reads "assessment.fraudPattern" out of { assessment: { fraudPattern } }
export function getField(facts, path) {
  return path.split(".").reduce((obj, key) => (obj == null ? undefined : obj[key]), facts);
}

const OPS = {
  eq: (a, b) => a === b,
  neq: (a, b) => a !== b,
  gte: (a, b) => typeof a === "number" && a >= b,
  lte: (a, b) => typeof a === "number" && a <= b,
  in: (a, b) => Array.isArray(b) && b.includes(a),
};

export function holds(condition, facts) {
  const op = OPS[condition.op];
  if (!op) return false; // unknown operator never matches
  return op(getField(facts, condition.field), condition.value);
}

function describe(c, facts) {
  const v = JSON.stringify(c.value);
  return `${c.field} ${c.op} ${v} (was ${JSON.stringify(getField(facts, c.field))})`;
}

// facts: { case: {...}, assessment: {...} } built by caseFactsForRules()
export function decide(facts, rules) {
  const ordered = [...rules]
    .filter((r) => r.active !== false)
    .sort((a, b) => a.priority - b.priority || String(a.ruleId).localeCompare(String(b.ruleId)));

  for (const rule of ordered) {
    if (rule.conditions.length && rule.conditions.every((c) => holds(c, facts))) {
      return {
        outcome: rule.outcome,
        requiresApproval: Boolean(rule.requiresApproval),
        ruleId: rule.ruleId,
        ruleVersion: rule.version,
        reasons: [
          `Rule "${rule.name}" (${rule.ruleId} v${rule.version}) matched:`,
          ...rule.conditions.map((c) => describe(c, facts)),
        ],
      };
    }
  }
  return { ...DEFAULT_DECISION, reasons: [...DEFAULT_DECISION.reasons] };
}

// The facts rules can look at. Signals come from the scorer, not from the model, so a rule
// built on them cannot be talked out of its outcome by text in a note or a policy file.
export function caseFactsForRules(caseDoc, transactions, assessment, extra = {}) {
  const flags = new Set(transactions.flatMap((t) => t.flags ?? []));
  return {
    case: {
      riskScore: caseDoc.riskScore,
      priority: caseDoc.priority,
      source: caseDoc.source,
      payments: transactions.length,
      maxAmount: Math.max(0, ...transactions.map((t) => t.amount)),
      signals: {
        newDevice: flags.has("new_device"),
        newBeneficiaryHighAmount: flags.has("new_beneficiary_high_amount"),
        velocity: flags.has("velocity"),
        ipMismatch: flags.has("ip_mismatch"),
        oddHour: flags.has("odd_hour"),
      },
      injectionFlagged: Boolean(extra.injectionFlagged),
    },
    assessment,
  };
}
