import { readFileSync } from "node:fs";
import { createPiiMap, registerNames, maskDeep, maskPII } from "../security/pii.js";
import { wrapUntrusted, UNTRUSTED_RULE } from "../security/untrusted.js";

// Builds the messages sent to the model. This is where the two safety steps happen:
//   1. PII is masked (names, accounts, phones, emails, IPs become tokens)
//   2. free text (customer notes, policy passages) is wrapped as untrusted data
// Injection attempts found while wrapping are returned so they can be audited.

const SYSTEM = readFileSync(new URL("./prompts/assess.md", import.meta.url), "utf8").replace(
  "{{UNTRUSTED_RULE}}",
  UNTRUSTED_RULE,
);

export function newPiiMap(customer) {
  const map = createPiiMap();
  registerNames(map, [customer?.name]);
  return map;
}

// Facts only: what the scorer and history tools found, without any free text.
export function caseFacts(caseDoc, customer, history) {
  return {
    case: {
      ref: caseDoc.ref,
      riskScore: caseDoc.riskScore,
      priority: caseDoc.priority,
      source: caseDoc.source,
    },
    customer: customer && {
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      accountNumber: customer.accountNumber,
      segment: customer.segment,
      accountAgeDays: customer.accountAgeDays,
      homeCity: customer.homeCity,
      usualAmountINR: customer.avgAmount,
      knownDevices: customer.devices?.length,
      knownBeneficiaries: customer.knownBeneficiaries?.length,
    },
    flaggedPayments: (caseDoc.transactions ?? []).map((t) => ({
      amountINR: t.amount,
      channel: t.channel,
      beneficiaryId: t.beneficiaryId,
      deviceId: t.deviceId,
      ip: t.ip,
      ipCity: t.ipCity,
      at: t.timestamp,
      riskScore: t.riskScore,
      ruleScore: t.ruleScore,
      anomalyScore: t.anomalyScore,
      flags: t.flags,
    })),
    history30d: history,
  };
}

export function buildMessages({ facts, notes, chunks, map }) {
  const injections = [];
  const wrap = (text, label) => {
    const w = wrapUntrusted(maskPII(text, map), label);
    if (w.flagged) injections.push({ source: label, reasons: w.reasons });
    return w.text;
  };

  const noteBlock = notes.length
    ? notes.map((n) => wrap(n.text, `customer note on payment ${n.txnId}`)).join("\n")
    : "(none)";
  const passageBlock = chunks.length
    ? chunks
        .map(
          (c) =>
            `chunkId: ${c.chunkId} (${c.source}, page ${c.page})\n${wrap(c.text, `policy file ${c.source}`)}`,
        )
        .join("\n\n")
    : "(no passages found)";

  const user = [
    "## Case facts (from the bank's systems)",
    "```json",
    JSON.stringify(maskDeep(facts, map), null, 2),
    "```",
    "## Customer notes",
    noteBlock,
    "## Policy passages",
    passageBlock,
  ].join("\n");

  return {
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: user },
    ],
    injections,
  };
}
