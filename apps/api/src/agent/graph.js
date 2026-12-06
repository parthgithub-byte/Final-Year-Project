import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { config } from "../config.js";
import { callTool } from "./tools.js";
import { assess } from "./llm.js";
import { caseFacts, buildMessages, newPiiMap } from "./context.js";
import { unmask } from "../security/pii.js";
import { Investigation } from "./model.js";

// Report Algorithm 3, as a small LangGraph:
//
//   gather -> plan -> searchPolicies --+
//                  -> searchCases ----+-> checkEvidence -> (refine -> checkEvidence)* -> assess -> verify
//
// The two first searches run in parallel. `searches` counts every searchKb call; refining stops
// at AGENT_MAX_STEPS, so the run always ends. Only read-only tools are used. Every node writes
// a step (input, findings, decision, and the summary for the LLM step) to the investigation,
// which the UI draws as a live timeline.

const State = Annotation.Root({
  caseId: Annotation(),
  caseDoc: Annotation(),
  customer: Annotation(),
  history: Annotation(),
  notes: Annotation(),
  hypothesis: Annotation(),
  queries: Annotation(),
  chunks: Annotation({
    // results from parallel and repeated searches are merged, without duplicates
    reducer: (a, b) => [...a, ...b.filter((c) => !a.some((x) => x.chunkId === c.chunkId))],
    default: () => [],
  }),
  searches: Annotation({ reducer: (a, b) => a + b, default: () => 0 }),
  evidence: Annotation(),
  assessment: Annotation(),
  llm: Annotation(),
  injections: Annotation(),
  citationsDropped: Annotation(),
  map: Annotation(), // PII token map, in memory only for this run
});

// Wraps a node so it records its own step. fn returns { update, trace }.
function traced(invId, node, label, kind, group, fn) {
  return async (state) => {
    const id = `${node}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
    const startedAt = new Date();
    await Investigation.updateOne(
      { _id: invId },
      { $push: { steps: { id, node, label, kind, group: group ?? id, status: "running", startedAt } } },
    );
    // update just this step inside the array (parallel nodes write at the same time)
    const set = (fields) => {
      const $set = {};
      for (const [k, v] of Object.entries(fields)) $set[`steps.$[s].${k}`] = v;
      return Investigation.updateOne({ _id: invId }, { $set }, { arrayFilters: [{ "s.id": id }] });
    };
    try {
      const { update, trace } = await fn(state);
      const endedAt = new Date();
      await set({ ...trace, status: "done", endedAt, ms: endedAt - startedAt });
      return update;
    } catch (err) {
      await set({ status: "failed", endedAt: new Date(), decision: `failed: ${err.message}` });
      throw err;
    }
  };
}

// What the signals suggest, and what to search for. Plain rules, no model.
function makePlan(caseDoc, customer) {
  const flags = new Set((caseDoc.transactions ?? []).flatMap((t) => t.flags ?? []));
  const newPayees = new Set((caseDoc.transactions ?? []).map((t) => t.beneficiaryId)).size;
  let hypothesis = "unusual payment";
  let policy = "high value transfer verification callback";
  let cases = "past case large payment reviewed";
  if (flags.has("new_device") && flags.has("new_beneficiary_high_amount")) {
    hypothesis = "account takeover";
    policy = "account takeover new device new beneficiary high value transfer hold";
    cases = "account takeover case held";
  } else if (flags.has("velocity") || newPayees >= 3) {
    hypothesis = "mule account";
    policy = "mule account many credits rapid outflow new beneficiaries escalation";
    cases = "student mule ring escalated";
  } else if (customer?.segment === "business" && caseDoc.riskScore < 0.5) {
    hypothesis = "legitimate business payment";
    policy = "false positive closure criteria";
    cases = "false positive closed";
  }
  if (flags.has("ip_mismatch")) policy += " IP location mismatch";
  if (flags.has("odd_hour")) policy += " odd hour activity";
  return { hypothesis, flags: [...flags], newPayees, queries: { policies: policy, cases } };
}

const KB_TYPES = new Set(["policy", "sop", "typology", "guidance"]);

export function buildGraph(invId) {
  const maxSteps = config.AGENT_MAX_STEPS;
  const g = new StateGraph(State);

  g.addNode(
    "gather",
    traced(invId, "gather", "Gather context", "tool", null, async ({ caseId }) => {
      const caseDoc = await callTool("getCase", { caseId });
      const customer = await callTool("getCustomer", { customerId: caseDoc.customerId });
      const first = caseDoc.transactions?.[0]?.timestamp ?? caseDoc.createdAt;
      const history = await callTool("getHistory", {
        customerId: caseDoc.customerId,
        before: first,
        days: 30,
      });
      const notes = (caseDoc.transactions ?? [])
        .filter((t) => t.note)
        .map((t) => ({ txnId: String(t._id), text: t.note }));
      return {
        update: { caseDoc, customer, history, notes, map: newPiiMap(customer) },
        trace: {
          input: { caseId, tools: ["getCase", "getCustomer", "getHistory"] },
          findings: {
            case: caseDoc.ref,
            riskScore: caseDoc.riskScore,
            payments: caseDoc.transactions?.length ?? 0,
            customer: customer && `${customer.customerId} · ${customer.segment} · ${customer.homeCity}`,
            history30d: `${history.count} payments, avg INR ${history.avgAmount}, max INR ${history.maxAmount}`,
            notes: notes.length,
          },
          decision: `Loaded case, customer and 30-day history${notes.length ? `; ${notes.length} customer note(s) will be treated as untrusted` : ""}.`,
        },
      };
    }),
  );

  g.addNode(
    "plan",
    traced(invId, "plan", "Form hypothesis", "rule", null, async ({ caseDoc, customer }) => {
      const p = makePlan(caseDoc, customer);
      return {
        update: { hypothesis: p.hypothesis, queries: p.queries },
        trace: {
          input: { flags: p.flags, distinctPayees: p.newPayees, riskScore: caseDoc.riskScore },
          findings: { hypothesis: p.hypothesis, queries: p.queries },
          decision: `Working hypothesis: ${p.hypothesis}. Search policies and past cases in parallel.`,
        },
      };
    }),
  );

  const search = (node, label, which, docFilter) =>
    traced(invId, node, label, "tool", "retrieve-1", async ({ queries }) => {
      const query = queries[which];
      let found = await callTool("searchKb", { query, k: 5 });
      found = found.filter(docFilter).slice(0, 4);
      return {
        update: { chunks: found, searches: 1 },
        trace: {
          input: { tool: "searchKb", query, mode: "hybrid" },
          findings: {
            passages: found.map((c) => `${c.chunkId} · ${c.title}${c.section ? " › " + c.section : ""}`),
          },
          decision: `${found.length} passage(s) kept.`,
        },
      };
    });
  g.addNode(
    "searchPolicies",
    search("searchPolicies", "Search policies", "policies", (c) => c.docType !== "case"),
  );
  g.addNode(
    "searchCases",
    search("searchCases", "Search past cases", "cases", (c) => c.docType === "case"),
  );

  g.addNode(
    "checkEvidence",
    traced(invId, "checkEvidence", "Check evidence", "check", null, async ({ chunks, searches }) => {
      const policyChunks = chunks.filter((c) => KB_TYPES.has(c.docType));
      const sources = new Set(policyChunks.map((c) => c.source));
      const sufficient = policyChunks.length >= 3 && sources.size >= 2;
      const canRefine = searches < maxSteps;
      return {
        update: { evidence: { sufficient, canRefine } },
        trace: {
          input: { passages: chunks.length, searchesUsed: `${searches}/${maxSteps}` },
          findings: { policyPassages: policyChunks.length, distinctSources: sources.size },
          decision: sufficient
            ? "Enough policy evidence: go to assessment."
            : canRefine
              ? "Not enough policy evidence yet: refine the search."
              : `Step limit ${maxSteps} reached: assess with what was found.`,
        },
      };
    }),
  );

  g.addNode(
    "refine",
    traced(invId, "refine", "Refine search", "tool", null, async ({ hypothesis, searches, chunks }) => {
      const variants = [
        `${hypothesis} investigation procedure steps`,
        `${hypothesis} escalation matrix approval`,
        `${hypothesis} typology warning signs`,
        "alert triage evidence documentation",
      ];
      const query = variants[(searches - 2) % variants.length];
      const found = (await callTool("searchKb", { query, k: 4 })).filter((c) => c.docType !== "case");
      const fresh = found.filter((c) => !chunks.some((x) => x.chunkId === c.chunkId));
      return {
        update: { chunks: found, searches: 1 },
        trace: {
          input: { tool: "searchKb", query },
          findings: { newPassages: fresh.map((c) => `${c.chunkId} · ${c.title}`) },
          decision: `${fresh.length} new passage(s).`,
        },
      };
    }),
  );

  g.addNode(
    "assess",
    traced(invId, "assess", "Assess with LLM", "llm", null, async (state) => {
      const { caseDoc, customer, history, notes, chunks, map } = state;
      const facts = caseFacts(caseDoc, customer, history);
      const { messages, injections } = buildMessages({ facts, notes, chunks, map });
      const hints = {
        flags: [...new Set((caseDoc.transactions ?? []).flatMap((t) => t.flags ?? []))],
        riskScore: caseDoc.riskScore,
        chunks,
        newBeneficiaries: new Set((caseDoc.transactions ?? []).map((t) => t.beneficiaryId)).size,
      };
      const result = await assess(messages, hints);
      const a = result.assessment;
      return {
        update: {
          assessment: a,
          llm: { valid: result.valid, attempts: result.attempts, model: result.model, error: result.error },
          injections,
        },
        trace: {
          input: {
            model: result.model,
            passages: chunks.length,
            promptChars: messages.reduce((n, m) => n + m.content.length, 0),
            piiTokens: map.values.size,
            untrustedBlocks: notes.length + chunks.length,
          },
          findings: {
            fraudPattern: a.fraudPattern,
            recommendedAction: a.recommendedAction,
            priority: a.priority,
            evidence: a.evidenceSufficiency,
            confidence: a.confidence,
            citations: a.citations.length,
            injectionAttempts: injections.map((i) => i.source),
          },
          decision: result.valid
            ? `Valid assessment on attempt ${result.attempts}: ${a.fraudPattern}, recommends ${a.recommendedAction}.`
            : `Model output invalid twice: safe fallback (unknown, insufficient, escalate). ${result.error ?? ""}`,
          summary: unmask(a.summary, map),
        },
      };
    }),
  );

  // C_valid = C ∩ R: keep only citations of passages this run actually retrieved
  g.addNode(
    "verify",
    traced(invId, "verify", "Verify citations", "check", null, async ({ assessment, chunks, map }) => {
      const retrieved = new Set(chunks.map((c) => c.chunkId));
      const kept = assessment.citations.filter((c) => retrieved.has(c.chunkId));
      const dropped = assessment.citations.filter((c) => !retrieved.has(c.chunkId));
      const final = {
        ...assessment,
        citations: kept,
        summary: unmask(assessment.summary, map), // tokens back to real values, for the investigator only
      };
      return {
        update: { assessment: final, citationsDropped: dropped },
        trace: {
          input: { cited: assessment.citations.map((c) => c.chunkId), retrieved: retrieved.size },
          findings: { kept: kept.map((c) => c.chunkId), dropped: dropped.map((c) => c.chunkId) },
          decision: dropped.length
            ? `Dropped ${dropped.length} citation(s) to passages that were never retrieved.`
            : "Every citation points to a retrieved passage.",
        },
      };
    }),
  );

  g.addEdge(START, "gather");
  g.addEdge("gather", "plan");
  g.addEdge("plan", "searchPolicies"); // fan out ...
  g.addEdge("plan", "searchCases");
  g.addEdge(["searchPolicies", "searchCases"], "checkEvidence"); // ... and join
  g.addConditionalEdges("checkEvidence", ({ evidence }) =>
    !evidence.sufficient && evidence.canRefine ? "refine" : "assess",
  );
  g.addEdge("refine", "checkEvidence");
  g.addEdge("assess", "verify");
  g.addEdge("verify", END);
  return g.compile();
}
