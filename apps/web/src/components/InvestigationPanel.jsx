import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client.js";
import { useAuth } from "../auth.jsx";
import { Band, Button, ErrorBox, Rows, Mono } from "./ui.jsx";
import { Badge } from "./data.jsx";
import StageTimeline from "./StageTimeline.jsx";

// The Investigate panel on a case: start a run (investigators only), watch the stages
// fill in live, then click any stage to see what went in, what it found and what it decided.
export default function InvestigationPanel({ caseDoc }) {
  const { isInvestigator } = useAuth();
  const qc = useQueryClient();
  const [selected, setSelected] = useState(null);

  const { data: inv, error } = useQuery({
    queryKey: ["investigation", caseDoc._id],
    queryFn: () =>
      api
        .get(`/cases/${caseDoc._id}/investigation`)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e))),
    refetchInterval: (q) => (q.state.data?.status === "running" ? 700 : false),
  });

  const start = useMutation({
    mutationFn: () => api.post(`/cases/${caseDoc._id}/investigate`),
    onSuccess: () => {
      setSelected(null);
      qc.invalidateQueries({ queryKey: ["investigation", caseDoc._id] });
      qc.invalidateQueries({ queryKey: ["case", caseDoc._id] });
    },
  });

  const running = inv?.status === "running";
  const finished = inv && inv.status !== "running";
  // when the run ends, refresh the case so the decision and status show up
  useEffect(() => {
    if (finished && caseDoc.status === "investigating")
      qc.invalidateQueries({ queryKey: ["case", caseDoc._id] });
  }, [finished, caseDoc.status, caseDoc._id, qc]);

  const outcome = inv?.decision?.outcome ?? caseDoc.decision?.outcome;
  const step = inv?.steps?.find((s) => s.id === selected);

  return (
    <Band className="-mx-6 px-6 py-8 md:mx-0 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow !text-mint/70">Agent investigation</p>
          <h2 className="display mt-2 text-4xl text-white md:text-5xl">
            {!inv
              ? "Not investigated yet"
              : running
                ? "Investigating…"
                : inv.status === "failed"
                  ? "Run failed"
                  : "Investigation"}
          </h2>
          {inv && (
            <p className="mt-2 font-mono text-xs text-[#5f7a70]">
              {inv.model} · max {inv.maxSteps} searches · started by {inv.startedBy}
            </p>
          )}
        </div>
        {isInvestigator && caseDoc.status === "open" && (
          <Button variant="mint" onClick={() => start.mutate()} disabled={start.isPending || running}>
            {inv ? "Investigate again" : "Investigate →"}
          </Button>
        )}
        {!isInvestigator && !inv && (
          <p className="font-mono text-xs text-[#9fb3ab]">Only investigators can start an investigation.</p>
        )}
      </div>
      <div className="mt-4">
        <ErrorBox error={start.error || error} />
      </div>

      {inv && (
        <>
          <div className="mt-6 border-y border-white/10 py-4">
            <StageTimeline
              steps={inv.steps ?? []}
              finished={finished}
              outcome={outcome}
              selected={selected}
              onSelect={(id) => setSelected(id === selected ? null : id)}
            />
            <p className="mt-2 font-mono text-[0.68rem] text-[#5f7a70]">
              {finished
                ? "Click a stage to see its input, findings and decision."
                : "Stages fill in as the agent works."}
            </p>
          </div>

          {selected === "outcome" && <OutcomeDetail decision={inv.decision ?? caseDoc.decision} />}
          {step && <StepDetail step={step} />}

          {inv.status === "failed" && <p className="mt-6 font-mono text-sm text-[#ff8a80]">{inv.error}</p>}
          {inv.assessment && finished && <Assessment inv={inv} />}
        </>
      )}
    </Band>
  );
}

function Json({ value }) {
  if (value == null) return <span className="text-[#5f7a70]">—</span>;
  return (
    <pre className="max-h-64 overflow-auto whitespace-pre-wrap break-words font-mono text-[0.72rem] leading-relaxed text-[#c9d6d1]">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function StepDetail({ step }) {
  return (
    <div className="mt-6 border-l-2 border-mint pl-5">
      <p className="font-mono text-xs text-mint">
        {step.label} · {step.kind} · {step.ms} ms
      </p>
      <Rows
        dark
        items={[
          ["Input", <Json key="i" value={step.input} />],
          ["Findings", <Json key="f" value={step.findings} />],
          ["Decision", step.decision],
          ...(step.summary
            ? [
                [
                  "LLM summary",
                  <span key="s" className="text-white">
                    {step.summary}
                  </span>,
                ],
              ]
            : []),
        ]}
      />
    </div>
  );
}

function OutcomeDetail({ decision }) {
  if (!decision) return null;
  return (
    <div className="mt-6 border-l-2 border-mint pl-5">
      <p className="font-mono text-xs text-mint">Decision engine (rules, not the model)</p>
      <Rows
        dark
        items={[
          ["Outcome", <Badge key="o" value={decision.outcome} />],
          [
            "Rule",
            decision.ruleId ? (
              <Mono key="r">
                {decision.ruleId} v{decision.ruleVersion}
              </Mono>
            ) : (
              "default"
            ),
          ],
          ["Needs approval", decision.requiresApproval ? "yes, an investigator must approve" : "no"],
          [
            "Why",
            <ul key="w" className="space-y-1">
              {decision.reasons.map((r) => (
                <li key={r} className="font-mono text-xs">
                  {r}
                </li>
              ))}
            </ul>,
          ],
        ]}
      />
    </div>
  );
}

function Assessment({ inv }) {
  const a = inv.assessment;
  const [open, setOpen] = useState(null);
  return (
    <div className="mt-8">
      <h3 className="display text-3xl text-mint">What the agent found</h3>
      <Rows
        dark
        items={[
          [
            "Summary",
            <span key="s" className="text-base text-white">
              {a.summary}
            </span>,
          ],
          [
            "Pattern",
            <span key="p" className="font-mono">
              {a.fraudPattern.replace("_", " ")}
            </span>,
          ],
          ["Recommends", <Badge key="r" value={a.recommendedAction} />],
          ["Priority", <Badge key="pr" value={a.priority} />],
          ["Evidence", a.evidenceSufficiency],
          [
            "Confidence",
            <span key="c" className="font-mono">
              {Math.round(a.confidence * 100)}%
            </span>,
          ],
          [
            "Citations",
            a.citations.length ? (
              <ol key="ci" className="space-y-2">
                {a.citations.map((c) => (
                  <li key={c.chunkId}>
                    <button
                      className="font-mono text-xs text-mint underline"
                      onClick={() => setOpen(open === c.chunkId ? null : c.chunkId)}
                    >
                      {c.chunkId}
                    </button>
                    {open === c.chunkId && (
                      <blockquote className="mt-1 border-l border-white/20 pl-3 text-sm italic text-[#c9d6d1]">
                        “{c.quote}”
                      </blockquote>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              "none"
            ),
          ],
          ...(inv.citationsDropped?.length
            ? [
                [
                  "Dropped",
                  <span key="d" className="font-mono text-xs text-amber">
                    {inv.citationsDropped.map((c) => c.chunkId).join(", ")} (never retrieved)
                  </span>,
                ],
              ]
            : []),
          ...(inv.injections?.length
            ? [
                [
                  "Injection attempts",
                  <ul key="inj" className="space-y-1 text-[#ff8a80]">
                    {inv.injections.map((i) => (
                      <li key={i.source} className="font-mono text-xs">
                        {i.source}: {i.reasons.join(", ")} (treated as data, ignored)
                      </li>
                    ))}
                  </ul>,
                ],
              ]
            : []),
          ...(inv.llm && !inv.llm.valid
            ? [
                [
                  "Model output",
                  <span key="m" className="text-amber">
                    invalid twice, safe fallback used
                  </span>,
                ],
              ]
            : []),
        ]}
      />
    </div>
  );
}
