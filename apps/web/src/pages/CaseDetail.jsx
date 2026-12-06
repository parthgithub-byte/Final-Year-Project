import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PRIORITIES } from "@fraud/shared";
import { api } from "../api/client.js";
import { Band, Button, Field, Select, Textarea, Loading, ErrorBox, Rows, Mono } from "../components/ui.jsx";
import { Table, Badge, Risk, inr, when } from "../components/data.jsx";
import InvestigationPanel from "../components/InvestigationPanel.jsx";
import DecisionPanel from "../components/DecisionPanel.jsx";

export default function CaseDetail() {
  const { id } = useParams();
  const {
    data: c,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["case", id],
    queryFn: () => api.get(`/cases/${id}`),
    // while the workflow owns the case, keep it fresh
    refetchInterval: (q) => (["investigating"].includes(q.state.data?.status) ? 2000 : false),
  });

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} />;

  const hot = c.riskScore >= 0.7;
  return (
    <div className="space-y-10">
      <Band tone={hot ? "red" : "ink"} className="-mx-6 px-6 py-10 md:px-10">
        <Link to="/cases" className="link font-mono text-xs opacity-80">
          ← cases
        </Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest opacity-80">
              {c.source === "auto" ? "opened by the scorer" : `opened by ${c.createdBy ?? "hand"}`} ·{" "}
              {when(c.createdAt)}
            </p>
            <h1 className="display mt-3 text-6xl md:text-8xl">{c.ref}</h1>
          </div>
          <div className="text-right">
            <p className="font-mono text-xs uppercase tracking-widest opacity-80">risk</p>
            <p className="display text-7xl md:text-8xl">{c.riskScore.toFixed(2)}</p>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 [&>span]:border-current [&>span]:!text-current [&>span]:!bg-transparent">
          <Badge value={c.status} />
          <Badge value={c.priority} />
        </div>
      </Band>

      <section className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-10">
          <div>
            <h2 className="display border-b border-ink pb-3 text-3xl">What we know</h2>
            <Rows
              items={[
                ["Summary", c.summary],
                [
                  "Customer",
                  c.customer && (
                    <Link to={`/customers/${c.customer.customerId}`} className="link">
                      {c.customer.name} <Mono className="text-muted">{c.customer.customerId}</Mono>
                    </Link>
                  ),
                ],
                [
                  "Profile",
                  c.customer &&
                    `${c.customer.segment}, ${c.customer.homeCity}, account ${c.customer.accountAgeDays} days old, usually ${inr(c.customer.avgAmount)}`,
                ],
              ]}
            />
          </div>

          <div>
            <h2 className="display border-b border-ink pb-3 text-3xl">Payments</h2>
            <Table
              rowLink={(t) => `/transactions/${t._id}`}
              rows={c.transactions ?? []}
              columns={[
                { key: "amount", label: "Amount", render: (t) => <Mono>{inr(t.amount)}</Mono> },
                { key: "beneficiaryId", label: "To", render: (t) => <Mono>{t.beneficiaryId}</Mono> },
                { key: "channel", label: "Channel" },
                {
                  key: "flags",
                  label: "Flags",
                  render: (t) => (
                    <span className="text-xs text-muted">{t.flags?.join(", ").replaceAll("_", " ")}</span>
                  ),
                },
                { key: "riskScore", label: "Risk", render: (t) => <Risk value={t.riskScore} /> },
                {
                  key: "timestamp",
                  label: "When",
                  render: (t) => <span className="font-mono text-xs">{when(t.timestamp)}</span>,
                },
              ]}
            />
          </div>

          <InvestigationPanel caseDoc={c} />
          <DecisionPanel caseDoc={c} />
        </div>

        <EditCase c={c} />
      </section>
    </div>
  );
}

function EditCase({ c }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({ priority: c.priority, summary: c.summary ?? "" });
  const locked = ["investigating", "pending_approval"].includes(c.status);

  const save = useMutation({
    mutationFn: (body) => api.patch(`/cases/${c._id}`, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["case", c._id] });
      qc.invalidateQueries({ queryKey: ["cases"] });
    },
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/cases/${c._id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["cases"] });
      navigate("/cases");
    },
  });

  return (
    <aside className="space-y-4 self-start border-t border-ink pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
      <p className="eyebrow">Edit case</p>
      <Field label="Priority">
        <Select
          value={form.priority}
          onChange={(e) => setForm({ ...form, priority: e.target.value })}
          options={PRIORITIES}
        />
      </Field>
      <Field label="Summary">
        <Textarea value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => save.mutate(form)} disabled={save.isPending}>
          Save
        </Button>
        {c.status === "closed" ? (
          <Button variant="outline" disabled={locked} onClick={() => save.mutate({ status: "open" })}>
            Reopen
          </Button>
        ) : (
          <Button variant="outline" disabled={locked} onClick={() => save.mutate({ status: "closed" })}>
            Close
          </Button>
        )}
      </div>
      {locked && (
        <p className="text-xs text-muted">
          Status is controlled by the workflow while the case is {c.status.replace("_", " ")}.
        </p>
      )}
      <ErrorBox error={save.error || remove.error} />
      <button
        className="link block pt-6 text-xs text-alarm"
        onClick={() => confirm(`Delete case ${c.ref}? This cannot be undone.`) && remove.mutate()}
      >
        delete case
      </button>
    </aside>
  );
}
