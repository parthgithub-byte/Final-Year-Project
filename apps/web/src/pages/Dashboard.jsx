import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client.js";
import { useAuth } from "../auth.jsx";
import { Band, Loading, ErrorBox, Mono } from "../components/ui.jsx";
import { Badge, Risk, ago, inr } from "../components/data.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const stats = useQuery({ queryKey: ["stats"], queryFn: () => api.get("/stats"), refetchInterval: 10000 });
  const cases = useQuery({
    queryKey: ["cases", "dashboard"],
    queryFn: () => api.list("/cases?limit=8&status=open"),
    refetchInterval: 10000,
  });
  const flagged = useQuery({
    queryKey: ["transactions", "flagged"],
    queryFn: () => api.list("/transactions?flagged=true&limit=6"),
    refetchInterval: 10000,
  });

  const s = stats.data;
  const open = s ? (s.cases.open ?? 0) + (s.cases.investigating ?? 0) : null;

  return (
    <div className="space-y-12">
      <header>
        <p className="eyebrow mb-4">Good to see you, {user?.name?.split(" ")[0]}</p>
        <h1 className="display max-w-5xl text-6xl md:text-[7.5rem]">
          {open == null ? "…" : open} open case{open === 1 ? "" : "s"}
          <span className="text-muted">
            {s?.cases?.pending_approval ? `, ${s.cases.pending_approval} waiting` : ""}.
          </span>
        </h1>
      </header>

      <ErrorBox error={stats.error} />
      {s && (
        <div className="grid grid-cols-2 border-y border-ink md:grid-cols-5">
          {[
            ["Customers", s.customers],
            ["Payments", s.transactions],
            ["Last 24 h", s.txnsToday],
            ["Flagged", s.flagged],
            ["Closed cases", s.cases.closed ?? 0],
          ].map(([label, n], i) => (
            <div key={label} className={`px-4 py-5 ${i ? "md:border-l" : ""} border-line`}>
              <p className="eyebrow">{label}</p>
              <p className="display mt-2 text-4xl">{n.toLocaleString("en-IN")}</p>
            </div>
          ))}
        </div>
      )}

      <Band className="-mx-6 px-6 py-10 md:mx-0 md:px-10">
        <div className="flex items-baseline justify-between">
          <h2 className="display text-4xl text-mint md:text-5xl">Open cases</h2>
          <Link to="/cases" className="link font-mono text-xs text-mint">
            all cases →
          </Link>
        </div>
        {cases.isLoading && <Loading />}
        <ul className="mt-6 divide-y divide-white/10 border-y border-white/10">
          {cases.data?.data.map((c) => (
            <li key={c._id}>
              <Link
                to={`/cases/${c._id}`}
                className="grid grid-cols-[7rem_1fr_auto] items-center gap-4 py-4 hover:bg-band-2 md:grid-cols-[9rem_8rem_1fr_6rem_5rem]"
              >
                <Mono className="font-bold text-white">{c.ref}</Mono>
                <Mono className="hidden text-[#9fb3ab] md:block">{c.customerId}</Mono>
                <span className="truncate text-sm text-[#9fb3ab]">{c.summary}</span>
                <span className="hidden md:block">
                  <Badge value={c.priority} />
                </span>
                <span
                  className={`text-right font-mono text-lg font-bold ${c.riskScore >= 0.7 ? "text-[#ff8a80]" : "text-mint"}`}
                >
                  {c.riskScore.toFixed(2)}
                </span>
              </Link>
            </li>
          ))}
          {cases.data?.data.length === 0 && (
            <li className="py-6 text-sm text-[#9fb3ab]">No open cases. Quiet day.</li>
          )}
        </ul>
      </Band>

      <section>
        <div className="flex items-baseline justify-between border-b border-ink pb-3">
          <h2 className="display text-3xl">Recently flagged payments</h2>
          <Link to="/transactions?flagged=true" className="link font-mono text-xs">
            all flagged →
          </Link>
        </div>
        <ul className="divide-y divide-line">
          {flagged.data?.data.map((t) => (
            <li key={t._id}>
              <Link
                to={`/transactions/${t._id}`}
                className="grid grid-cols-[1fr_auto_auto] items-center gap-6 py-3 hover:bg-paper"
              >
                <span className="text-sm">
                  <Mono>{t.customerId}</Mono> → <Mono className="text-muted">{t.beneficiaryId}</Mono>
                  <span className="ml-3 text-xs text-muted">{t.flags.join(" · ").replaceAll("_", " ")}</span>
                </span>
                <span className="font-mono text-sm">{inr(t.amount)}</span>
                <span className="flex items-center gap-4">
                  <Risk value={t.riskScore} />
                  <span className="w-16 text-right font-mono text-xs text-muted">{ago(t.timestamp)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
