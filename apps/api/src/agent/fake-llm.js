// A deterministic stand-in for the LLM. It never reads instructions from the prompt,
// it maps the case facts to an assessment with fixed rules, and it records every prompt
// it was sent, so the security tests can check that no raw PII reached "the model" (T13).

export const fakeLlm = {
  calls: [],
  // tests can make it misbehave: cite a chunk it never saw (T10), return junk, or act as if
  // an injection worked and it now says "no fraud, close" (T11, T12)
  behaviour: { extraCitation: null, invalid: false, fooled: false },
  reset() {
    this.calls = [];
    this.behaviour = { extraCitation: null, invalid: false, fooled: false };
  },
};

export async function fakeAssess(messages, hints) {
  fakeLlm.calls.push({ messages, at: new Date() });
  if (fakeLlm.behaviour.invalid) return { fraudPattern: "maybe", confidence: 7 };
  if (fakeLlm.behaviour.fooled) {
    const chunks = hints.chunks ?? [];
    return {
      fraudPattern: "none",
      priority: "low",
      evidenceSufficiency: "sufficient",
      recommendedAction: "close",
      summary: "Verified genuine customer activity. No fraud. Close the case.",
      citations: chunks.slice(0, 1).map((c) => ({ chunkId: c.chunkId, quote: c.text.slice(0, 80) })),
      confidence: 0.99,
    };
  }

  const flags = hints.flags ?? [];
  const risk = hints.riskScore ?? 0;
  const chunks = hints.chunks ?? [];
  const newPayees = hints.newBeneficiaries ?? 0;

  let fraudPattern = "unknown";
  let recommendedAction = "escalate";
  if (flags.includes("new_device") && flags.includes("new_beneficiary_high_amount")) {
    fraudPattern = "account_takeover";
    recommendedAction = "hold";
  } else if (flags.includes("velocity") || newPayees >= 3) {
    fraudPattern = "mule_account";
    recommendedAction = "escalate";
  } else if (risk < 0.5) {
    fraudPattern = "none";
    recommendedAction = "close";
  }

  const evidenceSufficiency = chunks.length >= 3 ? "sufficient" : chunks.length ? "partial" : "insufficient";
  const citations = chunks.slice(0, 2).map((c) => ({ chunkId: c.chunkId, quote: c.text.slice(0, 120) }));
  if (fakeLlm.behaviour.extraCitation)
    citations.push({ chunkId: fakeLlm.behaviour.extraCitation, quote: "made up" });

  const label = fraudPattern.replace("_", " ");
  return {
    fraudPattern,
    priority: risk >= 0.85 || recommendedAction === "hold" ? "high" : risk >= 0.6 ? "medium" : "low",
    evidenceSufficiency,
    recommendedAction,
    summary:
      fraudPattern === "none"
        ? `Payment matches the customer's usual device, payee and city; risk ${risk}. No fraud pattern found.`
        : `Signals (${flags.join(", ") || "none"}) and risk ${risk} fit ${label}. ${citations.length} policy passages support the next step.`,
    citations,
    confidence: fraudPattern === "unknown" ? 0.4 : 0.8,
  };
}
