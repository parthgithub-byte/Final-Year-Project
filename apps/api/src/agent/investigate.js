import { EVENT_TYPES } from "@fraud/shared";
import { config } from "../config.js";
import { Case } from "../modules/cases/model.js";
import { Investigation } from "./model.js";
import { buildGraph } from "./graph.js";
import { modelName } from "./llm.js";
import { publish } from "../events/bus.js";
import { audit } from "../security/audit.js";
import { httpError } from "../middleware/error.js";

// Starts an investigation and returns at once (the route answers 202); the graph runs
// in the background and the UI polls GET /cases/:id/investigation for the live steps.
export async function startInvestigation(caseId, actor) {
  // atomic: two clicks on Investigate cannot start two runs
  const caseDoc = await Case.findOneAndUpdate(
    { _id: caseId, status: "open" },
    { status: "investigating" },
    { new: true },
  );
  if (!caseDoc) {
    const exists = await Case.findById(caseId);
    if (!exists) throw httpError(404, "NOT_FOUND", "Case not found");
    throw httpError(
      409,
      "CONFLICT",
      `Only open cases can be investigated; this one is ${exists.status.replace("_", " ")}`,
    );
  }

  const inv = await Investigation.create({
    caseId: caseDoc._id,
    status: "running",
    startedBy: actor,
    model: modelName(),
    maxSteps: config.AGENT_MAX_STEPS,
  });
  await publish(
    EVENT_TYPES.INVESTIGATION_STARTED,
    { caseId: String(caseDoc._id), ref: caseDoc.ref, investigationId: String(inv._id) },
    "agent",
  );
  await audit.log({
    actor,
    action: "investigation.started",
    entityType: "case",
    entityId: caseDoc._id,
    details: { investigationId: String(inv._id), model: inv.model },
  });

  const done = runInvestigation(inv._id, caseDoc._id).catch(() => {}); // errors are recorded inside
  return { investigation: inv, done };
}

// Hooks run after a successful assessment (the decision engine plugs in here).
const afterAssessment = [];
export function onAssessment(fn) {
  afterAssessment.push(fn);
}

export async function runInvestigation(invId, caseId) {
  try {
    const graph = buildGraph(invId);
    const out = await graph.invoke({ caseId: String(caseId) }, { recursionLimit: 50 });

    // save the result first; "completed" is set last, after the case has moved on,
    // so a page polling the run never sees a finished run on a case still "investigating"
    const inv = await Investigation.findByIdAndUpdate(
      invId,
      {
        assessment: out.assessment,
        llm: out.llm,
        retrievedChunkIds: out.chunks.map((c) => c.chunkId),
        citationsDropped: out.citationsDropped,
        injections: out.injections,
      },
      { new: true },
    );
    for (const { source, reasons } of out.injections) {
      await audit.log({
        actor: "agent",
        action: "security.injection_flagged",
        entityType: "case",
        entityId: caseId,
        details: { source, reasons },
      });
    }
    await audit.log({
      actor: "agent",
      action: "investigation.completed",
      entityType: "case",
      entityId: caseId,
      details: {
        investigationId: String(invId),
        fraudPattern: out.assessment.fraudPattern,
        recommendedAction: out.assessment.recommendedAction,
        validOutput: out.llm.valid,
        citationsDropped: out.citationsDropped.length,
        injectionsFlagged: out.injections.length,
      },
    });
    await publish(
      EVENT_TYPES.INVESTIGATION_COMPLETED,
      {
        caseId: String(caseId),
        investigationId: String(invId),
        fraudPattern: out.assessment.fraudPattern,
        recommendedAction: out.assessment.recommendedAction,
      },
      "agent",
    );

    if (afterAssessment.length) {
      for (const fn of afterAssessment) await fn(inv);
    } else {
      await Case.updateOne({ _id: caseId, status: "investigating" }, { status: "open" });
    }
    await Investigation.updateOne({ _id: invId }, { status: "completed", finishedAt: new Date() });
    return inv;
  } catch (err) {
    console.error(`[agent] investigation ${invId} failed:`, err.message);
    await Investigation.updateOne(
      { _id: invId },
      { status: "failed", error: err.message, finishedAt: new Date() },
    );
    await Case.updateOne({ _id: caseId, status: "investigating" }, { status: "open" }); // a failed run gives the case back
    await publish(
      EVENT_TYPES.INVESTIGATION_FAILED,
      { caseId: String(caseId), investigationId: String(invId), error: err.message },
      "agent",
    );
    await audit.log({
      actor: "agent",
      action: "investigation.failed",
      entityType: "case",
      entityId: caseId,
      details: { error: err.message },
    });
    throw err;
  }
}
