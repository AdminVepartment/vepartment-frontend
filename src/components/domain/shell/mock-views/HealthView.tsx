"use client";

import { cn } from "@/lib/utils";

export type HealthSub = "pipeline" | "stack" | "loom";

const LAYERS = [
  { id: "foundation", short: "FDN", label: "Foundation", role: "enforces",  color: "#64748B", health: 96 },
  { id: "strategy",   short: "STR", label: "Strategy",   role: "plans",     color: "#D4D4D8", health: 82 },
  { id: "execution",  short: "EXE", label: "Execution",  role: "runs",      color: "#22C55E", health: 88 },
  { id: "monitoring", short: "MON", label: "Monitoring",  role: "observes",  color: "#F59E0B", health: 74 },
  { id: "growth",     short: "GRW", label: "Growth",     role: "optimises", color: "#3B82F6", health: 68 },
  { id: "innovation", short: "INV", label: "Innovation",  role: "discovers", color: "#A21CAF", health: 54 },
];

export function HealthView({ sub }: { sub: HealthSub }) {
  if (sub === "pipeline") return <HealthPipeline />;
  if (sub === "stack") return <HealthStack />;
  return <HealthLoom />;
}

function HealthPipeline() {
  const concepts = ["brand-voice", "positioning", "persona", "messaging", "editorial"];
  return (
    <div className="flex-1 overflow-auto p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-1.5">
        <h2 className="text-[22px] font-medium tracking-tight text-foreground">Domain Pipeline</h2>
        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-px border border-border text-foreground-muted">live</span>
      </div>
      <p className="text-[13px] text-foreground-muted mb-5 max-w-[560px]">Concepts moving through the 6 agent layers.</p>

      <div className="flex gap-0 mb-4">
        {LAYERS.map((l, i) => (
          <div key={l.id} className={cn("flex-1 p-3.5 bg-surface", i < 5 && "border-r border-border-subtle")} style={{ borderTop: `2px solid ${l.color}` }}>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-foreground-dim tracking-wider">{l.short}</span>
              <div className="flex-1" />
              <span className="text-[10px] font-mono text-foreground-muted">{l.health}</span>
            </div>
            <div className="text-[13px] font-medium mt-1.5">{l.label}</div>
            <div className="text-[11px] text-foreground-muted mt-0.5">{l.role}</div>
          </div>
        ))}
      </div>

      {concepts.map((concept, ci) => (
        <div key={concept} className="flex items-stretch border-b border-border-subtle">
          <div className="w-[140px] py-3 pr-3.5 shrink-0">
            <div className="text-[12px] font-mono">{concept}</div>
            <div className="text-[10px] font-mono text-foreground-dim mt-0.5">v{1 + ci}.{ci * 2}</div>
          </div>
          {LAYERS.map((l, li) => {
            const cell = li <= ci ? "passed" : li === ci + 1 ? "active" : "pending";
            return (
              <div key={l.id} className="flex-1 py-3 px-3 border-l border-border-subtle flex items-center min-h-[44px]">
                {cell === "passed" && <span className="w-2 h-2" style={{ backgroundColor: l.color }} />}
                {cell === "active" && (
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 animate-pulse" style={{ backgroundColor: l.color, borderRadius: 9999 }} />
                    <span className="text-[10px] font-mono" style={{ color: l.color }}>running</span>
                  </span>
                )}
                {cell === "pending" && <span className="text-[10px] font-mono text-foreground-dim">—</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function HealthStack() {
  const samples: Record<string, string[]> = {
    foundation: ["rule.brand-voice", "rule.color-system", "rule.editorial"],
    strategy:   ["plan/voice-v4 approved", "plan/positioning in review"],
    execution:  ["step 3/5 · writer.brand.01", "step 1/4 · researcher.brand"],
    monitoring: ["drift positioning −0.22", "voice nominal"],
    growth:     ["prop: tighten tone rules", "prop: widen persona"],
    innovation: ["signal: developer-audience voice"],
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="px-8 py-5 border-b border-border-subtle">
        <h2 className="text-[22px] font-medium tracking-tight text-foreground">Layer Stack</h2>
        <p className="text-[13px] text-foreground-muted mt-1">Real-time state of each agent layer.</p>
      </div>
      {LAYERS.map((l, i) => (
        <div key={l.id} className="flex items-stretch border-b border-border-subtle min-h-[80px]">
          <div className="w-12 shrink-0" style={{ backgroundColor: l.color }} />
          <div className="w-[180px] shrink-0 px-4.5 py-3.5 border-r border-border-subtle">
            <div className="text-os-title-sm text-foreground-muted">L{i + 1} · {l.short}</div>
            <div className="text-[16px] font-medium mt-1.5">{l.label}</div>
            <div className="text-[12px] text-foreground-muted mt-0.5">{l.role}</div>
          </div>
          <div className="flex-1 px-4.5 py-3.5 flex flex-col gap-1.5">
            {(samples[l.id] ?? []).map((s, j) => (
              <div key={j} className={cn("text-[11px] font-mono", j === 0 ? "text-foreground" : "text-foreground-muted")}>· {s}</div>
            ))}
          </div>
          <div className="w-[180px] shrink-0 px-4.5 py-3.5 border-l border-border-subtle">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-foreground-dim">HEALTH</span>
              <div className="flex-1" />
              <span className="text-[12px] font-mono">{l.health}</span>
            </div>
            <div className="h-0.5 bg-border mt-1.5">
              <div className="h-full" style={{ width: `${l.health}%`, backgroundColor: l.color }} />
            </div>
            <div className="text-[10px] font-mono text-foreground-dim mt-1.5">{l.health > 90 ? "nominal" : l.health > 70 ? "watch" : "attention"}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function HealthLoom() {
  const threads = [
    { title: "Constraint · voice rules", a: 0, b: 1, y: 72 },
    { title: "Operational · writer / samples", a: 2, b: 3, y: 124 },
    { title: "Replanning · drift", a: 3, b: 1, y: 178 },
    { title: "Improvement · tone", a: 4, b: 1, y: 232 },
    { title: "Evolution · dev audience", a: 5, b: 1, y: 286 },
  ];
  const colX = (i: number) => 100 + i * 160;
  const layerSamples = [["rule.brand", "rule.color"], ["plan.voice", "plan.pos"], ["step 3/5", "step 1/4"], ["drift−0.22", "voice ok"], ["prop.tone", "prop.prs"], ["sig.devs"]];

  return (
    <div className="flex-1 relative overflow-hidden">
      <div className="px-8 py-5">
        <h2 className="text-[22px] font-medium tracking-tight text-foreground">Loop Loom</h2>
        <p className="text-[13px] text-foreground-muted mt-1">5 feedback loops weaving between layers.</p>
      </div>
      <svg className="absolute inset-0 pointer-events-none" width="100%" height="100%">
        {threads.map((t, i) => {
          const x1 = colX(t.a), x2 = colX(t.b), mx = (x1 + x2) / 2;
          return (
            <g key={i}>
              <path d={`M${x1} ${t.y} C ${mx} ${t.y - 22}, ${mx} ${t.y + 22}, ${x2} ${t.y}`} stroke={LAYERS[t.a].color} strokeWidth={1} fill="none" opacity={0.55} />
              <circle cx={x1} cy={t.y} r={3} fill={LAYERS[t.a].color} />
              <circle cx={x2} cy={t.y} r={3} fill={LAYERS[t.b].color} />
              <text x={(Math.min(x1, x2) + Math.max(x1, x2)) / 2} y={t.y - 8} textAnchor="middle" fill="#8E8E96" style={{ font: "400 10px/1 var(--font-mono)" }}>{t.title}</text>
            </g>
          );
        })}
      </svg>
      {LAYERS.map((l, i) => (
        <div key={l.id} className="absolute" style={{ left: colX(i) - 50, top: 100, width: 100 }}>
          <div className="h-[30px] border-l border-r border-border bg-surface grid place-items-center" style={{ borderTop: `2px solid ${l.color}` }}>
            <span className="text-os-title-sm">{l.short}</span>
          </div>
          <div className="min-h-[360px] border-l border-r border-b border-border bg-background-deep p-2.5">
            {layerSamples[i].map((s, j) => (
              <div key={j} className="text-[10px] font-mono text-foreground-muted">{s}</div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Activity View ─────────────────────────────────────────────────────────

const ACTIVITY_LOG = [
  { time: "2m ago",  who: "planner.brand",    action: "submitted draft v4 of positioning", concept: "positioning" },
  { time: "8m ago",  who: "writer.brand.01",  action: "completed A/B sample texts (12 outputs each)", concept: "messaging" },
  { time: "14m ago", who: "you",              action: "opened task BR-142 — rewrite positioning for developers", concept: "positioning" },
  { time: "1h ago",  who: "auditor.brand",    action: "audit passed — category copy aligns with positioning v3", concept: "positioning" },
  { time: "2h ago",  who: "scout.brand",      action: "new signal detected — developer-audience voice variant", concept: "brand-voice" },
  { time: "3h ago",  who: "planner.brand",    action: "approved brand-voice v4 as source of truth", concept: "brand-voice" },
  { time: "6h ago",  who: "monitor.brand",    action: "drift alert — positioning divergence −0.22 from approved", concept: "positioning" },
  { time: "1d ago",  who: "optimiser.brand",  action: "proposed: tighten tone ruleset (−0.1 looseness)", concept: "brand-voice" },
];

export function ActivityView() {
  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-[680px] mx-auto py-8 px-6">
        <h2 className="text-[22px] font-medium tracking-tight text-foreground mb-1">Activity</h2>
        <p className="text-[13px] text-foreground-muted mb-6">Everything that happened in this domain.</p>
        <div className="flex flex-col">
          {ACTIVITY_LOG.map((entry, i) => (
            <div key={i} className="flex gap-4 py-3 border-b border-border-subtle">
              <span className="text-[11px] font-mono text-foreground-dim w-16 shrink-0 pt-0.5">{entry.time}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {entry.who !== "you" && <span className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: "#22C55E", borderRadius: 9999 }} />}
                  <span className="text-[11px] font-mono text-foreground">{entry.who}</span>
                </div>
                <p className="text-[13px] text-foreground-muted mt-0.5">{entry.action}</p>
              </div>
              <span className="text-[11px] font-mono text-foreground-dim shrink-0 pt-0.5">{entry.concept}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
