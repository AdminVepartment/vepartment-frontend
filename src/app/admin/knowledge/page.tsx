"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "../admin-shell";
import { DonutChart, HBarChart, StatCard } from "../charts";
import {
  IconBookOpen,
  IconLayers,
  IconTarget,
  IconAlertTriangle,
  IconRefresh,
  IconCheckCircle,
  IconActivity,
  IconHash,
} from "@/components/icons";
import { cn } from "@/lib/utils";

interface KnowledgeData {
  summary: {
    total_entries: number;
    by_scope: { workspace: number; domain: number; agent: number };
    by_depth: { depth: number; count: number }[];
    total_assets: number;
    assets: { draft: number; approved: number; rejected: number };
    total_metrics: number;
    total_events: number;
  };
  categories: { name: string; count: number }[];
  top_keywords: { keyword: string; count: number }[];
  graph: {
    kid: string;
    title: string;
    category: string;
    keywords: string[];
    children_count: number;
    children: { kid: string; title: string; category: string }[];
  }[];
  recent_entries: {
    kid: string; title: string; category: string; scope: string;
    depth: number; keywords: string[]; is_active: boolean;
    usage_count: number; created_at: string;
  }[];
  recent_events: {
    id: string; domain_code: string; type: string;
    processed: boolean; created_at: string;
  }[];
}

export default function AdminKnowledgePage() {
  const [data, setData] = useState<KnowledgeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [expandedNode, setExpandedNode] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true); setError(false);
    try {
      const res = await fetch("/api/admin/knowledge");
      if (!res.ok) throw new Error();
      setData(await res.json());
    } catch { setError(true); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const refreshAction = (
    <button onClick={fetchData}
      className="h-7 flex items-center gap-1.5 px-2.5 border border-border text-foreground-dim hover:text-foreground text-[9px] font-mono uppercase transition-colors">
      <IconRefresh size={11} strokeWidth={1.5} /> Refresh
    </button>
  );

  return (
    <AdminShell title="Knowledge Graph" subtitle="Platform knowledge base, assets & events" actions={refreshAction}>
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
          <span className="text-body-sm text-foreground-muted">Failed to load knowledge data</span>
          <button onClick={fetchData} className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">Retry</button>
        </div>
      ) : data ? (
        <div className="space-y-6 lg:space-y-8">
          {/* ── Summary cards ────────────────────────────────────── */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-px border border-border bg-border">
            <StatCard label="ENTRIES" value={data.summary.total_entries.toLocaleString()}
              icon={<IconBookOpen size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
            <StatCard label="ASSETS" value={data.summary.total_assets.toLocaleString()}
              icon={<IconLayers size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
            <StatCard label="METRICS" value={data.summary.total_metrics.toLocaleString()}
              icon={<IconTarget size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
            <StatCard label="EVENTS" value={data.summary.total_events.toLocaleString()}
              icon={<IconActivity size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
            <StatCard label="CATEGORIES" value={String(data.categories.length)}
              icon={<IconHash size={11} className="text-foreground-dim" strokeWidth={1.5} />} />
          </div>

          {/* ── Scope + Assets + Depth ───────────────────────────── */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <DonutChart
              data={[
                { label: "Domain", value: data.summary.by_scope.domain },
                { label: "Workspace", value: data.summary.by_scope.workspace },
                { label: "Agent", value: data.summary.by_scope.agent },
              ].filter((d) => d.value > 0)}
              label="BY SCOPE"
              centerValue={data.summary.total_entries.toLocaleString()}
              centerLabel="entries"
              size={120}
            />
            <DonutChart
              data={[
                { label: "Approved", value: data.summary.assets.approved },
                { label: "Draft", value: data.summary.assets.draft },
                { label: "Rejected", value: data.summary.assets.rejected },
              ].filter((d) => d.value > 0)}
              label="ASSET STATUS"
              centerValue={data.summary.total_assets.toLocaleString()}
              centerLabel="assets"
              size={120}
            />
            <DonutChart
              data={data.summary.by_depth.map((d) => ({
                label: `Depth ${d.depth}`,
                value: d.count,
              }))}
              label="BY DEPTH"
              centerValue={String(data.summary.by_depth.length)}
              centerLabel="levels"
              size={120}
            />
          </div>

          {/* ── Category breakdown + Keywords ────────────────────── */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HBarChart
              data={data.categories.slice(0, 15).map((c) => ({ label: c.name, value: c.count }))}
              label="TOP CATEGORIES"
            />

            {/* Keyword cloud */}
            <div className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border">
                <span className="text-os-title-sm text-foreground-dim">TOP KEYWORDS</span>
              </div>
              <div className="px-5 py-4 flex flex-wrap gap-1.5">
                {data.top_keywords.map((k) => {
                  const maxCount = data.top_keywords[0]?.count || 1;
                  const intensity = Math.max(0.3, k.count / maxCount);
                  return (
                    <span key={k.keyword}
                      className="text-[9px] font-mono px-2 py-1 border border-border hover:border-primary/30 transition-colors cursor-default"
                      style={{ opacity: intensity }}
                      title={`${k.keyword}: ${k.count} entries`}
                    >
                      {k.keyword}
                      <span className="text-foreground-dim ml-1">{k.count}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── Knowledge Graph Visualization ────────────────────── */}
          <div className="border border-border bg-surface">
            <div className="px-5 py-3 border-b border-border flex items-center gap-2">
              <IconBookOpen size={12} className="text-primary" strokeWidth={1.5} />
              <span className="text-os-title-sm text-foreground-dim">KNOWLEDGE GRAPH</span>
              <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim ml-2">
                {data.graph.length} ROOT NODES
              </span>
            </div>

            {/* SVG Graph */}
            <div className="px-5 py-4">
              <svg viewBox="0 0 800 400" className="w-full" style={{ height: 400 }}>
                {/* Background grid */}
                {[0.25, 0.5, 0.75].map((pct) => (
                  <line key={pct} x1={0} y1={pct * 400} x2={800} y2={pct * 400}
                    className="stroke-border-subtle" strokeWidth={0.5} strokeDasharray="4 4" />
                ))}

                {/* Render nodes in a radial-ish layout */}
                {(() => {
                  const nodes = data.graph.slice(0, 20);
                  const centerX = 400, centerY = 200;
                  const radius = 160;

                  return nodes.map((node, i) => {
                    const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
                    const x = centerX + Math.cos(angle) * radius;
                    const y = centerY + Math.sin(angle) * radius;
                    const nodeSize = Math.max(6, Math.min(16, 6 + node.children_count / 2));
                    const isExpanded = expandedNode === node.kid;

                    return (
                      <g key={`${node.kid}-${i}`}>
                        {/* Connection to center */}
                        <line x1={centerX} y1={centerY} x2={x} y2={y}
                          className="stroke-border" strokeWidth={0.5} />

                        {/* Children lines */}
                        {isExpanded && node.children.map((child, ci) => {
                          const childAngle = angle + ((ci - node.children.length / 2) * 0.15);
                          const childR = radius + 60;
                          const cx = centerX + Math.cos(childAngle) * childR;
                          const cy = centerY + Math.sin(childAngle) * childR;
                          return (
                            <g key={child.kid}>
                              <line x1={x} y1={y} x2={cx} y2={cy}
                                className="stroke-primary/30" strokeWidth={0.5} />
                              <circle cx={cx} cy={cy} r={3} className="fill-primary/40" />
                              <text x={cx + 5} y={cy + 3}
                                className="fill-foreground-dim text-[6px] font-mono">{child.title.substring(0, 20)}</text>
                            </g>
                          );
                        })}

                        {/* Node */}
                        <circle cx={x} cy={y} r={nodeSize}
                          className={cn(
                            "cursor-pointer transition-all",
                            isExpanded ? "fill-primary stroke-primary" : "fill-surface-raised stroke-border hover:stroke-primary"
                          )}
                          strokeWidth={1.5}
                          onClick={() => setExpandedNode(isExpanded ? null : node.kid)}>
                          <title>{`${node.title} (${node.children_count} children, ${node.keywords.length} keywords)`}</title>
                        </circle>

                        {/* Label */}
                        <text x={x} y={y + nodeSize + 10}
                          textAnchor="middle"
                          className={cn("text-[7px] font-mono", isExpanded ? "fill-primary" : "fill-foreground-muted")}>
                          {node.title.substring(0, 18)}
                        </text>
                        <text x={x} y={y + nodeSize + 18}
                          textAnchor="middle"
                          className="fill-foreground-dim text-[5px] font-mono">
                          {node.children_count} children
                        </text>
                      </g>
                    );
                  });
                })()}

                {/* Center hub */}
                <circle cx={400} cy={200} r={20} className="fill-surface stroke-primary" strokeWidth={2} />
                <text x={400} y={197} textAnchor="middle" className="fill-primary text-[7px] font-mono font-bold">KNOWLEDGE</text>
                <text x={400} y={207} textAnchor="middle" className="fill-foreground-dim text-[5px] font-mono">
                  {data.summary.total_entries} entries
                </text>
              </svg>
            </div>

            {/* Node list below graph */}
            <div className="border-t border-border divide-y divide-border-subtle">
              {data.graph.slice(0, 15).map((node, i) => (
                <div key={`${node.kid}-${i}`}
                  onClick={() => setExpandedNode(expandedNode === node.kid ? null : node.kid)}
                  className={cn("flex items-center gap-3 px-5 py-3 cursor-pointer transition-colors",
                    expandedNode === node.kid ? "bg-primary/5" : "hover:bg-surface-raised/50"
                  )}>
                  <div className={cn("w-2 h-2 shrink-0",
                    expandedNode === node.kid ? "bg-primary" : "bg-foreground-dim")} />
                  <div className="flex-1 min-w-0">
                    <span className="text-body-sm text-foreground">{node.title}</span>
                    <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim ml-2">{node.category}</span>
                  </div>
                  <span className="text-data-sm font-mono text-foreground-muted">{node.children_count}</span>
                  <span className="text-label-sm text-foreground-dim">children</span>
                  {node.keywords.length > 0 && (
                    <>
                      <div className="w-px h-3 bg-border" />
                      <span className="text-data-sm font-mono text-foreground-muted">{node.keywords.length}</span>
                      <span className="text-label-sm text-foreground-dim">keywords</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ── Recent entries table ──────────────────────────────── */}
          <div className="border border-border bg-surface overflow-x-auto">
            <div className="px-5 py-3 border-b border-border">
              <span className="text-os-title-sm text-foreground-dim">RECENT KNOWLEDGE ENTRIES</span>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-surface-raised/50">
                  {["KID", "TITLE", "CATEGORY", "SCOPE", "DEPTH", "ACTIVE", "USAGE", "CREATED"].map((h) => (
                    <th key={h} className="text-label-sm text-foreground-dim uppercase tracking-widest px-5 py-3 font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {data.recent_entries.map((e, i) => (
                  <tr key={`${e.kid}-${i}`} className="hover:bg-surface-raised/50 transition-colors">
                    <td className="px-5 py-3 text-data-sm text-foreground font-mono max-w-[180px] truncate">{e.kid}</td>
                    <td className="px-5 py-3 text-body-sm text-foreground-muted max-w-[200px] truncate">{e.title}</td>
                    <td className="px-5 py-3">
                      <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim">{e.category}</span>
                    </td>
                    <td className="px-5 py-3 text-label-sm text-foreground-dim">{e.scope}</td>
                    <td className="px-5 py-3 text-data-sm text-foreground-muted font-mono">{e.depth}</td>
                    <td className="px-5 py-3">
                      {e.is_active
                        ? <IconCheckCircle size={13} className="text-success" />
                        : <span className="text-[8px] font-mono text-foreground-dim">off</span>}
                    </td>
                    <td className="px-5 py-3 text-data-sm text-foreground-muted font-mono">{e.usage_count}</td>
                    <td className="px-5 py-3 text-label-sm text-foreground-dim font-mono">{new Date(e.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── Recent domain events ──────────────────────────────── */}
          {data.recent_events.length > 0 && (
            <div className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border">
                <span className="text-os-title-sm text-foreground-dim">RECENT DOMAIN EVENTS</span>
              </div>
              <div className="divide-y divide-border-subtle">
                {data.recent_events.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 px-5 py-3 hover:bg-surface-raised/50 transition-colors">
                    <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", e.processed ? "bg-success" : "bg-warning")} />
                    <span className="text-data-sm text-foreground font-mono">{e.type}</span>
                    <div className="w-px h-3 bg-border" />
                    <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim">{e.domain_code}</span>
                    <span className="text-label-sm text-foreground-dim font-mono ml-auto">
                      {new Date(e.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </AdminShell>
  );
}
