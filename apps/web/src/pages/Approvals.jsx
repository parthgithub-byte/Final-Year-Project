import { useQuery } from "@tanstack/react-query";
import { api, qs } from "../api/client.js";
import { PageHeader, Loading, ErrorBox, Empty, Mono } from "../components/ui.jsx";
import { Table, Badge, Risk, ago } from "../components/data.jsx";

// The approval queue: cases where a rule wants a human to sign off before the action runs.
export default function Approvals() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["cases", { status: "pending_approval" }],
    queryFn: () => api.list(`/cases${qs({ status: "pending_approval", limit: 100 })}`),
    refetchInterval: 10000,
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Human in the loop" title="Approvals" />
      <ErrorBox error={error} />
      {isLoading && <Loading />}
      {data && data.data.length === 0 && (
        <Empty>Nothing waiting. Decisions that need sign-off land here.</Empty>
      )}
      {data && data.data.length > 0 && (
        <Table
          rowLink={(c) => `/cases/${c._id}`}
          rows={data.data}
          columns={[
            { key: "ref", label: "Case", render: (c) => <Mono>{c.ref}</Mono> },
            { key: "customerId", label: "Customer", render: (c) => <Mono>{c.customerId}</Mono> },
            { key: "riskScore", label: "Risk", render: (c) => <Risk value={c.riskScore} /> },
            { key: "outcome", label: "Proposed", render: (c) => <Badge value={c.decision?.outcome} /> },
            {
              key: "rule",
              label: "Rule",
              render: (c) => (
                <Mono className="text-xs">
                  {c.decision?.ruleId ?? "default"}{" "}
                  {c.decision?.ruleVersion ? `v${c.decision.ruleVersion}` : ""}
                </Mono>
              ),
            },
            {
              key: "waiting",
              label: "Waiting",
              render: (c) => (
                <span className="font-mono text-xs">{ago(c.decision?.decidedAt ?? c.updatedAt)}</span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
