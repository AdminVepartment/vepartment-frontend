"use client";

import { useState, useEffect, useCallback } from "react";
import {
  IconThumbsUp, IconXCircle, IconLoader, IconAlertTriangle,
  IconClock, IconCheckCircle, IconShieldAlert, IconRefresh,
  IconClipboardCheck,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useDashboard } from "@/app/dashboard/dashboard-context";

// ── Types ─────────────────────────────────────────────────────────────────────

interface ApprovalItem {
  id: string;
  type: string;
  title: string;
  description: string | null;
  content: string | null;
  agent_aid: string | null;
  status: "pending" | "approved" | "rejected";
  priority: "normal" | "high" | "critical";
  expires_at: string | null;
  created_at: string;
  rejection_reason?: string | null;
}

type StatusFilter = "pending" | "approved" | "rejected" | "all";

// ── Priority badge ────────────────────────────────────────────────────────────

function PriorityBadge({ priority }: { priority: ApprovalItem["priority"] }) {
  return (
    <span className={cn(
      "text-[8px] font-mono px-1.5 py-px border uppercase tracking-widest",
      priority === "critical" ? "border-error/50 text-error" :
      priority === "high"     ? "border-warning/50 text-warning" :
                                "border-border text-foreground-dim",
    )}>
      {priority}
    </span>
  );
}

// ── Approval card ─────────────────────────────────────────────────────────────

function ApprovalCard({
  item,
  onAction,
  acting,
}: {
  item: ApprovalItem;
  onAction: (id: string, action: "approve" | "reject", reason?: string) => Promise<void>;
  acting: string | null;
}) {
  const [expanded, setExpanded]       = useState(false);
  const [rejectMode, setRejectMode]   = useState(false);
  const [reason, setReason]           = useState("");
  const isBusy = acting === item.id;

  const expiresAt = item.expires_at ? new Date(item.expires_at) : null;
  const expired   = expiresAt ? expiresAt < new Date() : false;
  const timeLeft  = expiresAt
    ? Math.max(0, Math.round((expiresAt.getTime() - Date.now()) / 3600000))
    : null;

  return (
    <div className={cn(
      "border bg-surface transition-colors",
      item.status === "pending" && !expired ? "border-border" :
      item.status === "approved"            ? "border-success/30 bg-success/5" :
      item.status === "rejected"            ? "border-error/30 bg-error/5" :
      expired                               ? "border-warning/30 opacity-60" :
                                              "border-border",
    )}>
      {/* Card header */}
      <div
        className="px-4 py-3 flex items-start gap-3 cursor-pointer select-none"
        onClick={() => setExpanded(v => !v)}
      >
        <div className={cn(
          "w-7 h-7 flex items-center justify-center border shrink-0 mt-0.5",
          item.status === "approved" ? "border-success/40 text-success" :
          item.status === "rejected" ? "border-error/40 text-error" :
          expired                    ? "border-warning/40 text-warning" :
                                       "border-border text-foreground-dim",
        )}>
          {item.status === "approved" ? <IconCheckCircle size={12} /> :
           item.status === "rejected" ? <IconXCircle size={12} /> :
           expired                    ? <IconAlertTriangle size={12} /> :
                                        <IconShieldAlert size={12} />}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-body-sm text-foreground font-medium truncate">{item.title}</p>
            <PriorityBadge priority={item.priority} />
            {item.agent_aid && (
              <span className="text-[8px] font-mono text-primary border border-primary/30 px-1.5 py-px">
                {item.agent_aid}
              </span>
            )}
          </div>
          {item.description && (
            <p className="text-label-sm text-foreground-muted font-mono mt-0.5 line-clamp-2">{item.description}</p>
          )}
          <div className="flex items-center gap-3 mt-1">
            <span className="text-label-sm text-foreground-dim font-mono">
              {new Date(item.created_at).toLocaleDateString()} {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
            {timeLeft !== null && item.status === "pending" && (
              <span className={cn(
                "text-label-sm font-mono flex items-center gap-1",
                timeLeft < 6 ? "text-error" : timeLeft < 24 ? "text-warning" : "text-foreground-dim",
              )}>
                <IconClock size={9} />
                {expired ? "Expired" : `${timeLeft}h left`}
              </span>
            )}
          </div>
        </div>

        <span className="text-[9px] font-mono text-foreground-dim shrink-0">{expanded ? "▲" : "▼"}</span>
      </div>

      {/* Expanded body */}
      {expanded && (
        <div className="border-t border-border px-4 py-3 space-y-3">
          {item.content && (
            <div>
              <p className="text-os-title-sm text-foreground-dim mb-1.5">DETAILS</p>
              <pre className="text-label-sm text-foreground-muted font-mono whitespace-pre-wrap leading-relaxed bg-background border border-border-subtle px-3 py-2.5">
                {item.content}
              </pre>
            </div>
          )}

          {item.status === "rejected" && item.rejection_reason && (
            <div className="border border-error/30 px-3 py-2">
              <p className="text-os-title-sm text-error mb-1">REJECTION REASON</p>
              <p className="text-body-sm text-foreground-muted">{item.rejection_reason}</p>
            </div>
          )}

          {/* Actions — pending only */}
          {item.status === "pending" && !expired && (
            <div className="pt-1">
              {!rejectMode ? (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onAction(item.id, "approve")}
                    disabled={isBusy}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 border text-body-sm transition-colors",
                      "border-success/60 text-success hover:bg-success/10",
                      "disabled:opacity-40 disabled:cursor-not-allowed",
                    )}
                  >
                    {isBusy ? <IconLoader size={11} className="animate-spin" /> : <IconThumbsUp size={11} />}
                    Approve
                  </button>
                  <button
                    onClick={() => setRejectMode(true)}
                    disabled={isBusy}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 border text-body-sm transition-colors",
                      "border-error/40 text-error hover:bg-error/10",
                      "disabled:opacity-40 disabled:cursor-not-allowed",
                    )}
                  >
                    <IconXCircle size={11} />
                    Reject
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-os-title-sm text-foreground-muted">REJECTION REASON (optional)</p>
                  <textarea
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    placeholder="Explain why this is rejected…"
                    rows={2}
                    className="w-full bg-background border border-border px-3 py-2 text-body-sm text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-error resize-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onAction(item.id, "reject", reason || undefined)}
                      disabled={isBusy}
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 border text-body-sm transition-colors",
                        "border-error/60 text-error hover:bg-error/10",
                        "disabled:opacity-40 disabled:cursor-not-allowed",
                      )}
                    >
                      {isBusy ? <IconLoader size={11} className="animate-spin" /> : <IconXCircle size={11} />}
                      Confirm Reject
                    </button>
                    <button
                      onClick={() => { setRejectMode(false); setReason(""); }}
                      className="px-4 py-2 border border-border text-foreground-dim text-body-sm hover:text-foreground"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ApprovalsPage() {
  const { workspace } = useDashboard();
  const workspaceId = workspace.id;

  const [items, setItems]       = useState<ApprovalItem[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [filter, setFilter]     = useState<StatusFilter>("pending");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [acting, setActing]     = useState<string | null>(null);

  // ── Fetch ────────────────────────────────────────────────────────────────
  const fetchApprovals = useCallback(async () => {
    if (!workspaceId) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ workspace_id: workspaceId });
      if (filter !== "all") params.set("status", filter);
      const res = await fetch(`/api/approvals?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setItems(data.approvals ?? data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load approvals");
    } finally {
      setLoading(false);
    }
  }, [workspaceId, filter]);

  useEffect(() => { fetchApprovals(); }, [fetchApprovals]);

  // ── Action ───────────────────────────────────────────────────────────────
  const handleAction = useCallback(async (
    id: string,
    action: "approve" | "reject",
    rejection_reason?: string,
  ) => {
    setActing(id);
    try {
      const res = await fetch("/api/approvals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, rejection_reason }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? `HTTP ${res.status}`);
      }
      // Optimistic update
      setItems(prev => prev.map(item =>
        item.id === id
          ? { ...item, status: action === "approve" ? "approved" : "rejected", rejection_reason: rejection_reason ?? null }
          : item
      ));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setActing(null);
    }
  }, []);

  // ── Stats ────────────────────────────────────────────────────────────────
  const stats = {
    pending:  items.filter(i => i.status === "pending").length,
    approved: items.filter(i => i.status === "approved").length,
    rejected: items.filter(i => i.status === "rejected").length,
    high:     items.filter(i => i.priority === "high" || i.priority === "critical").length,
  };

  const filtered = items
    .filter(i => filter === "all" || i.status === filter)
    .filter(i => typeFilter === "all" || i.type.includes(typeFilter));

  return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Approvals" },
        ]} />

        <main className="flex-1 overflow-auto bg-background">
          <div className="max-w-[860px] mx-auto px-4 py-6 lg:px-10 lg:py-8 space-y-6">

            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <IconClipboardCheck size={16} className="text-foreground-muted" />
                  <h1 className="text-module-lg font-medium text-foreground">Approval Queue</h1>
                </div>
                <p className="text-label-sm text-foreground-dim font-mono">
                  Agent actions requiring human review before execution
                </p>
              </div>
              <button
                onClick={fetchApprovals}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-2 border border-border text-foreground-dim hover:text-foreground text-body-sm transition-colors disabled:opacity-40"
              >
                <IconRefresh size={12} className={cn(loading && "animate-spin")} />
                Refresh
              </button>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-px border border-border bg-border">
              {[
                { label: "Pending",  value: stats.pending,  color: "text-warning" },
                { label: "Approved", value: stats.approved, color: "text-success" },
                { label: "Rejected", value: stats.rejected, color: "text-error" },
                { label: "High priority", value: stats.high, color: "text-warning" },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-surface px-4 py-3">
                  <p className={cn("text-data-lg font-mono tabular-nums", color)}>{value}</p>
                  <p className="text-label-sm text-foreground-dim uppercase tracking-widest mt-0.5">{label}</p>
                </div>
              ))}
            </div>

            {/* Filters */}
            <div className="flex items-center gap-3 flex-wrap overflow-x-auto scrollbar-none">
              {/* Status filter */}
              <div className="flex items-center gap-px border border-border shrink-0">
                {(["pending", "approved", "rejected", "all"] as StatusFilter[]).map((s, i) => (
                  <button
                    key={s}
                    onClick={() => setFilter(s)}
                    className={cn(
                      "px-3 sm:px-4 py-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors whitespace-nowrap",
                      i > 0 && "border-l border-border",
                      filter === s ? "bg-foreground text-background" : "text-foreground-dim hover:text-foreground",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>

              {/* Type filter */}
              <div className="flex items-center gap-px border border-border">
                {["all", "content", "innovation", "publish", "ingest"].map((t, i) => (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(t)}
                    className={cn(
                      "px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors",
                      i > 0 && "border-l border-border",
                      typeFilter === t ? "bg-primary/20 text-primary" : "text-foreground-dim hover:text-foreground",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="border border-error/40 bg-error/5 px-4 py-3 flex items-center gap-2">
                <IconAlertTriangle size={13} className="text-error shrink-0" />
                <p className="text-body-sm text-foreground">{error}</p>
              </div>
            )}

            {/* List */}
            {loading && items.length === 0 ? (
              <div className="flex items-center gap-2 py-12 justify-center text-foreground-dim">
                <IconLoader size={14} className="animate-spin" />
                <span className="text-body-sm font-mono">Loading approvals…</span>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <IconCheckCircle size={20} className="text-foreground-dim" />
                <p className="text-body-md text-foreground-muted">
                  {filter === "pending" ? "No pending approvals" : `No ${filter} approvals`}
                </p>
                <p className="text-label-sm text-foreground-dim font-mono">
                  {filter === "pending" ? "All agent actions are proceeding automatically" : "Change filter to see other items"}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map(item => (
                  <ApprovalCard
                    key={item.id}
                    item={item}
                    onAction={handleAction}
                    acting={acting}
                  />
                ))}
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
