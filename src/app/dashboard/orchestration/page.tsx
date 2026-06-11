"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  IconBot, IconLoader, IconCheck, IconX, IconPlus,
  IconLayers, IconTarget, IconWorkflow, IconActivity,
  IconTrendingUp, IconLightbulb, IconAlertCircle,
  IconChevronDown, IconChevronRight, IconHash, IconArrowRight,
} from "@/components/icons";
import * as Icons from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";
import { LAYER_ORDER, LAYER_META } from "@/lib/knowledge/layers";
import { AGENT_BASES } from "@/lib/builder/defaults";
import type { LayerSlug } from "@/lib/knowledge/layers";
import type { ComponentType, CSSProperties } from "react";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

// ── Types ─────────────────────────────────────────────────────────────────────

interface AgentRow {
  id: string;
  domain_id: string;
  domain_name: string;
  domain_slug: string;
  name: string;
  code: string;
  layer: string;
  description: string;
  status: string;
  has_level: number;
  llm_model: string;
  agent_base: string;
  keywords: string[];
  routing_keywords: string[];
}

interface DomainGroup {
  domain_id: string;
  domain_name: string;
  domain_slug: string;
  agents: AgentRow[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const LAYER_ICON: Record<LayerSlug, AnyIcon> = {
  foundation: IconLayers,
  strategy:   IconTarget,
  execution:  IconWorkflow,
  monitoring: IconActivity,
  growth:     IconTrendingUp,
  innovation: IconLightbulb,
};

const AGENT_BASE_LABEL: Record<string, string> = Object.fromEntries(
  AGENT_BASES.map(b => [b.value, b.label])
);

// ── Inline keyword chip editor ────────────────────────────────────────────────

function ChipEditor({
  keywords,
  presetPool,
  accentColor,
  onChange,
}: {
  keywords: string[];
  presetPool: string[];
  accentColor: string;
  onChange: (next: string[]) => void;
}) {
  const [input, setInput] = useState("");
  const [showPool, setShowPool] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeSet = new Set(keywords);
  const customKws = keywords.filter(k => !presetPool.includes(k));

  function toggle(kw: string) {
    onChange(activeSet.has(kw) ? keywords.filter(k => k !== kw) : [...keywords, kw]);
  }

  function addCustom(raw: string) {
    const kw = raw.trim().toLowerCase();
    if (!kw || activeSet.has(kw)) { setInput(""); return; }
    onChange([...keywords, kw]);
    setInput("");
  }

  return (
    <div className="space-y-1.5">
      {/* Active chips */}
      <div className="flex flex-wrap gap-1 min-h-[22px]">
        {keywords.map(kw => {
          const isPreset = presetPool.includes(kw);
          return (
            <span
              key={kw}
              className="flex items-center gap-0.5 text-[8px] font-mono px-1.5 py-0.5 border"
              style={isPreset
                ? { borderColor: `${accentColor}50`, color: `${accentColor}cc` }
                : { borderColor: "#3A3A3E", color: "#A1A1AA" }
              }
            >
              {kw}
              <button type="button" onClick={() => toggle(kw)} className="hover:text-error transition-colors ml-0.5">
                <IconX size={7} />
              </button>
            </span>
          );
        })}
        {keywords.length === 0 && (
          <span className="text-[8px] font-mono text-foreground-dim/30 italic">none set</span>
        )}
      </div>

      {/* Suggestion pool toggle + input */}
      <div className="flex items-center gap-1.5">
        {presetPool.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPool(v => !v)}
            className="flex items-center gap-1 text-[8px] font-mono text-foreground-dim/50 hover:text-foreground-dim transition-colors border border-border px-1.5 py-0.5"
          >
            <IconHash size={8} />
            {showPool ? "hide" : "suggestions"}
            <IconChevronDown size={8} className={cn("transition-transform", showPool && "rotate-180")} />
          </button>
        )}
        <div className="flex flex-1 gap-1">
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => {
              if ((e.key === "Enter" || e.key === ",") && input.trim()) {
                e.preventDefault();
                addCustom(input);
              }
            }}
            onBlur={() => { if (input.trim()) addCustom(input); }}
            placeholder="+ custom keyword"
            className="flex-1 bg-transparent border-b border-border-subtle text-[8px] font-mono text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim py-0.5 transition-colors"
          />
        </div>
      </div>

      {/* Suggestion pool */}
      {showPool && presetPool.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1 border-t border-border-subtle">
          {presetPool.map(kw => {
            const active = activeSet.has(kw);
            return (
              <button
                key={kw}
                type="button"
                onClick={() => toggle(kw)}
                className={cn(
                  "text-[8px] font-mono px-1.5 py-0.5 border transition-colors",
                  active
                    ? "border-border text-foreground-dim line-through opacity-40"
                    : "border-border-subtle text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted",
                )}
              >
                {active ? kw : `+ ${kw}`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Agent row ─────────────────────────────────────────────────────────────────

function AgentConfigRow({
  agent,
  presetRouting,
  presetContext,
  presetConcepts,
  domainColor,
}: {
  agent: AgentRow;
  presetRouting: string[];
  presetContext: string[];
  presetConcepts: string[];
  domainColor: string;
}) {
  const [routing, setRouting] = useState<string[]>(
    agent.routing_keywords.length ? agent.routing_keywords : presetRouting
  );
  const [context, setContext] = useState<string[]>(
    agent.keywords.length ? agent.keywords : presetContext
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);
  const [error, setError]   = useState<string | null>(null);

  const isDirty =
    JSON.stringify(routing) !== JSON.stringify(agent.routing_keywords) ||
    JSON.stringify(context)  !== JSON.stringify(agent.keywords);

  const layerMeta = LAYER_META[agent.layer as LayerSlug];
  const LayerIcon = LAYER_ICON[agent.layer as LayerSlug] ?? IconBot;
  const accentColor = layerMeta?.color ?? domainColor;

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/agents/${agent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ routing_keywords: routing, keywords: context }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      } else {
        const d = await res.json();
        setError(d.error ?? "Save failed");
      }
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-[200px_1fr_1fr_160px] border-b border-border-subtle last:border-b-0">

      {/* Agent identity */}
      <div className="px-4 py-4 border-r border-border-subtle flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <LayerIcon size={10} strokeWidth={1.5} style={{ color: accentColor }} className="shrink-0" />
          <span className="text-[8px] font-mono uppercase tracking-wider" style={{ color: accentColor }}>
            {agent.layer}
          </span>
        </div>
        <span className="text-body-sm text-foreground leading-tight">{agent.name}</span>
        <span className="text-[8px] font-mono text-foreground-dim">{agent.code}</span>
        <span
          className="text-[7px] font-mono px-1 py-px border self-start"
          style={{ color: `${accentColor}80`, borderColor: `${accentColor}25` }}
        >
          {AGENT_BASE_LABEL[agent.agent_base] ?? agent.agent_base}
        </span>
        {presetConcepts.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1 pt-1.5 border-t border-border-subtle">
            <span className="text-[7px] font-mono text-foreground-dim/40 w-full">produces:</span>
            {presetConcepts.map(c => (
              <span key={c} className="text-[7px] font-mono px-1 py-px border border-primary/20 text-primary/60">
                {c}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Routing keywords */}
      <div className="px-4 py-4 border-r border-border-subtle">
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider">
            Routing keywords
          </span>
          <span className="text-[7px] font-mono text-foreground-dim/30 ml-auto">{routing.length}</span>
        </div>
        <ChipEditor
          keywords={routing}
          presetPool={presetRouting}
          accentColor={accentColor}
          onChange={setRouting}
        />
      </div>

      {/* Context keywords */}
      <div className="px-4 py-4 border-r border-border-subtle">
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider">
            Context keywords
          </span>
          <span className="text-[7px] font-mono text-foreground-dim/30 ml-auto">{context.length}</span>
        </div>
        <ChipEditor
          keywords={context}
          presetPool={presetContext}
          accentColor={accentColor}
          onChange={setContext}
        />
      </div>

      {/* Save */}
      <div className="px-4 py-4 flex flex-col justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <div className={cn(
              "w-1.5 h-1.5 rounded-full shrink-0",
              agent.status === "active" ? "bg-success" : "bg-warning/60",
            )} />
            <span className="text-[8px] font-mono text-foreground-dim">{agent.status}</span>
          </div>
          <div className="text-[8px] font-mono text-foreground-dim/50">L{agent.has_level} · {agent.llm_model?.split("/").pop()?.split("-").slice(0, 2).join("-") ?? agent.llm_model}</div>
        </div>

        <div className="space-y-1">
          {error && (
            <p className="text-[8px] font-mono text-error">{error}</p>
          )}
          <button
            type="button"
            onClick={save}
            disabled={saving || !isDirty}
            className={cn(
              "w-full flex items-center justify-center gap-1.5 py-1.5 border text-[9px] font-mono transition-colors",
              saved
                ? "border-success/40 text-success"
                : isDirty && !saving
                  ? "border-primary text-primary hover:bg-primary/5"
                  : "border-border text-foreground-dim/40 cursor-not-allowed",
            )}
          >
            {saving ? (
              <><IconLoader size={9} className="animate-spin" />Saving…</>
            ) : saved ? (
              <><IconCheck size={9} />Saved</>
            ) : (
              "Save"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function OrchestrationPage() {
  const [agents, setAgents]       = useState<AgentRow[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [filterLayer, setFilterLayer]   = useState<string>("all");
  const [collapsed, setCollapsed]       = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/agents")
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) setAgents(data);
        else setError(data.error ?? "Failed to load agents");
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, []);

  // Group by domain
  const domainGroups = useMemo<DomainGroup[]>(() => {
    const map = new Map<string, DomainGroup>();
    agents.forEach(a => {
      if (!map.has(a.domain_id)) {
        map.set(a.domain_id, { domain_id: a.domain_id, domain_name: a.domain_name, domain_slug: a.domain_slug, agents: [] });
      }
      map.get(a.domain_id)!.agents.push(a);
    });
    // Sort agents within each domain by layer order
    map.forEach(g => {
      g.agents.sort((a, b) => LAYER_ORDER.indexOf(a.layer as LayerSlug) - LAYER_ORDER.indexOf(b.layer as LayerSlug));
    });
    return Array.from(map.values()).sort((a, b) => a.domain_name.localeCompare(b.domain_name));
  }, [agents]);

  const filteredGroups = useMemo(() => {
    return domainGroups
      .filter(g => filterDomain === "all" || g.domain_id === filterDomain)
      .map(g => ({
        ...g,
        agents: g.agents.filter(a => filterLayer === "all" || a.layer === filterLayer),
      }))
      .filter(g => g.agents.length > 0);
  }, [domainGroups, filterDomain, filterLayer]);

  function toggleCollapse(id: string) {
    setCollapsed(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // Total keyword counts
  const totalRouting = agents.reduce((s, a) => s + (a.routing_keywords.length || 0), 0);
  const totalContext  = agents.reduce((s, a) => s + (a.keywords.length || 0), 0);

  return (
    <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
      <DashboardSidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Orchestration" },
        ]} />

        <main className="flex-1 overflow-auto bg-background">

          {/* Page header */}
          <div className="px-8 py-5 border-b border-border bg-surface">
            <div className="flex items-start justify-between gap-6">
              <div>
                <h1 className="text-module-md text-foreground font-medium mb-1">Orchestration</h1>
                <p className="text-body-sm text-foreground-muted">
                  Keyword routing table across all deployed agents. Keywords determine which agent handles a request and what knowledge it pulls into context.
                </p>
              </div>
              <div className="flex items-center gap-6 shrink-0">
                <div className="text-right">
                  <span className="text-data-lg text-foreground block font-mono">{agents.length}</span>
                  <span className="text-[8px] font-mono text-foreground-dim uppercase">agents</span>
                </div>
                <div className="w-px h-8 bg-border" />
                <div className="text-right">
                  <span className="text-data-lg text-foreground block font-mono">{totalRouting}</span>
                  <span className="text-[8px] font-mono text-foreground-dim uppercase">routing kws</span>
                </div>
                <div className="w-px h-8 bg-border" />
                <div className="text-right">
                  <span className="text-data-lg text-foreground block font-mono">{totalContext}</span>
                  <span className="text-[8px] font-mono text-foreground-dim uppercase">context kws</span>
                </div>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="px-8 py-2.5 border-b border-border-subtle bg-surface flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-foreground-dim/50 uppercase tracking-wider shrink-0">Domain:</span>
              <button
                type="button"
                onClick={() => setFilterDomain("all")}
                className={cn(
                  "h-6 px-2.5 text-[9px] font-mono border transition-colors",
                  filterDomain === "all" ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim",
                )}
              >All</button>
              {domainGroups.map(g => (
                <button
                  key={g.domain_id}
                  type="button"
                  onClick={() => setFilterDomain(filterDomain === g.domain_id ? "all" : g.domain_id)}
                  className={cn(
                    "h-6 px-2.5 text-[9px] font-mono border transition-colors",
                    filterDomain === g.domain_id ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim",
                  )}
                >
                  {g.domain_slug.toUpperCase()}
                </button>
              ))}
            </div>

            <div className="w-px h-4 bg-border" />

            <div className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono text-foreground-dim/50 uppercase tracking-wider shrink-0">Layer:</span>
              <button
                type="button"
                onClick={() => setFilterLayer("all")}
                className={cn(
                  "h-6 px-2.5 text-[9px] font-mono border transition-colors",
                  filterLayer === "all" ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim",
                )}
              >All</button>
              {LAYER_ORDER.map(layer => {
                const meta = LAYER_META[layer];
                return (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => setFilterLayer(filterLayer === layer ? "all" : layer)}
                    className={cn(
                      "h-6 px-2.5 text-[9px] font-mono border transition-colors capitalize",
                      filterLayer === layer ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim",
                    )}
                    style={filterLayer === layer ? {} : { color: `${meta.color}70` }}
                  >
                    {layer}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Table header */}
          <div className="grid grid-cols-[200px_1fr_1fr_160px] border-b border-border bg-surface-raised px-0">
            {["Agent", "Routing Keywords — triggers dispatch", "Context Keywords — knowledge scope", "Status"].map((h, i) => (
              <div key={h} className={cn("px-4 py-2 text-os-title-sm text-foreground-dim uppercase tracking-widest", i > 0 && "border-l border-border")}>
                {h}
              </div>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1">
            {loading && (
              <div className="flex items-center justify-center py-16 gap-2 text-foreground-dim">
                <IconLoader size={14} className="animate-spin" />
                <span className="text-body-sm">Loading agents…</span>
              </div>
            )}

            {error && (
              <div className="flex items-center justify-center py-16 gap-2 text-error">
                <IconAlertCircle size={14} />
                <span className="text-body-sm">{error}</span>
              </div>
            )}

            {!loading && !error && filteredGroups.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <IconBot size={20} className="text-foreground-dim/30" />
                <p className="text-body-sm text-foreground-dim">No agents deployed yet.</p>
                <Link href="/dashboard" className="text-[9px] font-mono text-primary border border-primary/30 px-3 py-1.5 hover:bg-primary/5 transition-colors">
                  Deploy a domain →
                </Link>
              </div>
            )}

            {filteredGroups.map(group => {
              const isCollapsed = collapsed.has(group.domain_id);
              const preset = DOMAIN_PRESETS.find(p =>
                p.code.toLowerCase() === group.domain_slug ||
                p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === group.domain_slug
              );
              const domainColor = preset?.color ?? "#00C8FF";

              return (
                <div key={group.domain_id} className="border-b border-border">
                  {/* Domain header */}
                  <button
                    type="button"
                    onClick={() => toggleCollapse(group.domain_id)}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-surface hover:bg-surface-raised transition-colors text-left"
                    style={{ borderLeft: `3px solid ${domainColor}` }}
                  >
                    {preset && (
                      <div
                        className="w-5 h-5 flex items-center justify-center border shrink-0"
                        style={{ borderColor: `${domainColor}50`, color: domainColor }}
                      >
                        {(() => {
                          const DIcon = (Icons as Record<string, AnyIcon>)[preset.icon] ?? IconBot;
                          return <DIcon size={10} strokeWidth={1.5} />;
                        })()}
                      </div>
                    )}
                    <span className="text-body-sm text-foreground font-medium">{group.domain_name}</span>
                    <span className="text-[9px] font-mono text-primary">{group.domain_slug.toUpperCase()}</span>
                    {preset && (
                      <span className="text-[8px] font-mono text-foreground-dim">L{preset.level} · {preset.department}</span>
                    )}
                    <span className="text-[8px] font-mono text-foreground-dim ml-auto">{group.agents.length} agents</span>
                    <IconChevronDown
                      size={12}
                      className={cn("text-foreground-dim transition-transform shrink-0", isCollapsed && "-rotate-90")}
                    />
                  </button>

                  {/* Agents */}
                  {!isCollapsed && group.agents.map(agent => {
                    const pa = preset?.agents.find(pa =>
                      pa.layer === agent.layer && pa.name === agent.name
                    ) ?? preset?.agents.find(pa => pa.layer === agent.layer);

                    return (
                      <AgentConfigRow
                        key={agent.id}
                        agent={agent}
                        presetRouting={pa?.routing_keywords ?? []}
                        presetContext={pa?.keywords ?? []}
                        presetConcepts={pa?.concepts ?? []}
                        domainColor={domainColor}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}
