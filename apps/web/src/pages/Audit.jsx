import { useMutation, useQuery } from "@tanstack/react-query";
import { api, qs } from "../api/client.js";
import { useFilters } from "../hooks.js";
import { PageHeader, Button, Field, Input, Loading, ErrorBox, Empty, Mono, Band } from "../components/ui.jsx";
import { Table, Pagination, when } from "../components/data.jsx";

// The append-only audit log. Every entry carries the hash of the one before it,
// so "Verify chain" recomputes the whole chain and points at the first entry that was touched.
export default function Audit() {
  const { filters, page, set } = useFilters();
  const { data, isLoading, error } = useQuery({
    queryKey: ["audit", filters],
    queryFn: () => api.list(`/audit${qs({ ...filters, limit: 50 })}`),
  });
  const verify = useMutation({ mutationFn: () => api.get("/audit/verify") });
  const v = verify.data;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Tamper-evident" title="Audit log">
        <Button onClick={() => verify.mutate()} disabled={verify.isPending}>
          {verify.isPending ? "Verifying…" : "Verify chain"}
        </Button>
      </PageHeader>

      {v && (
        <Band tone={v.valid ? "dark" : "red"} className="px-6 py-5">
          <p className={`display text-3xl ${v.valid ? "text-mint" : ""}`}>
            {v.valid ? "Chain intact" : "Chain broken"}
          </p>
          <p className="mt-1 font-mono text-xs">
            {v.valid
              ? `${v.checked} entries checked, every hash matches.`
              : `entry #${v.brokenAt}: ${v.reason} (${v.checked} entries were fine before it)`}
          </p>
        </Band>
      )}
      <ErrorBox error={verify.error} />

      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Action starts with">
          <Input
            placeholder="decision."
            value={filters.action ?? ""}
            onChange={(e) => set({ action: e.target.value })}
          />
        </Field>
        <Field label="Entity type">
          <Input
            placeholder="case"
            value={filters.entityType ?? ""}
            onChange={(e) => set({ entityType: e.target.value })}
          />
        </Field>
        <Field label="Entity id">
          <Input value={filters.entityId ?? ""} onChange={(e) => set({ entityId: e.target.value })} />
        </Field>
        <Field label="Actor">
          <Input
            placeholder="system"
            value={filters.actor ?? ""}
            onChange={(e) => set({ actor: e.target.value })}
          />
        </Field>
      </div>

      <ErrorBox error={error} />
      {isLoading && <Loading />}
      {data && data.data.length === 0 && <Empty>No entries match.</Empty>}
      {data && data.data.length > 0 && (
        <>
          <Table
            rows={data.data}
            columns={[
              { key: "seq", label: "#", render: (e) => <Mono>{e.seq}</Mono> },
              {
                key: "ts",
                label: "When",
                render: (e) => <span className="font-mono text-xs">{when(e.ts)}</span>,
              },
              { key: "actor", label: "Actor", render: (e) => <Mono className="text-xs">{e.actor}</Mono> },
              { key: "action", label: "Action", render: (e) => <Mono className="text-xs">{e.action}</Mono> },
              {
                key: "entity",
                label: "Entity",
                render: (e) => (
                  <span className="font-mono text-xs">
                    {e.entityType} <span className="text-muted">{e.entityId}</span>
                  </span>
                ),
              },
              {
                key: "details",
                label: "Details",
                render: (e) => (
                  <span
                    className="block max-w-xs truncate font-mono text-[0.68rem] text-muted"
                    title={JSON.stringify(e.details)}
                  >
                    {Object.keys(e.details ?? {}).length ? JSON.stringify(e.details) : ""}
                  </span>
                ),
              },
              {
                key: "hash",
                label: "Hash",
                render: (e) => <Mono className="text-[0.68rem] text-muted">{e.hash.slice(0, 10)}…</Mono>,
              },
            ]}
          />
          <Pagination page={page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />
        </>
      )}
    </div>
  );
}
