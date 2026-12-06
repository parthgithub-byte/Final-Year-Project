import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "../api/client.js";
import { useFilters } from "../hooks.js";
import { PageHeader, Band, Field, Select, Loading, ErrorBox } from "../components/ui.jsx";
import { Pagination, ago } from "../components/data.jsx";

const TYPES = [
  ["", "All events"],
  ["txn.", "Transactions"],
  ["case.", "Cases"],
  ["investigation.", "Investigations"],
  ["decision.", "Decisions"],
  ["action.", "Actions"],
];

// Colour per event family, so the feed reads like a terminal log.
const TONE = {
  txn: "text-[#9fb3ab]",
  case: "text-[#ff8a80]",
  investigation: "text-mint",
  decision: "text-amber",
  action: "text-white",
};

export default function Events() {
  const { filters, page, set } = useFilters();
  const { data, isLoading, error } = useQuery({
    queryKey: ["events", filters],
    queryFn: () => api.list(`/events${qs({ ...filters, limit: 50 })}`),
    refetchInterval: 3000, // live feed
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Live, every 3 s" title="Events">
        <div className="w-56">
          <Field label="Type">
            <Select
              value={filters.type ?? ""}
              onChange={(e) => set({ type: e.target.value })}
              options={TYPES}
            />
          </Field>
        </div>
      </PageHeader>
      <ErrorBox error={error} />
      {isLoading && <Loading />}
      <Band className="p-4 md:p-6">
        <ol className="font-mono text-xs">
          {data?.data.map((e) => (
            <li key={e._id} className="grid grid-cols-[5rem_12rem_1fr] gap-4 border-b border-white/5 py-2">
              <span className="text-[#5f7a70]">{ago(e.ts)}</span>
              <span className={TONE[e.type.split(".")[0]] ?? "text-white"}>{e.type}</span>
              <span className="truncate text-[#9fb3ab]">
                <Payload p={e.payload} />
                <span className="ml-2 text-[#5f7a70]">via {e.source}</span>
              </span>
            </li>
          ))}
          {data?.data.length === 0 && (
            <li className="py-4 text-[#9fb3ab]">No events yet. Try `npm run simulate`.</li>
          )}
        </ol>
      </Band>
      {data && (
        <Pagination page={page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />
      )}
    </div>
  );
}

function Payload({ p }) {
  const parts = Object.entries(p).filter(([k]) => !["txnId", "caseId"].includes(k));
  return (
    <>
      {p.caseId && (
        <Link to={`/cases/${p.caseId}`} className="mr-3 text-mint underline">
          case
        </Link>
      )}
      {p.txnId && (
        <Link to={`/transactions/${p.txnId}`} className="mr-3 text-mint underline">
          txn
        </Link>
      )}
      {parts.map(([k, v]) => `${k}=${Array.isArray(v) ? v.join("|") : v}`).join("  ")}
    </>
  );
}
