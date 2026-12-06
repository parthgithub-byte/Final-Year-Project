import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client.js";
import { useAuth } from "../auth.jsx";
import { Button, Field, Textarea, ErrorBox, Rows, Mono } from "./ui.jsx";
import { Badge, when } from "./data.jsx";

// What the rules decided for this case, and the human sign-off when the rule asks for one.
// The model only recommends; this panel shows the deterministic outcome and who approved it.
export default function DecisionPanel({ caseDoc: c }) {
  const { isInvestigator } = useAuth();
  const qc = useQueryClient();
  const [comment, setComment] = useState("");

  const review = useMutation({
    mutationFn: (verb) => api.post(`/cases/${c._id}/${verb}`, comment ? { comment } : {}),
    onSuccess: () => {
      setComment("");
      qc.invalidateQueries({ queryKey: ["case", c._id] });
      qc.invalidateQueries({ queryKey: ["cases"] });
    },
  });

  if (!c.decision) return null;
  const d = c.decision;
  const pending = c.status === "pending_approval";

  return (
    <div>
      <h2 className="display border-b border-ink pb-3 text-3xl">Decision</h2>
      <Rows
        items={[
          ["Outcome", <Badge key="o" value={d.outcome} />],
          [
            "Rule",
            d.ruleId ? (
              <Mono key="r">
                {d.ruleId} v{d.ruleVersion}
              </Mono>
            ) : (
              "no rule matched, default escalate"
            ),
          ],
          [
            "Why",
            <ul key="w" className="space-y-1">
              {d.reasons.map((r) => (
                <li key={r} className="font-mono text-xs">
                  {r}
                </li>
              ))}
            </ul>,
          ],
          [
            "Approval",
            d.requiresApproval
              ? c.approval
                ? approvalText(c.approval)
                : "waiting for an investigator"
              : "not needed",
          ],
          ...(c.resolution
            ? [
                [
                  "Action taken",
                  <span key="a" className="font-mono text-xs">
                    {c.resolution}
                  </span>,
                ],
              ]
            : []),
        ]}
      />

      {pending && isInvestigator && (
        <div className="mt-6 space-y-4 border border-ink bg-paper p-5">
          <p className="eyebrow">Your call</p>
          <p className="text-sm">
            Approving runs the simulated <strong>{d.outcome}</strong> action and closes the case. Rejecting
            reopens it with no action.
          </p>
          <Field label="Comment" hint="optional, kept in the audit log">
            <Textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
          </Field>
          <div className="flex gap-2">
            <Button onClick={() => review.mutate("approve")} disabled={review.isPending}>
              Approve {d.outcome}
            </Button>
            <Button variant="outline" onClick={() => review.mutate("reject")} disabled={review.isPending}>
              Reject
            </Button>
          </div>
          <ErrorBox error={review.error} />
        </div>
      )}
      {pending && !isInvestigator && (
        <p className="mt-4 text-sm text-muted">An investigator has to approve this decision.</p>
      )}
    </div>
  );
}

function approvalText(a) {
  return `${a.approved ? "approved" : "rejected"} by ${a.by} · ${when(a.at)}${a.comment ? ` · “${a.comment}”` : ""}`;
}
