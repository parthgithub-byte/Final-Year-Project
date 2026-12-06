// Small shared building blocks. Flat, square, hairline borders: no shadows, no rounded cards.

export function Button({ variant = "solid", className = "", ...props }) {
  const styles = {
    solid: "bg-ink text-canvas hover:bg-black",
    outline: "border border-ink text-ink hover:bg-ink hover:text-canvas",
    mint: "bg-mint text-band hover:bg-white",
    ghost: "text-ink underline underline-offset-4 hover:decoration-2",
    danger: "bg-alarm text-white hover:bg-red-800",
  };
  return (
    <button
      className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}

export function Field({ label, hint, error, children }) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-alarm">{error}</span>}
    </label>
  );
}

const control =
  "w-full border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-ink placeholder:text-muted/60";

export function Input(props) {
  return <input className={control} {...props} />;
}

export function Select({ options, ...props }) {
  return (
    <select className={control} {...props}>
      {options.map((o) => {
        const [value, label] = Array.isArray(o) ? o : [o, o];
        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </select>
  );
}

export function Textarea(props) {
  return <textarea className={`${control} min-h-24`} {...props} />;
}

// Page title block: eyebrow + huge heading + optional actions on the right.
export function PageHeader({ eyebrow, title, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-6 border-b border-ink pb-6">
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="display text-5xl md:text-7xl">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

// Full-width colour band; "dark" is the green-black machine band, "red" the alarm band.
export function Band({ tone = "dark", className = "", children }) {
  const tones = {
    dark: "bg-band text-[#d9e3df]",
    red: "bg-alarm text-white",
    ink: "bg-ink text-canvas",
  };
  return <section className={`${tones[tone]} ${className}`}>{children}</section>;
}

// "label | prose" rows, used for assessments, decisions and details
export function Rows({ items, dark = false }) {
  return (
    <dl className={`divide-y ${dark ? "divide-white/10" : "divide-line"}`}>
      {items
        .filter(([, v]) => v !== undefined)
        .map(([label, value]) => (
          <div key={label} className="grid gap-2 py-3 md:grid-cols-[12rem_1fr]">
            <dt className={`eyebrow ${dark ? "!text-mint/70" : ""}`}>{label}</dt>
            <dd className="text-sm leading-relaxed">{value ?? "—"}</dd>
          </div>
        ))}
    </dl>
  );
}

export function Mono({ className = "", ...props }) {
  return <span className={`font-mono text-[0.82em] ${className}`} {...props} />;
}

export function Loading({ label = "Loading" }) {
  return <p className="eyebrow animate-pulse py-10">{label}…</p>;
}

export function ErrorBox({ error }) {
  if (!error) return null;
  return (
    <div className="border-l-4 border-alarm bg-alarm/5 px-4 py-3 text-sm text-alarm">
      {error.message || String(error)}
    </div>
  );
}

export function Empty({ children = "Nothing here yet." }) {
  return <p className="py-10 text-sm text-muted">{children}</p>;
}
