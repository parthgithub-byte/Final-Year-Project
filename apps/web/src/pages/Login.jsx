import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { Button, Field, Input, ErrorBox } from "../components/ui.jsx";

const DEMO = [
  {
    label: "User",
    email: "user@demo.bank",
    password: "user123",
    note: "views data, records payments and cases",
  },
  {
    label: "Investigator",
    email: "investigator@demo.bank",
    password: "invest123",
    note: "investigates, approves, manages policies",
  },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from ?? "/", { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.3fr_1fr]">
      <section className="flex flex-col justify-between bg-band p-8 text-[#d9e3df] md:p-14">
        <p className="eyebrow !text-mint">Secure hybrid agentic RAG · banking fraud</p>
        <div>
          <h1 className="display text-6xl text-white md:text-8xl">
            Fraud
            <br />
            Desk<span className="text-mint">.</span>
          </h1>
          <p className="mt-8 max-w-md text-lg leading-snug text-[#9fb3ab]">
            Suspicious payments become cases. An agent reads the bank&apos;s own policies and explains what it
            found, with citations. Rules decide. People approve.
          </p>
        </div>
        <ol className="grid gap-2 font-mono text-xs text-[#6f8a80] sm:grid-cols-4">
          {["01 score", "02 investigate", "03 decide", "04 audit"].map((s) => (
            <li key={s} className="border-t border-white/15 pt-2">
              {s}
            </li>
          ))}
        </ol>
      </section>

      <section className="flex items-center p-8 md:p-14">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <h2 className="display text-4xl">Sign in</h2>
          <Field label="Email">
            <Input
              type="email"
              autoComplete="username"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </Field>
          <Field label="Password">
            <Input
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
          </Field>
          <ErrorBox error={error} />
          <Button className="w-full justify-center" disabled={busy}>
            {busy ? "Signing in…" : "Sign in →"}
          </Button>

          <div className="border-t border-line pt-5">
            <p className="eyebrow mb-3">Demo accounts</p>
            {DEMO.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => setForm({ email: d.email, password: d.password })}
                className="block w-full border-b border-line py-2 text-left hover:bg-paper"
              >
                <span className="text-sm font-semibold">{d.label}</span>{" "}
                <span className="font-mono text-xs text-muted">{d.email}</span>
                <span className="block text-xs text-muted">{d.note}</span>
              </button>
            ))}
          </div>
        </form>
      </section>
    </div>
  );
}
