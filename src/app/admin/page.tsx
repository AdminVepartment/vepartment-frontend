"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "./admin-shell";
import { LineChart, DonutChart, StatCard } from "./charts";
import {
  IconUsers,
  IconBuilding,
  IconLayers,
  IconTarget,
  IconBot,
  IconCpu,
  IconMessage,
  IconZap,
  IconDollar,
  IconGauge,
  IconHeart,
  IconDatabase,
  IconAlertTriangle,
  IconThumbsUp,
  IconRefresh,
} from "@/components/icons";
import { cn } from "@/lib/utils";

interface ChatAgent {
  agent_aid: string;
  messages: number;
  conversations: number;
  last_used: string;
}

interface Stats {
  counts: { users: number; workspaces: number; departments: number; domains: number; agents: number; executions: number; conversations: number };
  recent: { users_7d: number; workspaces_7d: number };
  costs: { total_tokens: number; total_cost: number; avg_quality: number; avg_latency: number };
  chat_agents: ChatAgent[];
}

interface Health {
  status: "healthy" | "warning" | "degraded";
  db: { connected: boolean; latency_ms: number; state: string };
  platform: { total_users: number; active_users_24h: number; total_workspaces: number; pending_approvals: number; active_conversations_24h: number };
  executions: { last_hour: number; errors_last_hour: number; error_rate_pct: number; cost_24h: number; tokens_24h: number };
}

interface UsageData {
  daily: { date: string; executions: number; tokens: number; cost: number; errors: number }[];
  by_model: { model: string; executions: number; tokens: number; cost: number }[];
  active_users: number;
  daily_signups: { date: string; count: number }[];
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchAll = useCallback(async () => {
    setError(false);
    try {
      const [statsRes, healthRes, usageRes] = await Promise.all([
        fetch("/api/admin/stats"),
        fetch("/api/admin/health"),
        fetch("/api/admin/usage?days=30"),
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (healthRes.ok) setHealth(await healthRes.json());
      if (usageRes.ok) setUsage(await usageRes.json());
      if (!statsRes.ok && !healthRes.ok) setError(true);
      setLastRefresh(new Date());
    } catch {
      setError(true);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, [fetchAll]);

  const refreshAction = (
    <button onClick={fetchAll}
      className="h-7 flex items-center gap-1.5 px-2.5 border border-border text-foreground-dim hover:text-foreground text-[9px] font-mono uppercase transition-colors">
      <IconRefresh size={11} strokeWidth={1.5} />
      Refresh
    </button>
  );

  return (
    <AdminShell
      title="Platform Overview"
      subtitle={lastRefresh ? `Updated ${lastRefresh.toLocaleTimeString()}` : "Loading..."}
      actions={refreshAction}
    >
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-px border border-border bg-border">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="bg-surface px-4 py-4">
                <div className="h-3 w-12 bg-surface-raised animate-pulse mb-3" />
                <div className="h-5 w-8 bg-surface-raised animate-pulse" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => <div key={i} className="border border-border bg-surface h-48 animate-pulse" />)}
          </div>
        </div>
      ) : error ? (
        <div className="border border-error/20 bg-error/5 px-5 py-8 flex flex-col items-center gap-3">
          <IconAlertTriangle size={20} className="text-error" strokeWidth={1.5} />
          <span className="text-body-sm text-foreground-muted">Failed to load platform data</span>
          <button onClick={fetchAll}
            className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-6 lg:space-y-8">
          {/* ── System Health Banner ─────────────────────────────── */}
          {health && (
            <div className={cn(
              "border px-5 py-3 flex items-center gap-4 flex-wrap",
              health.status === "healthy" ? "border-success/20 bg-success/5"
                : health.status === "warning" ? "border-warning/20 bg-warning/5"
                : "border-error/20 bg-error/5"
            )}>
              <div className="flex items-center gap-2">
                <IconHeart size={13} strokeWidth={1.5} className={cn(
                  health.status === "healthy" ? "text-success" : health.status === "warning" ? "text-warning" : "text-error"
                )} />
                <span className="text-os-title-sm text-foreground">SYSTEM {health.status.toUpperCase()}</span>
              </div>
              <div className="w-px h-4 bg-border" />
              <span className="text-label-sm text-foreground-dim font-mono flex items-center gap-1">
                <IconDatabase size={10} strokeWidth={1.5} /> DB {health.db.state} ({health.db.latency_ms}ms)
              </span>
              <div className="w-px h-4 bg-border" />
              <span className="text-label-sm text-foreground-dim font-mono flex items-center gap-1">
                <IconCpu size={10} strokeWidth={1.5} /> {health.executions.last_hour} execs/hr
              </span>
              <div className="w-px h-4 bg-border" />
              <span className={cn("text-label-sm font-mono flex items-center gap-1",
                health.executions.error_rate_pct > 5 ? "text-error" : "text-foreground-dim"
              )}>
                <IconAlertTriangle size={10} strokeWidth={1.5} /> {health.executions.error_rate_pct}% errors
              </span>
              {health.platform.pending_approvals > 0 && (
                <>
                  <div className="w-px h-4 bg-border" />
                  <span className="text-label-sm text-warning font-mono flex items-center gap-1">
                    <IconThumbsUp size={10} strokeWidth={1.5} /> {health.platform.pending_approvals} pending
                  </span>
                </>
              )}
            </div>
          )}

          {/* ── Stat cards with sparklines ───────────────────────── */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-px border border-border bg-border">
              <StatCard label="USERS" value={stats.counts.users.toLocaleString()}
                icon={<IconUsers size={11} className="text-foreground-dim" strokeWidth={1.5} />}
                change={stats.recent.users_7d > 0 ? { value: stats.recent.users_7d, label: "7d" } : undefined}
                sparkData={usage?.daily_signups.map((d) => d.count)} sparkColor="success" />
              <StatCard label="WORKSPACES" value={stats.counts.workspaces.toLocaleString()}
                icon={<IconBuilding size={11} className="text-foreground-dim" strokeWidth={1.5} />}
                change={stats.recent.workspaces_7d > 0 ? { value: stats.recent.workspaces_7d, label: "7d" } : undefined} />
              <StatCard label="DEPTS" value={stats.counts.departments.toLocaleString()}
                icon={<IconLayers size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
              <StatCard label="DOMAINS" value={stats.counts.domains.toLocaleString()}
                icon={<IconTarget size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
              <StatCard label="AGENTS" value={stats.counts.agents.toLocaleString()}
                icon={<IconBot size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
              <StatCard label="EXECS" value={stats.counts.executions.toLocaleString()}
                icon={<IconCpu size={11} className="text-foreground-dim" strokeWidth={1.5} />}
                sparkData={usage?.daily.map((d) => d.executions)} sparkColor="primary" />
              <StatCard label="CONVOS" value={stats.counts.conversations.toLocaleString()}
                icon={<IconMessage size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
            </div>
          )}

          {/* ── Live metrics ─────────────────────────────────────── */}
          {health && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px border border-border bg-border">
              <StatCard label="ACTIVE USERS 24H" value={String(health.platform.active_users_24h)}
                icon={<IconUsers size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
              <StatCard label="ACTIVE CONVOS 24H" value={String(health.platform.active_conversations_24h)}
                icon={<IconMessage size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
              <StatCard label="COST 24H" value={`$${health.executions.cost_24h}`}
                icon={<IconDollar size={11} className="text-foreground-dim" strokeWidth={1.5} />}
                sparkData={usage?.daily.map((d) => d.cost)} sparkColor="warning" />
              <StatCard label="TOKENS 24H" value={health.executions.tokens_24h.toLocaleString()}
                icon={<IconZap size={11} className="text-foreground-dim" strokeWidth={1.5} />}
                sparkData={usage?.daily.map((d) => d.tokens)} sparkColor="primary" />
            </div>
          )}

          {/* ── Charts row ───────────────────────────────────────── */}
          {usage && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <LineChart
                data={usage.daily.map((d) => ({ label: d.date, value: d.executions }))}
                label="DAILY EXECUTIONS (30D)"
                color="primary"
                showArea
                height={140}
              />
              <LineChart
                data={usage.daily.map((d) => ({ label: d.date, value: d.cost }))}
                label="DAILY COST (30D)"
                color="warning"
                showArea
                height={140}
                formatValue={(v) => `$${Math.round(v * 100) / 100}`}
              />
            </div>
          )}

          {/* ── Model distribution + Performance ─────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {usage && usage.by_model.length > 0 && (
              <DonutChart
                data={usage.by_model.map((m) => ({ label: m.model || "unknown", value: m.tokens }))}
                label="TOKEN DISTRIBUTION BY MODEL"
                centerValue={usage.by_model.reduce((a, m) => a + m.tokens, 0).toLocaleString()}
                centerLabel="total tokens"
                size={130}
              />
            )}

            {stats && (
              <div className="border border-border bg-surface">
                <div className="px-5 py-3 border-b border-border">
                  <span className="text-os-title-sm text-foreground-dim">EXECUTION PERFORMANCE</span>
                </div>
                <div className="grid grid-cols-2 gap-px bg-border">
                  {[
                    { label: "TOTAL TOKENS", value: stats.costs.total_tokens.toLocaleString(), icon: <IconZap size={11} className="text-foreground-dim" strokeWidth={1.5} /> },
                    { label: "TOTAL COST", value: `$${stats.costs.total_cost}`, icon: <IconDollar size={11} className="text-foreground-dim" strokeWidth={1.5} /> },
                    { label: "AVG QUALITY", value: `${stats.costs.avg_quality}/100`, icon: <IconGauge size={11} className="text-foreground-dim" strokeWidth={1.5} /> },
                    { label: "AVG LATENCY", value: `${stats.costs.avg_latency}ms`, icon: <IconCpu size={11} className="text-foreground-dim" strokeWidth={1.5} /> },
                  ].map((m) => (
                    <div key={m.label} className="bg-surface px-4 py-3">
                      <div className="flex items-center gap-1.5 mb-1">{m.icon}<span className="text-label-sm text-foreground-dim">{m.label}</span></div>
                      <span className="text-data-md font-mono text-foreground">{m.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Chat Agents (Ori + dynamic) ────────────────────── */}
          {stats && stats.chat_agents && stats.chat_agents.length > 0 && (
            <div className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border flex items-center gap-2">
                <IconBot size={12} className="text-primary" strokeWidth={1.5} />
                <span className="text-os-title-sm text-foreground-dim">ACTIVE CHAT AGENTS</span>
                <span className="text-[8px] font-mono px-1.5 py-0.5 border border-primary/30 text-primary ml-2">
                  {stats.chat_agents.reduce((a, c) => a + c.messages, 0)} MESSAGES
                </span>
              </div>
              <div className="divide-y divide-border-subtle">
                {stats.chat_agents.map((agent) => (
                  <div key={agent.agent_aid} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-raised/50 transition-colors">
                    <div className="w-7 h-7 flex items-center justify-center border border-border shrink-0">
                      <IconBot size={13} strokeWidth={1.5} className={agent.agent_aid === "ORI" ? "text-primary" : "text-foreground-dim"} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={cn("text-data-sm font-mono", agent.agent_aid === "ORI" ? "text-primary" : "text-foreground")}>{agent.agent_aid}</span>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <div className="text-data-sm font-mono text-foreground">{agent.messages}</div>
                        <div className="text-[8px] font-mono text-foreground-dim uppercase">msgs</div>
                      </div>
                      <div className="w-px h-6 bg-border" />
                      <div className="text-right">
                        <div className="text-data-sm font-mono text-foreground">{agent.conversations}</div>
                        <div className="text-[8px] font-mono text-foreground-dim uppercase">convos</div>
                      </div>
                      <div className="w-px h-6 bg-border" />
                      <span className="text-label-sm text-foreground-dim font-mono w-16 text-right">
                        {new Date(agent.last_used).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ── Signup trend ─────────────────────────────────────── */}
          {usage && usage.daily_signups.length > 0 && (
            <LineChart
              data={usage.daily_signups.map((d) => ({ label: d.date, value: d.count }))}
              label="DAILY SIGNUPS (30D)"
              color="success"
              showArea
              height={80}
            />
          )}
        </div>
      )}
    </AdminShell>
  );
}
