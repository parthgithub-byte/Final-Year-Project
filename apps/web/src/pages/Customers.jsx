import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "../api/client.js";
import { useFilters } from "../hooks.js";
import {
  PageHeader,
  Button,
  Field,
  Input,
  Select,
  Loading,
  ErrorBox,
  Empty,
  Rows,
  Mono,
} from "../components/ui.jsx";
import { Table, Pagination, Badge, Risk, inr, when } from "../components/data.jsx";

const SEGMENTS = ["retail", "salaried", "business", "student"];
const TIERS = ["low", "medium", "high"];

export default function Customers() {
  const { filters, page, set } = useFilters();
  const [creating, setCreating] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["customers", filters],
    queryFn: () => api.list(`/customers${qs({ ...filters, limit: 25 })}`),
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="People" title="Customers">
        <Button onClick={() => setCreating((v) => !v)}>{creating ? "Cancel" : "Add customer"}</Button>
      </PageHeader>

      {creating && <CustomerForm onSaved={() => setCreating(false)} />}

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Search">
          <Input
            placeholder="name or C-1001"
            value={filters.q ?? ""}
            onChange={(e) => set({ q: e.target.value })}
          />
        </Field>
        <Field label="Risk tier">
          <Select
            value={filters.riskTier ?? ""}
            onChange={(e) => set({ riskTier: e.target.value })}
            options={[["", "Any"], ...TIERS]}
          />
        </Field>
      </div>

      <ErrorBox error={error} />
      {isLoading && <Loading />}
      {data?.data.length === 0 && <Empty>No customers found.</Empty>}
      {data?.data.length > 0 && (
        <>
          <Table
            rowLink={(c) => `/customers/${c.customerId}`}
            rows={data.data}
            columns={[
              { key: "name", label: "Name" },
              { key: "customerId", label: "Id", render: (c) => <Mono>{c.customerId}</Mono> },
              { key: "segment", label: "Segment" },
              { key: "homeCity", label: "City" },
              { key: "avgAmount", label: "Usual amount", render: (c) => <Mono>{inr(c.avgAmount)}</Mono> },
              { key: "riskTier", label: "Tier", render: (c) => <Badge value={c.riskTier} /> },
            ]}
          />
          <Pagination page={page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />
        </>
      )}
    </div>
  );
}

const list = (s) => s.split(/[\s,]+/).filter(Boolean);

function CustomerForm({ customer, onSaved }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const editing = Boolean(customer);
  const [form, setForm] = useState({
    customerId: customer?.customerId ?? "",
    name: customer?.name ?? "",
    email: customer?.email ?? "",
    segment: customer?.segment ?? "retail",
    riskTier: customer?.riskTier ?? "low",
    homeCity: customer?.homeCity ?? "Pune",
    avgAmount: customer?.avgAmount ?? 5000,
    accountAgeDays: customer?.accountAgeDays ?? 365,
    devices: customer?.devices.join(", ") ?? "",
    knownBeneficiaries: customer?.knownBeneficiaries.join(", ") ?? "",
  });
  const save = useMutation({
    mutationFn: () => {
      const body = {
        ...form,
        email: form.email || undefined,
        avgAmount: Number(form.avgAmount),
        accountAgeDays: Number(form.accountAgeDays),
        devices: list(form.devices),
        knownBeneficiaries: list(form.knownBeneficiaries),
      };
      return editing ? api.patch(`/customers/${customer.customerId}`, body) : api.post("/customers", body);
    },
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["customer", c.customerId] });
      onSaved?.();
      if (!editing) navigate(`/customers/${c.customerId}`);
    },
  });
  const on = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="grid gap-4 border border-ink bg-paper p-6 md:grid-cols-4"
    >
      <Field label="Customer id">
        <Input
          required
          disabled={editing}
          value={form.customerId}
          onChange={on("customerId")}
          placeholder="C-2001"
        />
      </Field>
      <Field label="Name">
        <Input required value={form.name} onChange={on("name")} />
      </Field>
      <Field label="Email">
        <Input type="email" value={form.email} onChange={on("email")} />
      </Field>
      <Field label="Home city">
        <Input value={form.homeCity} onChange={on("homeCity")} />
      </Field>
      <Field label="Segment">
        <Select value={form.segment} onChange={on("segment")} options={SEGMENTS} />
      </Field>
      <Field label="Risk tier">
        <Select value={form.riskTier} onChange={on("riskTier")} options={TIERS} />
      </Field>
      <Field label="Usual amount (INR)">
        <Input type="number" min="0" value={form.avgAmount} onChange={on("avgAmount")} />
      </Field>
      <Field label="Account age (days)">
        <Input type="number" min="0" value={form.accountAgeDays} onChange={on("accountAgeDays")} />
      </Field>
      <div className="md:col-span-2">
        <Field label="Known devices" hint="comma separated">
          <Input value={form.devices} onChange={on("devices")} />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="Known beneficiaries" hint="comma separated">
          <Input value={form.knownBeneficiaries} onChange={on("knownBeneficiaries")} />
        </Field>
      </div>
      <div className="flex items-center gap-4 md:col-span-4">
        <Button disabled={save.isPending}>{editing ? "Save changes" : "Add customer"}</Button>
        <ErrorBox error={save.error} />
      </div>
    </form>
  );
}

export function CustomerDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const {
    data: c,
    isLoading,
    error,
  } = useQuery({ queryKey: ["customer", id], queryFn: () => api.get(`/customers/${id}`) });
  const txns = useQuery({
    queryKey: ["transactions", { customerId: id }],
    queryFn: () => api.list(`/transactions?customerId=${id}&limit=15`),
  });
  const cases = useQuery({
    queryKey: ["cases", { customerId: id }],
    queryFn: () => api.list(`/cases?customerId=${id}`),
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/customers/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["customers"] });
      navigate("/customers");
    },
  });

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} />;

  return (
    <div className="space-y-10">
      <PageHeader eyebrow={`customer · ${c.customerId}`} title={c.name}>
        <Button variant="outline" onClick={() => setEditing((v) => !v)}>
          {editing ? "Cancel" : "Edit"}
        </Button>
        <button
          className="link text-xs text-alarm"
          onClick={() => confirm(`Delete ${c.name}?`) && remove.mutate()}
        >
          delete
        </button>
      </PageHeader>
      {editing && <CustomerForm customer={c} onSaved={() => setEditing(false)} />}

      <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
        <Rows
          items={[
            ["Segment", c.segment],
            ["Home city", c.homeCity],
            ["Risk tier", <Badge key="t" value={c.riskTier} />],
            ["Account age", `${c.accountAgeDays} days`],
            ["Usual amount", inr(c.avgAmount)],
            ["Devices", <Mono key="d">{c.devices.join(", ") || "—"}</Mono>],
            ["Beneficiaries", <Mono key="b">{c.knownBeneficiaries.join(", ") || "—"}</Mono>],
            [
              "Cases",
              cases.data?.data.length
                ? cases.data.data.map((k) => (
                    <Link key={k._id} to={`/cases/${k._id}`} className="link mr-3 font-mono text-xs">
                      {k.ref}
                    </Link>
                  ))
                : "none",
            ],
          ]}
        />
        <div>
          <h2 className="display border-b border-ink pb-3 text-3xl">Recent payments</h2>
          <Table
            rowLink={(t) => `/transactions/${t._id}`}
            rows={txns.data?.data ?? []}
            columns={[
              {
                key: "timestamp",
                label: "When",
                render: (t) => <span className="font-mono text-xs">{when(t.timestamp)}</span>,
              },
              { key: "amount", label: "Amount", render: (t) => <Mono>{inr(t.amount)}</Mono> },
              {
                key: "beneficiaryId",
                label: "To",
                render: (t) => <Mono className="text-muted">{t.beneficiaryId}</Mono>,
              },
              { key: "riskScore", label: "Risk", render: (t) => <Risk value={t.riskScore} /> },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
