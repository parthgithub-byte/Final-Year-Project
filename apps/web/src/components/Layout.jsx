import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth.jsx";

// Plain text top nav, like an editorial site: no sidebar, no icons.
// Investigator-only pages are hidden for users; the API returns 403 for them anyway.
const NAV = [
  { to: "/", label: "Overview", end: true },
  { to: "/cases", label: "Cases" },
  { to: "/transactions", label: "Transactions" },
  { to: "/customers", label: "Customers" },
  { to: "/events", label: "Events" },
  { to: "/knowledge", label: "Knowledge" },
  { to: "/approvals", label: "Approvals", investigator: true },
  { to: "/policies", label: "Policies", investigator: true },
  { to: "/rules", label: "Rules", investigator: true },
  { to: "/audit", label: "Audit", investigator: true },
];

export default function Layout() {
  const { user, logout, isInvestigator } = useAuth();
  const items = NAV.filter((n) => !n.investigator || isInvestigator);

  return (
    <div className="min-h-screen">
      <div className="border-b border-ink">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-6 py-4">
          <NavLink to="/" className="flex items-baseline gap-2">
            <span className="display text-2xl">Fraud Desk</span>
            <span className="eyebrow hidden xl:inline">/ agentic rag</span>
          </NavLink>
          <nav className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            {items.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `${n.investigator ? "font-mono text-xs" : ""} ${
                    isActive
                      ? "font-semibold text-ink underline decoration-2 underline-offset-[6px]"
                      : "text-muted hover:text-ink"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          {user && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-right leading-tight">
                <span className="block font-semibold">{user.name}</span>
                <span
                  className={`font-mono text-[0.68rem] uppercase ${isInvestigator ? "text-mint-dim" : "text-muted"}`}
                >
                  {user.role}
                </span>
              </span>
              <button onClick={logout} className="link text-xs text-muted hover:text-ink">
                sign out
              </button>
            </div>
          )}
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
