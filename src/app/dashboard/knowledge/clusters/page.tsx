"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import {
  IconLoader, IconSearch, IconNetwork, IconBot, IconLayers,
  IconTarget, IconActivity, IconWorkflow, IconTrendingUp,
  IconLightbulb, IconBookOpen, IconHash, IconChevronRight,
  IconArrowLeft, IconX, IconDatabase, IconLock,
} from "@/components/icons";
import { DOMAIN_PRESETS, getPresetsByLevel } from "@/lib/builder/domain-presets";
import type { DomainPreset } from "@/lib/builder/domain-presets";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";

// ── Types ─────────────────────────────────────────────────────────────────────

interface AgentSummary {
  code: string;
  layer: string;
  concept_count: number;
  keyword_count: number;
  top_keywords: string[];
}

interface DomainCluster {
  domain_code: string;
  domain: string;
  slug: string;
  total_concepts: number;
  total_keywords: number;
  agents: AgentSummary[];
}

interface EdgeConnection {
  from: string;
  to: string;
  shared: number;
  topKeywords: string[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const LAYER_ORDER = ["foundation", "strategy", "execution", "monitoring", "growth", "innovation"];

const LAYER_COLOR: Record<string, string> = {
  foundation: "#8C90A0",
  strategy:   "#7B9EB8",
  execution:  "#B89560",
  monitoring: "#5FA89A",
  growth:     "#7BA680",
  innovation: "#9E87B5",
};

const DOMAIN_COLOR: Record<string, string> = {
  SM: "#00C8FF", CP: "#7B9EB8", PA: "#B89560", BC: "#9E87B5",
  EC: "#5FA89A", SE: "#7BA680", PR: "#8C90A0", EV: "#B8A060",
  IP: "#A07BB8", CA: "#60A8B8", MR: "#B86060", BI: "#9EB87B",
  BS: "#B87B9E", BX: "#7BB8A0", BG: "#A08C60", BA: "#608CB8",
  BU: "#B89060",
};

const DOMAIN_ICON: Record<string, typeof IconBot> = {
  SM: IconWorkflow, CP: IconBookOpen, PA: IconTrendingUp, BC: IconLightbulb,
  EC: IconDatabase, SE: IconSearch,  PR: IconNetwork,  EV: IconActivity,
  IP: IconTarget,  CA: IconBot,     MR: IconLayers,   BI: IconLightbulb,
  BS: IconTarget,  BX: IconActivity, BG: IconLayers,  BA: IconTrendingUp,
  BU: IconNetwork,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function computeEdges(nodes: { id: string; keywords: string[] }[], minShared = 3): EdgeConnection[] {
  const pairMap: Record<string, EdgeConnection> = {};
  for (let i = 0; i < nodes.length; i++) {
    const setA = new Set(nodes[i].keywords.map(k => k.toLowerCase()));
    for (let j = i + 1; j < nodes.length; j++) {
      const shared = nodes[j].keywords.filter(k => setA.has(k.toLowerCase()));
      if (shared.length < minShared) continue;
      const key = `${nodes[i].id}__${nodes[j].id}`;
      pairMap[key] = {
        from: nodes[i].id, to: nodes[j].id,
        shared: shared.length,
        topKeywords: shared.slice(0, 4),
      };
    }
  }
  return Object.values(pairMap).sort((a, b) => b.shared - a.shared);
}

function initCirclePositions(ids: string[], W: number, H: number, radius: number) {
  const cx = W / 2, cy = H / 2;
  const pos: Record<string, { x: number; y: number }> = {};
  ids.forEach((id, i) => {
    const angle = (i / ids.length) * Math.PI * 2 - Math.PI / 2;
    pos[id] = { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
  });
  return pos;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function KnowledgeClustersPage() {
  const [domains, setDomains] = useState<DomainCluster[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedDomain, setSelectedDomain] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<AgentSummary | null>(null);
  const [view, setView] = useState<"diagram" | "graph" | "list" | "hierarchy" | "tree">("diagram");
  const [hierDept, setHierDept] = useState<string>("all");

  // Graph state — domains level
  const [domainPositions, setDomainPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [agentPositions, setAgentPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // ── Fetch ────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch("/api/knowledge/agents")
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setDomains(data); else setError(data.error || "Unknown error"); })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  // Totals
  const totalConcepts = useMemo(() => domains.reduce((s, d) => s + d.total_concepts, 0), [domains]);
  const totalAgents   = useMemo(() => domains.reduce((s, d) => s + d.agents.length, 0), [domains]);

  // Filter
  const filtered = useMemo(() => {
    if (!search.trim()) return domains;
    const q = search.toLowerCase();
    return domains.map(d => {
      const domainMatch = d.domain.toLowerCase().includes(q) || d.domain_code.toLowerCase().includes(q);
      const matchedAgents = d.agents.filter(a =>
        a.code.toLowerCase().includes(q) || a.layer.includes(q) ||
        a.top_keywords.some(kw => kw.toLowerCase().includes(q))
      );
      if (!domainMatch && matchedAgents.length === 0) return null;
      return { ...d, agents: domainMatch ? d.agents : matchedAgents };
    }).filter(Boolean) as DomainCluster[];
  }, [domains, search]);

  const activeDomain = useMemo(
    () => filtered.find(d => d.domain_code === selectedDomain) ?? null,
    [filtered, selectedDomain]
  );

  const layerGroups = useMemo(() => {
    if (!activeDomain) return {} as Record<string, AgentSummary[]>;
    return LAYER_ORDER.reduce((acc, l) => {
      const agents = activeDomain.agents.filter(a => a.layer === l);
      if (agents.length) acc[l] = agents;
      return acc;
    }, {} as Record<string, AgentSummary[]>);
  }, [activeDomain]);

  // ── Hierarchy levels — preset tree annotated with deployment + cross-dept ──
  const hierarchyLevels = useMemo(() => {
    const deployedCodes = new Set(domains.map(d => d.domain_code));
    const byLevel = getPresetsByLevel();
    const presetByCode = new Map(DOMAIN_PRESETS.map(p => [p.code, p]));

    const LEVEL_LABELS: Record<number, string> = {
      0: "L0 — ROOTS",
      1: "L1 — CORE",
      2: "L2 — OPERATIONAL",
      3: "L3 — ADVANCED",
      4: "L4 — FULL STACK",
    };

    const result: Array<{
      level: number;
      label: string;
      presets: Array<DomainPreset & {
        isDeployed: boolean;
        isLocked: boolean;
        deployedData: DomainCluster | null;
        crossDeptRequires: { code: string; name: string; dept: string; deptCode: string; color: string }[];
        feedsDepts: { name: string; deptCode: string }[];
        conceptConsumers: Record<string, string[]>; // concept → deptCodes that consume it
      }>;
    }> = [];

    byLevel.forEach((presets, level) => {
      result.push({
        level,
        label: LEVEL_LABELS[level] ?? `L${level}`,
        presets: presets.map(p => {
          const isDeployed = deployedCodes.has(p.code);
          const isLocked = !isDeployed && p.requires.length > 0 && !p.requires.every(r => deployedCodes.has(r));
          const deployedData = isDeployed ? (domains.find(d => d.domain_code === p.code) ?? null) : null;

          // Deps from other departments
          const crossDeptRequires = p.requires
            .map(code => presetByCode.get(code))
            .filter((dep): dep is DomainPreset => !!dep && dep.departmentCode !== p.departmentCode)
            .map(dep => ({ code: dep.code, name: dep.name, dept: dep.department, deptCode: dep.departmentCode, color: dep.color }));

          // Other depts that require this domain (cross-dept consumers)
          const feedsDepts = [
            ...new Map(
              DOMAIN_PRESETS
                .filter(other => other.departmentCode !== p.departmentCode && other.requires.includes(p.code))
                .map(other => [other.departmentCode, { name: other.department, deptCode: other.departmentCode }])
            ).values(),
          ];

          // Per-concept: which depts consume it (all same as feedsDepts since requires is domain-level)
          const conceptConsumers = Object.fromEntries(
            p.concepts.map(c => [c, feedsDepts.map(fd => fd.deptCode)])
          );

          return { ...p, isDeployed, isLocked, deployedData, crossDeptRequires, feedsDepts, conceptConsumers };
        }),
      });
    });
    return result.sort((a, b) => a.level - b.level);
  }, [domains]);

  // ── Tree layout — domain hierarchy SVG ───────────────────────────────────
  const treeLayout = useMemo(() => {
    const NW = 114, NH = 66, LEVEL_H = 138, PAD_X = 24, PAD_Y = 50;
    const WITHIN_GAP = 16, BETWEEN_GAP = 44;
    const DEPT_RANK: Record<string, number> = { BRD: 0, MKT: 1, SLS: 2, PRD: 3, CSX: 4, OPS: 5, HR: 6 };
    const deployedSet = new Set(domains.map(d => d.domain_code));

    // Sort presets per level by dept then priority
    const byLevel = new Map<number, DomainPreset[]>();
    DOMAIN_PRESETS.forEach(p => {
      if (!byLevel.has(p.level)) byLevel.set(p.level, []);
      byLevel.get(p.level)!.push(p);
    });
    byLevel.forEach(presets => presets.sort((a, b) =>
      (DEPT_RANK[a.departmentCode] ?? 9) - (DEPT_RANK[b.departmentCode] ?? 9) || a.priority - b.priority
    ));

    // Compute raw x per level (left-anchored with dept grouping)
    const rawPositions = new Map<string, { x: number; y: number }>();
    let maxRowWidth = 0;

    byLevel.forEach((presets, level) => {
      let x = 0;
      presets.forEach((p, i) => {
        if (i > 0) {
          x += NW + (presets[i - 1].departmentCode !== p.departmentCode ? BETWEEN_GAP : WITHIN_GAP);
        }
        rawPositions.set(p.code, { x, y: PAD_Y + level * LEVEL_H });
      });
      const rowW = x + NW;
      if (rowW > maxRowWidth) maxRowWidth = rowW;
    });

    // Centre each level row within maxRowWidth
    const positions = new Map<string, { x: number; y: number }>();
    byLevel.forEach((presets, level) => {
      const lastP = presets[presets.length - 1];
      const rowW = rawPositions.get(lastP.code)!.x + NW;
      const offset = PAD_X + (maxRowWidth - rowW) / 2;
      presets.forEach(p => {
        const raw = rawPositions.get(p.code)!;
        positions.set(p.code, { x: raw.x + offset, y: raw.y });
      });
    });

    const canvasW = maxRowWidth + PAD_X * 2;
    const maxLevel = Math.max(...Array.from(byLevel.keys()));
    const canvasH = PAD_Y + maxLevel * LEVEL_H + NH + PAD_Y;

    // Build edges with concept info
    const presetByCode = new Map(DOMAIN_PRESETS.map(p => [p.code, p]));
    const edges = DOMAIN_PRESETS.flatMap(p =>
      p.requires.map(reqCode => {
        const req = presetByCode.get(reqCode);
        const from = positions.get(reqCode);
        const to = positions.get(p.code);
        if (!req || !from || !to) return null;
        return {
          fromCode: reqCode,
          toCode: p.code,
          from, to,
          isCross: req.departmentCode !== p.departmentCode,
          concepts: req.concepts.slice(0, 2),
          keywords: req.keywords.slice(0, 2),
        };
      }).filter(Boolean)
    ) as Array<{ fromCode: string; toCode: string; from: { x: number; y: number }; to: { x: number; y: number }; isCross: boolean; concepts: string[]; keywords: string[] }>;

    return { positions, edges, canvasW, canvasH, NW, NH, deployedSet, LEVEL_H, PAD_Y };
  }, [domains]);

  // ── Graph edges — domains level ──────────────────────────────────────────
  const domainEdges = useMemo(() => {
    const nodes = filtered.map(d => ({
      id: d.domain_code,
      keywords: d.agents.flatMap(a => a.top_keywords),
    }));
    return computeEdges(nodes, 8);
  }, [filtered]);

  // ── Graph edges — agent level (within selected domain) ───────────────────
  const agentEdges = useMemo(() => {
    if (!activeDomain) return [];
    const nodes = activeDomain.agents.map(a => ({ id: a.code, keywords: a.top_keywords }));
    return computeEdges(nodes, 2);
  }, [activeDomain]);

  // ── Init node positions ──────────────────────────────────────────────────
  useEffect(() => {
    if (filtered.length === 0) return;
    setDomainPositions(initCirclePositions(filtered.map(d => d.domain_code), 1200, 760, 320));
  }, [filtered]);

  useEffect(() => {
    if (!activeDomain) return;
    setAgentPositions(initCirclePositions(activeDomain.agents.map(a => a.code), 1200, 720, 240));
  }, [activeDomain]);

  // ── Drag handlers ────────────────────────────────────────────────────────
  const handleMouseDown = useCallback((id: string, e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation();
    const positions = selectedDomain ? agentPositions : domainPositions;
    const pos = positions[id];
    if (!pos || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const sp = pt.matrixTransform(svgRef.current.getScreenCTM()!.inverse());
    setDragging(id);
    setDragOffset({ x: sp.x - pos.x, y: sp.y - pos.y });
  }, [selectedDomain, agentPositions, domainPositions]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const sp = pt.matrixTransform(svgRef.current.getScreenCTM()!.inverse());
    const next = { x: sp.x - dragOffset.x, y: sp.y - dragOffset.y };
    if (selectedDomain) setAgentPositions(prev => ({ ...prev, [dragging]: next }));
    else setDomainPositions(prev => ({ ...prev, [dragging]: next }));
  }, [dragging, dragOffset, selectedDomain]);

  const handleMouseUp = useCallback(() => setDragging(null), []);

  // ── Loading / error ──────────────────────────────────────────────────────
  if (loading) return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Knowledge", href: "/dashboard/knowledge" }, { label: "Clusters" }]} />
        <div className="flex-1 flex items-center justify-center gap-2">
          <IconLoader size={16} className="animate-spin text-foreground-dim" />
          <span className="text-body-sm text-foreground-dim">Loading agent clusters…</span>
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col">
        <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Knowledge" }, { label: "Clusters" }]} />
        <div className="flex-1 flex items-center justify-center">
          <span className="text-body-sm text-error font-mono">{error}</span>
        </div>
      </div>
    </div>
  );

  // Positions for current graph level
  const positions = selectedDomain ? agentPositions : domainPositions;
  const edges     = selectedDomain ? agentEdges    : domainEdges;
  const maxShared = edges.length > 0 ? edges[0].shared : 1;

  return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex overflow-hidden">

        {/* ── Left sidebar ─────────────────────────────────────────────── */}
        <aside className="w-[220px] shrink-0 border-r border-border bg-surface flex flex-col overflow-hidden hidden lg:flex">
          <div className="px-3 py-3 border-b border-border-subtle">
            <div className="grid grid-cols-3 gap-1">
              {[
                { label: "Domains",  value: domains.length },
                { label: "Agents",   value: totalAgents },
                { label: "Concepts", value: totalConcepts.toLocaleString() },
              ].map(s => (
                <div key={s.label} className="border border-border-subtle px-1.5 py-1">
                  <span className="text-data-sm text-foreground block">{s.value}</span>
                  <span className="text-[8px] font-mono text-foreground-dim uppercase leading-tight">{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto py-1">
            <button
              onClick={() => { setSelectedDomain(null); setSelectedAgent(null); }}
              className={cn(
                "w-full flex items-center gap-2 px-3 py-2 text-left transition-colors",
                !selectedDomain ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50"
              )}
            >
              <IconNetwork size={12} className="text-primary shrink-0" />
              <span className="text-body-sm flex-1">All Domains</span>
              <span className="text-[9px] font-mono text-foreground-dim">{domains.length}</span>
            </button>

            {domains.map(d => {
              const DIcon = DOMAIN_ICON[d.domain_code] || IconBot;
              return (
                <button
                  key={d.domain_code}
                  onClick={() => { setSelectedDomain(d.domain_code); setSelectedAgent(null); }}
                  className={cn(
                    "w-full flex items-center gap-2 px-3 py-2 text-left transition-colors",
                    selectedDomain === d.domain_code ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50"
                  )}
                >
                  <DIcon size={11} className="shrink-0 text-foreground-dim" />
                  <div className="flex-1 min-w-0">
                    <span className="text-body-sm block truncate">{d.domain}</span>
                    <span className="text-[8px] font-mono text-foreground-dim">{d.domain_code} · {d.agents.length} agents</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Hovered node info */}
          {hoveredNode && (
            <div className="px-3 py-2.5 border-t border-border bg-surface-raised shrink-0">
              <span className="text-label-sm font-mono text-foreground block mb-1">{hoveredNode}</span>
              {selectedDomain ? (() => {
                const a = activeDomain?.agents.find(x => x.code === hoveredNode);
                if (!a) return null;
                return (
                  <>
                    <span className="text-[8px] font-mono text-foreground-dim block" style={{ color: LAYER_COLOR[a.layer] }}>{a.layer}</span>
                    <span className="text-[8px] font-mono text-foreground-dim">{a.concept_count} concepts · {a.keyword_count} kws</span>
                  </>
                );
              })() : (() => {
                const dom = domains.find(d => d.domain_code === hoveredNode);
                if (!dom) return null;
                return (
                  <>
                    <span className="text-[8px] font-mono text-foreground-dim block">{dom.domain}</span>
                    <span className="text-[8px] font-mono text-foreground-dim">{dom.agents.length} agents · {dom.total_concepts} concepts</span>
                  </>
                );
              })()}
            </div>
          )}
        </aside>

        {/* ── Main ─────────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Toolbar */}
          <div className="px-4 lg:px-6 py-2.5 border-b border-border-subtle bg-surface shrink-0 flex items-center gap-3">
            {(selectedDomain || selectedAgent) && (
              <button
                onClick={() => { if (selectedAgent) setSelectedAgent(null); else { setSelectedDomain(null); setSelectedAgent(null); } }}
                className="flex items-center gap-1.5 text-foreground-dim hover:text-foreground transition-colors shrink-0"
              >
                <IconArrowLeft size={13} />
              </button>
            )}

            <div className="flex items-center gap-2 flex-1 max-w-md">
              <IconSearch size={13} className="text-foreground-dim shrink-0" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search domains, agents, keywords…"
                className="flex-1 h-8 bg-transparent text-body-sm text-foreground placeholder:text-foreground-dim focus:outline-none"
              />
              {search && (
                <button onClick={() => setSearch("")} className="text-foreground-dim hover:text-foreground">
                  <IconX size={12} />
                </button>
              )}
            </div>

            {/* Breadcrumb */}
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-foreground-dim flex-1">
              <span className={cn("cursor-pointer hover:text-foreground", !selectedDomain && "text-foreground")}
                onClick={() => { setSelectedDomain(null); setSelectedAgent(null); }}>
                Clusters
              </span>
              {selectedDomain && (
                <>
                  <IconChevronRight size={10} />
                  <span className={cn("cursor-pointer hover:text-foreground", !selectedAgent && "text-foreground")}
                    onClick={() => setSelectedAgent(null)}>
                    {selectedDomain}
                  </span>
                </>
              )}
              {selectedAgent && (
                <>
                  <IconChevronRight size={10} />
                  <span className="text-foreground">{selectedAgent.code}</span>
                </>
              )}
            </div>

            {/* View toggle */}
            {!selectedAgent && (
              <div className="flex items-center border border-border shrink-0">
                {(["diagram", "graph", "list", "hierarchy", "tree"] as const).map((v, i) => (
                  <button key={v} onClick={() => setView(v)}
                    className={cn(
                      "px-3 py-1.5 text-[10px] font-mono transition-colors capitalize",
                      i > 0 && "border-l border-border",
                      view === v ? "bg-foreground text-background" : "text-foreground-dim hover:text-foreground"
                    )}>
                    {v}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Content area ────────────────────────────────────────────── */}
          <div className="flex-1 overflow-hidden relative">

            {/* ════════════════════════════════════════════════════════════
                AGENT DETAIL
            ════════════════════════════════════════════════════════════ */}
            {selectedAgent && (
              <div className="h-full overflow-y-auto p-6 max-w-3xl">
                <div className="border border-border p-4 mb-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="px-2 py-0.5 text-[10px] font-mono border"
                      style={{ borderColor: `${LAYER_COLOR[selectedAgent.layer]}60`, color: LAYER_COLOR[selectedAgent.layer] }}>
                      {selectedAgent.layer}
                    </div>
                    <span className="text-foreground-dim text-[10px] font-mono">{selectedAgent.code}</span>
                  </div>
                  <h2 className="text-module-md text-foreground mb-3">{selectedAgent.code}</h2>
                  <div className="flex gap-6">
                    <div>
                      <span className="text-data-lg text-foreground">{selectedAgent.concept_count}</span>
                      <span className="text-[9px] font-mono text-foreground-dim block uppercase">Concepts</span>
                    </div>
                    <div>
                      <span className="text-data-lg text-foreground">{selectedAgent.keyword_count}</span>
                      <span className="text-[9px] font-mono text-foreground-dim block uppercase">Unique Keywords</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <IconHash size={12} className="text-primary" />
                    <span className="text-os-title-md text-foreground-muted uppercase tracking-widest">Top Keywords</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedAgent.top_keywords.map(kw => (
                      <span key={kw} className="px-2 py-0.5 text-body-sm border border-border text-foreground-muted font-mono">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ════════════════════════════════════════════════════════════
                DIAGRAM VIEW
            ════════════════════════════════════════════════════════════ */}
            {!selectedAgent && view === "diagram" && (
              <div className="h-full overflow-y-auto p-4 lg:p-6 space-y-4">
                {/* Domain-level: card grid */}
                {!selectedDomain && (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                    {filtered.map(d => {
                      const DIcon = DOMAIN_ICON[d.domain_code] || IconBot;
                      const color = DOMAIN_COLOR[d.domain_code] || "#8C90A0";
                      const byLayer = LAYER_ORDER.map(l => ({
                        layer: l, count: d.agents.filter(a => a.layer === l).length,
                      })).filter(x => x.count > 0);

                      return (
                        <button key={d.domain_code}
                          onClick={() => { setSelectedDomain(d.domain_code); setSelectedAgent(null); }}
                          className="border border-border bg-surface hover:bg-surface-raised transition-colors text-left p-4 group">
                          <div className="flex items-start gap-2 mb-3">
                            <div className="border p-1.5 shrink-0" style={{ borderColor: `${color}40`, backgroundColor: `${color}10` }}>
                              <DIcon size={14} style={{ color }} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-body-sm text-foreground block leading-tight">{d.domain}</span>
                              <span className="text-[9px] font-mono text-foreground-dim">{d.domain_code}</span>
                            </div>
                          </div>
                          <div className="flex gap-4 mb-3">
                            <div>
                              <span className="text-data-md text-foreground">{d.agents.length}</span>
                              <span className="text-[8px] font-mono text-foreground-dim block uppercase">agents</span>
                            </div>
                            <div>
                              <span className="text-data-md text-foreground">{d.total_concepts.toLocaleString()}</span>
                              <span className="text-[8px] font-mono text-foreground-dim block uppercase">concepts</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1 mb-3">
                            {byLayer.map(({ layer, count }) => (
                              <span key={layer} className="text-[8px] font-mono px-1.5 py-0.5 border"
                                style={{ borderColor: `${LAYER_COLOR[layer]}50`, color: LAYER_COLOR[layer] }}>
                                {layer.slice(0, 3)} ×{count}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center gap-1 text-primary text-[9px] font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                            <span>explore agents</span><IconChevronRight size={9} />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Domain drill-down: agents by layer */}
                {selectedDomain && activeDomain && (
                  <div className="space-y-6">
                    <div className="border border-border p-4 flex items-center gap-6">
                      <div>
                        <h2 className="text-module-md text-foreground">{activeDomain.domain}</h2>
                        <span className="text-label-md text-foreground-dim font-mono">{activeDomain.domain_code}</span>
                      </div>
                      <div className="flex gap-4 ml-auto">
                        {[{ label: "Agents", value: activeDomain.agents.length }, { label: "Concepts", value: activeDomain.total_concepts }].map(s => (
                          <div key={s.label} className="text-right">
                            <span className="text-data-lg text-foreground block">{s.value.toLocaleString()}</span>
                            <span className="text-[9px] font-mono text-foreground-dim uppercase">{s.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {LAYER_ORDER.filter(l => layerGroups[l]).map(layer => (
                      <div key={layer}>
                        <div className="flex items-center gap-2 mb-2 py-1 border-b border-border-subtle">
                          <div className="w-1.5 h-1.5" style={{ backgroundColor: LAYER_COLOR[layer] }} />
                          <span className="text-os-title-sm uppercase tracking-widest" style={{ color: LAYER_COLOR[layer] }}>{layer}</span>
                          <span className="text-[9px] font-mono text-foreground-dim ml-auto">{layerGroups[layer].length} agent{layerGroups[layer].length !== 1 ? "s" : ""}</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                          {layerGroups[layer].map(agent => (
                            <button key={agent.code} onClick={() => setSelectedAgent(agent)}
                              className="border border-border bg-surface hover:bg-surface-raised transition-colors text-left p-3 group">
                              <div className="flex items-start justify-between mb-2">
                                <span className="text-body-sm text-foreground font-mono">{agent.code}</span>
                                <div className="flex gap-3 text-right">
                                  <div>
                                    <span className="text-data-sm text-foreground block">{agent.concept_count}</span>
                                    <span className="text-[8px] font-mono text-foreground-dim uppercase">conc</span>
                                  </div>
                                  <div>
                                    <span className="text-data-sm text-foreground block">{agent.keyword_count}</span>
                                    <span className="text-[8px] font-mono text-foreground-dim uppercase">kws</span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {agent.top_keywords.slice(0, 6).map(kw => (
                                  <span key={kw} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">{kw}</span>
                                ))}
                              </div>
                              <div className="mt-2 flex items-center gap-1 text-primary text-[9px] font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                                <span>view keywords</span><IconChevronRight size={9} />
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ════════════════════════════════════════════════════════════
                GRAPH VIEW — interactive SVG
            ════════════════════════════════════════════════════════════ */}
            {!selectedAgent && view === "graph" && (
              <svg
                ref={svgRef}
                className="w-full h-full"
                viewBox="0 0 1200 760"
                preserveAspectRatio="xMidYMid meet"
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
              >
                <defs>
                  <marker id="arrow" viewBox="0 0 6 6" refX="5" refY="3"
                    markerWidth="4" markerHeight="4" orient="auto">
                    <path d="M0,0 L0,6 L6,3 z" fill="#2A2A2E" />
                  </marker>
                </defs>

                {/* Edges */}
                {edges.map(edge => {
                  const from = positions[edge.from];
                  const to   = positions[edge.to];
                  if (!from || !to) return null;
                  const strength = Math.min(1, edge.shared / maxShared);
                  const opacity  = 0.15 + strength * 0.45;
                  const stroke   = `rgba(42,42,46,${opacity + 0.2})`;
                  const isHovered = hoveredNode === edge.from || hoveredNode === edge.to;
                  return (
                    <g key={`${edge.from}-${edge.to}`}>
                      <line
                        x1={from.x} y1={from.y} x2={to.x} y2={to.y}
                        stroke={isHovered ? "#00C8FF" : stroke}
                        strokeWidth={isHovered ? 1.5 : Math.max(0.5, strength * 2)}
                        strokeOpacity={isHovered ? 0.8 : opacity}
                      />
                      {isHovered && (
                        <text
                          x={(from.x + to.x) / 2}
                          y={(from.y + to.y) / 2 - 4}
                          textAnchor="middle"
                          className="text-[8px] font-mono fill-primary"
                          fontSize={8}
                          fill="#00C8FF"
                          fillOpacity={0.8}
                        >
                          {edge.shared} shared
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Nodes */}
                {(selectedDomain ? activeDomain?.agents ?? [] : filtered).map(node => {
                  const code   = "code" in node ? (node as AgentSummary).code : (node as DomainCluster).domain_code;
                  const pos    = positions[code];
                  if (!pos) return null;

                  const isDomain  = !selectedDomain;
                  const d         = isDomain ? (node as DomainCluster) : null;
                  const a         = !isDomain ? (node as AgentSummary) : null;
                  const color     = isDomain ? (DOMAIN_COLOR[code] || "#8C90A0") : LAYER_COLOR[a!.layer] || "#8C90A0";
                  const size      = isDomain
                    ? Math.max(22, Math.min(38, 18 + d!.total_concepts / 60))
                    : Math.max(18, Math.min(30, 14 + a!.concept_count / 6));
                  const isHov     = hoveredNode === code;
                  const label     = isDomain ? code : code.split("-")[1] || code;
                  const subLabel  = isDomain ? `${d!.agents.length} agents` : a!.layer;
                  const DIcon     = isDomain ? (DOMAIN_ICON[code] || IconBot) : null;

                  return (
                    <g key={code}
                      style={{ cursor: dragging === code ? "grabbing" : "grab" }}
                      onMouseDown={e => handleMouseDown(code, e)}
                      onMouseEnter={() => setHoveredNode(code)}
                      onMouseLeave={() => setHoveredNode(null)}
                      onClick={() => {
                        if (dragging) return;
                        if (isDomain) { setSelectedDomain(code); setSelectedAgent(null); }
                        else {
                          const agent = activeDomain?.agents.find(x => x.code === code);
                          if (agent) setSelectedAgent(agent);
                        }
                      }}
                    >
                      {/* Outer ring on hover */}
                      {isHov && (
                        <rect
                          x={pos.x - size - 4} y={pos.y - size - 4}
                          width={(size + 4) * 2} height={(size + 4) * 2}
                          fill="none" stroke={color} strokeWidth={1}
                          strokeOpacity={0.4}
                        />
                      )}
                      {/* Node box */}
                      <rect
                        x={pos.x - size} y={pos.y - size}
                        width={size * 2} height={size * 2}
                        fill={`${color}18`}
                        stroke={color}
                        strokeWidth={isHov ? 1.5 : 1}
                        strokeOpacity={isHov ? 0.9 : 0.5}
                      />
                      {/* Code label */}
                      <text
                        x={pos.x} y={pos.y + (isDomain ? -2 : 4)}
                        textAnchor="middle" dominantBaseline="middle"
                        fontSize={isDomain ? 9 : 8}
                        fontFamily="IBM Plex Mono, monospace"
                        fill={color}
                        fillOpacity={0.9}
                        fontWeight={isHov ? "600" : "400"}
                      >
                        {label}
                      </text>
                      {isDomain && (
                        <text
                          x={pos.x} y={pos.y + 10}
                          textAnchor="middle" dominantBaseline="middle"
                          fontSize={7} fontFamily="IBM Plex Mono, monospace"
                          fill={color} fillOpacity={0.5}
                        >
                          {subLabel}
                        </text>
                      )}
                      {/* Tooltip on hover */}
                      {isHov && isDomain && (
                        <text
                          x={pos.x} y={pos.y - size - 10}
                          textAnchor="middle"
                          fontSize={7.5} fontFamily="IBM Plex Mono, monospace"
                          fill="#F0F0F2" fillOpacity={0.7}
                        >
                          {d!.domain}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Legend */}
                <g transform="translate(16, 700)">
                  {[
                    { label: "drag nodes to rearrange", color: "#A1A1AA" },
                    { label: "click to drill in", color: "#A1A1AA" },
                    { label: "edge weight = shared keywords", color: "#A1A1AA" },
                  ].map((item, i) => (
                    <text key={i} x={0} y={i * 13}
                      fontSize={8} fontFamily="IBM Plex Mono, monospace"
                      fill={item.color} fillOpacity={0.6}>
                      {item.label}
                    </text>
                  ))}
                </g>
              </svg>
            )}

            {/* ════════════════════════════════════════════════════════════
                LIST VIEW
            ════════════════════════════════════════════════════════════ */}
            {!selectedAgent && view === "list" && (
              <div className="h-full overflow-y-auto p-4 lg:p-6">
                {/* Domain-level list */}
                {!selectedDomain && (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        {["Code", "Domain", "Agents", "Concepts", "Layers"].map(h => (
                          <th key={h} className="text-left pb-2 text-os-title-sm text-foreground-dim uppercase tracking-widest font-mono pr-6">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(d => (
                        <tr key={d.domain_code}
                          onClick={() => { setSelectedDomain(d.domain_code); setSelectedAgent(null); }}
                          className="border-b border-border-subtle hover:bg-surface-raised transition-colors cursor-pointer">
                          <td className="py-2 pr-6 font-mono text-body-sm text-primary">{d.domain_code}</td>
                          <td className="py-2 pr-6 text-body-sm text-foreground">{d.domain}</td>
                          <td className="py-2 pr-6 font-mono text-data-sm text-foreground">{d.agents.length}</td>
                          <td className="py-2 pr-6 font-mono text-data-sm text-foreground">{d.total_concepts.toLocaleString()}</td>
                          <td className="py-2 pr-6">
                            <div className="flex gap-1 flex-wrap">
                              {LAYER_ORDER.filter(l => d.agents.some(a => a.layer === l)).map(l => (
                                <span key={l} className="text-[8px] font-mono px-1.5 py-0.5 border"
                                  style={{ borderColor: `${LAYER_COLOR[l]}50`, color: LAYER_COLOR[l] }}>
                                  {l.slice(0, 3)}
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {/* Agent-level list within domain */}
                {selectedDomain && activeDomain && (
                  <>
                    <div className="mb-4 flex items-center gap-3">
                      <h2 className="text-module-sm text-foreground">{activeDomain.domain}</h2>
                      <span className="text-label-md font-mono text-foreground-dim">{activeDomain.agents.length} agents</span>
                    </div>
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border">
                          {["Code", "Layer", "Concepts", "Keywords", "Top Keywords"].map(h => (
                            <th key={h} className="text-left pb-2 text-os-title-sm text-foreground-dim uppercase tracking-widest font-mono pr-6">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeDomain.agents.map(agent => (
                          <tr key={agent.code}
                            onClick={() => setSelectedAgent(agent)}
                            className="border-b border-border-subtle hover:bg-surface-raised transition-colors cursor-pointer">
                            <td className="py-2 pr-6 font-mono text-body-sm text-primary">{agent.code}</td>
                            <td className="py-2 pr-6">
                              <span className="text-[9px] font-mono px-1.5 py-0.5 border"
                                style={{ borderColor: `${LAYER_COLOR[agent.layer]}50`, color: LAYER_COLOR[agent.layer] }}>
                                {agent.layer}
                              </span>
                            </td>
                            <td className="py-2 pr-6 font-mono text-data-sm text-foreground">{agent.concept_count}</td>
                            <td className="py-2 pr-6 font-mono text-data-sm text-foreground">{agent.keyword_count}</td>
                            <td className="py-2 pr-6">
                              <div className="flex gap-1 flex-wrap">
                                {agent.top_keywords.slice(0, 5).map(kw => (
                                  <span key={kw} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </div>
            )}

            {/* ════════════════════════════════════════════════════════════
                HIERARCHY VIEW — dependency tree by level
            ════════════════════════════════════════════════════════════ */}
            {!selectedAgent && view === "hierarchy" && (() => {
              const allDepts = Array.from(
                new Map<string, { code: string; name: string }>(
                  DOMAIN_PRESETS.map(p => [p.departmentCode, { code: p.departmentCode, name: p.department }])
                ).values()
              );
              return (
              <div className="flex flex-col h-full overflow-hidden">
                {/* Department filter strip */}
                <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border bg-surface shrink-0 overflow-x-auto">
                  <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider shrink-0 mr-1">Dept:</span>
                  <button
                    type="button"
                    onClick={() => setHierDept("all")}
                    className={cn(
                      "h-6 px-2.5 text-[9px] font-mono border transition-colors shrink-0",
                      hierDept === "all"
                        ? "border-primary text-primary bg-primary/5"
                        : "border-border text-foreground-dim hover:border-foreground-dim",
                    )}
                  >
                    All
                  </button>
                  {allDepts.map(d => (
                    <button
                      key={d.code}
                      type="button"
                      onClick={() => setHierDept(hierDept === d.code ? "all" : d.code)}
                      className={cn(
                        "h-6 px-2.5 text-[9px] font-mono border transition-colors shrink-0",
                        hierDept === d.code
                          ? "border-primary text-primary bg-primary/5"
                          : "border-border text-foreground-dim hover:border-foreground-dim",
                      )}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>

                {/* Level columns */}
                <div className="flex flex-row flex-1 overflow-x-auto overflow-y-hidden">
                {hierarchyLevels.map(({ level, label, presets }) => {
                  const visible = hierDept === "all" ? presets : presets.filter(p => p.departmentCode === hierDept);
                  return (
                  <div key={level} className="flex flex-col w-[200px] shrink-0 border-r border-border">
                    {/* Column header */}
                    <div className="px-3 py-2 border-b border-border bg-surface-raised shrink-0">
                      <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">{label}</span>
                      {visible.length > 0
                        ? <span className="text-[9px] font-mono text-foreground-dim block mt-0.5">{visible.filter(p => p.isDeployed).length}/{visible.length} deployed</span>
                        : <span className="text-[9px] font-mono text-foreground-dim/40 block mt-0.5">— not at this level</span>
                      }
                    </div>

                    {/* Domain cards */}
                    <div className="flex-1 overflow-y-auto">
                      {visible.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full gap-1.5 py-8 opacity-30">
                          <div className="w-6 h-px bg-border-subtle" />
                          <span className="text-[8px] font-mono text-foreground-dim text-center px-3">no {hierDept} domains at {label.split(" ")[0]}</span>
                        </div>
                      ) : visible.map(preset => {
                        const isActive = selectedDomain === preset.code;
                        return (
                          <div
                            key={preset.code}
                            onClick={() => {
                              if (preset.isDeployed) {
                                setSelectedDomain(preset.code);
                                setView("diagram");
                              }
                            }}
                            className={cn(
                              "p-3 border-b border-border-subtle transition-colors",
                              preset.isDeployed && !preset.isLocked && "cursor-pointer hover:bg-surface-raised",
                              preset.isLocked && "opacity-50 cursor-not-allowed",
                              !preset.isDeployed && !preset.isLocked && "opacity-60",
                              isActive && "bg-surface-raised",
                            )}
                            style={preset.isDeployed ? { borderLeft: `2px solid ${preset.color}` } : { borderLeft: "2px solid transparent" }}
                          >
                            {/* Name row */}
                            <div className="flex items-center gap-1.5 mb-1">
                              <div
                                className="w-1.5 h-1.5 shrink-0"
                                style={{ backgroundColor: preset.color }}
                              />
                              <span className="text-body-sm text-foreground leading-tight truncate flex-1">{preset.name}</span>
                              {preset.isLocked && (
                                <IconLock size={9} className="text-foreground-dim shrink-0" />
                              )}
                            </div>

                            {/* Code + department */}
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-label-sm font-mono text-primary">{preset.code}</span>
                              <span className="text-label-sm font-mono text-foreground-dim truncate ml-1">{preset.department}</span>
                            </div>

                            {/* Concept tags — cross-dept outputs highlighted */}
                            {preset.concepts.length > 0 && (
                              <div className="flex flex-wrap gap-1 mb-2">
                                {preset.concepts.map(concept => {
                                  const consumers = preset.conceptConsumers[concept] ?? [];
                                  const isCross = consumers.length > 0;
                                  return (
                                    <span
                                      key={concept}
                                      title={isCross ? `consumed by: ${consumers.join(", ")}` : undefined}
                                      className={cn(
                                        "text-[8px] font-mono px-1 py-0.5 border leading-none",
                                        isCross
                                          ? "border-primary/40 text-primary"
                                          : "border-border-subtle text-foreground-dim",
                                      )}
                                    >
                                      {concept}{isCross && " →"}
                                    </span>
                                  );
                                })}
                              </div>
                            )}

                            {/* Deployed stats */}
                            {preset.isDeployed && preset.deployedData && (
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-[9px] font-mono text-success">{preset.deployedData.total_concepts.toLocaleString()} concepts</span>
                                <span className="text-[9px] font-mono text-foreground-dim">{preset.deployedData.agents.length} agents</span>
                              </div>
                            )}

                            {/* Cross-dept requires — external blockers */}
                            {preset.crossDeptRequires.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 mt-1.5 pt-1.5 border-t border-border-subtle">
                                <span className="text-[8px] font-mono text-warning/70">←</span>
                                {preset.crossDeptRequires.map(dep => (
                                  <span key={dep.code} className="text-[8px] font-mono text-warning/80 border border-warning/20 px-1 py-px">
                                    {dep.code} · {dep.dept}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Cross-dept feeds — other depts that depend on this */}
                            {preset.feedsDepts.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className="text-[8px] font-mono text-primary/60">→</span>
                                {preset.feedsDepts.map(fd => (
                                  <span key={fd.deptCode} className="text-[8px] font-mono text-primary/70 border border-primary/20 px-1 py-px">
                                    {fd.name}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Same-dept requires */}
                            {preset.requires.filter(r => {
                              const dep = DOMAIN_PRESETS.find(dp => dp.code === r);
                              return dep && dep.departmentCode === preset.departmentCode;
                            }).length > 0 && (
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className="text-[8px] font-mono text-foreground-dim">needs:</span>
                                {preset.requires
                                  .filter(r => {
                                    const dep = DOMAIN_PRESETS.find(dp => dp.code === r);
                                    return dep && dep.departmentCode === preset.departmentCode;
                                  })
                                  .map(req => (
                                    <span key={req} className="text-[8px] font-mono text-foreground-dim">{req}</span>
                                  ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  );
                })}

                </div>
              </div>
              );
            })()}

            {/* ════════════════════════════════════════════════════════════
                TREE VIEW — concept + keyword hierarchy SVG
            ════════════════════════════════════════════════════════════ */}
            {!selectedAgent && view === "tree" && (() => {
              const { positions, edges, canvasW, canvasH, NW, NH, deployedSet, LEVEL_H, PAD_Y } = treeLayout;
              const DEPT_COLOR: Record<string, string> = {
                BRD: "#9E87B5", MKT: "#7B9EB8", SLS: "#5FA89A",
                PRD: "#B87B9E", CSX: "#7BA680", OPS: "#8C90A0", HR: "#B87B7B",
              };
              const LEVEL_LABELS: Record<number, string> = {
                0: "L0 · ROOTS", 1: "L1 · CORE", 2: "L2 · OPERATIONAL",
                3: "L3 · ADVANCED", 4: "L4 · FULL STACK",
              };
              return (
              <div className="h-full overflow-auto bg-background">
                {/* Legend */}
                <div className="flex items-center gap-4 px-5 py-2 border-b border-border bg-surface shrink-0 flex-wrap">
                  {Object.entries(DEPT_COLOR).map(([code, color]) => {
                    const dept = DOMAIN_PRESETS.find(p => p.departmentCode === code)?.department ?? code;
                    return (
                      <div key={code} className="flex items-center gap-1.5">
                        <div className="w-2 h-2" style={{ backgroundColor: color }} />
                        <span className="text-[9px] font-mono text-foreground-dim">{dept}</span>
                      </div>
                    );
                  })}
                  <div className="flex items-center gap-1.5 ml-4">
                    <div className="w-6 border-t border-dashed border-warning/60" />
                    <span className="text-[9px] font-mono text-foreground-dim">cross-dept</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-6 border-t border-border" />
                    <span className="text-[9px] font-mono text-foreground-dim">same-dept</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 border border-success/50 bg-success/10" />
                    <span className="text-[9px] font-mono text-foreground-dim">deployed</span>
                  </div>
                </div>

                <div className="overflow-auto">
                  <svg
                    width={canvasW}
                    height={canvasH}
                    style={{ display: "block", minWidth: canvasW }}
                  >
                    {/* Level row labels */}
                    {[0, 1, 2, 3, 4].map(level => (
                      <text
                        key={level}
                        x={12}
                        y={PAD_Y + level * LEVEL_H + NH / 2 + 4}
                        fontSize={7}
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#71717A"
                        opacity={0.6}
                      >
                        {LEVEL_LABELS[level]}
                      </text>
                    ))}

                    {/* Level separator lines */}
                    {[0, 1, 2, 3, 4].map(level => (
                      <line
                        key={level}
                        x1={0} y1={PAD_Y + level * LEVEL_H - 14}
                        x2={canvasW} y2={PAD_Y + level * LEVEL_H - 14}
                        stroke="#2A2A2E" strokeWidth={1}
                        opacity={0.4}
                      />
                    ))}

                    {/* Edges */}
                    {edges.map((edge, i) => {
                      const x1 = edge.from.x + NW / 2;
                      const y1 = edge.from.y + NH;
                      const x2 = edge.to.x + NW / 2;
                      const y2 = edge.to.y;
                      const cy1 = y1 + (y2 - y1) * 0.45;
                      const cy2 = y1 + (y2 - y1) * 0.55;
                      const mx = (x1 + x2) / 2;
                      const my = (y1 + y2) / 2;
                      const conceptLabel = edge.concepts
                        .map(c => c.split("-").map((w: string) => w[0]).join(""))
                        .join("·");
                      const kwLabel = edge.keywords.slice(0, 1).join("");
                      return (
                        <g key={i}>
                          <path
                            d={`M${x1},${y1} C${x1},${cy1} ${x2},${cy2} ${x2},${y2}`}
                            fill="none"
                            stroke={edge.isCross ? "#F59E0B" : "#3A3A3E"}
                            strokeWidth={edge.isCross ? 1.5 : 1}
                            strokeDasharray={edge.isCross ? "5 3" : undefined}
                            opacity={edge.isCross ? 0.75 : 0.5}
                          />
                          {/* Concept abbreviation on edge */}
                          <rect
                            x={mx - conceptLabel.length * 2.8}
                            y={my - 6}
                            width={conceptLabel.length * 5.6 + 4}
                            height={11}
                            fill="#0D0D0F"
                            rx={0}
                          />
                          <text
                            x={mx} y={my + 3}
                            textAnchor="middle"
                            fontSize={6.5}
                            fontFamily="IBM Plex Mono, monospace"
                            fill={edge.isCross ? "#F59E0B" : "#71717A"}
                            opacity={0.9}
                          >
                            {conceptLabel}
                          </text>
                          {/* Keyword hint below concept label */}
                          {kwLabel && (
                            <text
                              x={mx} y={my + 13}
                              textAnchor="middle"
                              fontSize={5.5}
                              fontFamily="IBM Plex Mono, monospace"
                              fill="#52525A"
                              opacity={0.7}
                            >
                              {kwLabel.slice(0, 12)}
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Nodes */}
                    {DOMAIN_PRESETS.map(p => {
                      const pos = positions.get(p.code);
                      if (!pos) return null;
                      const isDeployed = deployedSet.has(p.code);
                      const deptColor = DEPT_COLOR[p.departmentCode] ?? "#8C90A0";
                      const topKw = p.keywords.slice(0, 3).join(" · ").slice(0, 28);
                      const topConcepts = p.concepts.slice(0, 3).map(c =>
                        c.split("-").map((w: string) => w[0]).join("")
                      ).join(" ");
                      return (
                        <g
                          key={p.code}
                          transform={`translate(${pos.x},${pos.y})`}
                          style={{ cursor: isDeployed ? "pointer" : "default" }}
                          onClick={() => { if (isDeployed) { setSelectedDomain(p.code); setView("diagram"); } }}
                        >
                          {/* Node background */}
                          <rect
                            width={NW} height={NH}
                            fill={isDeployed ? "#1C1C1F" : "#141416"}
                            stroke={isDeployed ? deptColor : "#2A2A2E"}
                            strokeWidth={isDeployed ? 1.5 : 1}
                          />
                          {/* Left dept accent */}
                          <rect
                            width={2} height={NH}
                            fill={deptColor}
                            opacity={isDeployed ? 1 : 0.35}
                          />
                          {/* Code */}
                          <text
                            x={10} y={18}
                            fontSize={12} fontFamily="IBM Plex Mono, monospace"
                            fontWeight={600}
                            fill={deptColor}
                            opacity={isDeployed ? 1 : 0.6}
                          >
                            {p.code}
                          </text>
                          {/* Name */}
                          <text
                            x={10} y={30}
                            fontSize={7} fontFamily="IBM Plex Sans, sans-serif"
                            fill="#A1A1AA"
                          >
                            {p.name.length > 17 ? p.name.slice(0, 15) + "…" : p.name}
                          </text>
                          {/* Concepts */}
                          <text
                            x={10} y={41}
                            fontSize={6} fontFamily="IBM Plex Mono, monospace"
                            fill={deptColor}
                            opacity={0.55}
                          >
                            {topConcepts}
                          </text>
                          {/* Keywords */}
                          <text
                            x={10} y={52}
                            fontSize={5.5} fontFamily="IBM Plex Mono, monospace"
                            fill="#52525A"
                          >
                            {topKw}
                          </text>
                          {/* Deployed dot */}
                          {isDeployed && (
                            <circle cx={NW - 8} cy={8} r={3} fill="#22C55E" />
                          )}
                          {/* Level badge */}
                          <text
                            x={NW - 7} y={NH - 5}
                            fontSize={6} fontFamily="IBM Plex Mono, monospace"
                            fill="#52525A" textAnchor="end"
                          >
                            L{p.level}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
              );
            })()}

          </div>
        </div>
      </div>
    </div>
  );
}
