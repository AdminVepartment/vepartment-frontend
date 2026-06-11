"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "../admin-shell";
import { IconChevronLeft, IconChevronRight, IconAlertCircle, IconAlertTriangle } from "@/components/icons";
import { cn } from "@/lib/utils";

interface ExecutionRow {
  id: string;
  workspace_name: string;
  agent_aid: string;
  prompt_pid: string;
  model: string;
  tokens_used: number;
  cost: number;
  latency_ms: number;
  quality_score: number | null;
  status: string;
  error: string | null;
  created_at: string;
}

const STATUS_STYLES: Record<string, string> = {
  success: "border-success/30 text-success",
  completed: "border-success/30 text-success",
  error: "border-error/30 text-error",
  failed: "border-error/30 text-error",
  pending: "border-warning/30 text-warning",
  running: "border-primary/30 text-primary",
};

export default function AdminExecutionsPage() {
  const [logs, setLogs] = useState<ExecutionRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const limit = 30;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/admin/executions?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLogs(data.items || []);
      setTotal(data.total || 0);
    } catch { setError(true); }
    setLoading(false);
  }, [page, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);
  const totalPages = Math.ceil(total / limit);

  const filterAction = (
    <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
      className="h-7 bg-background border border-border text-[9px] font-mono uppercase text-foreground px-2 focus:outline-none focus:border-foreground/30">
      <option value="">All statuses</option>
      <option value="success">Success</option>
      <option value="completed">Completed</option>
      <option value="error">Error</option>
      <option value="failed">Failed</option>
      <option value="pending">Pending</option>
    </select>
  );

  return (
    <AdminShell title="Execution Logs" subtitle={`${total} execution${total !== 1 ? "s" : ""} recorded`} actions={filterAction}>
      {error ? (
        <div className="border border-error/20 bg-error/5 px-5 py-8 flex flex-col items-center gap-3">
          <IconAlertTriangle size={20} className="text-error" strokeWidth={1.5} />
          <span className="text-body-sm text-foreground-muted">Failed to load executions</span>
          <button onClick={fetchData} className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">Retry</button>
        </div>
      ) : (<>
      <div className="border border-border bg-surface overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border bg-surface-raised/50">
              {["WORKSPACE", "AGENT", "MODEL", "TOKENS", "COST", "LATENCY", "QUALITY", "STATUS", "TIME"].map((h) => (
                <th key={h} className="text-label-sm text-foreground-dim uppercase tracking-widest px-5 py-3 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {loading ? (
              [...Array(6)].map((_, i) => (
                <tr key={i}>
                  {[...Array(9)].map((_, j) => (
                    <td key={j} className="px-5 py-4"><div className="h-3 w-14 bg-surface-raised animate-pulse" /></td>
                  ))}
                </tr>
              ))
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-5 py-10 text-center text-label-sm text-foreground-dim font-mono">NO EXECUTIONS FOUND</td>
              </tr>
            ) : (
              logs.map((ex) => (
                <tr key={ex.id} className="hover:bg-surface-raised/50 transition-colors">
                  <td className="px-5 py-4 text-data-sm text-foreground-muted">{ex.workspace_name}</td>
                  <td className="px-5 py-4 text-data-sm text-foreground">{ex.agent_aid || "—"}</td>
                  <td className="px-5 py-4 text-label-sm text-foreground-dim">{ex.model || "—"}</td>
                  <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{ex.tokens_used.toLocaleString()}</td>
                  <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">${ex.cost}</td>
                  <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{ex.latency_ms}ms</td>
                  <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{ex.quality_score !== null ? `${ex.quality_score}/100` : "—"}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      <span className={cn(
                        "text-[8px] font-mono px-1.5 py-0.5 border uppercase",
                        STATUS_STYLES[ex.status] || "border-border text-foreground-dim"
                      )}>{ex.status}</span>
                      {ex.error && <span title={ex.error}><IconAlertCircle size={11} className="text-error" /></span>}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-label-sm text-foreground-dim font-mono">{new Date(ex.created_at).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-label-sm text-foreground-dim font-mono">PAGE {page} OF {totalPages}</span>
          <div className="flex gap-px">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="h-7 w-7 flex items-center justify-center border border-border text-foreground-muted hover:text-foreground disabled:opacity-30">
              <IconChevronLeft size={12} />
            </button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="h-7 w-7 flex items-center justify-center border border-border text-foreground-muted hover:text-foreground disabled:opacity-30">
              <IconChevronRight size={12} />
            </button>
          </div>
        </div>
      )}
      </>)}
    </AdminShell>
  );
}
