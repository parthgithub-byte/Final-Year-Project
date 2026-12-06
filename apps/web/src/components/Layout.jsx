import { NavLink, Outlet } from "react-router-dom";

// Plain text top nav, like an editorial site: no sidebar, no icons.
export const NAV = [
  { to: "/", label: "Overview", end: true },
  { to: "/cases", label: "Cases" },
  { to: "/transactions", label: "Transactions" },
  { to: "/customers", label: "Customers" },
  { to: "/events", label: "Events" },
  { to: "/knowledge", label: "Knowledge" },
];

export default function Layout({ nav = NAV, right = null }) {
  return (
    <div className="min-h-screen">
      <div className="border-b border-ink">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="display text-2xl">Fraud Desk</span>
            <span className="eyebrow hidden sm:inline">/ agentic rag</span>
          </NavLink>
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  isActive ? "font-semibold underline decoration-2 underline-offset-[6px]" : "text-muted hover:text-ink"
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          {right}
        </div>
      </div>
      <main className="mx-auto max-w-7xl px-6 py-10">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-7xl border-t border-line px-6 py-6 font-mono text-[0.7rem] text-muted">
        Synthetic data only · decisions are made by versioned rules, the model only advises
      </footer>
    </div>
  );
}
