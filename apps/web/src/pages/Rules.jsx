import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { OUTCOMES } from "@fraud/shared";
import { api } from "../api/client.js";
import {
  PageHeader,
  Button,
  Field,
  Input,
  Select,
  Loading,
  ErrorBox,
  Empty,
  Mono,
} from "../components/ui.jsx";
import { Badge, when } from "../components/data.jsx";

const OPS = ["eq", "neq", "gte", "lte", "in"];
const FIELDS = [
  "case.riskScore",
  "case.signals.newDevice",
  "case.signals.newBeneficiaryHighAmount",
  "case.signals.velocity",
  "case.signals.ipMismatch",
  "case.signals.oddHour",
  "assessment.fraudPattern",
  "assessment.recommendedAction",
  "assessment.evidenceSufficiency",
  "assessment.confidence",
];
const BLANK = {
  name: "",
  priority: 60,
  outcome: "escalate",
  requiresApproval: false,
  conditions: [{ field: "case.riskScore", op: "gte", value: "0.7" }],
};

// values are typed as JSON when they parse (0.7, true, ["a","b"]), otherwise kept as text
const parse = (v) => {
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};
const show = (v) => (typeof v === "string" ? v : JSON.stringify(v));

export default function Rules() {
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState(null); // ruleId, or "new"
  const { data, isLoading, error } = useQuery({
    queryKey: ["rules", all],
    queryFn: () => api.get(`/rules${all ? "?all=true" : ""}`),
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Decision engine" title="Rules">
        <Button variant="outline" onClick={() => setAll((v) => !v)}>
          {all ? "Active only" : "Show old versions"}
        </Button>
        <Button onClick={() => setEditing(editing === "new" ? null : "new")}>
          {editing === "new" ? "Cancel" : "New rule"}
        </Button>
      </PageHeader>
      <p className="max-w-2xl text-sm text-muted">
        Checked in priority order, lowest first; the first rule whose conditions all hold decides. If none
        match, the case is escalated. Editing never changes a rule in place: it saves a new version, so every
        past decision still points at the exact rule that made it.
      </p>

      {editing === "new" && <RuleForm initial={BLANK} onDone={() => setEditing(null)} />}
      <ErrorBox error={error} />
      {isLoading && <Loading />}
      {data && data.length === 0 && <Empty>No rules. Every case will be escalated.</Empty>}

      <div className="divide-y divide-line border-y border-ink">
        {data?.map((r) => (
          <div key={`${r.ruleId}-${r.version}`} className={`py-5 ${r.active ? "" : "opacity-50"}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-muted">
                  #{r.priority} · {r.ruleId} v{r.version} · {r.createdBy ?? "system"} · {when(r.createdAt)}
                  {!r.active && " · retired"}
                </p>
                <h3 className="mt-1 text-xl font-bold tracking-tight">{r.name}</h3>
              </div>
              <div className="flex items-center gap-3">
                <Badge value={r.outcome} />
                {r.requiresApproval && (
                  <span className="font-mono text-[0.68rem] uppercase text-muted">needs approval</span>
                )}
                {r.active && (
                  <button
                    className="link text-xs"
                    onClick={() => setEditing(editing === r.ruleId ? null : r.ruleId)}
                  >
                    {editing === r.ruleId ? "cancel" : "edit"}
                  </button>
                )}
              </div>
            </div>
            <ul className="mt-3 space-y-1">
              {r.conditions.map((c, i) => (
                <li key={i} className="font-mono text-xs">
                  {i > 0 && <span className="text-muted">and </span>}
                  {c.field} <span className="text-mint-dim">{c.op}</span> {show(c.value)}
                </li>
              ))}
            </ul>
            {editing === r.ruleId && <RuleForm initial={r} onDone={() => setEditing(null)} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function RuleForm({ initial, onDone }) {
  const qc = useQueryClient();
  const isNew = !initial.ruleId;
  const [form, setForm] = useState({
    ...initial,
    conditions: initial.conditions.map((c) => ({ ...c, value: show(c.value) })),
  });

  const save = useMutation({
    mutationFn: () => {
      const body = {
        name: form.name,
        priority: Number(form.priority),
        outcome: form.outcome,
        requiresApproval: form.requiresApproval,
        conditions: form.conditions.map((c) => ({ ...c, value: parse(c.value) })),
      };
      return isNew ? api.post("/rules", body) : api.put(`/rules/${initial.ruleId}`, body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rules"] });
      onDone();
    },
  });
  const disable = useMutation({
    mutationFn: () => api.post(`/rules/${initial.ruleId}/disable`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rules"] });
      onDone();
    },
  });

  const setCond = (i, patch) =>
    setForm({ ...form, conditions: form.conditions.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="mt-4 space-y-4 border border-ink bg-paper p-5"
    >
      <div className="grid gap-4 md:grid-cols-[1fr_8rem_10rem_auto]">
        <Field label="Name">
          <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Priority">
          <Input
            type="number"
            min="1"
            required
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
          />
        </Field>
        <Field label="Outcome">
          <Select
            value={form.outcome}
            onChange={(e) => setForm({ ...form, outcome: e.target.value })}
            options={OUTCOMES}
          />
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={form.requiresApproval}
            onChange={(e) => setForm({ ...form, requiresApproval: e.target.checked })}
          />
          needs approval
        </label>
      </div>

      <p className="eyebrow">All of these must hold</p>
      <datalist id="rule-fields">
        {FIELDS.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      {form.conditions.map((c, i) => (
        <div key={i} className="grid gap-2 md:grid-cols-[1fr_6rem_1fr_auto]">
          <Input
            list="rule-fields"
            required
            value={c.field}
            onChange={(e) => setCond(i, { field: e.target.value })}
          />
          <Select value={c.op} onChange={(e) => setCond(i, { op: e.target.value })} options={OPS} />
          <Input
            required
            value={c.value}
            onChange={(e) => setCond(i, { value: e.target.value })}
            placeholder='0.7, true, mule_account, ["a","b"]'
          />
          <button
            type="button"
            className="link text-xs text-alarm disabled:opacity-30"
            disabled={form.conditions.length === 1}
            onClick={() => setForm({ ...form, conditions: form.conditions.filter((_, j) => j !== i) })}
          >
            remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="link text-xs"
        onClick={() =>
          setForm({ ...form, conditions: [...form.conditions, { field: "", op: "eq", value: "" }] })
        }
      >
        + condition
      </button>

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button disabled={save.isPending}>{isNew ? "Create rule" : `Save as v${initial.version + 1}`}</Button>
        {!isNew && (
          <Button
            type="button"
            variant="danger"
            disabled={disable.isPending}
            onClick={() => confirm(`Disable ${initial.ruleId}?`) && disable.mutate()}
          >
            Disable
          </Button>
        )}
        <Mono className="text-xs text-muted">{isNew ? "" : `editing ${initial.ruleId}`}</Mono>
      </div>
      <ErrorBox error={save.error || disable.error} />
    </form>
  );
}
