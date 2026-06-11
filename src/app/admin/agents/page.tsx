"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "../admin-shell";
import {
  IconSearch,
  IconChevronLeft,
  IconChevronRight,
  IconAlertTriangle,
} from "@/components/icons";
import { cn } from "@/lib/utils";

interface AgentRow {
  id: string;
  name: string;
  code: string;
  aid: string;
  layer: string;
  role: string;
  status: string;
  llm_model: string;
  has_level: number;
  routing_keywords: string[];
  department: { name: string; slug: string } | null;
  domain: { name: string; slug: string } | null;
  workspace: string | null;
  stats: {
    exec_count: number;
    total_tokens: number;
    total_cost: number;
    avg_quality: number;
    error_count: number;
    last_exec: string;
  } | null;
  created_at: string;
}

const STATUS_COLORS: Record<string, string> = {
  active: "border-success/30 text-success",
  idle: "border-foreground-dim/30 text-foreground-dim",
  error: "border-error/30 text-error",
};

const ROLE_COLORS: Record<string, string> = {
  worker: "border-border text-foreground-dim",
  manager: "border-primary/30 text-primary",
  governance: "border-warning/30 text-warning",
};

export default function AdminAgentsPage() {
  const [agents, setAgents] = useState<AgentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const limit = 30;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/admin/agents?${params}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setAgents(data.items || []);
      setTotal(data.total || 0);
    } catch { setError(true); }
    setLoading(false);
  }, [page, search, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);
  const totalPages = Math.ceil(total / limit);

  const actions = (
    <div className="flex items-center gap-2">
      <div className="relative">
        <IconSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-foreground-dim" />
        <input type="text" placeholder="Search name, code..." value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="w-40 h-7 bg-background border border-border text-body-sm text-foreground pl-7 pr-3 placeholder:text-foreground-dim focus:outline-none focus:border-foreground/30" />
      </div>
      <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
        className="h-7 bg-background border border-border text-[9px] font-mono uppercase text-foreground px-2 focus:outline-none focus:border-foreground/30">
        <option value="">All</option>
        <option value="active">Active</option>
        <option value="idle">Idle</option>
        <option value="error">Error</option>
      </select>
    </div>
  );

  return (
    <AdminShell title="Agents" subtitle={`${total} agent${total !== 1 ? "s" : ""} across all workspaces`} actions={actions}>
      {error ? (
        <div className="border border-error/20 bg-error/5 px-5 py-8 flex flex-col items-center gap-3">
          <IconAlertTriangle size={20} className="text-error" strokeWidth={1.5} />
          <span className="text-body-sm text-foreground-muted">Failed to load agents</span>
          <button onClick={fetchData} className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">Retry</button>
        </div>
      ) : (<>
        <div className="border border-border bg-surface overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border bg-surface-raised/50">
                {["AGENT", "CODE", "LAYER", "ROLE", "STATUS", "MODEL", "WORKSPACE", "DEPT / DOMAIN", "EXECS", "TOKENS", "ERRORS", "QUALITY"].map((h) => (
                  <th key={h} className="text-label-sm text-foreground-dim uppercase tracking-widest px-4 py-3 font-normal whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i}>{[...Array(12)].map((_, j) => (
                    <td key={j} className="px-4 py-4"><div className="h-3 w-12 bg-surface-raised animate-pulse" /></td>
                  ))}</tr>
                ))
              ) : agents.length === 0 ? (
                <tr><td colSpan={12} className="px-5 py-10 text-center text-label-sm text-foreground-dim font-mono">NO AGENTS FOUND</td></tr>
              ) : (
                agents.map((a) => (
                  <tr key={a.id} className="hover:bg-surface-raised/50 transition-colors">
                    <td className="px-4 py-3 text-body-sm text-foreground font-medium max-w-[180px] truncate">{a.name}</td>
                    <td className="px-4 py-3 text-data-sm text-foreground-muted font-mono">{a.code || a.aid || "—"}</td>
                    <td className="px-4 py-3 text-label-sm text-foreground-dim">{a.layer}</td>
                    <td className="px-4 py-3">
                      <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase", ROLE_COLORS[a.role] || "border-border text-foreground-dim")}>{a.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase", STATUS_COLORS[a.status] || "border-border text-foreground-dim")}>{a.status}</span>
                    </td>
                    <td className="px-4 py-3 text-data-sm text-foreground-dim font-mono">{a.llm_model}</td>
                    <td className="px-4 py-3 text-label-sm text-foreground-dim">{a.workspace || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="text-body-sm text-foreground-muted truncate max-w-[160px]">
                        {a.department?.name || "—"}
                        {a.domain && <span className="text-foreground-dim"> / {a.domain.name}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-data-sm text-foreground-muted font-mono">{a.stats?.exec_count?.toLocaleString() || "0"}</td>
                    <td className="px-4 py-3 text-data-sm text-foreground-muted font-mono">{a.stats?.total_tokens?.toLocaleString() || "0"}</td>
                    <td className="px-4 py-3">
                      <span className={cn("text-data-sm font-mono", (a.stats?.error_count || 0) > 0 ? "text-error" : "text-foreground-dim")}>
                        {a.stats?.error_count || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-data-sm text-foreground-muted font-mono">
                      {a.stats?.avg_quality ? `${a.stats.avg_quality}/100` : "—"}
                    </td>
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
