import { Link } from "react-router-dom";

// columns: [{ key, label, render?(row), className? }]; rowLink(row) makes rows clickable
export function Table({ columns, rows, rowLink }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-ink text-left">
            {columns.map((c) => (
              <th key={c.key} className={`eyebrow py-3 pr-4 font-normal ${c.className ?? ""}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row._id} className="group border-b border-line hover:bg-paper">
              {columns.map((c, i) => {
                const value = c.render ? c.render(row) : row[c.key];
                return (
                  <td key={c.key} className={`py-3 pr-4 align-top ${c.className ?? ""}`}>
                    {rowLink && i === 0 ? (
                      <Link to={rowLink(row)} className="font-semibold group-hover:underline">
                        {value}
                      </Link>
                    ) : (
                      value
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ page, limit, total, onPage }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="flex items-center justify-between py-4 font-mono text-xs text-muted">
      <span>
        {total} total · page {page} / {pages}
      </span>
      <div className="flex gap-4">
        <button className="link disabled:opacity-30" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          ← prev
        </button>
        <button
          className="link disabled:opacity-30"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          next →
        </button>
      </div>
    </div>
  );
}

const STATUS = {
  open: "border-ink text-ink",
  investigating: "border-mint-dim bg-mint/30 text-band",
  pending_approval: "border-amber bg-amber/15 text-amber",
  closed: "border-line text-muted",
  completed: "border-mint-dim bg-mint/30 text-band",
  failed: "border-alarm text-alarm",
  running: "border-mint-dim bg-mint/30 text-band",
  queued: "border-line text-muted",
  high: "border-alarm bg-alarm text-white",
  medium: "border-amber text-amber",
  low: "border-line text-muted",
  hold: "border-alarm bg-alarm text-white",
  escalate: "border-amber bg-amber/15 text-amber",
  close: "border-ink text-ink",
};

export function Badge({ value }) {
  if (!value) return null;
  return (
    <span
      className={`inline-block border px-1.5 py-0.5 font-mono text-[0.68rem] uppercase tracking-wider ${STATUS[value] ?? "border-line text-muted"}`}
    >
      {String(value).replace("_", " ")}
    </span>
  );
}

// Risk as a big mono number with a hairline bar under it.
export function Risk({ value, threshold = 0.7 }) {
  if (value == null) return <span className="font-mono text-muted">—</span>;
  const high = value >= threshold;
  return (
    <span className="inline-flex min-w-16 flex-col gap-1">
      <span className={`font-mono font-bold ${high ? "text-alarm" : ""}`}>{value.toFixed(2)}</span>
      <span className="h-px w-full bg-line">
        <span className={`block h-px ${high ? "bg-alarm" : "bg-ink"}`} style={{ width: `${value * 100}%` }} />
      </span>
    </span>
  );
}

export function inr(n) {
  return n == null ? "—" : `₹${Number(n).toLocaleString("en-IN")}`;
}

export function when(d) {
  if (!d) return "—";
  return new Date(d).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ago(d) {
  const s = Math.round((Date.now() - new Date(d)) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
