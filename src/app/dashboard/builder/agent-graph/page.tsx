"use client";

import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import REVIEW_DATA from "@/lib/builder/keyword-graph-review.json";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { cn } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────────

interface Agent {
  id: string; name: string; code: string; layer: string;
  domain_name: string; domain_slug: string;
  keywords: string[]; routing_keywords: string[];
}

// ── Constants ──────────────────────────────────────────────────────────────────

const LAYERS = ["foundation", "strategy", "execution", "monitoring", "growth"] as const;
type LayerKey = typeof LAYERS[number];

const LAYER_COLOR: Record<string, string> = {
  foundation: "#00C8FF", strategy: "#8B5CF6",
  execution:  "#22C55E", monitoring: "#F59E0B", growth: "#EC4899",
};

const DOMAIN_ORDER = ["BI","VS","SM","MKT","CR","SLS","PRD","OPS","PPL"];

const DC: Record<string, string> = {
  BI:"#00C8FF", SM:"#22C55E", MKT:"#F59E0B", SLS:"#EF4444",
  PPL:"#14B8A6", CR:"#06B6D4", VS:"#A78BFA",
  OPS:"#4ADE80", PRD:"#FBBF24",
};

// Priority border colours
const P_BORDER: Record<number, string> = {
  1: "#00C8FF", 2: "#8B5CF6", 3: "#52525B",
};

// Layout
const LAYER_LABEL_W = 80;
const AGENT_W_PANEL  = 185;
const CONCEPT_X0     = LAYER_LABEL_W + AGENT_W_PANEL + 10;
const DOM_COL_W      = 110;
const DOM_HDR_H      = 36;
const CONCEPT_W      = 94;
const CONCEPT_H      = 22;
const CONCEPT_STEP   = 27;
const CELL_PAD_X     = 6;
const BAND_PAD_T     = 10;
const BAND_PAD_B     = 14;
const MAX_VIS        = 10;
const AGENT_W        = 168;
const AGENT_H        = 34;
const AGENT_GAP      = 5;
const AGENT_PAD      = 8;
const CANVAS_W       = CONCEPT_X0 + DOMAIN_ORDER.length * DOM_COL_W + 24;

// ── Static data ────────────────────────────────────────────────────────────────

// Priorities
const PRIO = new Map<string, number>();
(function () {
  const ids = new Set(REVIEW_DATA.map(c => c.concept_id));
  function dfs(id: string, d: number) {
    if (PRIO.has(id)) return;
    PRIO.set(id, d);
    REVIEW_DATA.forEach(c => { if (c.parent === id && ids.has(c.concept_id)) dfs(c.concept_id, d + 1); });
  }
  REVIEW_DATA.forEach(c => { if (!c.parent || !ids.has(c.parent)) dfs(c.concept_id, 1); });
})();

// kw → concept
const KW2C = new Map<string, string>();
REVIEW_DATA.forEach(c => c.keywords.forEach(k => KW2C.set(k.kw, c.concept_id)));

// suggests edges (cross-concept)
const SUGG: { from: string; to: string }[] = (() => {
  const seen = new Set<string>(), out: { from: string; to: string }[] = [];
  REVIEW_DATA.forEach(c => c.keywords.forEach(k => (k.suggests ?? []).forEach(s => {
    const t = KW2C.get(s);
    if (t && t !== c.concept_id) {
      const key = [c.concept_id, t].sort().join(":");
      if (!seen.has(key)) { seen.add(key); out.push({ from: c.concept_id, to: t }); }
    }
  })));
  return out;
})();

// concept → parent
const C_PARENT = new Map<string, string | null>(REVIEW_DATA.map(c => [c.concept_id, c.parent]));

// ── Layout helpers ─────────────────────────────────────────────────────────────

function agentConcepts(a: Agent): Set<string> {
  const s = new Set<string>();
  [...a.keywords, ...a.routing_keywords].forEach(kw => { const c = KW2C.get(kw); if (c) s.add(c); });
  return s;
}

// Concept positions in the stratified grid
interface CPos { x: number; y: number; visible: boolean; overflow: number }

function computeLayout(agents: Agent[]) {
  // 1. Compute how many agents sit in each layer → drives band min-height
  const agentsByLayer = new Map<string, Agent[]>();
  LAYERS.forEach(l => agentsByLayer.set(l, []));
  agents.forEach(a => {
    const l = LAYERS.includes(a.layer as LayerKey) ? a.layer : "foundation";
    agentsByLayer.get(l)!.push(a);
  });

  // 2. Band heights
  const bandH: Record<string, number> = {};
  LAYERS.forEach(layer => {
    let maxCell = 0;
    DOMAIN_ORDER.forEach(d => {
      const n = REVIEW_DATA.filter(c =>
        (c.layers[0] ?? "foundation") === layer && (c.domains[0] ?? "BI") === d
      ).length;
      if (n > maxCell) maxCell = n;
    });
    const conceptH = BAND_PAD_T + Math.min(maxCell, MAX_VIS) * CONCEPT_STEP +
                     (maxCell > MAX_VIS ? 14 : 0) + BAND_PAD_B;
    const agentH   = AGENT_PAD * 2 + agentsByLayer.get(layer)!.length * (AGENT_H + AGENT_GAP);
    bandH[layer] = Math.max(conceptH, agentH, 56);
  });

  // 3. Band Y positions
  let y = DOM_HDR_H;
  const bandY: Record<string, number> = {};
  LAYERS.forEach(l => { bandY[l] = y; y += bandH[l]; });
  const totalH = y + 20;

  // 4. Concept positions
  const cpos = new Map<string, CPos>();
  LAYERS.forEach(layer => {
    DOMAIN_ORDER.forEach((domain, di) => {
      const concepts = REVIEW_DATA
        .filter(c => (c.layers[0] ?? "foundation") === layer && (c.domains[0] ?? "BI") === domain)
        .sort((a, b) => (PRIO.get(a.concept_id) ?? 9) - (PRIO.get(b.concept_id) ?? 9));

      const overflow = Math.max(0, concepts.length - MAX_VIS);
      const cx = CONCEPT_X0 + di * DOM_COL_W + CELL_PAD_X;
      const cy = bandY[layer] + BAND_PAD_T;

      concepts.forEach((c, i) => {
        cpos.set(c.concept_id, {
          x: cx,
          y: cy + i * CONCEPT_STEP,
          visible: i < MAX_VIS,
          overflow,
        });
      });
    });
  });

  // 5. Agent positions (within their layer band)
  const apos = new Map<string, { x: number; y: number }>();
  LAYERS.forEach(layer => {
    const ags = agentsByLayer.get(layer) ?? [];
    ags.forEach((a, i) => {
      apos.set(a.id, {
        x: LAYER_LABEL_W + 8,
        y: bandY[layer] + AGENT_PAD + i * (AGENT_H + AGENT_GAP),
      });
    });
  });

  return { bandH, bandY, totalH, cpos, apos };
}

// ── Bezier helpers ─────────────────────────────────────────────────────────────

function vBez(x1: number, y1: number, x2: number, y2: number) {
  const my = (y1 + y2) / 2;
  return `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`;
}

function hBez(x1: number, y1: number, x2: number, y2: number) {
  const mx = (x1 + x2) / 2;
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
}

// ── Render prompt content with [Label:kw-id] chips ────────────────────────────

function renderContent(text: string) {
  if (!text) return <span className="text-foreground-dim italic text-[8px]">No content</span>;
  const parts = text.split(/(\[[^\]]+:[^\]]+\])/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = part.match(/^\[([^\]]+):([^\]]+)\]$/);
        if (m) {
          const [, label, kwId] = m;
          const concept = REVIEW_DATA.find(c => c.keywords.some(k => k.kw === kwId));
          const domain  = concept?.domains[0] ?? "BI";
          const color   = DC[domain] ?? "#52525B";
          return (
            <span
              key={i}
              style={{ color, borderColor: `${color}40`, backgroundColor: `${color}12` }}
              className="inline-flex items-center px-1 mx-0.5 border rounded-none text-[8px] font-mono leading-none py-px"
            >
              {label}
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

// ── Detail Panel ───────────────────────────────────────────────────────────────

function DetailPanel({
  selConcept, selAgent, agents, agConcepts, cAgents, onClose,
}: {
  selConcept: string | null;
  selAgent:   string | null;
  agents:     Agent[];
  agConcepts: Map<string, Set<string>>;
  cAgents:    Map<string, Set<string>>;
  onClose:    () => void;
}) {
  const concept = selConcept ? REVIEW_DATA.find(c => c.concept_id === selConcept) ?? null : null;
  const agent   = selAgent   ? agents.find(a => a.id === selAgent) ?? null : null;

  if (!concept && !agent) return null;

  const layer    = concept ? (concept.layers[0] ?? "foundation") : (agent?.layer ?? "foundation");
  const lc       = LAYER_COLOR[layer] ?? "#52525B";
  const prio     = concept ? (PRIO.get(concept.concept_id) ?? 1) : null;
  const children = concept ? REVIEW_DATA.filter(c => c.parent === concept.concept_id) : [];
  const parent   = concept?.parent ? REVIEW_DATA.find(c => c.concept_id === concept.parent) : null;

  // For agent: keywords grouped by concept
  const agentKwsByConcept = agent
    ? (() => {
        const map = new Map<string, string[]>();
        [...agent.keywords, ...agent.routing_keywords].forEach(kw => {
          const cid = KW2C.get(kw);
          if (!cid) return;
          if (!map.has(cid)) map.set(cid, []);
          map.get(cid)!.push(kw);
        });
        return map;
      })()
    : null;

  return (
    <div className="w-[360px] shrink-0 border-l border-border bg-surface flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-start justify-between px-4 pt-4 pb-3 border-b border-border shrink-0">
        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 shrink-0" style={{ background: lc }} />
            <span className="text-[7px] font-mono text-foreground-dim tracking-widest uppercase">
              {agent ? "Agent" : `Concept · P${prio}`}
            </span>
            {concept && (
              <span className="text-[7px] font-mono px-1 border"
                style={{ color: lc, borderColor: `${lc}40` }}>
                {layer}
              </span>
            )}
            {agent && (
              <span className="text-[7px] font-mono px-1 border"
                style={{ color: lc, borderColor: `${lc}40` }}>
                {agent.layer}
              </span>
            )}
          </div>
          <h2 className="text-[13px] font-mono text-foreground font-semibold leading-snug truncate">
            {concept ? (concept.label || concept.concept_id) : agent?.name}
          </h2>
          <div className="text-[9px] font-mono text-foreground-dim mt-0.5 truncate">
            {concept?.concept_id ?? agent?.code}
          </div>
        </div>
        <button
          onClick={onClose}
          className="text-foreground-dim hover:text-foreground text-[11px] font-mono mt-0.5 shrink-0"
        >
          ✕
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto">

        {/* ── Concept detail ── */}
        {concept && (
          <>
            {/* Meta */}
            <div className="px-4 py-3 border-b border-border space-y-1">
              {concept.description && (
                <p className="text-[9px] font-mono text-foreground-muted leading-relaxed">
                  {concept.description}
                </p>
              )}
              <div className="flex items-center gap-3 pt-1 flex-wrap">
                {concept.domains.map(d => (
                  <span key={d} className="text-[7px] font-mono px-1.5 py-px border"
                    style={{ color: DC[d] ?? "#52525B", borderColor: `${DC[d] ?? "#52525B"}40` }}>
                    {d}
                  </span>
                ))}
                {concept.layers.map(l => (
                  <span key={l} className="text-[7px] font-mono text-foreground-dim">{l}</span>
                ))}
                <span className="text-[7px] font-mono text-foreground-dim ml-auto">
                  {concept.keywords.length} prompts
                </span>
              </div>
              <div className="flex items-center gap-4 text-[8px] font-mono text-foreground-dim pt-0.5">
                {parent && <span>↑ <span className="text-foreground-muted">{parent.concept_id}</span></span>}
                {children.length > 0 && <span>↓ {children.length} children</span>}
                <span>{cAgents.get(concept.concept_id)?.size ?? 0} agents</span>
              </div>
            </div>

            {/* Keywords */}
            <div className="px-4 py-3">
              <div className="text-[7px] font-mono text-foreground-dim tracking-widest mb-3">
                PROMPTS ({concept.keywords.length})
              </div>
              <div className="space-y-4">
                {concept.keywords.map((kw, i) => {
                  const kwLc = LAYER_COLOR[kw.layers?.[0] ?? layer] ?? lc;
                  return (
                    <div key={kw.kw} className="border-l-2 pl-3" style={{ borderColor: `${kwLc}60` }}>
                      {/* kw header */}
                      <div className="flex items-start gap-2 mb-1">
                        <span className="text-[9px] font-mono text-foreground font-medium flex-1 leading-snug">
                          {kw.label || kw.kw}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {/* weight bars */}
                          {Array.from({ length: 5 }).map((_, j) => (
                            <div key={j} className="w-1.5 h-1"
                              style={{ background: j < (kw.weight ?? 3) ? kwLc : "#2A2A2E" }} />
                          ))}
                        </div>
                      </div>
                      <div className="text-[8px] font-mono text-foreground-dim mb-1.5">
                        {kw.kw}
                        {kw.layers?.length > 0 && (
                          <span className="ml-2 opacity-60">{kw.layers.join(" · ")}</span>
                        )}
                        {kw.injection_point && (
                          <span className="ml-2 opacity-60">→ {kw.injection_point}</span>
                        )}
                      </div>
                      {/* prompt content */}
                      {kw.content ? (
                        <div className="bg-background border border-border-subtle px-2 py-2 text-[8px] font-mono text-foreground-muted leading-relaxed">
                          {renderContent(kw.content)}
                        </div>
                      ) : (
                        <div className="text-[8px] font-mono text-foreground-dim/40 italic">
                          No prompt content
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* ── Agent detail ── */}
        {agent && agentKwsByConcept && (
          <>
            {/* Meta */}
            <div className="px-4 py-3 border-b border-border space-y-1">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-[8px] font-mono text-foreground-dim">{agent.domain_name}</span>
                <span className="text-[7px] font-mono px-1.5 py-px border"
                  style={{ color: lc, borderColor: `${lc}40` }}>
                  {agent.layer}
                </span>
              </div>
              <div className="text-[8px] font-mono text-foreground-dim pt-0.5">
                {agConcepts.get(agent.id)?.size ?? 0} concepts ·{" "}
                {agent.keywords.length} keywords ·{" "}
                {agent.routing_keywords.length} routing
              </div>
            </div>

            {/* Keywords grouped by concept */}
            <div className="px-4 py-3">
              <div className="text-[7px] font-mono text-foreground-dim tracking-widest mb-3">
                CONNECTED CONCEPTS & PROMPTS
              </div>
              <div className="space-y-4">
                {Array.from(agentKwsByConcept.entries()).map(([cid, kwIds]) => {
                  const c = REVIEW_DATA.find(x => x.concept_id === cid);
                  if (!c) return null;
                  const cLc = LAYER_COLOR[c.layers[0] ?? "foundation"] ?? "#52525B";
                  return (
                    <div key={cid}>
                      {/* concept sub-header */}
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-1.5 h-1.5" style={{ background: cLc }} />
                        <span className="text-[9px] font-mono text-foreground font-medium">
                          {c.label || cid}
                        </span>
                        <span className="text-[7px] font-mono text-foreground-dim/60">{cid}</span>
                      </div>
                      <div className="space-y-3 ml-3.5">
                        {kwIds.map(kwId => {
                          const kwMeta = c.keywords.find(k => k.kw === kwId);
                          if (!kwMeta) return null;
                          const kwLc = LAYER_COLOR[kwMeta.layers?.[0] ?? "foundation"] ?? "#52525B";
                          return (
                            <div key={kwId} className="border-l-2 pl-3" style={{ borderColor: `${kwLc}60` }}>
                              <div className="text-[8.5px] font-mono text-foreground mb-1">
                                {kwMeta.label || kwMeta.kw}
                              </div>
                              <div className="text-[7.5px] font-mono text-foreground-dim mb-1">
                                {kwMeta.kw}
                                {kwMeta.injection_point && <span className="ml-2 opacity-60">→ {kwMeta.injection_point}</span>}
                              </div>
                              {kwMeta.content ? (
                                <div className="bg-background border border-border-subtle px-2 py-2 text-[8px] font-mono text-foreground-muted leading-relaxed">
                                  {renderContent(kwMeta.content)}
                                </div>
                              ) : (
                                <div className="text-[7.5px] font-mono text-foreground-dim/40 italic">No content</div>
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
          </>
        )}
      </div>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────

export default function AgentGraphPage() {
  const [agents, setAgents]       = useState<Agent[]>([]);
  const [loading, setLoading]     = useState(true);
  const [selAgent, setSelAgent]   = useState<string | null>(null);
  const [selConcept, setSelConcept] = useState<string | null>(null);
  const [showHier, setShowHier]   = useState(true);
  const [showSugg, setShowSugg]   = useState(false);
  const [showAgEdge, setShowAgEdge] = useState(true);
  const [maxPrio, setMaxPrio]     = useState(3);  // show P1…maxPrio
  const [pan, setPan]             = useState({ x: 0, y: 0 });
  const [zoom, setZoom]           = useState(0.85);
  const [dragging, setDragging]   = useState(false);
  const dragRef = useRef<{ mx: number; my: number; px: number; py: number } | null>(null);
  const svgRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/agents")
      .then(r => r.ok ? r.json() : [])
      .then((d: Agent[]) => setAgents(Array.isArray(d) ? d : []))
      .catch(() => setAgents([]))
      .finally(() => setLoading(false));
  }, []);

  const layout = useMemo(() => computeLayout(agents), [agents]);
  const { bandY, bandH, totalH, cpos, apos } = layout;

  // Agent → concept sets
  const agConcepts = useMemo(() => {
    const m = new Map<string, Set<string>>();
    agents.forEach(a => m.set(a.id, agentConcepts(a)));
    return m;
  }, [agents]);

  // Concept → agents
  const cAgents = useMemo(() => {
    const m = new Map<string, Set<string>>();
    REVIEW_DATA.forEach(c => m.set(c.concept_id, new Set()));
    agConcepts.forEach((concepts, aid) =>
      concepts.forEach(cid => { if (!m.has(cid)) m.set(cid, new Set()); m.get(cid)!.add(aid); })
    );
    return m;
  }, [agConcepts]);

  // Highlight sets
  const { hlConcepts, hlAgents } = useMemo(() => {
    if (selAgent) return {
      hlConcepts: agConcepts.get(selAgent) ?? new Set<string>(),
      hlAgents:   new Set([selAgent]),
    };
    if (selConcept) {
      // Also highlight ancestors + direct children
      const extra = new Set<string>([selConcept]);
      REVIEW_DATA.forEach(c => {
        if (c.parent === selConcept) extra.add(c.concept_id);
        if (c.concept_id === selConcept && c.parent) extra.add(c.parent);
      });
      return { hlConcepts: extra, hlAgents: cAgents.get(selConcept) ?? new Set<string>() };
    }
    return { hlConcepts: null, hlAgents: null };
  }, [selAgent, selConcept, agConcepts, cAgents]);

  const hasSel = selAgent !== null || selConcept !== null;
  function isHL_C(id: string) { return !hasSel || hlConcepts?.has(id) === true; }
  function isHL_A(id: string) { return !hasSel || hlAgents?.has(id) === true; }

  // Filtered concepts (by maxPrio)
  const visibleConcepts = useMemo(
    () => REVIEW_DATA.filter(c => (PRIO.get(c.concept_id) ?? 1) <= maxPrio),
    [maxPrio]
  );
  const visibleIds = useMemo(() => new Set(visibleConcepts.map(c => c.concept_id)), [visibleConcepts]);

  // Stats
  const totalEdges = useMemo(
    () => agents.reduce((s, a) => s + (agConcepts.get(a.id)?.size ?? 0), 0),
    [agents, agConcepts]
  );

  // Pan/zoom
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    dragRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    setDragging(true);
  }, [pan]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current) return;
    setPan({ x: dragRef.current.px + e.clientX - dragRef.current.mx,
              y: dragRef.current.py + e.clientY - dragRef.current.my });
  }, []);

  const onMouseUp = useCallback(() => { dragRef.current = null; setDragging(false); }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const f = e.deltaY < 0 ? 1.08 : 0.93;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left, my = e.clientY - rect.top;
    setZoom(prev => {
      const next = Math.min(3, Math.max(0.2, prev * f));
      const cx = (mx - pan.x) / prev, cy = (my - pan.y) / prev;
      setPan({ x: mx - cx * next, y: my - cy * next });
      return next;
    });
  }, [pan]);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Builder",   href: "/dashboard/builder" },
          { label: "Agent Graph" },
        ]} />

        {/* ── Header ───────────────────────────────────────────────────────── */}
        <div className="border-b border-border px-5 py-3 shrink-0 bg-surface space-y-2.5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-os-title-lg text-foreground tracking-widest mb-0.5">
                AGENT × PROMPT GRAPH
              </h1>
              <p className="text-[9px] font-mono text-foreground-dim">
                Stratified by layer · classified by domain · ordered by priority hierarchy
              </p>
            </div>

            {/* Stats */}
            <div className="flex items-center border border-border">
              {[
                { v: agents.length,           l: "AGENTS"   },
                { v: REVIEW_DATA.length,       l: "CONCEPTS" },
                { v: visibleConcepts.length,   l: "VISIBLE"  },
                { v: totalEdges,               l: "A→C"      },
                { v: SUGG.length,              l: "SUGGESTS" },
              ].map((s, i) => (
                <div key={s.l} className={cn("px-3 py-1.5 text-center", i > 0 && "border-l border-border")}>
                  <div className="text-[12px] font-mono text-foreground">{s.v}</div>
                  <div className="text-[7px] font-mono text-foreground-dim tracking-widest">{s.l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Controls row */}
          <div className="flex items-center gap-3 flex-wrap">

            {/* Priority filter */}
            <div className="flex items-center gap-0 border border-border">
              <span className="text-[7px] font-mono text-foreground-dim px-2 tracking-widest">PRIORITY</span>
              {[1, 2, 3].map(p => (
                <button
                  key={p}
                  onClick={() => setMaxPrio(maxPrio === p && p > 1 ? p - 1 : p)}
                  className={cn(
                    "w-6 h-6 text-[8px] font-mono border-l border-border transition-colors",
                    maxPrio >= p ? "bg-surface-raised text-foreground" : "text-foreground-dim",
                  )}
                  style={maxPrio >= p ? { color: P_BORDER[p] ?? "#52525B" } : {}}
                >
                  P{p}
                </button>
              ))}
            </div>

            {/* Edge toggles */}
            {[
              { label: "Hierarchy",  active: showHier,   set: setShowHier,   dash: false },
              { label: "Suggests",   active: showSugg,   set: setShowSugg,   dash: true  },
              { label: "Agent edges",active: showAgEdge, set: setShowAgEdge, dash: false },
            ].map(t => (
              <button
                key={t.label}
                onClick={() => t.set(p => !p)}
                className={cn(
                  "flex items-center gap-1.5 text-[9px] font-mono px-2.5 py-1 border transition-colors",
                  t.active
                    ? "border-foreground-dim/50 text-foreground-muted bg-surface-raised"
                    : "border-border text-foreground-dim hover:border-foreground-dim/40",
                )}
              >
                <svg width="16" height="4" viewBox="0 0 16 4">
                  {t.dash
                    ? <line x1="0" y1="2" x2="16" y2="2" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" />
                    : <line x1="0" y1="2" x2="16" y2="2" stroke="currentColor" strokeWidth="1.5" />}
                </svg>
                {t.label}
              </button>
            ))}

            {hasSel && (
              <button
                onClick={() => { setSelAgent(null); setSelConcept(null); }}
                className="text-[9px] font-mono px-2.5 py-1 border border-border text-foreground-dim hover:text-error hover:border-error/40 transition-colors"
              >
                Clear ✕
              </button>
            )}

            {/* Layer legend */}
            <div className="flex items-center gap-3 ml-auto">
              {LAYERS.map(l => (
                <div key={l} className="flex items-center gap-1">
                  <div className="w-2 h-2" style={{ background: LAYER_COLOR[l] }} />
                  <span className="text-[7px] font-mono text-foreground-dim uppercase tracking-wide">{l}</span>
                </div>
              ))}
              <span className="text-[8px] font-mono text-foreground-dim ml-2">
                {Math.round(zoom * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* ── Canvas + Detail panel ────────────────────────────────────────── */}
        <div className="flex-1 flex overflow-hidden">

        {/* Canvas */}
        <div
          ref={svgRef}
          className={cn("flex-1 overflow-hidden relative bg-background", dragging ? "cursor-grabbing" : "cursor-grab")}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onWheel={onWheel}
          onClick={e => { if (e.target === e.currentTarget) { setSelAgent(null); setSelConcept(null); }}}
        >
          {/* Grid background */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.08]">
            <defs>
              <pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.8" fill="#3F3F46" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#g)" />
          </svg>

          {/* World */}
          <div style={{ transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: "0 0", position: "absolute", width: CANVAS_W, height: totalH }}>
            <svg width={CANVAS_W} height={totalH} style={{ position: "absolute", top: 0, left: 0, overflow: "visible", pointerEvents: "none" }}>

              {/* ── Layer band backgrounds ── */}
              {LAYERS.map(layer => {
                const ly = bandY[layer] ?? 0;
                const lh = bandH[layer] ?? 60;
                const lc = LAYER_COLOR[layer];
                return (
                  <g key={layer}>
                    <rect x={0} y={ly} width={CANVAS_W} height={lh}
                      fill={lc} fillOpacity={0.025}
                      stroke={lc} strokeOpacity={0.12} strokeWidth={0.5}
                    />
                    {/* Layer label (rotated) */}
                    <text
                      x={LAYER_LABEL_W / 2} y={ly + lh / 2}
                      textAnchor="middle" dominantBaseline="central"
                      fontSize={8} fontFamily="IBM Plex Mono,monospace"
                      fill={lc} fillOpacity={0.7} fontWeight={600} letterSpacing="0.12em"
                      transform={`rotate(-90, ${LAYER_LABEL_W / 2}, ${ly + lh / 2})`}
                    >
                      {layer.toUpperCase()}
                    </text>
                    {/* Vertical divider after label */}
                    <line x1={LAYER_LABEL_W} y1={ly} x2={LAYER_LABEL_W} y2={ly + lh}
                      stroke={lc} strokeOpacity={0.15} strokeWidth={0.5} />
                    {/* Vertical divider after agent panel */}
                    <line x1={LAYER_LABEL_W + AGENT_W_PANEL} y1={ly} x2={LAYER_LABEL_W + AGENT_W_PANEL} y2={ly + lh}
                      stroke="#2A2A2E" strokeOpacity={0.5} strokeWidth={0.5} />
                  </g>
                );
              })}

              {/* ── Domain column headers (top row) ── */}
              {DOMAIN_ORDER.map((domain, di) => {
                const dx = CONCEPT_X0 + di * DOM_COL_W;
                const color = DC[domain] ?? "#52525B";
                return (
                  <g key={domain}>
                    <rect x={dx} y={0} width={DOM_COL_W} height={DOM_HDR_H}
                      fill={color} fillOpacity={0.08} />
                    <line x1={dx} y1={0} x2={dx} y2={totalH}
                      stroke={color} strokeOpacity={0.1} strokeWidth={0.5} />
                    <text x={dx + DOM_COL_W / 2} y={DOM_HDR_H / 2}
                      textAnchor="middle" dominantBaseline="central"
                      fontSize={8} fontFamily="IBM Plex Mono,monospace"
                      fill={color} fillOpacity={0.9} fontWeight={600} letterSpacing="0.1em"
                    >
                      {domain}
                    </text>
                  </g>
                );
              })}

              {/* ── Hierarchy lines (parent → child) ── */}
              {showHier && visibleConcepts.map(c => {
                if (!c.parent || !visibleIds.has(c.parent)) return null;
                const pp = cpos.get(c.parent);
                const cp = cpos.get(c.concept_id);
                if (!pp || !cp || !pp.visible || !cp.visible) return null;
                const prio = PRIO.get(c.concept_id) ?? 1;
                const hl  = isHL_C(c.concept_id) && isHL_C(c.parent);
                const color = prio === 1 ? "#00C8FF" : prio === 2 ? "#8B5CF6" : "#52525B";
                return (
                  <path
                    key={`h:${c.concept_id}`}
                    d={vBez(
                      pp.x + CONCEPT_W / 2, pp.y + CONCEPT_H,
                      cp.x + CONCEPT_W / 2, cp.y,
                    )}
                    fill="none" stroke={color}
                    strokeWidth={hasSel ? (hl ? 1.5 : 0.3) : (prio === 1 ? 1.5 : 1)}
                    strokeOpacity={hasSel ? (hl ? 0.9 : 0.05) : (prio === 1 ? 0.6 : 0.3)}
                  />
                );
              })}

              {/* ── Suggests edges ── */}
              {showSugg && SUGG.map((e, i) => {
                if (!visibleIds.has(e.from) || !visibleIds.has(e.to)) return null;
                const fp = cpos.get(e.from), tp = cpos.get(e.to);
                if (!fp || !tp || !fp.visible || !tp.visible) return null;
                const hl = isHL_C(e.from) || isHL_C(e.to);
                return (
                  <path
                    key={`s${i}`}
                    d={hBez(fp.x + CONCEPT_W, fp.y + CONCEPT_H / 2, tp.x, tp.y + CONCEPT_H / 2)}
                    fill="none" stroke="#52525B" strokeWidth={0.8}
                    strokeOpacity={hasSel ? (hl ? 0.5 : 0.04) : 0.2}
                    strokeDasharray="3 3"
                  />
                );
              })}

              {/* ── Agent → concept edges ── */}
              {showAgEdge && agents.map(agent => {
                const ap = apos.get(agent.id);
                if (!ap) return null;
                const lc = LAYER_COLOR[agent.layer] ?? "#52525B";
                return Array.from(agConcepts.get(agent.id) ?? []).map(cid => {
                  if (!visibleIds.has(cid)) return null;
                  const cp = cpos.get(cid);
                  if (!cp || !cp.visible) return null;
                  const hl = isHL_A(agent.id) && isHL_C(cid);
                  return (
                    <path
                      key={`a:${agent.id}:${cid}`}
                      d={hBez(ap.x + AGENT_W, ap.y + AGENT_H / 2, cp.x, cp.y + CONCEPT_H / 2)}
                      fill="none" stroke={lc}
                      strokeWidth={hasSel ? (hl ? 1.5 : 0.3) : 0.7}
                      strokeOpacity={hasSel ? (hl ? 0.8 : 0.03) : 0.25}
                    />
                  );
                });
              })}

              {/* ── Overflow indicators ── */}
              {LAYERS.map(layer =>
                DOMAIN_ORDER.map((domain, di) => {
                  const concepts = REVIEW_DATA.filter(c =>
                    (c.layers[0] ?? "foundation") === layer && (c.domains[0] ?? "BI") === domain
                  );
                  const over = concepts.length - MAX_VIS;
                  if (over <= 0) return null;
                  const cx = CONCEPT_X0 + di * DOM_COL_W + CELL_PAD_X;
                  const cy = (bandY[layer] ?? 0) + BAND_PAD_T + MAX_VIS * CONCEPT_STEP;
                  const color = DC[domain] ?? "#52525B";
                  return (
                    <text key={`ov:${layer}:${domain}`}
                      x={cx + CONCEPT_W / 2} y={cy + 8}
                      textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono,monospace"
                      fill={color} fillOpacity={0.6}
                    >
                      +{over} more
                    </text>
                  );
                })
              )}

            </svg>

            {/* ── Concept nodes (DOM, for text quality) ── */}
            {visibleConcepts.map(c => {
              const cp = cpos.get(c.concept_id);
              if (!cp || !cp.visible) return null;
              const prio  = PRIO.get(c.concept_id) ?? 1;
              const layer = (c.layers[0] ?? "foundation") as string;
              const dom   = c.domains[0] ?? "BI";
              const lc    = LAYER_COLOR[layer] ?? "#52525B";
              const dc    = DC[dom] ?? "#52525B";
              const hl    = isHL_C(c.concept_id);
              const sel   = c.concept_id === selConcept;
              const bCol  = P_BORDER[prio] ?? "#52525B";

              return (
                <div
                  key={c.concept_id}
                  style={{
                    position: "absolute",
                    left: cp.x, top: cp.y,
                    width: CONCEPT_W, height: CONCEPT_H,
                    opacity: hasSel ? (hl ? 1 : 0.12) : 1,
                    cursor: "pointer",
                    transition: "opacity 0.1s",
                  }}
                  onClick={e => { e.stopPropagation(); setSelConcept(c.concept_id === selConcept ? null : c.concept_id); setSelAgent(null); }}
                  title={`${c.label || c.concept_id}\nP${prio} · ${layer} · ${dom}\n${c.keywords.length} keywords`}
                >
                  <div
                    className="flex items-center h-full overflow-hidden"
                    style={{
                      background: `${lc}12`,
                      borderTop:    `${prio === 1 ? 1.5 : prio === 2 ? 1 : 0.5}px solid ${sel ? lc : bCol}`,
                      borderRight:  `${prio === 1 ? 1.5 : prio === 2 ? 1 : 0.5}px solid ${sel ? lc : bCol}`,
                      borderBottom: `${prio === 1 ? 1.5 : prio === 2 ? 1 : 0.5}px solid ${sel ? lc : bCol}`,
                      borderLeft:   `2px solid ${lc}`,
                      boxShadow: sel ? `0 0 0 1px ${lc}` : "none",
                    }}
                  >
                    {/* Domain color chip */}
                    <div style={{ width: 3, alignSelf: "stretch", background: dc, opacity: 0.6 }} />
                    <span
                      className="flex-1 truncate px-1.5 leading-none select-none"
                      style={{ fontSize: 8, fontFamily: "IBM Plex Mono,monospace", color: hl ? "#F0F0F2" : "#A1A1AA" }}
                    >
                      {c.concept_id}
                    </span>
                    {/* Priority badge */}
                    <span
                      className="shrink-0 mr-1 leading-none"
                      style={{ fontSize: 7, fontFamily: "IBM Plex Mono,monospace", color: bCol, opacity: 0.8 }}
                    >
                      P{prio}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* ── Agent nodes (DOM) ── */}
            {agents.map(agent => {
              const ap = apos.get(agent.id);
              if (!ap) return null;
              const lc  = LAYER_COLOR[agent.layer] ?? "#52525B";
              const hl  = isHL_A(agent.id);
              const sel = agent.id === selAgent;
              const n   = agConcepts.get(agent.id)?.size ?? 0;

              return (
                <div
                  key={agent.id}
                  style={{
                    position: "absolute", left: ap.x, top: ap.y,
                    width: AGENT_W, height: AGENT_H,
                    opacity: hasSel ? (hl ? 1 : 0.12) : 1,
                    cursor: "pointer",
                    transition: "opacity 0.1s",
                  }}
                  onClick={e => { e.stopPropagation(); setSelAgent(agent.id === selAgent ? null : agent.id); setSelConcept(null); }}
                  title={`${agent.name}\n${agent.code} · ${agent.layer}\n${agent.domain_name}\n${n} concepts connected`}
                >
                  <div
                    className="flex flex-col justify-center h-full px-2 overflow-hidden"
                    style={{
                      background: "#141416",
                      borderTop:    `1px solid ${sel ? lc : "#2A2A2E"}`,
                      borderRight:  `1px solid ${sel ? lc : "#2A2A2E"}`,
                      borderBottom: `1px solid ${sel ? lc : "#2A2A2E"}`,
                      borderLeft:   `2px solid ${lc}`,
                      boxShadow: sel ? `0 0 0 1px ${lc}40` : "none",
                    }}
                  >
                    <span style={{ fontSize: 9, fontFamily: "IBM Plex Mono,monospace", color: "#F0F0F2", fontWeight: 500, lineHeight: 1.2 }} className="truncate">
                      {agent.name}
                    </span>
                    <div className="flex items-center justify-between">
                      <span style={{ fontSize: 7.5, fontFamily: "IBM Plex Mono,monospace", color: "#71717A" }} className="truncate">
                        {agent.code}
                      </span>
                      <span style={{ fontSize: 7, fontFamily: "IBM Plex Mono,monospace", color: lc, opacity: 0.8 }}>
                        {n}c
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Loading ── */}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-[9px] font-mono text-foreground-dim tracking-widest animate-pulse">LOADING AGENTS…</span>
            </div>
          )}

          {/* ── No agents notice ── */}
          {!loading && agents.length === 0 && (
            <div className="absolute top-4 left-4 border border-border bg-surface px-3 py-2 max-w-xs pointer-events-none">
              <div className="text-[9px] font-mono text-foreground-dim tracking-widest mb-1">NO AGENTS CONFIGURED</div>
              <p className="text-[8px] font-mono text-foreground-dim leading-snug">
                Seed agents from domain settings to see connectivity.
                Showing {REVIEW_DATA.length} concepts across {LAYERS.length} layers.
              </p>
            </div>
          )}
        </div>{/* end canvas */}

        {/* ── Detail panel ── */}
        <DetailPanel
          selConcept={selConcept}
          selAgent={selAgent}
          agents={agents}
          agConcepts={agConcepts}
          cAgents={cAgents}
          onClose={() => { setSelAgent(null); setSelConcept(null); }}
        />

        </div>{/* end canvas+panel row */}
      </div>
    </div>
  );
}
