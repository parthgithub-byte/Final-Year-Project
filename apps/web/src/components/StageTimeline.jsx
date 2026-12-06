// Horizontal stage timeline for one investigation run.
// Each graph step is a dot; steps that ran in parallel share a column and fork/join with
// curved edges. Dots fill in live as the run moves; a moving pulse travels the edge into
// the running step. The last dot, far right, is the outcome the rules reached.
// After the run, clicking a dot selects it so the panel can show that step's details.

const PLAN = ["gather", "plan", ["searchPolicies", "searchCases"], "checkEvidence", "assess", "verify"];
const LABELS = {
  gather: "Gather context",
  plan: "Hypothesis",
  searchPolicies: "Search policies",
  searchCases: "Search past cases",
  checkEvidence: "Check evidence",
  refine: "Refine search",
  assess: "Assess (LLM)",
  verify: "Verify citations",
};
const OUTCOME_COLOUR = { hold: "#ff6b5e", escalate: "#e8a33a", close: "#6fe3a5" };

// steps -> columns of dots: real steps grouped by `group`, then the planned steps not reached yet
export function buildColumns(steps, finished) {
  const cols = [];
  const byGroup = new Map();
  for (const s of steps) {
    if (!byGroup.has(s.group)) {
      byGroup.set(s.group, []);
      cols.push(byGroup.get(s.group));
    }
    byGroup.get(s.group).push({ ...s, ghost: false });
  }
  if (!finished) {
    const seen = new Set(steps.map((s) => s.node));
    const lastPlanned = Math.max(-1, ...PLAN.map((p, i) => ([p].flat().some((n) => seen.has(n)) ? i : -1)));
    for (const p of PLAN.slice(lastPlanned + 1)) {
      cols.push([p].flat().map((node) => ({ id: `ghost-${node}`, node, label: LABELS[node], ghost: true })));
    }
  }
  return cols;
}

const COL_W = 150;
const H = 150;
const MID = 62;

export default function StageTimeline({ steps, finished, outcome, selected, onSelect }) {
  const cols = buildColumns(steps, finished);
  const all = [
    ...cols,
    [{ id: "outcome", node: "outcome", label: outcome ? outcome.toUpperCase() : "Outcome", outcome: true }],
  ];
  const W = Math.max(all.length * COL_W, 600);
  const x = (i) => 50 + (i * (W - 100)) / (all.length - 1);
  const y = (j, n) => (n === 1 ? MID : MID + (j - (n - 1) / 2) * 56);

  const pos = new Map();
  all.forEach((col, i) => col.forEach((d, j) => pos.set(d.id, { x: x(i), y: y(j, col.length) })));

  const runningId = steps.find((s) => s.status === "running")?.id;

  return (
    <div className="overflow-x-auto">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="min-w-[640px] w-full"
        role="img"
        aria-label="Investigation stages"
      >
        {/* edges: every dot in a column connects to every dot in the next one (fork / join) */}
        {all.slice(1).map((col, i) =>
          col.flatMap((to) =>
            all[i].map((from) => {
              const a = pos.get(from.id);
              const b = pos.get(to.id);
              const d = `M ${a.x} ${a.y} C ${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`;
              const done = !from.ghost && from.status === "done" && (to.outcome ? finished : !to.ghost);
              const live = to.id === runningId || (to.outcome && !finished && !runningId && !from.ghost);
              return (
                <g key={`${from.id}-${to.id}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={done ? "#6fe3a5" : "#2b3a35"}
                    strokeWidth={done ? 2 : 1.5}
                    strokeDasharray={from.ghost || to.ghost ? "4 5" : undefined}
                  />
                  {live && (
                    <circle r="4" fill="#6fe3a5">
                      <animateMotion dur="1.1s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            }),
          ),
        )}

        {all.flat().map((d) => {
          const p = pos.get(d.id);
          const isSel = selected === d.id;
          const clickable = finished && !d.ghost;
          const fill = d.outcome
            ? finished
              ? (OUTCOME_COLOUR[outcome] ?? "#6fe3a5")
              : "none"
            : d.ghost
              ? "none"
              : d.status === "failed"
                ? "#ff6b5e"
                : d.status === "running"
                  ? "#0e1513"
                  : d.kind === "llm"
                    ? "#ffffff"
                    : "#6fe3a5";
          const r = d.outcome ? 15 : 9;
          return (
            <g
              key={d.id}
              onClick={() => clickable && onSelect(d.id)}
              className={clickable ? "cursor-pointer" : ""}
            >
              {isSel && <circle cx={p.x} cy={p.y} r={r + 7} fill="none" stroke="#ffffff" strokeWidth="1.5" />}
              <circle
                cx={p.x}
                cy={p.y}
                r={r}
                fill={fill}
                stroke={d.ghost ? "#3f5750" : d.outcome && finished ? fill : "#6fe3a5"}
                strokeWidth="2"
              >
                {d.status === "running" && (
                  <animate
                    attributeName="r"
                    values={`${r};${r + 4};${r}`}
                    dur="1s"
                    repeatCount="indefinite"
                  />
                )}
              </circle>
              {d.kind === "llm" && !d.ghost && (
                <text
                  x={p.x}
                  y={p.y + 3.5}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="JetBrains Mono"
                  fill="#0e1513"
                >
                  AI
                </text>
              )}
              <text
                x={p.x}
                y={d.outcome ? p.y + 32 : p.y + 24}
                textAnchor="middle"
                fontSize={d.outcome ? 12 : 10.5}
                fontWeight={d.outcome ? 700 : 400}
                fontFamily="JetBrains Mono"
                fill={d.ghost ? "#4f6a61" : d.outcome && finished ? OUTCOME_COLOUR[outcome] : "#c9d6d1"}
              >
                {d.label ?? LABELS[d.node] ?? d.node}
              </text>
              {!d.ghost && d.ms != null && (
                <text
                  x={p.x}
                  y={p.y - 16}
                  textAnchor="middle"
                  fontSize="9"
                  fontFamily="JetBrains Mono"
                  fill="#5f7a70"
                >
                  {d.ms < 1000 ? `${d.ms} ms` : `${(d.ms / 1000).toFixed(1)} s`}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
