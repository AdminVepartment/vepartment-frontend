"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  IconWand, IconZap, IconGauge, IconActivity,
  IconArrowRight, IconArrowRightLeft, IconCheckCircle,
  IconTarget, IconTrendingUp, IconLightbulb, IconBot,
  IconRadar, IconRepeat2, IconPlay, IconCompass,
  IconShield, IconFileText, IconCalendar, IconBrain,
  IconSparkles, IconLayers, IconChevronRight, IconSend,
  IconMessage, IconPanelRight, IconClock, IconHash,
  IconCircleDot, IconAlertCircle, IconCheck,
} from "@/components/icons";

/* ═══════════════════════════════════════════════════════════════════════════
   Domain Architecture Concept — 3-Zone Model
   Studio  ·  Action Center  ·  Control Room

   Layout shell: Left Rail (contextual) + Center Canvas + Right Chat (Ori)
   ═══════════════════════════════════════════════════════════════════════════ */

type Zone = "overview" | "studio" | "runway" | "editorial";
type Maturity = "new" | "active" | "mature";

/* ── Zone definitions ──────────────────────────────────────────────────── */

const ZONES = [
  {
    id: "studio" as const,
    label: "STUDIO",
    subtitle: "Build It",
    color: "#00C8FF",
    hasLevel: "1-2",
    icon: IconWand,
    description: "Foundation & Strategy. Define, design, set up the domain.",
    mindset: "Creative Director",
    frequency: "Heavy at start, revisited when pivoting",
    modules: [
      { name: "Brand Brief", desc: "Core identity, audience, positioning", icon: IconFileText },
      { name: "Concept Studio (V2)", desc: "AI co-creation — generate, review, approve", icon: IconSparkles },
      { name: "Strategy Canvas", desc: "Positioning map, competitive landscape", icon: IconCompass },
      { name: "Knowledge Graph", desc: "Concept map, keyword clusters", icon: IconBrain },
      { name: "Agent Config", desc: "Deploy agents per HAS layer", icon: IconBot },
      { name: "Asset Library", desc: "Approved outputs — source of truth", icon: IconLayers },
    ],
    // Left rail items for this zone
    railItems: [
      { label: "Brand Identity", type: "concept" as const, status: "approved" as const },
      { label: "Voice & Tone", type: "concept" as const, status: "approved" as const },
      { label: "Visual Language", type: "concept" as const, status: "draft" as const },
      { label: "Target Audience", type: "concept" as const, status: "approved" as const },
      { label: "Competitor Analysis", type: "concept" as const, status: "pending" as const },
      { label: "Brand Archetype", type: "concept" as const, status: "approved" as const },
      { label: "Messaging Framework", type: "concept" as const, status: "draft" as const },
      { label: "Content Pillars", type: "concept" as const, status: "pending" as const },
    ],
    railTitle: "CONCEPTS",
    railSubtitle: "5/8 approved",
  },
  {
    id: "runway" as const,
    label: "RUNWAY",
    subtitle: "Launch It",
    color: "#F59E0B",
    hasLevel: "3-4",
    icon: IconZap,
    description: "Execution & Production. Tasks, campaigns, publishing.",
    mindset: "Operations Manager",
    frequency: "Daily / weekly — main workspace",
    modules: [
      { name: "Task Queue", desc: "AI-generated + scheduled tasks", icon: IconCheckCircle },
      { name: "Content Pipeline", desc: "Draft > Review > Approve > Publish", icon: IconArrowRightLeft },
      { name: "Campaign Manager", desc: "Active campaigns — launch, track", icon: IconTarget },
      { name: "Publishing Hub", desc: "Schedule to channels", icon: IconCalendar },
      { name: "Agent Runs", desc: "Trigger execution agents", icon: IconPlay },
      { name: "Quick Actions", desc: "One-click workflows", icon: IconRepeat2 },
    ],
    railItems: [
      { label: "Write blog: Brand Voice Guide", type: "task" as const, status: "active" as const },
      { label: "Social batch: Q2 launch", type: "task" as const, status: "active" as const },
      { label: "Review: email sequence draft", type: "task" as const, status: "pending" as const },
      { label: "Publish: case study v2", type: "task" as const, status: "pending" as const },
      { label: "Generate: weekly report", type: "task" as const, status: "scheduled" as const },
      { label: "A/B test: landing headline", type: "task" as const, status: "scheduled" as const },
      { label: "Update: competitor brief", type: "task" as const, status: "completed" as const },
      { label: "Draft: partnership pitch", type: "task" as const, status: "completed" as const },
    ],
    railTitle: "TASK QUEUE",
    railSubtitle: "2 active, 2 pending",
  },
  {
    id: "editorial" as const,
    label: "EDITORIAL",
    subtitle: "Review & Curate",
    color: "#22C55E",
    hasLevel: "5-6",
    icon: IconGauge,
    description: "Monitoring + Growth. Performance, opportunities, experiments.",
    mindset: "Strategic Analyst",
    frequency: "Weekly reviews, always-on alerts",
    modules: [
      { name: "Performance", desc: "KPIs, brand health radar", icon: IconActivity },
      { name: "Alerts", desc: "Anomalies, what needs attention", icon: IconShield },
      { name: "Growth Engine", desc: "AI-spotted opportunities", icon: IconTrendingUp },
      { name: "Experiment Lab", desc: "A/B tests, new angles", icon: IconLightbulb },
      { name: "Opportunity Radar", desc: "Trends, gaps, expansion", icon: IconRadar },
      { name: "Agent Reports", desc: "Growth & Innovation outputs", icon: IconBot },
    ],
    railItems: [
      { label: "Brand Health: 73/100", type: "kpi" as const, status: "good" as const },
      { label: "Voice Consistency: 81%", type: "kpi" as const, status: "good" as const },
      { label: "Content Coverage: 45%", type: "kpi" as const, status: "warning" as const },
      { label: "Audience Reach: +12%", type: "kpi" as const, status: "good" as const },
      { label: "Keyword gap detected", type: "alert" as const, status: "new" as const },
      { label: "Competitor launched campaign", type: "alert" as const, status: "new" as const },
      { label: "Blog traffic dropped 8%", type: "alert" as const, status: "warning" as const },
      { label: "Social engagement up 22%", type: "alert" as const, status: "good" as const },
    ],
    railTitle: "SIGNALS",
    railSubtitle: "2 alerts, 4 KPIs",
  },
];

const FLOWS = [
  { from: "studio", to: "runway", label: "Strategy defined", desc: "Approved concepts flow to the Runway queue" },
  { from: "runway", to: "editorial", label: "Results launched", desc: "Published output feeds Editorial tracking" },
  { from: "editorial", to: "runway", label: "Opportunity spotted", desc: "Growth insight becomes a Runway task" },
  { from: "editorial", to: "studio", label: "Pivot needed", desc: "Data shows strategy needs revision" },
];

const LANDING_RULES: Record<Maturity, { zone: string; reason: string }> = {
  new: { zone: "STUDIO", reason: "Domain needs foundation — brief, concepts, agent setup" },
  active: { zone: "RUNWAY", reason: "Strategy defined — launch and execute" },
  mature: { zone: "EDITORIAL", reason: "Running well — review, curate, and grow" },
};

const ORCHESTRATOR_SIGNALS = [
  { signal: "Brief incomplete", source: "Studio", action: "Block Runway until foundation is set" },
  { signal: "3 tasks overdue", source: "Runway", action: "Surface alert in Editorial" },
  { signal: "Brand health dropped 15%", source: "Editorial", action: "Suggest strategy revision in Studio" },
  { signal: "New keyword cluster found", source: "Editorial", action: "Create campaign task in Runway" },
  { signal: "All concepts approved", source: "Studio", action: "Auto-populate Runway task queue" },
  { signal: "Campaign completed", source: "Runway", action: "Trigger Editorial performance analysis" },
];

/* ── Status dot colors ─────────────────────────────────────────────────── */

function statusColor(status: string) {
  switch (status) {
    case "approved": case "completed": case "good": return "bg-success";
    case "active": case "new": return "bg-primary";
    case "draft": case "pending": case "scheduled": return "bg-foreground-dim";
    case "warning": return "bg-warning";
    default: return "bg-foreground-dim";
  }
}

/* ── Single unified chat (Ori sees everything, one conversation) ────────── */

const CHAT_MESSAGES: Array<{ role: "ori" | "user"; text: string; zone?: string }> = [
  { role: "ori", text: "I've analyzed your brief. Brand voice is strong but Visual Language needs more definition. Want me to generate 3 directions?", zone: "studio" },
  { role: "user", text: "Yes, focus on minimalist and technical aesthetic" },
  { role: "ori", text: "Done — 3 variants generated and scored. Variant 2 scored highest (8.7/10) against your brand archetype. I've added it to the approval queue.", zone: "studio" },
  { role: "user", text: "Approved. What's the status on this week's tasks?" },
  { role: "ori", text: "2 tasks active on the Runway. The blog draft scored 8.2/10 on voice consistency. Social batch has 4 headlines that need adjustment — too casual for your brand.", zone: "runway" },
  { role: "user", text: "Fix the headlines and schedule them" },
  { role: "ori", text: "Rewritten and queued for Thursday. Meanwhile, Editorial flagged content coverage at 45% — you're missing 4 keyword clusters. Competitors aren't covering 'AI governance frameworks' (2.4K/mo search volume). Want me to create a campaign?", zone: "editorial" },
  { role: "user", text: "Yes, create that campaign" },
  { role: "ori", text: "Created: 'AI Governance Frameworks' campaign launched to Runway with 6 content tasks. I pulled keyword data from Editorial and strategy constraints from Studio to scope it.", zone: "runway" },
];

/* ═══════════════════════════════════════════════════════════════════════════ */

export default function DomainArchitecturePage() {
  const [activeZone, setActiveZone] = useState<Zone>("studio");
  const [maturity, setMaturity] = useState<Maturity>("active");
  const [hoveredFlow, setHoveredFlow] = useState<number | null>(null);
  const [selectedRailItem, setSelectedRailItem] = useState(0);
  const [chatOpen, setChatOpen] = useState(true);

  const zone = ZONES.find(z => z.id === activeZone);

  return (
    <div className="h-screen flex flex-col bg-background text-foreground overflow-hidden">

      {/* ── Top bar ─────────────────────────────────────────────────── */}
      <header className="border-b border-border bg-surface px-4 py-2.5 flex items-center gap-4 shrink-0">
        {/* Domain name */}
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 bg-surface-raised border border-border flex items-center justify-center">
            <span className="text-[9px] font-mono font-bold text-primary">BR</span>
          </div>
          <div>
            <p className="text-body-sm text-foreground font-medium">Branding</p>
            <p className="text-label-sm text-foreground-dim">vepartment.com</p>
          </div>
        </div>

        <div className="w-px h-6 bg-border mx-1" />

        {/* Zone tabs */}
        <div className="flex items-center gap-0.5 flex-1">
          {ZONES.map(z => {
            const Icon = z.icon;
            const isActive = activeZone === z.id;
            return (
              <button
                key={z.id}
                onClick={() => { setActiveZone(z.id); setSelectedRailItem(0); }}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors",
                  isActive
                    ? "text-foreground bg-surface-raised"
                    : "text-foreground-dim hover:text-foreground",
                )}
              >
                <Icon size={12} style={isActive ? { color: z.color } : undefined} />
                {z.label}
              </button>
            );
          })}

          <div className="flex-1" />

          {/* Overview toggle */}
          <button
            onClick={() => setActiveZone(activeZone === "overview" ? "studio" : "overview")}
            className={cn(
              "px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors border",
              activeZone === "overview"
                ? "border-primary text-primary bg-primary/5"
                : "border-border text-foreground-dim hover:text-foreground",
            )}
          >
            ARCHITECTURE
          </button>

          {/* Chat toggle */}
          <button
            onClick={() => setChatOpen(!chatOpen)}
            className={cn(
              "px-2 py-1.5 transition-colors",
              chatOpen ? "text-primary" : "text-foreground-dim hover:text-foreground",
            )}
          >
            <IconPanelRight size={14} />
          </button>
        </div>
      </header>

      {/* ── Main body: 3-panel layout ──────────────────────────────── */}
      {activeZone !== "overview" && zone && (
        <div className="flex flex-1 min-h-0 overflow-hidden">

          {/* ── LEFT RAIL — contextual per zone ────────────────────── */}
          <aside className="w-56 shrink-0 border-r border-border bg-surface flex flex-col overflow-hidden">
            {/* Rail header */}
            <div className="px-3 py-2.5 border-b border-border shrink-0">
              <div className="flex items-center justify-between">
                <p className="text-os-title-sm" style={{ color: zone.color }}>{zone.railTitle}</p>
                <span className="text-label-sm text-foreground-dim">{zone.railSubtitle}</span>
              </div>
            </div>

            {/* Rail items */}
            <div className="flex-1 overflow-y-auto">
              {zone.railItems.map((item, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedRailItem(i)}
                  className={cn(
                    "w-full text-left px-3 py-2 border-b border-border-subtle flex items-center gap-2.5 transition-colors",
                    selectedRailItem === i
                      ? "bg-surface-raised"
                      : "hover:bg-surface-raised/50",
                  )}
                >
                  <div className={cn("w-1.5 h-1.5 shrink-0", statusColor(item.status))} />
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      "text-[11px] truncate",
                      selectedRailItem === i ? "text-foreground" : "text-foreground-muted",
                    )}>
                      {item.label}
                    </p>
                    <p className="text-[8px] font-mono text-foreground-dim uppercase">{item.status}</p>
                  </div>
                </button>
              ))}
            </div>

            {/* Rail footer — zone-specific action */}
            <div className="shrink-0 border-t border-border p-3">
              <button
                className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 border text-[10px] font-mono transition-colors"
                style={{ borderColor: `${zone.color}40`, color: zone.color }}
              >
                {zone.id === "studio" && <><IconSparkles size={10} /> New Concept</>}
                {zone.id === "runway" && <><IconZap size={10} /> New Task</>}
                {zone.id === "editorial" && <><IconRadar size={10} /> Run Scan</>}
              </button>
            </div>
          </aside>

          {/* ── CENTER CANVAS — main content ───────────────────────── */}
          <main className="flex-1 min-w-0 overflow-y-auto bg-background">
            {/* Canvas header */}
            <div className="border-b border-border px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                {(() => {
                  const Icon = zone.icon;
                  return <Icon size={14} style={{ color: zone.color }} />;
                })()}
                <div>
                  <p className="text-body-md text-foreground font-medium">
                    {zone.railItems[selectedRailItem]?.label ?? zone.label}
                  </p>
                  <p className="text-label-sm text-foreground-dim">
                    {zone.id === "studio" && "Concept detail — edit, review, approve"}
                    {zone.id === "runway" && "Task detail — launch, track, publish"}
                    {zone.id === "editorial" && "Signal detail — review, curate, refine"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="text-[8px] font-mono px-2 py-0.5 border uppercase"
                  style={{ borderColor: `${zone.color}30`, color: zone.color }}
                >
                  {zone.railItems[selectedRailItem]?.status}
                </span>
              </div>
            </div>

            {/* Canvas body — zone-specific mock content */}
            <div className="p-5 space-y-4">

              {/* Studio canvas */}
              {zone.id === "studio" && (
                <>
                  {/* Module grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border">
                    {zone.modules.map((mod, i) => {
                      const ModIcon = mod.icon;
                      return (
                        <div key={i} className="bg-surface p-4 space-y-2">
                          <div className="flex items-center gap-2">
                            <ModIcon size={12} style={{ color: zone.color }} />
                            <p className="text-body-sm text-foreground font-medium">{mod.name}</p>
                          </div>
                          <p className="text-label-md text-foreground-dim">{mod.desc}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Concept preview area */}
                  <div className="border border-border bg-surface p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <IconSparkles size={14} style={{ color: zone.color }} />
                      <p className="text-os-title-sm" style={{ color: zone.color }}>CONCEPT CANVAS</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[1, 2, 3].map(n => (
                        <div key={n} className="border border-border-subtle bg-background aspect-[4/3] flex items-center justify-center">
                          <div className="text-center">
                            <div className="w-12 h-12 border border-border mx-auto mb-2 flex items-center justify-center">
                              <IconWand size={16} className="text-foreground-dim" />
                            </div>
                            <p className="text-label-sm text-foreground-dim">Variant {n}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Approval bar */}
                  <div className="border border-border bg-surface p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <IconCheckCircle size={14} className="text-success" />
                      <span className="text-body-sm text-foreground-muted">5 of 8 concepts approved</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="px-3 py-1 border border-success/40 text-success text-[10px] font-mono">Approve</button>
                      <button className="px-3 py-1 border border-border text-foreground-dim text-[10px] font-mono">Reject</button>
                    </div>
                  </div>
                </>
              )}

              {/* Action Center canvas */}
              {zone.id === "runway" && (
                <>
                  {/* Pipeline stages */}
                  <div className="border border-border bg-surface">
                    <div className="px-4 py-2.5 border-b border-border">
                      <p className="text-os-title-sm" style={{ color: zone.color }}>CONTENT PIPELINE</p>
                    </div>
                    <div className="grid grid-cols-4 gap-px bg-border">
                      {["Draft", "Review", "Approved", "Published"].map((stage, i) => (
                        <div key={stage} className="bg-surface p-3 text-center">
                          <p className="text-os-title-sm text-foreground-dim">{stage}</p>
                          <p className="text-data-lg font-mono mt-1" style={{ color: i < 2 ? zone.color : i === 2 ? "#22C55E" : "#A1A1AA" }}>
                            {[3, 2, 5, 12][i]}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Active tasks */}
                  <div className="border border-border bg-surface">
                    <div className="px-4 py-2.5 border-b border-border flex items-center justify-between">
                      <p className="text-os-title-sm" style={{ color: zone.color }}>ACTIVE TASKS</p>
                      <span className="text-label-sm text-foreground-dim">This week</span>
                    </div>
                    {zone.railItems.filter(t => t.status === "active" || t.status === "pending").map((task, i) => (
                      <div key={i} className="px-4 py-3 border-b border-border-subtle flex items-center gap-3">
                        <div className={cn("w-2 h-2 shrink-0", statusColor(task.status))} />
                        <span className="text-body-sm text-foreground flex-1">{task.label}</span>
                        <span className="text-[8px] font-mono text-foreground-dim uppercase">{task.status}</span>
                        <button className="text-[9px] font-mono text-primary">Open</button>
                      </div>
                    ))}
                  </div>

                  {/* Quick actions */}
                  <div className="grid grid-cols-3 gap-px bg-border border border-border">
                    {[
                      { label: "Batch Content", icon: IconRepeat2, desc: "Generate content for all pending concepts" },
                      { label: "Weekly Report", icon: IconFileText, desc: "Auto-generate this week's summary" },
                      { label: "Schedule Posts", icon: IconCalendar, desc: "Push approved content to channels" },
                    ].map((qa, i) => (
                      <button key={i} className="bg-surface p-4 text-left hover:bg-surface-raised transition-colors">
                        <qa.icon size={14} style={{ color: zone.color }} />
                        <p className="text-body-sm text-foreground font-medium mt-2">{qa.label}</p>
                        <p className="text-label-md text-foreground-dim mt-0.5">{qa.desc}</p>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Control Room canvas */}
              {zone.id === "editorial" && (
                <>
                  {/* KPI row */}
                  <div className="grid grid-cols-4 gap-px bg-border border border-border">
                    {[
                      { label: "Brand Health", value: "73", unit: "/100", trend: "+3", color: "#22C55E" },
                      { label: "Voice Score", value: "81", unit: "%", trend: "+5", color: "#22C55E" },
                      { label: "Coverage", value: "45", unit: "%", trend: "-2", color: "#F59E0B" },
                      { label: "Reach", value: "+12", unit: "%", trend: "↑", color: "#22C55E" },
                    ].map((kpi, i) => (
                      <div key={i} className="bg-surface p-4">
                        <p className="text-[8px] font-mono text-foreground-dim uppercase">{kpi.label}</p>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="text-[24px] font-mono font-bold leading-none" style={{ color: kpi.color }}>{kpi.value}</span>
                          <span className="text-label-sm text-foreground-dim">{kpi.unit}</span>
                        </div>
                        <p className="text-[9px] font-mono text-success mt-1">{kpi.trend}</p>
                      </div>
                    ))}
                  </div>

                  {/* Radar placeholder */}
                  <div className="border border-border bg-surface p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <IconActivity size={14} style={{ color: zone.color }} />
                      <p className="text-os-title-sm" style={{ color: zone.color }}>BRAND HEALTH RADAR</p>
                    </div>
                    <div className="aspect-square max-w-[280px] mx-auto border border-border-subtle bg-background flex items-center justify-center">
                      <div className="text-center">
                        <IconRadar size={32} className="text-foreground-dim mx-auto mb-2" />
                        <p className="text-label-sm text-foreground-dim">Radar chart renders here</p>
                        <p className="text-label-sm text-foreground-dim">with concept coverage scores</p>
                      </div>
                    </div>
                  </div>

                  {/* Alerts + opportunities */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="border border-border bg-surface">
                      <div className="px-4 py-2.5 border-b border-border">
                        <p className="text-os-title-sm text-warning">ALERTS</p>
                      </div>
                      {zone.railItems.filter(r => r.type === "alert").map((alert, i) => (
                        <div key={i} className="px-4 py-2.5 border-b border-border-subtle flex items-center gap-2.5">
                          <IconAlertCircle size={10} className={alert.status === "warning" ? "text-warning" : "text-primary"} />
                          <span className="text-body-sm text-foreground-muted flex-1">{alert.label}</span>
                          <button className="text-[9px] font-mono text-primary">Act</button>
                        </div>
                      ))}
                    </div>
                    <div className="border border-border bg-surface">
                      <div className="px-4 py-2.5 border-b border-border">
                        <p className="text-os-title-sm" style={{ color: zone.color }}>GROWTH OPPORTUNITIES</p>
                      </div>
                      {[
                        { label: "AI governance frameworks", volume: "2.4K/mo", gap: "No competitor coverage" },
                        { label: "Automated compliance", volume: "1.8K/mo", gap: "Adjacent to current positioning" },
                      ].map((opp, i) => (
                        <div key={i} className="px-4 py-2.5 border-b border-border-subtle">
                          <div className="flex items-center justify-between">
                            <span className="text-body-sm text-foreground">{opp.label}</span>
                            <span className="text-data-sm font-mono text-foreground-dim">{opp.volume}</span>
                          </div>
                          <p className="text-label-sm text-foreground-dim mt-0.5">{opp.gap}</p>
                          <button className="text-[9px] font-mono text-primary mt-1 flex items-center gap-1">
                            <IconArrowRight size={8} /> Send to Action Center
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </main>

          {/* ── RIGHT PANEL — Ori Chat (ONE conversation, persistent) ── */}
          {chatOpen && (
            <aside className="w-72 shrink-0 border-l border-border bg-surface flex flex-col overflow-hidden">
              {/* Chat header — always the same Ori */}
              <div className="px-3 py-2.5 border-b border-border shrink-0 flex items-center gap-2">
                <div className="w-5 h-5 bg-primary/10 border border-primary/30 flex items-center justify-center">
                  <IconBot size={10} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-body-sm text-foreground font-medium">Ori</p>
                  <p className="text-[8px] font-mono text-foreground-dim uppercase">Domain COO — sees all zones</p>
                </div>
                <div className="w-1.5 h-1.5 bg-success" />
              </div>

              {/* Chat messages — single continuous thread */}
              <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
                {CHAT_MESSAGES.map((msg, i) => {
                  // Show zone context badge when Ori references a different zone
                  const prevZone = i > 0 ? CHAT_MESSAGES[i - 1].zone : undefined;
                  const showZoneBadge = msg.role === "ori" && msg.zone && msg.zone !== prevZone;
                  const zoneData = ZONES.find(z => z.id === msg.zone);

                  return (
                    <div key={i}>
                      {/* Zone context tag — shows when Ori crosses zones */}
                      {showZoneBadge && zoneData && (
                        <div className="flex justify-start mb-1.5">
                          <div
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 border text-[7px] font-mono uppercase tracking-wider"
                            style={{ borderColor: `${zoneData.color}30`, color: zoneData.color }}
                          >
                            <IconCircleDot size={6} />
                            {zoneData.label}
                          </div>
                        </div>
                      )}
                      <div className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                        <div className={cn(
                          "max-w-[90%] px-3 py-2 text-[11px] leading-relaxed",
                          msg.role === "user"
                            ? "bg-primary/10 border border-primary/20 text-foreground"
                            : "bg-surface-raised border border-border-subtle text-foreground-muted",
                        )}>
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Chat input — same regardless of zone */}
              <div className="shrink-0 border-t border-border p-2.5">
                <div className="flex items-center gap-2 border border-border bg-background px-3 py-2">
                  <input
                    type="text"
                    placeholder="Talk to Ori..."
                    className="flex-1 bg-transparent text-[11px] text-foreground placeholder:text-foreground-dim outline-none"
                    readOnly
                  />
                  <IconSend size={12} className="text-foreground-dim" />
                </div>
              </div>
            </aside>
          )}
        </div>
      )}

      {/* ═══════════════ OVERVIEW MODE ═══════════════ */}
      {activeZone === "overview" && (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-6xl mx-auto space-y-8">

            {/* Three zones */}
            <section className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-border border border-border">
              {ZONES.map(zone => {
                const Icon = zone.icon;
                return (
                  <button
                    key={zone.id}
                    onClick={() => { setActiveZone(zone.id); setSelectedRailItem(0); }}
                    className="bg-surface p-6 text-left hover:bg-surface-raised transition-colors group"
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 flex items-center justify-center border" style={{ borderColor: `${zone.color}40`, color: zone.color }}>
                        <Icon size={18} />
                      </div>
                      <div>
                        <p className="text-os-title-md" style={{ color: zone.color }}>{zone.label}</p>
                        <p className="text-body-sm text-foreground-muted">{zone.subtitle}</p>
                      </div>
                    </div>
                    <p className="text-body-sm text-foreground-dim leading-relaxed mb-4">{zone.description}</p>
                    <div className="space-y-1.5 mb-4">
                      <div className="flex items-center gap-2">
                        <span className="text-label-sm text-foreground-dim">HAS</span>
                        <span className="text-data-sm font-mono" style={{ color: zone.color }}>{zone.hasLevel}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-label-sm text-foreground-dim">MINDSET</span>
                        <span className="text-data-sm text-foreground-muted">{zone.mindset}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-foreground-dim group-hover:text-foreground transition-colors">
                      <span className="text-label-md">{zone.modules.length} MODULES</span>
                      <IconChevronRight size={10} />
                    </div>
                  </button>
                );
              })}
            </section>

            {/* Shell pattern diagram */}
            <section className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border">
                <p className="text-os-title-sm text-foreground-dim">WORKSPACE SHELL PATTERN</p>
                <p className="text-label-md text-foreground-dim mt-0.5">Same 3-panel layout across all zones — left rail changes, chat persists</p>
              </div>
              <div className="p-5 space-y-4">
                {/* Visual shell diagram */}
                <div className="border border-border bg-background">
                  <div className="grid grid-cols-[180px_1fr_200px] h-48">
                    {/* Left */}
                    <div className="border-r border-border p-3 bg-surface">
                      <p className="text-[8px] font-mono text-primary uppercase tracking-wider mb-2">LEFT RAIL</p>
                      <p className="text-label-sm text-foreground-dim">Changes per zone:</p>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1 h-1 bg-[#00C8FF]" />
                          <span className="text-[9px] text-foreground-dim">Studio: Concepts</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-1 h-1 bg-[#F59E0B]" />
                          <span className="text-[9px] text-foreground-dim">Ops: Task queue</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-1 h-1 bg-[#22C55E]" />
                          <span className="text-[9px] text-foreground-dim">Control: KPIs + Alerts</span>
                        </div>
                      </div>
                    </div>
                    {/* Center */}
                    <div className="p-3 flex items-center justify-center">
                      <div className="text-center">
                        <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">CENTER CANVAS</p>
                        <p className="text-body-sm text-foreground-muted mt-1">Zone-specific content</p>
                        <p className="text-label-sm text-foreground-dim mt-0.5">Full module workspace</p>
                      </div>
                    </div>
                    {/* Right */}
                    <div className="border-l border-border p-3 bg-surface">
                      <p className="text-[8px] font-mono text-primary uppercase tracking-wider mb-2">ORI CHAT</p>
                      <p className="text-label-sm text-foreground-dim">Same conversation everywhere</p>
                      <div className="mt-2 space-y-1">
                        <p className="text-[9px] text-foreground-dim">One thread, full context:</p>
                        <p className="text-[9px] text-foreground-dim">Ori sees all 3 zones</p>
                        <p className="text-[9px] text-foreground-dim">Can act across zones</p>
                        <p className="text-[9px] text-foreground-dim">Never resets on tab switch</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Key insight */}
                <div className="border border-primary/20 bg-primary/[0.03] p-3">
                  <p className="text-body-sm text-foreground">The shell is the same everywhere. Only the rail content and canvas modules change per zone.</p>
                  <p className="text-label-md text-foreground-dim mt-1">Ori keeps one continuous conversation across all zones. She sees everything and can act across zones from a single chat thread. No reset on tab switch.</p>
                </div>
              </div>
            </section>

            {/* Flow diagram */}
            <section className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border">
                <p className="text-os-title-sm text-foreground-dim">DATA & ACTION FLOW</p>
              </div>
              <div className="p-6">
                <div className="flex flex-col lg:flex-row items-center gap-4 lg:gap-0 justify-center">
                  {ZONES.map((z, i) => {
                    const Icon = z.icon;
                    return (
                      <div key={z.id} className="flex items-center">
                        <div className="w-48 border p-4 text-center" style={{ borderColor: `${z.color}40` }}>
                          <Icon size={20} className="mx-auto mb-2" style={{ color: z.color }} />
                          <p className="text-os-title-md" style={{ color: z.color }}>{z.label}</p>
                          <p className="text-label-sm text-foreground-dim mt-1">HAS {z.hasLevel}</p>
                        </div>
                        {i < ZONES.length - 1 && (
                          <div className="hidden lg:flex items-center px-2">
                            <div className="w-12 h-px" style={{ backgroundColor: ZONES[i + 1].color }} />
                            <IconArrowRight size={12} style={{ color: ZONES[i + 1].color }} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-6 grid grid-cols-2 gap-2">
                  {FLOWS.map((flow, i) => (
                    <div key={i} className={cn("border border-border-subtle p-3 transition-colors", hoveredFlow === i ? "bg-surface-raised" : "bg-background")}
                      onMouseEnter={() => setHoveredFlow(i)} onMouseLeave={() => setHoveredFlow(null)}>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-data-sm text-foreground-muted">{flow.from.toUpperCase()}</span>
                        <IconArrowRight size={10} className="text-foreground-dim" />
                        <span className="text-data-sm text-foreground-muted">{flow.to.toUpperCase()}</span>
                      </div>
                      <p className="text-body-sm text-foreground">{flow.label}</p>
                      <p className="text-label-md text-foreground-dim mt-0.5">{flow.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Smart landing */}
            <section className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border">
                <p className="text-os-title-sm text-foreground-dim">SMART LANDING</p>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-label-sm text-foreground-dim">DOMAIN STAGE:</span>
                  {(["new", "active", "mature"] as Maturity[]).map(m => (
                    <button key={m} onClick={() => setMaturity(m)}
                      className={cn("px-3 py-1 text-[10px] font-mono uppercase tracking-wider border transition-colors",
                        maturity === m ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground")}>
                      {m}
                    </button>
                  ))}
                </div>
                <div className="border border-primary/20 bg-primary/[0.03] p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 bg-primary animate-pulse" />
                    <span className="text-os-title-sm text-primary">LANDS ON: {LANDING_RULES[maturity].zone}</span>
                  </div>
                  <p className="text-body-sm text-foreground-muted">{LANDING_RULES[maturity].reason}</p>
                </div>
                <div className="grid grid-cols-3 gap-px bg-border">
                  {ZONES.map(z => {
                    const isLanding = (maturity === "new" && z.id === "studio") || (maturity === "active" && z.id === "runway") || (maturity === "mature" && z.id === "editorial");
                    return (
                      <div key={z.id} className={cn("p-4 text-center transition-all", isLanding ? "bg-surface-raised" : "bg-background opacity-30")}>
                        <p className="text-os-title-md" style={{ color: isLanding ? z.color : undefined }}>{z.label}</p>
                        {isLanding && <span className="text-[8px] font-mono text-primary border border-primary/30 px-2 py-0.5 mt-2 inline-block">DEFAULT</span>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Orchestrator */}
            <section className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border flex items-center gap-2">
                <IconBrain size={14} className="text-primary" />
                <p className="text-os-title-sm text-foreground-dim">DOMAIN ORCHESTRATOR — Ori cross-zone intelligence</p>
              </div>
              <div className="divide-y divide-border-subtle">
                {ORCHESTRATOR_SIGNALS.map((sig, i) => (
                  <div key={i} className="px-5 py-3 flex items-start gap-4">
                    <div className={cn("w-6 h-6 flex items-center justify-center border text-[8px] font-mono font-bold shrink-0",
                      sig.source === "Studio" ? "border-[#00C8FF]/30 text-[#00C8FF]" : sig.source === "Runway" ? "border-[#F59E0B]/30 text-[#F59E0B]" : "border-[#22C55E]/30 text-[#22C55E]")}>
                      {sig.source[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-data-sm text-foreground">{sig.signal}</span>
                        <span className="text-label-sm text-foreground-dim">from {sig.source}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <IconArrowRight size={10} className="text-foreground-dim shrink-0" />
                        <span className="text-body-sm text-foreground-muted">{sig.action}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* HAS mapping table */}
            <section className="border border-border bg-surface">
              <div className="px-5 py-3 border-b border-border">
                <p className="text-os-title-sm text-foreground-dim">HAS FRAMEWORK MAPPING</p>
              </div>
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-raised">
                    <th className="px-4 py-2 text-label-sm text-foreground-dim font-normal">LEVEL</th>
                    <th className="px-4 py-2 text-label-sm text-foreground-dim font-normal">LAYER</th>
                    <th className="px-4 py-2 text-label-sm text-foreground-dim font-normal">ZONE</th>
                    <th className="px-4 py-2 text-label-sm text-foreground-dim font-normal">ROLE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {[
                    { level: "1", layer: "Foundation", zone: "Studio", color: "#00C8FF", role: "Core identity, values, positioning" },
                    { level: "2", layer: "Strategy", zone: "Studio", color: "#00C8FF", role: "Competitive strategy, concept planning" },
                    { level: "3", layer: "Execution", zone: "Runway", color: "#F59E0B", role: "Content production, campaign management" },
                    { level: "4", layer: "Distribution", zone: "Runway", color: "#F59E0B", role: "Publishing, scheduling, channels" },
                    { level: "5", layer: "Monitoring", zone: "Editorial", color: "#22C55E", role: "Performance, compliance scoring" },
                    { level: "6", layer: "Growth", zone: "Editorial", color: "#22C55E", role: "Optimization, experimentation" },
                  ].map(row => (
                    <tr key={row.level}>
                      <td className="px-4 py-2.5"><span className="text-data-md font-mono" style={{ color: row.color }}>{row.level}</span></td>
                      <td className="px-4 py-2.5 text-body-sm text-foreground">{row.layer}</td>
                      <td className="px-4 py-2.5"><span className="text-data-sm font-mono" style={{ color: row.color }}>{row.zone}</span></td>
                      <td className="px-4 py-2.5 text-body-sm text-foreground-muted">{row.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

          </div>
        </div>
      )}
    </div>
  );
}
