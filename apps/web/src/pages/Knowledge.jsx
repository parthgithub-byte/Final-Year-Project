import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "../api/client.js";
import { useFilters } from "../hooks.js";
import {
  PageHeader,
  Band,
  Button,
  Input,
  Select,
  Loading,
  ErrorBox,
  Empty,
  Mono,
} from "../components/ui.jsx";

const MODES = [
  ["hybrid", "Hybrid (RRF)"],
  ["vector", "Vector"],
  ["keyword", "Keyword"],
  ["compare", "Compare all three"],
];
const TYPES = [
  ["", "All documents"],
  ["policy", "Policies"],
  ["sop", "SOPs"],
  ["typology", "Typologies"],
  ["guidance", "Guidance"],
  ["case", "Past cases"],
];
const SIZES = [
  ["8", "Top 8"],
  ["20", "Top 20"],
  ["50", "Top 50"],
];
const EXAMPLES = [
  "cooling period after new device",
  "SOP-04 mule account steps",
  "who can release a hold above 5 lakh",
  "signs of SIM swap",
];

// The retrieval tester: type a question, see exactly which passages the agent would get.
export default function Knowledge() {
  const { filters, set } = useFilters({ mode: "hybrid" });
  const [draft, setDraft] = useState(filters.q ?? "");
  const run = (q) => {
    setDraft(q);
    set({ q });
  };

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="What the agent can read" title="Knowledge" />

      <form
        className="grid gap-3 md:grid-cols-[1fr_12rem_12rem_8rem_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          run(draft);
        }}
      >
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask like an investigator would…"
          autoFocus
        />
        <Select value={filters.mode} onChange={(e) => set({ mode: e.target.value })} options={MODES} />
        <Select
          value={filters.docType ?? ""}
          onChange={(e) => set({ docType: e.target.value })}
          options={TYPES}
        />
        <Select value={filters.k ?? "8"} onChange={(e) => set({ k: e.target.value })} options={SIZES} />
        <Button>Search</Button>
      </form>
      {!filters.q && (
        <p className="text-sm text-muted">
          Try:{" "}
          {EXAMPLES.map((ex) => (
            <button key={ex} className="link mr-4" onClick={() => run(ex)}>
              {ex}
            </button>
          ))}
        </p>
      )}

      {filters.q &&
        (filters.mode === "compare" ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {["vector", "keyword", "hybrid"].map((m) => (
              <Results key={m} q={filters.q} mode={m} docType={filters.docType} k={filters.k} compact />
            ))}
          </div>
        ) : (
          <Results q={filters.q} mode={filters.mode} docType={filters.docType} k={filters.k} />
        ))}
    </div>
  );
}

function Results({ q, mode, docType, k = "8", compact = false }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["kb", q, mode, docType, k],
    queryFn: () => api.list(`/kb/search${qs({ q, mode, docType, k })}`),
  });

  return (
    <section>
      <div className="flex items-baseline justify-between border-b border-ink pb-2">
        <h2 className="display text-2xl capitalize">{mode}</h2>
        {data && (
          <span className="font-mono text-xs text-muted">
            {data.data.length} passages · {data.tookMs} ms
          </span>
        )}
      </div>
      <ErrorBox error={error} />
      {isLoading && <Loading label="Searching" />}
      {data?.data.length === 0 && <Empty>No passages found.</Empty>}
      <ol className="divide-y divide-line">
        {data?.data.map((c, i) => (
          <li key={c.chunkId} className="grid grid-cols-[2rem_1fr] gap-3 py-4">
            <span className="display text-2xl text-muted">{i + 1}</span>
            <div className="min-w-0">
              <p className="text-sm">
                <Link
                  to={`/policies/${c.chunkId.replace(/-v\d+-p\d+-c\d+$/, "")}`}
                  className="font-semibold hover:underline"
                >
                  {c.title}
                </Link>
                {c.section && <span className="text-muted"> › {c.section}</span>}
              </p>
              <p className="mt-1 font-mono text-[0.7rem] text-muted">
                {c.code && <span className="mr-2 text-ink">{c.code}</span>}
                {c.source} · p.{c.page} · score {c.score}
                {c.vectorRank !== undefined && (
                  <span className="ml-2">
                    (vector #{c.vectorRank ?? "–"}, keyword #{c.keywordRank ?? "–"})
                  </span>
                )}
              </p>
              <p className={`mt-2 text-sm leading-relaxed text-ink/80 ${compact ? "line-clamp-4" : ""}`}>
                {c.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {mode === "hybrid" && !compact && data?.data.length > 0 && (
        <Band className="mt-6 p-5 font-mono text-xs leading-relaxed text-[#9fb3ab]">
          <span className="text-mint">how hybrid ranks:</span> each passage gets 1/(60 + rank) from the vector
          list and from the keyword list; the sums decide the order. Passages both searches agree on rise to
          the top.
          <Mono className="block pt-2 text-[#5f7a70]">
            chunk ids: {data.data.map((c) => c.chunkId).join(", ")}
          </Mono>
        </Band>
      )}
    </section>
  );
}
