"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "../admin-shell";
import {
  IconChevronLeft,
  IconChevronRight,
  IconAlertTriangle,
  IconX,
  IconLoader,
  IconLayers,
  IconTarget,
  IconBot,
  IconCpu,
  IconZap,
  IconDollar,
  IconMessage,
  IconBookOpen,
  IconUsers,
} from "@/components/icons";
import { cn } from "@/lib/utils";

interface WorkspaceRow {
  id: string;
  name: string;
  slug: string;
  plan: string;
  onboarding_stage: string;
  owner: { email: string; name: string } | null;
  counts: { members: number; departments: number; domains: number; agents: number };
  created_at: string;
}

interface WsDetail {
  workspace: { id: string; name: string; slug: string; plan: string; onboarding_stage: string; created_at: string };
  owner: { email: string; name: string } | null;
  members: { id: string; email: string; full_name: string; role: string; provider: string; created_at: string }[];
  departments: {
    id: string; name: string; slug: string; color: string; status: string; agent_count: number;
    brief: { brand_name: string; sector: string; status: string; mission: string } | null;
    domains: { id: string; name: string; slug: string; status: string; maturity: string; maturity_score: number; concept_completion_pct: number }[];
    agents: { id: string; name: string; code: string; aid: string; layer: string; role: string; status: string; llm_model: string; has_level: number }[];
  }[];
  usage: {
    executions: number; tokens: number; cost: number; errors: number; avg_quality: number;
    conversations: number; knowledge_entries: number;
    assets: { draft: number; approved: number; rejected: number };
  };
}

const STAGE_LABELS: Record<string, string> = {
  workspace_created: "Created", department_deployed: "Dept deployed", brief_started: "Brief started",
  brief_completed: "Brief done", first_generation: "First gen", onboarding_complete: "Complete",
};

const MATURITY_COLORS: Record<string, string> = {
  new: "text-foreground-dim", building: "text-warning", active: "text-primary", mature: "text-success",
};

const STATUS_BADGE: Record<string, string> = {
  active: "border-success/30 text-success", standby: "border-warning/30 text-warning", archived: "border-foreground-dim/30 text-foreground-dim",
  idle: "border-foreground-dim/30 text-foreground-dim", error: "border-error/30 text-error",
};

export default function AdminWorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<WorkspaceRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const limit = 25;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<WsDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true); setError(false);
    try {
      const res = await fetch(`/api/admin/workspaces?page=${page}&limit=${limit}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setWorkspaces(data.items || []); setTotal(data.total || 0);
    } catch { setError(true); }
    setLoading(false);
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const fetchDetail = useCallback(async (id: string) => {
    setDetailLoading(true); setDetail(null);
    try {
      const res = await fetch(`/api/admin/workspaces/${id}`);
      if (res.ok) setDetail(await res.json());
    } catch { /* silent */ }
    setDetailLoading(false);
  }, []);

  const selectWs = (id: string) => { setSelectedId(id); fetchDetail(id); };
  const closePanel = () => { setSelectedId(null); setDetail(null); };
  const totalPages = Math.ceil(total / limit);

  return (
    <AdminShell title="Workspaces" subtitle={`${total} workspace${total !== 1 ? "s" : ""}`}>
      {error ? (
        <div className="border border-error/20 bg-error/5 px-5 py-8 flex flex-col items-center gap-3">
          <IconAlertTriangle size={20} className="text-error" strokeWidth={1.5} />
          <span className="text-body-sm text-foreground-muted">Failed to load workspaces</span>
          <button onClick={fetchData} className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">Retry</button>
        </div>
      ) : (
        <div className="flex gap-6">
          {/* ── Table ─────────────────────────────────────────── */}
          <div className={cn("flex-1 min-w-0", selectedId && "hidden lg:block")}>
            <div className="border border-border bg-surface overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-raised/50">
                    {["NAME", "OWNER", "PLAN", "STAGE", "MEMBERS", "DEPTS", "AGENTS", "CREATED"].map((h) => (
                      <th key={h} className="text-label-sm text-foreground-dim uppercase tracking-widest px-5 py-3 font-normal">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {loading ? (
                    [...Array(5)].map((_, i) => (
                      <tr key={i}>{[...Array(8)].map((_, j) => (
                        <td key={j} className="px-5 py-4"><div className="h-3 w-16 bg-surface-raised animate-pulse" /></td>
                      ))}</tr>
                    ))
                  ) : workspaces.length === 0 ? (
                    <tr><td colSpan={8} className="px-5 py-10 text-center text-label-sm text-foreground-dim font-mono">NO WORKSPACES</td></tr>
                  ) : (
                    workspaces.map((w) => (
                      <tr key={w.id} onClick={() => selectWs(w.id)}
                        className={cn("cursor-pointer transition-colors", selectedId === w.id ? "bg-surface-raised" : "hover:bg-surface-raised/50")}>
                        <td className="px-5 py-4 text-body-sm text-foreground font-medium">{w.name}</td>
                        <td className="px-5 py-4 text-data-sm text-foreground-muted">{w.owner?.email || "—"}</td>
                        <td className="px-5 py-4">
                          <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase",
                            w.plan === "enterprise" ? "border-primary/30 text-primary" : w.plan === "pro" ? "border-success/30 text-success" : "border-border text-foreground-dim"
                          )}>{w.plan}</span>
                        </td>
                        <td className="px-5 py-4 text-label-sm text-foreground-dim">{STAGE_LABELS[w.onboarding_stage] || w.onboarding_stage}</td>
                        <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{w.counts.members}</td>
                        <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{w.counts.departments}</td>
                        <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{w.counts.agents}</td>
                        <td className="px-5 py-4 text-label-sm text-foreground-dim font-mono">{new Date(w.created_at).toLocaleDateString()}</td>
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
                    className="h-7 w-7 flex items-center justify-center border border-border text-foreground-muted hover:text-foreground disabled:opacity-30"><IconChevronLeft size={12} /></button>
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
                    className="h-7 w-7 flex items-center justify-center border border-border text-foreground-muted hover:text-foreground disabled:opacity-30"><IconChevronRight size={12} /></button>
                </div>
              </div>
            )}
          </div>

          {/* ── Detail Panel ──────────────────────────────────── */}
          {selectedId && (
            <div className="w-full lg:w-[480px] shrink-0 border border-border bg-surface overflow-y-auto max-h-[calc(100vh-theme(spacing.14)-theme(spacing.16))]">
              <div className="flex items-center justify-between px-5 py-3 border-b border-border sticky top-0 bg-surface z-10">
                <span className="text-os-title-sm text-foreground-dim">WORKSPACE DETAIL</span>
                <button onClick={closePanel} className="text-foreground-dim hover:text-foreground"><IconX size={12} /></button>
              </div>

              {detailLoading ? (
                <div className="flex items-center justify-center py-10"><IconLoader size={14} className="animate-spin text-foreground-dim" /></div>
              ) : detail ? (
                <div className="divide-y divide-border-subtle">
                  {/* Info */}
                  <div className="px-5 py-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-module-md text-foreground">{detail.workspace.name}</span>
                      <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase",
                        detail.workspace.plan === "enterprise" ? "border-primary/30 text-primary" : "border-border text-foreground-dim"
                      )}>{detail.workspace.plan}</span>
                    </div>
                    <div className="space-y-1">
                      <InfoRow label="Slug" value={detail.workspace.slug} mono />
                      <InfoRow label="Stage" value={STAGE_LABELS[detail.workspace.onboarding_stage] || detail.workspace.onboarding_stage} />
                      <InfoRow label="Owner" value={detail.owner?.email || "—"} mono />
                      <InfoRow label="Created" value={new Date(detail.workspace.created_at).toLocaleDateString()} />
                    </div>
                  </div>

                  {/* Usage stats */}
                  <div className="px-5 py-4">
                    <span className="text-os-title-sm text-foreground-dim block mb-3">USAGE</span>
                    <div className="grid grid-cols-3 gap-px border border-border bg-border">
                      {[
                        { icon: <IconCpu size={11} />, label: "Execs", value: detail.usage.executions.toLocaleString() },
                        { icon: <IconZap size={11} />, label: "Tokens", value: detail.usage.tokens.toLocaleString() },
                        { icon: <IconDollar size={11} />, label: "Cost", value: `$${detail.usage.cost}` },
                        { icon: <IconMessage size={11} />, label: "Convos", value: String(detail.usage.conversations) },
                        { icon: <IconBookOpen size={11} />, label: "Knowledge", value: String(detail.usage.knowledge_entries) },
                        { icon: <IconAlertTriangle size={11} />, label: "Errors", value: String(detail.usage.errors) },
                      ].map((s) => (
                        <div key={s.label} className="bg-surface px-3 py-2">
                          <div className="flex items-center gap-1 text-foreground-dim mb-0.5">{s.icon}<span className="text-label-sm uppercase tracking-widest">{s.label}</span></div>
                          <span className="text-data-sm font-mono text-foreground">{s.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Assets */}
                  <div className="px-5 py-4">
                    <span className="text-os-title-sm text-foreground-dim block mb-2">ASSETS</span>
                    <div className="flex gap-4">
                      {[
                        { label: "Draft", value: detail.usage.assets.draft, color: "text-foreground-dim" },
                        { label: "Approved", value: detail.usage.assets.approved, color: "text-success" },
                        { label: "Rejected", value: detail.usage.assets.rejected, color: "text-error" },
                      ].map((a) => (
                        <div key={a.label}>
                          <span className={cn("text-data-md font-mono", a.color)}>{a.value}</span>
                          <span className="text-label-sm text-foreground-dim ml-1">{a.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Members */}
                  <div className="px-5 py-4">
                    <span className="text-os-title-sm text-foreground-dim flex items-center gap-1.5 mb-3">
                      <IconUsers size={11} /> MEMBERS ({detail.members.length})
                    </span>
                    <div className="space-y-1">
                      {detail.members.map((m) => (
                        <div key={m.id} className="flex items-center justify-between py-1">
                          <span className="text-data-sm text-foreground font-mono">{m.email}</span>
                          <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase",
                            m.role === "owner" ? "border-primary/30 text-primary" : "border-border text-foreground-dim"
                          )}>{m.role}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Departments → Domains → Agents tree */}
                  {detail.departments.map((dept) => (
                    <div key={dept.id} className="px-5 py-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-2 h-2 shrink-0" style={{ backgroundColor: dept.color }} />
                        <span className="text-os-title-sm text-foreground flex items-center gap-1.5">
                          <IconLayers size={11} /> {dept.name.toUpperCase()}
                        </span>
                        <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase ml-auto",
                          STATUS_BADGE[dept.status] || "border-border text-foreground-dim"
                        )}>{dept.status}</span>
                      </div>

                      {/* Brief */}
                      {dept.brief && (
                        <div className="ml-4 mb-3 border-l border-border-subtle pl-3">
                          <span className="text-label-sm text-foreground-dim">Brief: </span>
                          <span className="text-body-sm text-foreground-muted">{dept.brief.brand_name || "—"}</span>
                          {dept.brief.sector && <span className="text-label-sm text-foreground-dim ml-2">({dept.brief.sector})</span>}
                          <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase ml-2",
                            dept.brief.status === "complete" ? "border-success/30 text-success" : "border-border text-foreground-dim"
                          )}>{dept.brief.status}</span>
                        </div>
                      )}

                      {/* Domains */}
                      {dept.domains.length > 0 && (
                        <div className="ml-4 mb-3 space-y-2">
                          {dept.domains.map((dm) => (
                            <div key={dm.id} className="border-l border-border-subtle pl-3 flex items-center gap-2">
                              <IconTarget size={11} className="text-foreground-dim shrink-0" />
                              <span className="text-body-sm text-foreground">{dm.name}</span>
                              <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border uppercase",
                                STATUS_BADGE[dm.status] || "border-border text-foreground-dim"
                              )}>{dm.status}</span>
                              <span className={cn("text-[8px] font-mono", MATURITY_COLORS[dm.maturity])}>{dm.maturity}</span>
                              {dm.maturity_score > 0 && (
                                <span className="text-label-sm text-foreground-dim font-mono">{dm.maturity_score}%</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Agents */}
                      {dept.agents.length > 0 && (
                        <div className="ml-4 space-y-1">
                          {dept.agents.map((ag) => (
                            <div key={ag.id} className="border-l border-border-subtle pl-3 flex items-center gap-2 py-0.5">
                              <IconBot size={11} className="text-foreground-dim shrink-0" />
                              <span className="text-data-sm text-foreground-muted font-mono">{ag.code || ag.name}</span>
                              <span className={cn("text-[8px] font-mono px-1 py-0 border uppercase",
                                STATUS_BADGE[ag.status] || "border-border text-foreground-dim"
                              )}>{ag.status}</span>
                              <span className="text-label-sm text-foreground-dim">{ag.layer}</span>
                              <span className="text-label-sm text-foreground-dim ml-auto">{ag.llm_model}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center py-10"><span className="text-label-sm text-foreground-dim font-mono">FAILED TO LOAD</span></div>
              )}
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between py-0.5">
      <span className="text-label-sm text-foreground-dim">{label}</span>
      <span className={cn("text-body-sm text-foreground", mono && "font-mono text-data-sm")}>{value}</span>
    </div>
  );
}
