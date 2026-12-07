import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CHANNELS } from "@fraud/shared";
import { api, qs } from "../api/client.js";
import { useFilters } from "../hooks.js";
import {
  PageHeader,
  Band,
  Button,
  Field,
  Input,
  Select,
  Textarea,
  Loading,
  ErrorBox,
  Empty,
  Rows,
  Mono,
} from "../components/ui.jsx";
import { Table, Pagination, Badge, Risk, inr, when } from "../components/data.jsx";
import { CustomerInput, useCustomers, resolveCustomerId } from "../components/CustomerInput.jsx";

export default function Transactions() {
  const { filters, page, set } = useFilters();
  const [creating, setCreating] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["transactions", filters],
    queryFn: () => api.list(`/transactions${qs({ ...filters, limit: 25 })}`),
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Payments" title="Transactions">
        <Button onClick={() => setCreating((v) => !v)}>{creating ? "Cancel" : "Record payment"}</Button>
      </PageHeader>

      {creating && <NewTransaction />}

      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Customer">
          <Input
            placeholder="C-1001"
            value={filters.customerId ?? ""}
            onChange={(e) => set({ customerId: e.target.value })}
          />
        </Field>
        <Field label="Channel">
          <Select
            value={filters.channel ?? ""}
            onChange={(e) => set({ channel: e.target.value })}
            options={[["", "Any"], ...CHANNELS]}
          />
        </Field>
        <Field label="Flagged">
          <Select
            value={filters.flagged ?? ""}
            onChange={(e) => set({ flagged: e.target.value })}
            options={[
              ["", "Any"],
              ["true", "Flagged only"],
              ["false", "Not flagged"],
            ]}
          />
        </Field>
        <Field label="From">
          <Input type="date" value={filters.from ?? ""} onChange={(e) => set({ from: e.target.value })} />
        </Field>
      </div>

      <ErrorBox error={error} />
      {isLoading && <Loading />}
      {data?.data.length === 0 && <Empty>No payments match these filters.</Empty>}
      {data?.data.length > 0 && (
        <>
          <Table
            rowLink={(t) => `/transactions/${t._id}`}
            rows={data.data}
            columns={[
              {
                key: "timestamp",
                label: "When",
                render: (t) => <span className="font-mono text-xs">{when(t.timestamp)}</span>,
              },
              { key: "customerId", label: "Customer", render: (t) => <Mono>{t.customerId}</Mono> },
              {
                key: "beneficiaryId",
                label: "To",
                render: (t) => <Mono className="text-muted">{t.beneficiaryId}</Mono>,
              },
              {
                key: "amount",
                label: "Amount",
                className: "text-right",
                render: (t) => <Mono>{inr(t.amount)}</Mono>,
              },
              {
                key: "channel",
                label: "Channel",
                render: (t) => <span className="font-mono text-xs">{t.channel}</span>,
              },
              { key: "riskScore", label: "Risk", render: (t) => <Risk value={t.riskScore} /> },
              {
                key: "caseId",
                label: "Case",
                render: (t) =>
                  t.caseId && (
                    <Link className="link font-mono text-xs" to={`/cases/${t.caseId}`}>
                      open →
                    </Link>
                  ),
              },
            ]}
          />
          <Pagination page={page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />
        </>
      )}
    </div>
  );
}

function NewTransaction() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    customerId: "",
    amount: "",
    channel: "UPI",
    beneficiaryId: "",
    deviceId: "",
    ipCity: "",
    note: "",
  });
  const { data: customers } = useCustomers();
  const customerId = resolveCustomerId(form.customerId, customers);
  const customer = customers?.find((c) => c.customerId === customerId);
  const create = useMutation({
    mutationFn: () =>
      api.post("/transactions", {
        ...form,
        customerId,
        amount: Number(form.amount),
        ipCity: form.ipCity || undefined,
        note: form.note || undefined,
      }),
    onSuccess: (t) => {
      qc.invalidateQueries();
      navigate(`/transactions/${t._id}`);
    },
  });
  const on = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate();
      }}
      className="grid gap-4 border border-ink bg-paper p-6 md:grid-cols-4"
    >
      <Field
        label="Customer"
        hint={customer ? `${customer.name} · ${customer.homeCity}` : "pick from the list"}
      >
        <CustomerInput required value={form.customerId} onChange={on("customerId")} customers={customers} />
      </Field>
      <Field label="Amount (INR)">
        <Input required type="number" min="1" value={form.amount} onChange={on("amount")} />
      </Field>
      <Field label="Channel">
        <Select value={form.channel} onChange={on("channel")} options={CHANNELS} />
      </Field>
      <Field label="Beneficiary">
        <Input
          required
          list="beneficiary-options"
          value={form.beneficiaryId}
          onChange={on("beneficiaryId")}
          placeholder="BEN-1001-1"
        />
        <datalist id="beneficiary-options">
          {customer?.knownBeneficiaries.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </Field>
      <Field label="Device">
        <Input
          required
          list="device-options"
          value={form.deviceId}
          onChange={on("deviceId")}
          placeholder="DEV-1001-A"
        />
        <datalist id="device-options">
          {customer?.devices.map((d) => (
            <option key={d} value={d} />
          ))}
        </datalist>
      </Field>
      <Field label="IP city">
        <Input value={form.ipCity} onChange={on("ipCity")} placeholder="Pune" />
      </Field>
      <div className="md:col-span-2">
        <Field label="Customer note" hint="free text, treated as untrusted">
          <Textarea value={form.note} onChange={on("note")} maxLength={500} />
        </Field>
      </div>
      <div className="flex items-center gap-4 md:col-span-4">
        <Button disabled={create.isPending}>{create.isPending ? "Scoring…" : "Record and score"}</Button>
        <ErrorBox error={create.error} />
      </div>
    </form>
  );
}

export function TransactionDetail() {
  const { id } = useParams();
  const {
    data: t,
    isLoading,
    error,
  } = useQuery({ queryKey: ["transaction", id], queryFn: () => api.get(`/transactions/${id}`) });
  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} />;

  const s = t.scoring;
  return (
    <div className="space-y-10">
      <PageHeader eyebrow={`payment · ${when(t.timestamp)}`} title={inr(t.amount)}>
        {t.caseId && (
          <Link to={`/cases/${t.caseId}`}>
            <Button variant="danger">Open case →</Button>
          </Link>
        )}
      </PageHeader>

      <div className="grid gap-10 lg:grid-cols-2">
        <Rows
          items={[
            [
              "Customer",
              <Link key="c" className="link" to={`/customers/${t.customerId}`}>
                {t.customer?.name ?? t.customerId} <Mono className="text-muted">{t.customerId}</Mono>
              </Link>,
            ],
            ["Beneficiary", <Mono key="b">{t.beneficiaryId}</Mono>],
            ["Channel", t.channel],
            ["Device", <Mono key="d">{t.deviceId}</Mono>],
            [
              "IP",
              <Mono key="i">
                {t.ip} {t.ipCity && `· ${t.ipCity}`}
              </Mono>,
            ],
            ["Note", t.note && <span className="italic">“{t.note}”</span>],
            ["Flagged", t.flagged ? <Badge value="high" /> : "no"],
          ]}
        />

        <Band className="p-6">
          <div className="flex items-end justify-between border-b border-white/10 pb-4">
            <div>
              <p className="eyebrow !text-mint/70">risk R</p>
              <p className="display text-6xl text-white">{t.riskScore?.toFixed(2) ?? "—"}</p>
            </div>
            <div className="text-right font-mono text-xs leading-6 text-[#9fb3ab]">
              <div>rules {t.ruleScore ?? "—"}</div>
              <div>anomaly {t.anomalyScore ?? "—"}</div>
              <div>threshold {s?.threshold}</div>
            </div>
          </div>
          {s?.degraded && (
            <p className="mt-3 font-mono text-xs text-amber">model unavailable: rules-only mode</p>
          )}
          <table className="mt-4 w-full font-mono text-xs">
            <tbody>
              {s?.rules.map((r) => (
                <tr
                  key={r.id}
                  className={`border-b border-white/5 ${r.value > 0 ? "text-white" : "text-[#5f7a70]"}`}
                >
                  <td className="py-2">{r.label}</td>
                  <td className="py-2 text-right">{r.value}</td>
                  <td className="py-2 text-right">× {r.weight}</td>
                  <td className="py-2 text-right text-mint">{r.contribution}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {s?.modelVersion && (
            <p className="mt-4 font-mono text-[0.68rem] text-[#5f7a70]">isolation forest v{s.modelVersion}</p>
          )}
        </Band>
      </div>
    </div>
  );
}
