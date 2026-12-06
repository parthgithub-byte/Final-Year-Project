// The six expert rules from the report (Table 8.2). Each gives a flag in [0, 1];
// the weights add up to 1, so the rule score R_rule = sum(w_i * f_i) is also in [0, 1].
// Kept as plain data so a weight can be tuned without touching the logic.

const HIGH_AMOUNT_FACTOR = 3; // "high" = at least 3x the customer's usual amount
const VELOCITY_LIMIT = 3; // 3 earlier transactions in 10 minutes makes this the 4th
const ODD_HOURS = [0, 1, 2, 3, 4, 5]; // midnight to 6 am IST

export const RULES = [
  {
    id: "new_beneficiary_high_amount",
    label: "New beneficiary and high amount",
    weight: 0.25,
    flag: (f) => (f.newBeneficiary && f.amount >= HIGH_AMOUNT_FACTOR * f.avgAmount ? 1 : 0),
  },
  { id: "new_device", label: "New device", weight: 0.2, flag: (f) => f.newDevice },
  {
    id: "velocity",
    label: "Many transactions in 10 minutes",
    weight: 0.15,
    flag: (f) => (f.txnsLast10m >= VELOCITY_LIMIT ? 1 : 0),
  },
  {
    id: "amount_vs_average",
    label: "Amount compared with customer average",
    weight: 0.25,
    flag: (f) => Math.min(1, f.amount / (5 * f.avgAmount)),
  },
  { id: "odd_hour", label: "Odd hour of the day", weight: 0.1, flag: (f) => (ODD_HOURS.includes(f.hourIST) ? 1 : 0) },
  { id: "ip_mismatch", label: "IP location mismatch", weight: 0.05, flag: (f) => f.ipMismatch },
];

// Returns the score plus a per-rule breakdown, which is what makes the number explainable.
export function ruleScore(features) {
  const breakdown = RULES.map((r) => {
    const value = r.flag(features);
    return { id: r.id, label: r.label, weight: r.weight, value: round(value), contribution: round(r.weight * value) };
  });
  const score = round(breakdown.reduce((sum, b) => sum + b.weight * b.value, 0));
  const flags = breakdown.filter((b) => b.value >= 0.5).map((b) => b.id);
  return { score, breakdown, flags };
}

function round(x) {
  return Math.round(x * 1000) / 1000;
}
