import { EVENT_TYPES } from "@fraud/shared";
import { Case } from "../modules/cases/model.js";
import { Transaction } from "../modules/transactions/model.js";
import { Rule } from "../modules/rules/model.js";
import { Investigation } from "../agent/model.js";
import { decide, caseFactsForRules } from "./decide.js";
import { publish } from "../events/bus.js";
import { audit } from "../security/audit.js";
import { httpError } from "../middleware/error.js";

// Simulated actions: this is a prototype on synthetic data, no real money moves.
const ACTIONS = {
  hold: "Simulated: outgoing payment held, customer callback scheduled (SOP-07).",
  escalate: "Simulated: case moved to the senior investigator queue.",
  close: "Simulated: case closed with no action on the account.",
};

async function executeAction(caseDoc, outcome, actor) {
  const resolution = ACTIONS[outcome];
  await publish(
    EVENT_TYPES.ACTION_EXECUTED,
    { caseId: String(caseDoc._id), ref: caseDoc.ref, action: outcome },
    "decision",
  );
  await audit.log({
    actor,
    action: "action.executed",
    entityType: "case",
    entityId: caseDoc._id,
    details: { action: outcome, simulated: true },
  });
  return resolution;
}

// Runs right after an investigation: rules decide, then either wait for a person or act.
export async function applyDecision(inv) {
  const caseDoc = await Case.findById(inv.caseId);
  const transactions = await Transaction.find({ _id: { $in: caseDoc.transactionIds } }).lean();
  const rules = await Rule.find({ active: true }).lean();
  const facts = caseFactsForRules(caseDoc, transactions, inv.assessment, {
    injectionFlagged: inv.injections?.length > 0,
  });
  const decision = { ...decide(facts, rules), decidedAt: new Date() };

  caseDoc.decision = decision;
  caseDoc.priority = inv.assessment.priority ?? caseDoc.priority;
  if (decision.requiresApproval) {
    caseDoc.status = "pending_approval";
  } else {
    caseDoc.resolution = await executeAction(caseDoc, decision.outcome, "decision-engine");
    // an escalated case stays open for a senior investigator; the others are done
    caseDoc.status = decision.outcome === "escalate" ? "open" : "closed";
    if (decision.outcome === "escalate") caseDoc.priority = "high";
  }
  await caseDoc.save();
  await Investigation.updateOne({ _id: inv._id }, { decision });

  await publish(
    EVENT_TYPES.DECISION_MADE,
    {
      caseId: String(caseDoc._id),
      ref: caseDoc.ref,
      outcome: decision.outcome,
      ruleId: decision.ruleId,
      ruleVersion: decision.ruleVersion,
      requiresApproval: decision.requiresApproval,
    },
    "decision",
  );
  await audit.log({
    actor: "decision-engine",
    action: "decision.made",
    entityType: "case",
    entityId: caseDoc._id,
    details: {
      outcome: decision.outcome,
      ruleId: decision.ruleId,
      ruleVersion: decision.ruleVersion,
      requiresApproval: decision.requiresApproval,
    },
  });
  return decision;
}

// Human approval of a pending decision. Only investigators reach this (route guard).
export async function review(caseId, approved, actor, comment) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw httpError(404, "NOT_FOUND", "Case not found");
  if (caseDoc.status !== "pending_approval") {
    throw httpError(409, "CONFLICT", `Case is ${caseDoc.status.replace("_", " ")}, nothing to approve`);
  }
  caseDoc.approval = { approved, by: actor, comment: comment ?? null, at: new Date() };
  if (approved) {
    caseDoc.resolution = await executeAction(caseDoc, caseDoc.decision.outcome, actor);
    caseDoc.status = "closed";
  } else {
    // rejected: no action; the case goes back to the queue for another look
    caseDoc.status = "open";
    caseDoc.resolution = null;
  }
  await caseDoc.save();
  await audit.log({
    actor,
    action: approved ? "decision.approved" : "decision.rejected",
    entityType: "case",
    entityId: caseDoc._id,
    details: {
      outcome: caseDoc.decision.outcome,
      ruleId: caseDoc.decision.ruleId,
      ruleVersion: caseDoc.decision.ruleVersion,
      comment: comment ?? null,
    },
  });
  return caseDoc;
}
