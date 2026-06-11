"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";

// ── Types ──────────────────────────────────────────────────────────────────────

interface Signal {
  label: string;
  status: "good" | "warning" | "alert";
  value?: string;
}

interface Layer {
  id: string;
  short: string;
  label: string;
  role: string;
  health: number;
}

interface Concept {
  name: string;
  version: string;
  status: string;
  layerScores: number[];
}

export interface ThermalEditorialProps {
  sub: "overview" | "pipeline" | "stack" | "loom" | "graph";
  domainSlug?: string;
  signals?: Signal[];
  layers?: Layer[];
  concepts?: Concept[];
}

interface GraphNode {
  id: string;
  label: string;
  layer: string;
  domains: string[];
  status: string;
  keywords: string[];
  description: string;
  // d3 simulation positions
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface GraphEdge {
  source: string;
  target: string;
}

// ── Default data ───────────────────────────────────────────────────────────────

const DEFAULT_LAYERS: Layer[] = [
  { id: "fdn", short: "FDN", label: "Foundation", role: "enforces", health: 96 },
  { id: "str", short: "STR", label: "Strategy", role: "plans", health: 82 },
  { id: "exe", short: "EXE", label: "Execution", role: "runs", health: 88 },
  { id: "mon", short: "MON", label: "Monitoring", role: "observes", health: 74 },
  { id: "grw", short: "GRW", label: "Growth", role: "optimises", health: 68 },
  { id: "inv", short: "INV", label: "Innovation", role: "discovers", health: 54 },
];

const DEFAULT_CONCEPTS: Concept[] = [
  { name: "Brand Voice", version: "v4.0", status: "approved", layerScores: [96, 88, 82, 72, 60, 0] },
  { name: "Positioning", version: "v3.2", status: "in review", layerScores: [92, 78, 66, 48, 0, 0] },
  { name: "Persona", version: "v2.1", status: "approved", layerScores: [94, 84, 90, 78, 62, 38] },
  { name: "Messaging", version: "v1.0", status: "draft", layerScores: [86, 68, 58, 0, 0, 0] },
  { name: "Editorial", version: "v0.1", status: "alert", layerScores: [42, 28, 0, 0, 0, 0] },
];

const DEFAULT_SIGNALS: Signal[] = [
  { label: "Concept Coverage", status: "good", value: "82%" },
  { label: "Maturity Score", status: "warning", value: "64" },
  { label: "Drift Detection", status: "alert", value: "−0.22" },
  { label: "Approved", status: "good", value: "4/5" },
  { label: "Task Pipeline", status: "good", value: "2 run" },
];

// ── Thermal gradient system ────────────────────────────────────────────────────

type ThermalPreset = "hot" | "warm" | "cool" | "dead" | "alert";

const THERMAL_GRADIENTS: Record<ThermalPreset, string> = {
  cool: "linear-gradient(135deg, #22C55E, #00C8FF, #22C55E, #10B981)",
  warm: "linear-gradient(135deg, #F59E0B, #22C55E, #F59E0B, #FBBF24)",
  hot: "linear-gradient(135deg, #EF4444, #F59E0B, #EF4444, #DC2626)",
  alert: "linear-gradient(135deg, #EF4444, #991B1B, #EF4444, #B91C1C)",
  dead: "linear-gradient(135deg, #52525B, #3F3F46, #52525B, #71717A)",
};

function getThermalPreset(health: number): ThermalPreset {
  if (health <= 0) return "dead";
  if (health < 35) return "alert";
  if (health < 60) return "hot";
  if (health < 80) return "warm";
  return "cool";
}

function thermalStyle(health: number, speedMs = 6000): React.CSSProperties {
  const preset = getThermalPreset(health);
  return {
    background: THERMAL_GRADIENTS[preset],
    backgroundSize: "300% 300%",
    animation: `thermalFlow ${speedMs}ms ease infinite`,
  };
}

function thermalDotStyle(health: number): React.CSSProperties {
  return { ...thermalStyle(health, 3000), width: 8, height: 8, flexShrink: 0 };
}

// ── Keyframes ──────────────────────────────────────────────────────────────────

const THERMAL_CSS = `
@keyframes thermalFlow {
  0%   { background-position: 0% 50%; }
  50%  { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
`;

// ── Shared small components ────────────────────────────────────────────────────

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <h2 className="font-medium text-[18px] tracking-tight text-foreground">{children}</h2>
    </div>
  );
}

function SubTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-os-title-sm text-foreground-dim mb-3 mt-6">{children}</h3>
  );
}

function Badge({ children, health }: { children: React.ReactNode; health?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[9px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 border border-border text-foreground-muted ml-2 align-middle">
      {health !== undefined && <span style={thermalDotStyle(health)} className="inline-block" />}
      {children}
    </span>
  );
}

function StatusDot({ status }: { status: "good" | "warning" | "alert" }) {
  const bg = status === "good" ? "#22C55E" : status === "warning" ? "#F59E0B" : "#EF4444";
  return <span className="inline-block size-[6px] shrink-0" style={{ backgroundColor: bg }} />;
}

// ── OVERVIEW ───────────────────────────────────────────────────────────────────

function OverviewView({ layers, concepts, signals }: {
  layers: Layer[];
  concepts: Concept[];
  signals: Signal[];
}) {
  return (
    <div>
      <SectionTitle>Thermal Overview <Badge health={85}>LIVE</Badge></SectionTitle>
      <p className="text-[13px] text-foreground-muted mb-6 max-w-[560px]">
        Each layer&apos;s temperature reflects real-time health. Hot = attention needed. Cool = nominal.
      </p>

      {/* Signal strip */}
      <div className="flex flex-wrap gap-px bg-border mb-6">
        {signals.map((s) => (
          <div key={s.label} className="flex items-center gap-2.5 bg-surface px-4 py-3 flex-1 min-w-[160px]">
            <StatusDot status={s.status} />
            <span className="text-[11px] font-mono text-foreground-muted flex-1">{s.label}</span>
            {s.value && <span className="text-[12px] font-mono font-medium text-foreground">{s.value}</span>}
          </div>
        ))}
      </div>

      {/* Layer health grid */}
      <div className="grid grid-cols-3 gap-px bg-border">
        {layers.map((layer) => (
          <div key={layer.id} className="bg-surface p-5 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="shrink-0" style={{ ...thermalStyle(layer.health), width: 36, height: 36 }} />
              <div className="min-w-0">
                <div className="text-[10px] font-mono font-semibold text-foreground-dim uppercase tracking-wider">
                  L{layers.indexOf(layer) + 1} · {layer.short}
                </div>
                <div className="text-[14px] font-medium text-foreground mt-0.5">{layer.label}</div>
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] font-mono font-medium text-foreground tabular-nums">{layer.health}</span>
              <span className="text-[11px] font-mono text-foreground-dim">
                {layer.health >= 80 ? "nominal" : layer.health >= 60 ? "watch" : "attention"}
              </span>
            </div>
            <span className="text-[11px] font-mono text-foreground-dim">{layer.role}</span>
          </div>
        ))}
      </div>

      {/* Concept × Layer heat matrix */}
      <SubTitle>CONCEPT × LAYER</SubTitle>
      <p className="text-[11px] text-foreground-dim mb-3">Fill intensity = concept health within each layer</p>

      {/* Layer legend */}
      <div className="flex gap-px bg-border mb-px">
        {layers.map((l) => (
          <div key={l.id} className="flex-1 flex items-center gap-2 bg-surface px-3 py-2">
            <span style={{ ...thermalStyle(l.health, 4000), width: 10, height: 10, flexShrink: 0 }} />
            <span className="text-[9px] font-mono font-semibold text-foreground-dim uppercase tracking-wider">{l.short}</span>
          </div>
        ))}
      </div>

      {/* Concept rows */}
      {concepts.map((concept) => (
        <div key={concept.name} className="flex items-stretch border-b border-border-subtle">
          <div className="w-[160px] shrink-0 flex flex-col justify-center py-3 pr-3">
            <span className="text-[13px] font-medium text-foreground">{concept.name}</span>
            <span className="text-[10px] font-mono text-foreground-dim mt-0.5">{concept.version} · {concept.status}</span>
          </div>
          <div className="flex flex-1 gap-px">
            {concept.layerScores.map((score, i) => (
              <div key={i} className="flex-1 flex items-center justify-center min-h-[52px]">
                {score > 0 ? (
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{ ...thermalStyle(score, 4000 + i * 500), opacity: Math.max(0.4, score / 100) }}
                  >
                    <span className="text-[11px] font-mono font-semibold text-white drop-shadow-sm">{score}</span>
                  </div>
                ) : (
                  <div className="w-full h-full bg-surface-raised flex items-center justify-center">
                    <span className="text-[10px] font-mono text-foreground-dim">—</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── PIPELINE ───────────────────────────────────────────────────────────────────

function PipelineView({ layers, concepts }: { layers: Layer[]; concepts: Concept[] }) {
  return (
    <div>
      <SectionTitle>Pipeline Flow <Badge health={85}>5 ACTIVE</Badge></SectionTitle>
      <p className="text-[13px] text-foreground-muted mb-6 max-w-[560px]">
        Concepts flowing through the 6-layer processing pipeline. Bar temperature = layer heat.
      </p>

      {/* Layer bars */}
      <div className="flex flex-col gap-px bg-border">
        {layers.map((layer, i) => (
          <div key={layer.id} className="flex items-center bg-surface">
            <div className="w-[120px] shrink-0 px-4 py-3.5 border-r border-border">
              <div className="text-[10px] font-mono font-semibold text-foreground-dim uppercase tracking-wider">L{i + 1}</div>
              <div className="text-[12px] font-medium text-foreground mt-0.5">{layer.label}</div>
            </div>
            <div className="flex-1 px-4 py-3 flex items-center gap-3">
              <div className="flex-1 h-[28px] bg-background relative overflow-hidden">
                <div
                  className="h-full relative"
                  style={{ width: `${layer.health}%`, ...thermalStyle(layer.health, 4000 - i * 300) }}
                >
                  <div className="absolute right-0 top-0 bottom-0 w-5" style={{ background: "linear-gradient(90deg, transparent, var(--surface, #141416))" }} />
                </div>
              </div>
              <span className="text-[13px] font-mono font-medium text-foreground w-[44px] text-right tabular-nums">{layer.health}%</span>
            </div>
          </div>
        ))}
      </div>

      {/* Concept flow tracker */}
      <SubTitle>CONCEPT FLOW</SubTitle>
      <p className="text-[11px] text-foreground-dim mb-3">Each concept&apos;s position in the pipeline. Thermal fill = current layer.</p>

      {/* Header */}
      <div className="flex gap-px bg-border">
        <div className="flex-[1.5] bg-surface px-3 py-2 text-[9px] font-mono font-semibold text-foreground-dim uppercase tracking-wider">Concept</div>
        {layers.map((l) => (
          <div key={l.id} className="flex-1 bg-surface px-2 py-2 text-center text-[9px] font-mono font-semibold text-foreground-dim uppercase tracking-wider">{l.short}</div>
        ))}
      </div>

      {/* Rows */}
      {concepts.map((concept) => {
        let currentIdx = -1;
        for (let i = concept.layerScores.length - 1; i >= 0; i--) {
          if (concept.layerScores[i] > 0) { currentIdx = i; break; }
        }
        const isDrift = concept.status === "in review" || concept.status === "alert";

        return (
          <div key={concept.name} className="flex gap-px bg-border mt-px">
            <div className={cn(
              "flex-[1.5] bg-background px-3 py-2.5 text-[11px] font-mono",
              concept.status === "alert" ? "text-error" : "text-foreground",
            )}>
              {concept.name}
            </div>
            {concept.layerScores.map((score, i) => {
              const isCurrent = i === currentIdx;
              const isPassed = score > 0 && i < currentIdx;

              return (
                <div key={i} className="flex-1 bg-background p-2 flex items-center justify-center">
                  {isPassed ? (
                    <div className="w-full h-[22px]" style={{ ...thermalStyle(score), animationDuration: "8s" }} />
                  ) : isCurrent ? (
                    <div
                      className="w-full h-[22px] flex items-center justify-center"
                      style={thermalStyle(score, isDrift ? 2000 : 3500)}
                    >
                      <span className="text-[8px] font-mono font-bold text-white drop-shadow-sm uppercase tracking-wider">
                        {isDrift ? "DRIFT" : concept.status === "alert" ? "ALERT" : "NOW"}
                      </span>
                    </div>
                  ) : (
                    <div className="w-full h-[22px] bg-surface-raised" />
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ── STACK ───────────────────────────────────────────────────────────────────────

const STACK_ITEMS: Record<string, string[]> = {
  fdn: ["rule.brand-voice", "rule.color-system", "rule.editorial"],
  str: ["plan/voice v4", "plan/positioning"],
  exe: ["step 3/5 · writer", "step 1/4 · researcher"],
  mon: ["drift pos −0.22", "voice nominal"],
  grw: ["prop: tighten tone", "prop: widen persona"],
  inv: ["sig: dev-audience"],
};

function StackView({ layers }: { layers: Layer[] }) {
  const maxH = 400;

  return (
    <div>
      <SectionTitle>Layer Stack <Badge health={85}>REAL-TIME</Badge></SectionTitle>
      <p className="text-[13px] text-foreground-muted mb-6 max-w-[560px]">
        Vertical thermal columns. Height = health score. Fill color = layer temperature.
      </p>

      <div className="flex gap-px bg-border" style={{ minHeight: maxH + 80, alignItems: "flex-end" }}>
        {layers.map((layer, i) => {
          const h = Math.max((layer.health / 100) * maxH, 40);
          const items = STACK_ITEMS[layer.id] ?? [];
          const statusLabel = layer.health >= 80 ? "nominal" : layer.health >= 60 ? "watch" : "attention";

          return (
            <div key={layer.id} className="flex-1 bg-background flex flex-col justify-flex-end">
              {/* Header */}
              <div className="flex flex-col items-center py-3 border-b border-border-subtle">
                <span className="text-[18px] font-mono font-medium text-foreground tabular-nums">{layer.health}</span>
                <span className="text-[9px] font-mono text-foreground-dim mt-0.5">{statusLabel}</span>
              </div>

              {/* Spacer to push column to bottom */}
              <div className="flex-1" />

              {/* Thermal column */}
              <div
                className="flex flex-col justify-end p-3 overflow-hidden"
                style={{ height: h, ...thermalStyle(layer.health, 5000 - i * 400) }}
              >
                <div className="flex flex-col gap-1">
                  {items.map((item) => (
                    <div key={item} className="text-[9px] font-mono text-white/90 drop-shadow-sm px-1.5 py-0.5 bg-black/10">
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              {/* Label */}
              <div className="py-2.5 text-center">
                <span className="text-[10px] font-mono font-semibold text-foreground-dim uppercase tracking-wider">{layer.short}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── LOOM ────────────────────────────────────────────────────────────────────────

function LoomView({ layers }: { layers: Layer[] }) {
  const positions: Record<string, { x: number; y: number }> = {
    fdn: { x: 120, y: 100 },
    str: { x: 280, y: 100 },
    exe: { x: 440, y: 100 },
    mon: { x: 600, y: 100 },
    grw: { x: 720, y: 230 },
    inv: { x: 780, y: 380 },
  };

  const threads = [
    { from: "fdn", to: "str", label: "constraint", y: -30 },
    { from: "exe", to: "mon", label: "operational", y: -30 },
    { from: "mon", to: "str", label: "replanning", y: 60, dash: true },
    { from: "grw", to: "str", label: "improvement", y: 80 },
    { from: "inv", to: "fdn", label: "evolution", y: 100, dash: true },
  ];

  const nodeSize = 72;
  const half = nodeSize / 2;

  return (
    <div>
      <SectionTitle>Loop Loom <Badge health={85}>5 LOOPS</Badge></SectionTitle>
      <p className="text-[13px] text-foreground-muted mb-6 max-w-[560px]">
        Feedback loops between layers. Each node is a thermal shape — its gradient shows activity.
      </p>

      <div className="border border-border bg-surface relative overflow-x-auto" style={{ minHeight: 480 }}>
        <svg viewBox="0 0 900 480" className="w-full" style={{ minWidth: 700, maxHeight: 480 }}>
          {/* Threads */}
          {threads.map((t) => {
            const from = positions[t.from];
            const to = positions[t.to];
            if (!from || !to) return null;

            const mx = (from.x + to.x) / 2;
            const fromLayer = layers.find(l => l.id === t.from);
            const color = fromLayer ? (fromLayer.health >= 80 ? "#22C55E" : fromLayer.health >= 60 ? "#F59E0B" : "#EF4444") : "#2A2A2E";

            return (
              <g key={`${t.from}-${t.to}`}>
                <path
                  d={`M${from.x} ${from.y + half} C ${mx} ${from.y + half + (t.y ?? 40)}, ${mx} ${to.y + half + (t.y ?? 40)}, ${to.x} ${to.y + half}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={1}
                  opacity={0.4}
                  strokeDasharray={t.dash ? "4 3" : undefined}
                />
                <text
                  x={mx}
                  y={Math.min(from.y, to.y) + half + (t.y ?? 40) - 4}
                  textAnchor="middle"
                  fill="#71717A"
                  style={{ font: "400 9px 'IBM Plex Mono', monospace" }}
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {layers.map((layer, i) => {
            const pos = positions[layer.id];
            if (!pos) return null;

            const isGrw = layer.id === "grw";
            const isInv = layer.id === "inv";

            return (
              <g key={layer.id}>
                <foreignObject x={pos.x - half} y={pos.y} width={nodeSize} height={nodeSize} style={{ overflow: "visible" }}>
                  <div
                    className="w-full h-full flex items-center justify-center"
                    style={{
                      ...thermalStyle(layer.health, 5000 - i * 400),
                      borderRadius: isInv ? "50%" : 0,
                      transform: isGrw ? "rotate(45deg)" : undefined,
                    }}
                  >
                    <span
                      className="text-[11px] font-mono font-semibold text-white drop-shadow-sm text-center leading-tight"
                      style={{ transform: isGrw ? "rotate(-45deg)" : undefined }}
                    >
                      {layer.short}<br />{layer.health}
                    </span>
                  </div>
                </foreignObject>
                {/* Label below */}
                <text
                  x={pos.x}
                  y={pos.y + nodeSize + 16}
                  textAnchor="middle"
                  fill="#A1A1AA"
                  style={{ font: "400 10px 'IBM Plex Mono', monospace" }}
                >
                  {layer.label}
                </text>
              </g>
            );
          })}

          {/* Drift alert near MON */}
          {(() => {
            const monLayer = layers.find(l => l.id === "mon");
            const monPos = positions["mon"];
            if (!monLayer || monLayer.health >= 80 || !monPos) return null;
            return (
              <g>
                <rect
                  x={monPos.x - half}
                  y={monPos.y + nodeSize + 24}
                  width={72}
                  height={20}
                  fill="#1C1C1F"
                  stroke="#EF4444"
                  strokeWidth={1}
                />
                <foreignObject x={monPos.x - half + 4} y={monPos.y + nodeSize + 26} width={10} height={10}>
                  <div style={thermalDotStyle(30)} />
                </foreignObject>
                <text
                  x={monPos.x - half + 20}
                  y={monPos.y + nodeSize + 38}
                  fill="#EF4444"
                  style={{ font: "500 9px 'IBM Plex Mono', monospace", letterSpacing: "0.06em" }}
                >
                  DRIFT −0.22
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}

// ── GRAPH — Domain knowledge graph with thermal nodes ──────────────────────────

const LAYER_ORDER: Record<string, number> = {
  foundation: 0, strategy: 1, execution: 2, monitoring: 3, growth: 4, innovation: 5,
};

const LAYER_SHORT: Record<string, string> = {
  foundation: "FDN", strategy: "STR", execution: "EXE", monitoring: "MON", growth: "GRW", innovation: "INV",
};

const STATUS_HEALTH: Record<string, number> = {
  approved: 90, active: 90, pending: 65, generating: 60, "not-started": 30, rejected: 20, stale: 40, blocked: 15, draft: 35,
};

const STATUS_LABEL: Record<string, string> = {
  approved: "Approved", active: "Active", pending: "Pending", generating: "Generating",
  "not-started": "Not started", rejected: "Rejected", stale: "Stale", blocked: "Blocked", draft: "Draft",
};

function GraphView({ domainSlug }: { domainSlug?: string }) {
  const [allNodes, setAllNodes] = useState<GraphNode[]>([]);
  const [allEdges, setAllEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.85);
  const dragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    setLoading(true);
    fetch("/api/knowledge/graph-view")
      .then(r => { if (!r.ok) throw new Error("Failed"); return r.json(); })
      .then(data => { setAllNodes(data.nodes ?? []); setAllEdges(data.edges ?? []); setLoading(false); })
      .catch(e => { setError(e.message); setLoading(false); });
  }, []);

  const domainKey = useMemo(() => {
    if (!domainSlug) return null;
    const slug = domainSlug.toLowerCase();
    const map: Record<string, string> = {
      "brand-identity": "branding", branding: "branding",
      "content-marketing": "marketing", marketing: "marketing", "market-strategy": "marketing",
      "product-roadmap": "product", product: "product",
      "sales-pipeline": "sales", sales: "sales",
    };
    return map[slug] ?? slug;
  }, [domainSlug]);

  const { nodes, edges } = useMemo(() => {
    if (!domainKey) return { nodes: allNodes, edges: allEdges };
    const domainNodes = allNodes.filter(n => n.domains.some(d => d.toLowerCase() === domainKey));
    const nodeIds = new Set(domainNodes.map(n => n.id));
    // 1-hop neighbors
    const neighborIds = new Set<string>();
    for (const e of allEdges) {
      if (nodeIds.has(e.source)) neighborIds.add(e.target);
      if (nodeIds.has(e.target)) neighborIds.add(e.source);
    }
    const allIds = new Set([...nodeIds, ...neighborIds]);
    return {
      nodes: allNodes.filter(n => allIds.has(n.id)),
      edges: allEdges.filter(e => allIds.has(e.source) && allIds.has(e.target)),
    };
  }, [allNodes, allEdges, domainKey]);

  // ── Layout: rows per layer, generous spacing ───────────────────────────
  const NODE_W = 220;
  const NODE_H = 72;
  const GAP_X = 40;
  const GAP_Y = 120;
  const MAX_PER_ROW = 6;

  const positioned = useMemo(() => {
    const groups = new Map<string, GraphNode[]>();
    for (const n of nodes) {
      const l = n.layer || "foundation";
      if (!groups.has(l)) groups.set(l, []);
      groups.get(l)!.push(n);
    }
    const sorted = [...groups.entries()].sort(([a], [b]) => (LAYER_ORDER[a] ?? 0) - (LAYER_ORDER[b] ?? 0));

    const result: (GraphNode & { cx: number; cy: number; isDomain: boolean })[] = [];
    let currentY = 0;

    for (const [, layerNodes] of sorted) {
      // Split into sub-rows if too many
      const rows: GraphNode[][] = [];
      for (let i = 0; i < layerNodes.length; i += MAX_PER_ROW) {
        rows.push(layerNodes.slice(i, i + MAX_PER_ROW));
      }

      for (const row of rows) {
        const totalW = row.length * NODE_W + (row.length - 1) * GAP_X;
        const startX = -totalW / 2;

        row.forEach((node, col) => {
          result.push({
            ...node,
            cx: startX + col * (NODE_W + GAP_X) + NODE_W / 2,
            cy: currentY + NODE_H / 2,
            isDomain: domainKey ? node.domains.some(d => d.toLowerCase() === domainKey) : true,
          });
        });
        currentY += NODE_H + GAP_Y;
      }
    }
    return result;
  }, [nodes, domainKey, NODE_W, NODE_H, GAP_X, GAP_Y, MAX_PER_ROW]);

  // ViewBox
  const viewBox = useMemo(() => {
    if (positioned.length === 0) return "-400 -50 800 600";
    const pad = 160;
    const xs = positioned.map(n => n.cx);
    const ys = positioned.map(n => n.cy);
    const minX = Math.min(...xs) - NODE_W / 2 - pad;
    const minY = Math.min(...ys) - NODE_H / 2 - pad;
    const maxX = Math.max(...xs) + NODE_W / 2 + pad;
    const maxY = Math.max(...ys) + NODE_H / 2 + pad;
    return `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
  }, [positioned, NODE_W, NODE_H]);

  // Position lookup
  const posMap = useMemo(() => {
    const m = new Map<string, { cx: number; cy: number }>();
    for (const n of positioned) m.set(n.id, { cx: n.cx, cy: n.cy });
    return m;
  }, [positioned]);

  // Connections
  const connectedTo = useMemo(() => {
    if (!hoveredNode && !selectedNode) return new Set<string>();
    const id = hoveredNode ?? selectedNode?.id;
    if (!id) return new Set<string>();
    const s = new Set<string>();
    for (const e of edges) {
      if (e.source === id) s.add(e.target);
      if (e.target === id) s.add(e.source);
    }
    return s;
  }, [hoveredNode, selectedNode, edges]);

  const connectionMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const e of edges) {
      if (!map.has(e.source)) map.set(e.source, []);
      if (!map.has(e.target)) map.set(e.target, []);
      map.get(e.source)!.push(e.target);
      map.get(e.target)!.push(e.source);
    }
    return map;
  }, [edges]);

  // Pan/zoom
  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom(z => Math.max(0.2, Math.min(3, z * (e.deltaY > 0 ? 0.92 : 1.08))));
  }, []);
  const onDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    dragging.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  }, []);
  const onMove = useCallback((e: React.MouseEvent) => {
    if (!dragging.current) return;
    setPan(p => ({ x: p.x + e.clientX - lastMouse.current.x, y: p.y + e.clientY - lastMouse.current.y }));
    lastMouse.current = { x: e.clientX, y: e.clientY };
  }, []);
  const onUp = useCallback(() => { dragging.current = false; }, []);

  // ── Render states ──────────────────────────────────────────────────────
  if (loading) return (
    <div>
      <SectionTitle>Domain Graph</SectionTitle>
      <div className="flex items-center justify-center" style={{ height: "calc(100vh - 200px)" }}>
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 border-2 border-foreground-dim border-t-transparent animate-spin" style={{ borderRadius: 9999 }} />
          <span className="text-[13px] font-mono text-foreground-dim">Loading graph...</span>
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div>
      <SectionTitle>Domain Graph</SectionTitle>
      <div className="flex items-center justify-center py-20">
        <span className="text-[14px] font-mono text-error">{error}</span>
      </div>
    </div>
  );

  if (nodes.length === 0) return (
    <div>
      <SectionTitle>Domain Graph</SectionTitle>
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <span className="text-[15px] text-foreground-muted">No concepts yet</span>
          <span className="text-[13px] text-foreground-dim">Run domain setup to populate the graph.</span>
        </div>
      </div>
    </div>
  );

  const activeId = hoveredNode ?? selectedNode?.id ?? null;

  return (
    <div>
      <SectionTitle>Domain Graph <Badge health={85}>{nodes.length} NODES</Badge></SectionTitle>

      {/* ── SVG Canvas ───────────────────────────────────────────── */}
      <div
        ref={containerRef}
        className="border border-border bg-background relative overflow-hidden select-none"
        style={{ height: "calc(100vh - 260px)", minHeight: 500, cursor: dragging.current ? "grabbing" : "grab" }}
        onWheel={onWheel}
        onMouseDown={onDown}
        onMouseMove={onMove}
        onMouseUp={onUp}
        onMouseLeave={onUp}
      >
        <svg
          viewBox={viewBox}
          className="w-full h-full"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "center" }}
        >
          {/* ── Layer row labels ───────────────────────────────── */}
          {(() => {
            const seen = new Set<string>();
            return positioned.map(n => {
              if (seen.has(n.layer)) return null;
              seen.add(n.layer);
              const minX = Math.min(...positioned.filter(p => p.layer === n.layer).map(p => p.cx)) - NODE_W / 2;
              return (
                <g key={`label-${n.layer}`}>
                  <text
                    x={minX - 24}
                    y={n.cy + 4}
                    textAnchor="end"
                    fill="#71717A"
                    style={{ font: "600 14px 'IBM Plex Mono', monospace", letterSpacing: "0.08em" }}
                  >
                    {LAYER_SHORT[n.layer] ?? n.layer}
                  </text>
                </g>
              );
            });
          })()}

          {/* ── Edges ──────────────────────────────────────────── */}
          {edges.map(e => {
            const from = posMap.get(e.source);
            const to = posMap.get(e.target);
            if (!from || !to) return null;

            const isActive = activeId === e.source || activeId === e.target;
            const isDimmed = activeId !== null && !isActive;
            const midY = (from.cy + to.cy) / 2;

            return (
              <path
                key={`${e.source}-${e.target}`}
                d={`M${from.cx} ${from.cy + NODE_H / 2} C ${from.cx} ${midY}, ${to.cx} ${midY}, ${to.cx} ${to.cy - NODE_H / 2}`}
                fill="none"
                stroke={isActive ? "#A1A1AA" : "#2A2A2E"}
                strokeWidth={isActive ? 2 : 1}
                opacity={isDimmed ? 0.08 : isActive ? 0.7 : 0.3}
                strokeDasharray={isActive ? undefined : "6 4"}
              />
            );
          })}

          {/* ── Nodes ─────────────────────────────────────────── */}
          {positioned.map(node => {
            const health = STATUS_HEALTH[node.status] ?? 50;
            const isHovered = hoveredNode === node.id;
            const isSelected = selectedNode?.id === node.id;
            const isConnected = connectedTo.has(node.id);
            const isDimmed = activeId !== null && !isHovered && !isSelected && !isConnected;
            const conns = connectionMap.get(node.id)?.length ?? 0;

            return (
              <g
                key={node.id}
                opacity={isDimmed ? 0.15 : 1}
                style={{ transition: "opacity 0.2s ease" }}
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
                onClick={(e) => { e.stopPropagation(); setSelectedNode(isSelected ? null : node); }}
                className="cursor-pointer"
              >
                <foreignObject
                  x={node.cx - NODE_W / 2}
                  y={node.cy - NODE_H / 2}
                  width={NODE_W}
                  height={NODE_H}
                >
                  <div
                    className="w-full h-full flex items-center gap-3 px-4"
                    style={{
                      ...thermalStyle(health, node.isDomain ? 5000 : 12000),
                      opacity: node.isDomain ? 1 : 0.45,
                      outline: isSelected ? "2px solid #F0F0F2" : isHovered ? "2px solid #71717A" : "none",
                      outlineOffset: -2,
                    }}
                  >
                    <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                      <span className="text-[14px] font-medium text-white drop-shadow-sm truncate" style={{ lineHeight: 1.2 }}>
                        {node.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-semibold text-white/70 uppercase tracking-wider">
                          {LAYER_SHORT[node.layer] ?? node.layer}
                        </span>
                        <span className="text-[11px] font-mono text-white/50">·</span>
                        <span className="text-[11px] font-mono text-white/60">
                          {STATUS_LABEL[node.status] ?? node.status}
                        </span>
                      </div>
                    </div>
                    {conns > 0 && (
                      <div className="flex flex-col items-center shrink-0">
                        <span className="text-[16px] font-mono font-medium text-white/80">{conns}</span>
                        <span className="text-[8px] font-mono text-white/40 uppercase">links</span>
                      </div>
                    )}
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>

        {/* ── Controls ────────────────────────────────────────── */}
        <div className="absolute bottom-4 right-4 flex flex-col gap-1">
          <button onClick={() => setZoom(z => Math.min(3, z * 1.25))} className="size-9 bg-surface border border-border flex items-center justify-center text-foreground-muted hover:text-foreground text-[18px] font-mono">+</button>
          <button onClick={() => setZoom(z => Math.max(0.2, z * 0.75))} className="size-9 bg-surface border border-border flex items-center justify-center text-foreground-muted hover:text-foreground text-[18px] font-mono">−</button>
          <button onClick={() => { setZoom(0.85); setPan({ x: 0, y: 0 }); }} className="size-9 bg-surface border border-border flex items-center justify-center text-foreground-dim hover:text-foreground text-[11px] font-mono">FIT</button>
        </div>

        {/* ── Layer legend ─────────────────────────────────────── */}
        <div className="absolute top-4 left-4 flex flex-col gap-1.5">
          {["foundation", "strategy", "execution", "monitoring", "growth", "innovation"].map(layer => {
            const count = positioned.filter(n => n.layer === layer).length;
            if (count === 0) return null;
            return (
              <div key={layer} className="flex items-center gap-2 bg-background/90 px-3 py-1.5 border border-border-subtle">
                <span className="inline-block" style={{ ...thermalStyle(80 - (LAYER_ORDER[layer] ?? 0) * 8, 4000), width: 12, height: 12, backgroundSize: "200% 200%", flexShrink: 0 }} />
                <span className="text-[11px] font-mono font-semibold text-foreground-dim uppercase tracking-wider">{LAYER_SHORT[layer]}</span>
                <span className="text-[12px] font-mono text-foreground ml-1 tabular-nums">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Detail panel below canvas ─────────────────────────── */}
      {selectedNode && (() => {
        const health = STATUS_HEALTH[selectedNode.status] ?? 50;
        const conns = connectionMap.get(selectedNode.id) ?? [];
        const connNodes = nodes.filter(n => conns.includes(n.id));
        return (
          <div className="mt-3 border border-border bg-surface p-6">
            <div className="flex gap-5">
              <div className="shrink-0" style={{ ...thermalStyle(health), width: 64, height: 64 }} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <span className="text-[18px] font-medium text-foreground">{selectedNode.label}</span>
                  <span className="text-[11px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 border border-border text-foreground-dim">
                    {STATUS_LABEL[selectedNode.status] ?? selectedNode.status}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[12px] font-mono text-foreground-dim mb-3">
                  <span>{LAYER_SHORT[selectedNode.layer]} layer</span>
                  <span>·</span>
                  <span>{selectedNode.domains.join(", ")}</span>
                  <span>·</span>
                  <span>{selectedNode.keywords.length} keywords</span>
                  <span>·</span>
                  <span>{conns.length} connections</span>
                </div>
                {selectedNode.description && (
                  <p className="text-[14px] text-foreground-muted leading-relaxed mb-4 max-w-[640px]">{selectedNode.description}</p>
                )}
                {selectedNode.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {selectedNode.keywords.slice(0, 16).map(kw => (
                      <span key={kw} className="text-[11px] font-mono text-foreground-dim px-2 py-0.5 bg-background border border-border-subtle">{kw}</span>
                    ))}
                    {selectedNode.keywords.length > 16 && <span className="text-[11px] font-mono text-foreground-dim px-2 py-0.5">+{selectedNode.keywords.length - 16}</span>}
                  </div>
                )}
                {connNodes.length > 0 && (
                  <div>
                    <span className="text-[10px] font-mono font-semibold text-foreground-dim uppercase tracking-wider block mb-2">CONNECTED</span>
                    <div className="flex flex-wrap gap-2">
                      {connNodes.map(cn => (
                        <button
                          key={cn.id}
                          onClick={() => setSelectedNode(cn)}
                          className="flex items-center gap-2 px-3 py-1.5 border border-border-subtle bg-background hover:bg-surface-raised transition-colors"
                        >
                          <span className="inline-block" style={thermalDotStyle(STATUS_HEALTH[cn.status] ?? 50)} />
                          <span className="text-[13px] font-mono text-foreground">{cn.label}</span>
                          <span className="text-[10px] font-mono text-foreground-dim">{LAYER_SHORT[cn.layer]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <button onClick={() => setSelectedNode(null)} className="text-foreground-dim hover:text-foreground text-[16px] shrink-0 self-start">✕</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export function ThermalEditorial({
  sub,
  domainSlug,
  signals = DEFAULT_SIGNALS,
  layers = DEFAULT_LAYERS,
  concepts = DEFAULT_CONCEPTS,
}: ThermalEditorialProps) {
  return (
    <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
      <style dangerouslySetInnerHTML={{ __html: THERMAL_CSS }} />

      {sub === "overview" && <OverviewView layers={layers} concepts={concepts} signals={signals} />}
      {sub === "pipeline" && <PipelineView layers={layers} concepts={concepts} />}
      {sub === "stack" && <StackView layers={layers} />}
      {sub === "loom" && <LoomView layers={layers} />}
      {sub === "graph" && <GraphView domainSlug={domainSlug} />}
    </div>
  );
}
