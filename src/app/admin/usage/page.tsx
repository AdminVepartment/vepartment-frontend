"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "../admin-shell";
import { LineChart, DonutChart, HBarChart, StatCard } from "../charts";
import { IconZap, IconDollar, IconCpu, IconUsers, IconAlertTriangle, IconRefresh } from "@/components/icons";
import { cn } from "@/lib/utils";

interface UsageData {
  period_days: number;
  daily: { date: string; executions: number; tokens: number; cost: number; errors: number }[];
  by_workspace: { workspace_id: string; workspace_name: string; executions: number; tokens: number; cost: number; errors: number }[];
  by_model: { model: string; executions: number; tokens: number; cost: number }[];
  active_users: number;
  daily_signups: { date: string; count: number }[];
  top_consumers: { workspace: string; owner_email: string; tokens: number; cost: number; executions: number }[];
}

export default function AdminUsagePage() {
  const [data, setData] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [days, setDays] = useState(30);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/admin/usage?days=${days}`);
      if (res.ok) setData(await res.json());
      else setError(true);
    } catch { setError(true); }
    setLoading(false);
  }, [days]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const totals = data?.daily.reduce(
    (acc, d) => ({ executions: acc.executions + d.executions, tokens: acc.tokens + d.tokens, cost: acc.cost + d.cost, errors: acc.errors + d.errors }),
    { executions: 0, tokens: 0, cost: 0, errors: 0 }
  ) || { executions: 0, tokens: 0, cost: 0, errors: 0 };

  const periodSelector = (
    <div className="flex items-center gap-2">
      <select value={days} onChange={(e) => setDays(Number(e.target.value))}
        className="h-7 bg-background border border-border text-[9px] font-mono uppercase text-foreground px-2 focus:outline-none focus:border-foreground/30">
        <option value={7}>7 days</option>
        <option value={14}>14 days</option>
        <option value={30}>30 days</option>
        <option value={60}>60 days</option>
        <option value={90}>90 days</option>
      </select>
      <button onClick={fetchData}
        className="h-7 w-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground">
        <IconRefresh size={11} strokeWidth={1.5} />
      </button>
    </div>
  );

  return (
    <AdminShell title="Usage Monitor" subtitle="Platform-wide resource consumption" actions={periodSelector}>
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-px border border-border bg-border">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-surface px-4 py-4"><div className="h-3 w-12 bg-surface-raised animate-pulse mb-3" /><div className="h-5 w-10 bg-surface-raised animate-pulse" /></div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((i) => <div key={i} className="border border-border bg-surface h-48 animate-pulse" />)}
          </div>
        </div>
      ) : error ? (
        <div className="border border-error/20 bg-error/5 px-5 py-8 flex flex-col items-center gap-3">
          <IconAlertTriangle size={20} className="text-error" strokeWidth={1.5} />
          <span className="text-body-sm text-foreground-muted">Failed to load usage data</span>
          <button onClick={fetchData}
            className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">
            Retry
          </button>
        </div>
      ) : data ? (
        <div className="space-y-6 lg:space-y-8">
          {/* ── Summary cards ────────────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-px border border-border bg-border">
            <StatCard label="EXECUTIONS" value={totals.executions.toLocaleString()}
              icon={<IconCpu size={11} className="text-foreground-dim" strokeWidth={1.5} />}
              sparkData={data.daily.map((d) => d.executions)} sparkColor="primary" />
            <StatCard label="TOKENS" value={totals.tokens.toLocaleString()}
              icon={<IconZap size={11} className="text-foreground-dim" strokeWidth={1.5} />}
              sparkData={data.daily.map((d) => d.tokens)} sparkColor="primary" />
            <StatCard label="COST" value={`$${Math.round(totals.cost * 100) / 100}`}
              icon={<IconDollar size={11} className="text-foreground-dim" strokeWidth={1.5} />}
              sparkData={data.daily.map((d) => d.cost)} sparkColor="warning" />
            <StatCard label="ERRORS" value={String(totals.errors)}
              icon={<IconAlertTriangle size={11} className="text-foreground-dim" strokeWidth={1.5} />}
              sparkData={data.daily.map((d) => d.errors)} sparkColor="error" />
            <StatCard label="ACTIVE USERS" value={String(data.active_users)}
              icon={<IconUsers size={11} className="text-foreground-dim" strokeWidth={1.5} />}
              sparkData={data.daily_signups.map((d) => d.count)} sparkColor="success" />
          </div>

          {/* ── Line charts ──────────────────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <LineChart
              data={data.daily.map((d) => ({ label: d.date, value: d.executions }))}
              label="DAILY EXECUTIONS"
              color="primary"
              showArea
              height={160}
            />
            <LineChart
              data={data.daily.map((d) => ({ label: d.date, value: d.cost }))}
              label="DAILY COST ($)"
              color="warning"
              showArea
              height={160}
              formatValue={(v) => `$${Math.round(v * 100) / 100}`}
            />
          </div>

          {/* ── Token trend + Error trend ────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <LineChart
              data={data.daily.map((d) => ({ label: d.date, value: d.tokens }))}
              label="DAILY TOKEN CONSUMPTION"
              color="primary"
              showArea
              height={120}
            />
            <LineChart
              data={data.daily.map((d) => ({ label: d.date, value: d.errors }))}
              label="DAILY ERRORS"
              color="error"
              showArea
              height={120}
            />
          </div>

          {/* ── Model + Consumers ─────────────────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {data.by_model.length > 0 && (
              <DonutChart
                data={data.by_model.map((m) => ({ label: m.model || "unknown", value: m.tokens }))}
                label="TOKEN USAGE BY MODEL"
                centerValue={data.by_model.reduce((a, m) => a + m.tokens, 0).toLocaleString()}
                centerLabel="tokens"
                size={140}
              />
            )}

            <HBarChart
              data={data.top_consumers.map((t) => ({
                label: t.workspace,
                sublabel: t.owner_email,
                value: t.tokens,
              }))}
              label="TOP CONSUMERS BY TOKENS"
              formatValue={(v) => `${(v / 1000).toFixed(1)}k`}
            />
          </div>

          {/* ── Workspace table ───────────────────────────────────── */}
          <div className="border border-border bg-surface overflow-x-auto">
            <div className="px-5 py-3 border-b border-border">
              <span className="text-os-title-sm text-foreground-dim">USAGE BY WORKSPACE</span>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-surface-raised/50">
                  {["WORKSPACE", "EXECUTIONS", "TOKENS", "COST", "ERRORS"].map((h) => (
                    <th key={h} className="text-label-sm text-foreground-dim uppercase tracking-widest px-5 py-3 font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {data.by_workspace.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-6 text-center text-label-sm text-foreground-dim font-mono">NO DATA</td></tr>
                ) : (
                  data.by_workspace.map((w) => (
                    <tr key={w.workspace_id} className="hover:bg-surface-raised/50 transition-colors">
                      <td className="px-5 py-4 text-body-sm text-foreground">{w.workspace_name}</td>
                      <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{w.executions.toLocaleString()}</td>
                      <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">{w.tokens.toLocaleString()}</td>
                      <td className="px-5 py-4 text-data-sm text-foreground-muted font-mono">${w.cost}</td>
                      <td className="px-5 py-4"><span className={cn("text-data-sm font-mono", w.errors > 0 ? "text-error" : "text-foreground-dim")}>{w.errors}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* ── Signups chart ─────────────────────────────────────── */}
          {data.daily_signups.length > 0 && (
            <LineChart
              data={data.daily_signups.map((d) => ({ label: d.date, value: d.count }))}
              label="DAILY SIGNUPS"
              color="success"
              showArea
              height={80}
            />
          )}
        </div>
      ) : null}
    </AdminShell>
  );
}
