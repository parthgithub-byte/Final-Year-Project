import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, qs } from "../api/client.js";
import { useFilters } from "../hooks.js";
import { useAuth } from "../auth.jsx";
import {
  PageHeader,
  Button,
  Field,
  Input,
  Select,
  Loading,
  ErrorBox,
  Empty,
  Rows,
  Mono,
} from "../components/ui.jsx";
import { Table, Badge, when } from "../components/data.jsx";

const TYPES = [["", "All types"], "policy", "sop", "typology", "guidance", "case", "other"];

// Upload a file as multipart "file"; used for new files and new versions.
function useUpload(path, onDone) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file) => {
      const body = new FormData();
      body.append("file", file);
      return api.post(path, body);
    },
    onSuccess: (doc) => {
      qc.invalidateQueries({ queryKey: ["policies"] });
      qc.invalidateQueries({ queryKey: ["policy"] });
      qc.invalidateQueries({ queryKey: ["kb"] });
      onDone?.(doc);
    },
  });
}

function UploadButton({ path, label, onDone }) {
  const input = useRef(null);
  const upload = useUpload(path, onDone);
  return (
    <div className="flex items-center gap-3">
      <input
        ref={input}
        type="file"
        accept=".pdf,.md,.txt"
        className="hidden"
        onChange={(e) => e.target.files[0] && upload.mutate(e.target.files[0])}
      />
      <Button onClick={() => input.current.click()} disabled={upload.isPending}>
        {upload.isPending ? "Embedding…" : label}
      </Button>
      <ErrorBox error={upload.error} />
    </div>
  );
}

export default function Policies() {
  const { filters, set } = useFilters({ status: "active" });
  const { data, isLoading, error } = useQuery({
    queryKey: ["policies", filters],
    queryFn: () => api.list(`/policies${qs(filters)}`),
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Knowledge base files" title="Policies">
        <UploadButton path="/policies" label="Upload PDF / Markdown" />
      </PageHeader>
      <p className="max-w-2xl text-sm text-muted">
        Uploaded files are split into passages of about 700 characters, embedded on this server, and indexed
        for keyword search. File text is treated as untrusted when it reaches the model.
      </p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Search">
          <Input
            value={filters.q ?? ""}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="title or code"
          />
        </Field>
        <Field label="Type">
          <Select
            value={filters.docType ?? ""}
            onChange={(e) => set({ docType: e.target.value })}
            options={TYPES}
          />
        </Field>
        <Field label="Status">
          <Select
            value={filters.status}
            onChange={(e) => set({ status: e.target.value })}
            options={[
              ["active", "Active"],
              ["archived", "Archived"],
              ["", "All"],
            ]}
          />
        </Field>
      </div>
      <ErrorBox error={error} />
      {isLoading && <Loading />}
      {data?.data.length === 0 && <Empty>No files.</Empty>}
      {data?.data.length > 0 && (
        <Table
          rowLink={(p) => `/policies/${p.slug}`}
          rows={data.data}
          columns={[
            { key: "title", label: "Title" },
            { key: "code", label: "Code", render: (p) => <Mono>{p.code ?? "—"}</Mono> },
            {
              key: "docType",
              label: "Type",
              render: (p) => <span className="font-mono text-xs">{p.docType}</span>,
            },
            { key: "currentVersion", label: "Version", render: (p) => <Mono>v{p.currentVersion}</Mono> },
            { key: "chunks", label: "Passages", render: (p) => <Mono>{p.versions.at(-1)?.chunkCount}</Mono> },
            {
              key: "status",
              label: "Status",
              render: (p) => <Badge value={p.status === "active" ? "open" : "closed"} />,
            },
            {
              key: "updatedAt",
              label: "Updated",
              render: (p) => <span className="font-mono text-xs">{when(p.updatedAt)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}

export function PolicyDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [open, setOpen] = useState(null);
  const { isInvestigator } = useAuth();
  const {
    data: p,
    isLoading,
    error,
  } = useQuery({ queryKey: ["policy", id], queryFn: () => api.get(`/policies/${id}`) });
  const action = useMutation({
    mutationFn: (what) => api.post(`/policies/${id}/${what}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["policy", id] });
      qc.invalidateQueries({ queryKey: ["policies"] });
      qc.invalidateQueries({ queryKey: ["kb"] });
    },
  });

  if (isLoading) return <Loading />;
  if (error) return <ErrorBox error={error} />;
  const archived = p.status === "archived";

  return (
    <div className="space-y-10">
      <PageHeader eyebrow={`${p.docType} · ${p.code ?? p.slug}`} title={p.title}>
        {isInvestigator && (
          <>
            <UploadButton path={`/policies/${p._id}/version`} label="Upload new version" />
            <Button variant="outline" onClick={() => action.mutate("reindex")} disabled={action.isPending}>
              Reindex
            </Button>
            <Button
              variant={archived ? "solid" : "danger"}
              onClick={() => action.mutate(archived ? "restore" : "archive")}
              disabled={action.isPending}
            >
              {archived ? "Restore" : "Archive"}
            </Button>
          </>
        )}
      </PageHeader>
      <ErrorBox error={action.error} />
      {archived && (
        <p className="border-l-4 border-alarm pl-3 text-sm">
          Archived: none of its passages are returned by search.
        </p>
      )}

      <div className="grid gap-10 lg:grid-cols-[20rem_1fr]">
        <div>
          <p className="eyebrow mb-2">Versions</p>
          <ol className="divide-y divide-line border-y border-line">
            {[...p.versions].reverse().map((v) => (
              <li key={v.version} className="py-3 text-sm">
                <span className="font-semibold">v{v.version}</span>{" "}
                {v.version === p.currentVersion && <Badge value="open" />}
                <span className="block font-mono text-[0.68rem] text-muted">
                  {v.filename} · {v.pageCount} page(s) · {v.chunkCount} passages
                </span>
                <span className="block font-mono text-[0.68rem] text-muted">
                  {v.uploadedBy} · {when(v.uploadedAt)} · sha {v.sha256?.slice(0, 10)}
                </span>
              </li>
            ))}
          </ol>
          <Link to={`/knowledge?q=${encodeURIComponent(p.title)}`} className="link mt-4 block text-sm">
            Search this topic →
          </Link>
        </div>

        <div>
          <p className="eyebrow mb-2">Passages in v{p.currentVersion}</p>
          <ol className="divide-y divide-line border-y border-line">
            {p.chunks.map((c) => (
              <li key={c.chunkId}>
                <button
                  className="w-full py-3 text-left hover:bg-paper"
                  onClick={() => setOpen(open === c.chunkId ? null : c.chunkId)}
                >
                  <Mono className="text-muted">{c.chunkId}</Mono>
                  <span className="ml-3 text-sm">{c.section ?? `page ${c.page}`}</span>
                </button>
                {open === c.chunkId && (
                  <div className="pb-4">
                    <Rows
                      items={[
                        [
                          "Text",
                          <span key="t" className="whitespace-pre-wrap">
                            {c.text}
                          </span>,
                        ],
                        ["Page", c.page],
                        ["Active", c.active ? "yes" : "no"],
                      ]}
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
