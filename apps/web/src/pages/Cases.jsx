import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { CASE_STATUSES, PRIORITIES } from "@fraud/shared";
import { api, qs } from "../api/client.js";
import { useFilters } from "../hooks.js";
import {
  PageHeader,
  Button,
  Field,
  Input,
  Select,
  Textarea,
  Loading,
  ErrorBox,
  Empty,
  Mono,
} from "../components/ui.jsx";
import { Table, Pagination, Badge, Risk, when } from "../components/data.jsx";
import { CustomerInput, useCustomers, resolveCustomerId } from "../components/CustomerInput.jsx";

export default function Cases() {
  const { filters, page, set } = useFilters();
  const [creating, setCreating] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["cases", filters],
    queryFn: () => api.list(`/cases${qs({ ...filters, limit: 20 })}`),
    refetchInterval: 10000,
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Investigations" title="Cases">
        <Button onClick={() => setCreating((v) => !v)}>{creating ? "Cancel" : "New case"}</Button>
      </PageHeader>

      {creating && <NewCase onDone={() => setCreating(false)} />}

      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Status">
          <Select
            value={filters.status ?? ""}
            onChange={(e) => set({ status: e.target.value })}
            options={[["", "Any"], ...CASE_STATUSES.map((s) => [s, s.replace("_", " ")])]}
          />
        </Field>
        <Field label="Priority">
          <Select
            value={filters.priority ?? ""}
            onChange={(e) => set({ priority: e.target.value })}
            options={[["", "Any"], ...PRIORITIES]}
          />
        </Field>
        <Field label="Customer">
          <Input
            placeholder="C-1001"
            value={filters.customerId ?? ""}
            onChange={(e) => set({ customerId: e.target.value })}
          />
        </Field>
        <Field label="Opened after">
          <Input type="date" value={filters.from ?? ""} onChange={(e) => set({ from: e.target.value })} />
        </Field>
      </div>

      <ErrorBox error={error} />
      {isLoading && <Loading />}
      {data && data.data.length === 0 && <Empty>No cases match these filters.</Empty>}
      {data && data.data.length > 0 && (
        <>
          <Table
            rowLink={(c) => `/cases/${c._id}`}
            rows={data.data}
            columns={[
              { key: "ref", label: "Case", render: (c) => <Mono>{c.ref}</Mono> },
              { key: "customerId", label: "Customer", render: (c) => <Mono>{c.customerId}</Mono> },
              { key: "riskScore", label: "Risk", render: (c) => <Risk value={c.riskScore} /> },
              { key: "priority", label: "Priority", render: (c) => <Badge value={c.priority} /> },
              { key: "status", label: "Status", render: (c) => <Badge value={c.status} /> },
              {
                key: "source",
                label: "Source",
                render: (c) => <span className="font-mono text-xs text-muted">{c.source}</span>,
              },
              {
                key: "createdAt",
                label: "Opened",
                render: (c) => <span className="font-mono text-xs">{when(c.createdAt)}</span>,
              },
            ]}
          />
          <Pagination page={page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />
        </>
      )}
    </div>
  );
}

function NewCase({ onDone }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({ customerId: "", transactionIds: "", priority: "medium", summary: "" });
  const { data: customers } = useCustomers();
  const customerId = resolveCustomerId(form.customerId, customers);
  const customer = customers?.find((c) => c.customerId === customerId);
  const create = useMutation({
    mutationFn: () =>
      api.post("/cases", {
        ...form,
        customerId,
        transactionIds: form.transactionIds.split(/[\s,]+/).filter(Boolean),
      }),
    onSuccess: (doc) => {
      qc.invalidateQueries({ queryKey: ["cases"] });
      onDone();
      navigate(`/cases/${doc._id}`);
    },
  });
  const on = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate();
      }}
      className="grid gap-4 border border-ink bg-paper p-6 md:grid-cols-3"
    >
      <Field label="Customer" hint={customer ? customer.name : "pick from the list"}>
        <CustomerInput required value={form.customerId} onChange={on("customerId")} customers={customers} />
      </Field>
      <Field label="Priority">
        <Select value={form.priority} onChange={on("priority")} options={PRIORITIES} />
      </Field>
      <Field label="Transaction ids" hint="optional, comma separated">
        <Input value={form.transactionIds} onChange={on("transactionIds")} />
      </Field>
      <div className="md:col-span-3">
        <Field label="Why is this case opened?">
          <Textarea value={form.summary} onChange={on("summary")} maxLength={2000} />
        </Field>
      </div>
      <div className="flex items-center gap-4 md:col-span-3">
        <Button disabled={create.isPending}>Open case</Button>
        <ErrorBox error={create.error} />
      </div>
    </form>
  );
}
