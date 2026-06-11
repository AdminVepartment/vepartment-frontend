"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import * as Icons from "@/components/icons";
import {
  IconBot, IconLoader, IconCheck, IconX, IconPlus, IconLock,
  IconLayers, IconTarget, IconWorkflow, IconActivity,
  IconTrendingUp, IconLightbulb, IconAlertCircle,
  IconChevronDown, IconChevronRight, IconHash, IconArrowRight,
  IconSettings2, IconZap,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";
import { AGENT_BASES, AGENT_BASE_KEYWORDS } from "@/lib/builder/defaults";
import { LAYER_ORDER, LAYER_META } from "@/lib/knowledge/layers";
import { useActivity } from "@/lib/activity-store";
import { useNotifications } from "@/lib/notification-store";
import {
  CONCEPT_NODES, KEYWORD_META, getChildConcepts, getRootConcepts,
  getConceptsForDomain, getSuggestionsFor, getKeywordMeta,
  type KeywordRole, type ActiveKeyword, type ConceptNode,
} from "@/lib/builder/keyword-graph";
import type { DomainPreset, PresetAgent } from "@/lib/builder/domain-presets";
import type { LayerSlug } from "@/lib/knowledge/layers";
import type { ComponentType, CSSProperties } from "react";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;
type BuilderMode = "domain" | "agent";

// ── Constants ─────────────────────────────────────────────────────────────────

const DEPT_META: Record<string, { color: string }> = {
  OPS: { color: "#00C8FF" }, MKT: { color: "#7B9EB8" }, SLS: { color: "#7BA680" },
  BRD: { color: "#9E87B5" }, PPL: { color: "#8C90A0" }, PRD: { color: "#5FA89A" },
  CSX: { color: "#B89560" },
};

const LEVEL_LABELS: Record<number, string> = {
  0: "L0 — ROOTS", 1: "L1 — CORE", 2: "L2 — OPERATIONAL",
  3: "L3 — ADVANCED", 4: "L4 — FULL STACK",
};

const LAYER_ICON: Record<LayerSlug, AnyIcon> = {
  foundation: IconLayers, strategy: IconTarget, execution: IconWorkflow,
  monitoring: IconActivity, growth: IconTrendingUp, innovation: IconLightbulb,
};

const AGENT_BASE_LABEL: Record<string, string> = Object.fromEntries(
  AGENT_BASES.map(b => [b.value, b.label])
);

const LLM_MODELS = [
  { value: "gpt-4o",                     label: "GPT-4o",           provider: "OpenAI" },
  { value: "gpt-4o-mini",                label: "GPT-4o mini",      provider: "OpenAI" },
  { value: "claude-sonnet-4-6",          label: "Claude Sonnet 4.6",provider: "Anthropic" },
  { value: "claude-haiku-4-5-20251001",  label: "Claude Haiku 4.5", provider: "Anthropic" },
];

// ── Agent keyword config type ─────────────────────────────────────────────────

interface AgentKwConfig { routing: string[]; context: string[] }

function defaultKwConfig(agent: PresetAgent): AgentKwConfig {
  const base = AGENT_BASE_KEYWORDS[agent.agent_base];
  return {
    routing: agent.routing_keywords ?? base?.routing ?? [],
    context: agent.keywords        ?? base?.context  ?? [],
  };
}

// ── Deployed agent row type (from /api/agents) ────────────────────────────────

interface AgentRow {
  id: string; domain_id: string; domain_name: string; domain_slug: string;
  name: string; code: string; layer: string; description: string;
  status: string; has_level: number; llm_model: string; agent_base: string;
  keywords: string[]; routing_keywords: string[];
}

interface AgentFull extends AgentRow { custom_instructions?: string }

// ── Dependency helper ─────────────────────────────────────────────────────────

function getMissingChain(preset: DomainPreset, installed: Set<string>): string[] {
  const missing = new Set<string>();
  const visited = new Set<string>();
  function walk(code: string) {
    if (visited.has(code)) return;
    visited.add(code);
    const p = DOMAIN_PRESETS.find(x => x.code === code);
    if (!p) return;
    for (const req of p.requires) {
      if (!installed.has(req)) { missing.add(req); walk(req); }
    }
  }
  for (const req of preset.requires) {
    if (!installed.has(req)) { missing.add(req); walk(req); }
  }
  return Array.from(missing);
}

// ── Shared ChipEditor ─────────────────────────────────────────────────────────

function ChipEditor({
  keywords, presetPool, accentColor, onChange,
}: {
  keywords: string[]; presetPool: string[]; accentColor: string;
  onChange: (next: string[]) => void;
}) {
  const [input, setInput] = useState("");
  const [showPool, setShowPool] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeSet = new Set(keywords);

  function toggle(kw: string) {
    onChange(activeSet.has(kw) ? keywords.filter(k => k !== kw) : [...keywords, kw]);
  }
  function addCustom(raw: string) {
    const kw = raw.trim().toLowerCase();
    if (!kw || activeSet.has(kw)) { setInput(""); return; }
    onChange([...keywords, kw]); setInput("");
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1 min-h-[22px]">
        {keywords.map(kw => (
          <span key={kw} className="flex items-center gap-0.5 text-[9px] font-mono px-1.5 py-0.5 border"
            style={presetPool.includes(kw)
              ? { borderColor: `${accentColor}50`, color: `${accentColor}cc` }
              : { borderColor: "#3A3A3E", color: "#A1A1AA" }}
          >
            {kw}
            <button type="button" onClick={() => toggle(kw)} className="hover:text-error transition-colors ml-0.5">
              <IconX size={8} />
            </button>
          </span>
        ))}
        {keywords.length === 0 && (
          <span className="text-[9px] font-mono text-foreground-dim/30 italic">none set</span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        {presetPool.length > 0 && (
          <button type="button" onClick={() => setShowPool(v => !v)}
            className="flex items-center gap-1 text-[9px] font-mono text-foreground-dim/50 hover:text-foreground-dim border border-border px-1.5 py-0.5 transition-colors"
          >
            <IconHash size={8} />
            {showPool ? "hide" : "suggestions"}
            <IconChevronDown size={8} className={cn("transition-transform", showPool && "rotate-180")} />
          </button>
        )}
        <input ref={inputRef} value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if ((e.key === "Enter" || e.key === ",") && input.trim()) { e.preventDefault(); addCustom(input); } }}
          onBlur={() => { if (input.trim()) addCustom(input); }}
          placeholder="+ add keyword"
          className="flex-1 bg-transparent border-b border-border-subtle text-[9px] font-mono text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim py-0.5 transition-colors"
        />
      </div>
      {showPool && presetPool.length > 0 && (
        <div className="flex flex-wrap gap-1 pt-1 border-t border-border-subtle">
          {presetPool.map(kw => {
            const active = activeSet.has(kw);
            return (
              <button key={kw} type="button" onClick={() => toggle(kw)}
                className={cn("text-[9px] font-mono px-1.5 py-0.5 border transition-colors",
                  active ? "border-border text-foreground-dim line-through opacity-40"
                    : "border-border-subtle text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted")}
              >{active ? kw : `+ ${kw}`}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Domain Draft types ────────────────────────────────────────────────────────

interface AgentDraft {
  id: string;
  name: string;
  layer: LayerSlug;
  agent_base: string;
  description: string;
  has_level: number;
  routing_keywords: string[];
  keywords: string[];
  concepts: string[];
}

interface DomainDraft {
  presetCode?: string;
  name: string;
  code: string;
  department: string;
  departmentCode: string;
  color: string;
  icon: string;
  description: string;
  level: number;
  requires: string[];
  unlocks: string[];
  concepts: string[];
  agents: AgentDraft[];
}

const COLOR_PRESETS = [
  "#00C8FF","#7B9EB8","#7BA680","#9E87B5",
  "#8C90A0","#5FA89A","#B89560","#EF4444",
  "#F59E0B","#22C55E","#8B5CF6","#EC4899",
];

const ICON_OPTIONS = [
  "IconBranding","IconMarketing","IconSales","IconSettings2",
  "IconUsers","IconBox","IconHeart","IconGauge",
  "IconNetwork","IconZap","IconLayers","IconTarget",
  "IconBot","IconActivity","IconTrendingUp","IconLightbulb",
  "IconWorkflow","IconSettings","IconHash","IconArrowRight",
];

const DEPARTMENTS = [
  { code: "BRD", name: "Branding",          color: "#9E87B5" },
  { code: "MKT", name: "Marketing",         color: "#7B9EB8" },
  { code: "SLS", name: "Sales",             color: "#7BA680" },
  { code: "OPS", name: "Operations",        color: "#00C8FF" },
  { code: "PPL", name: "People",            color: "#8C90A0" },
  { code: "PRD", name: "Product",           color: "#5FA89A" },
  { code: "CSX", name: "Customer Success",  color: "#B89560" },
];

const CONCEPT_OUTPUTS: Array<{ id: string; description: string }> = [
  { id: "business-model",           description: "Revenue streams, pricing logic, value exchange mechanism" },
  { id: "value-proposition",        description: "Problem solved, for whom, differentiation vs alternatives" },
  { id: "market-positioning",       description: "Competitive landscape, ICP, TAM/SAM/SOM, market entry" },
  { id: "unit-economics",           description: "CAC, LTV, payback period, margin structure, burn rate" },
  { id: "brand-identity",           description: "Who you are, visual + verbal identity" },
  { id: "brand-guidelines",         description: "Rules for using the brand" },
  { id: "brand-voice",              description: "Tone, vocabulary, personality" },
  { id: "audience-profile",         description: "Who you're talking to, segments" },
  { id: "content-strategy",         description: "Editorial plan, pillars, calendar" },
  { id: "content-library",          description: "Produced content, templates, assets" },
  { id: "social-presence",          description: "Active channels, community, followers" },
  { id: "email-list",               description: "Subscriber base, segmented lists" },
  { id: "paid-reach",               description: "Ad campaigns, targeting data" },
  { id: "seo-authority",            description: "Organic rankings, keyword strategy" },
  { id: "lead-pipeline",            description: "Qualified prospects, CRM data" },
  { id: "revenue-data",             description: "Deal data, forecasts, pipeline metrics" },
  { id: "customer-base",            description: "Active customers, health scores, NPS" },
  { id: "product-spec",             description: "Product docs, roadmap, feature definitions" },
  { id: "talent-pipeline",          description: "Candidate pool, hiring process" },
  { id: "people-data",              description: "Employee records, org structure" },
  { id: "ops-framework",            description: "SOPs, workflows, process standards" },
  { id: "reporting-infrastructure", description: "OKR/KPI frameworks, dashboard standards, data governance" },
  { id: "systems-stack",            description: "SaaS/tooling decisions, integration architecture, automation" },
  { id: "it-infrastructure",        description: "Device management, security, IT support, internal systems" },
  { id: "communications",           description: "Media relations, press coverage, public narrative, crisis comms" },
  { id: "market-intelligence",      description: "Research findings, competitive data, customer insights, surveys" },
  { id: "sales-enablement",         description: "Playbooks, competitive cards, objection handling, training content" },
  { id: "support-operations",       description: "Ticket management, helpdesk data, SLA metrics, CSAT" },
  { id: "financial-plan",           description: "FP&A outputs, scenario models, investor reporting, budget forecasts" },
  { id: "data-layer",               description: "BI infrastructure, data pipelines, company-wide analytics" },
  { id: "event-pipeline",           description: "Event calendar, attendee data, sponsorship, webinar metrics" },
  { id: "culture-data",             description: "Engagement scores, DEI metrics, culture health, retention signals" },
  { id: "financial-model",          description: "Budgets, forecasts, cost structures" },
];

let _draftCounter = 0;
function newDraftId() { return `draft_${Date.now()}_${++_draftCounter}`; }

function createDraftFromPreset(preset: DomainPreset): DomainDraft {
  return {
    presetCode: preset.code,
    name: preset.name,
    code: preset.code,
    department: preset.department,
    departmentCode: preset.departmentCode,
    color: preset.color,
    icon: preset.icon,
    description: preset.description,
    level: preset.level,
    requires: preset.requires,
    unlocks: preset.unlocks,
    concepts: preset.concepts,
    agents: preset.agents.map(a => ({
      id: newDraftId(),
      name: a.name,
      layer: a.layer,
      agent_base: a.agent_base,
      description: a.description,
      has_level: a.has_level,
      routing_keywords: a.routing_keywords ?? AGENT_BASE_KEYWORDS[a.agent_base]?.routing ?? [],
      keywords:         a.keywords        ?? AGENT_BASE_KEYWORDS[a.agent_base]?.context  ?? [],
      concepts:         a.concepts        ?? [],
    })),
  };
}

function createBlankDraft(): DomainDraft {
  return {
    name: "", code: "", department: "Operations", departmentCode: "OPS",
    color: "#00C8FF", icon: "IconSettings2", description: "",
    level: 0, requires: [], unlocks: [], concepts: [], agents: [],
  };
}

// ── DOMAIN BUILDER ────────────────────────────────────────────────────────────

function DomainBuilderPanel({ deployedCodes, onDeployed }: { deployedCodes: string[]; onDeployed: () => void }) {
  const { log: logActivity }     = useActivity();
  const { add: addNotification } = useNotifications();

  const [installed, setInstalled]   = useState<Set<string>>(() => new Set(deployedCodes));
  const [draft, setDraft]           = useState<DomainDraft | null>(null);
  const [tab, setTab]               = useState<"identity" | "agents" | "deploy">("identity");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [deploying, setDeploying]   = useState(false);
  const [deployError, setDeployError] = useState<string | null>(null);
  const [deployDone, setDeployDone] = useState(false);

  // Library sidebar state
  const [search, setSearch]         = useState("");
  const [expandedLevel, setExpandedLevel] = useState<Set<number>>(new Set([0, 1, 2]));
  const [filterDept, setFilterDept] = useState<string>("all");

  useEffect(() => { setInstalled(new Set(deployedCodes)); }, [deployedCodes]);

  // Library: hierarchy levels grouped by level
  const hierarchyLevels = useMemo(() => {
    const byLevel = new Map<number, DomainPreset[]>();
    DOMAIN_PRESETS.forEach(p => {
      if (!byLevel.has(p.level)) byLevel.set(p.level, []);
      byLevel.get(p.level)!.push(p);
    });
    byLevel.forEach(ps => ps.sort((a, b) => a.priority - b.priority));
    return Array.from(byLevel.entries()).sort(([a], [b]) => a - b).map(([level, presets]) => ({
      level, label: LEVEL_LABELS[level] ?? `L${level}`,
      presets: presets
        .filter(p => (filterDept === "all" || p.departmentCode === filterDept) &&
          (!search || p.name.toLowerCase().includes(search.toLowerCase()) || p.code.toLowerCase().includes(search.toLowerCase())))
        .map(p => ({
          ...p,
          isDeployed: installed.has(p.code),
          isLocked: !installed.has(p.code) && getMissingChain(p, installed).length > 0,
        })),
    })).filter(l => l.presets.length > 0);
  }, [installed, filterDept, search]);

  function openPreset(code: string) {
    const preset = DOMAIN_PRESETS.find(p => p.code === code);
    if (!preset) return;
    setDraft(createDraftFromPreset(preset));
    setTab("identity");
    setSelectedAgentId(null);
    setDeployDone(false);
    setDeployError(null);
  }

  function updateDraft(patch: Partial<DomainDraft>) {
    setDraft(prev => prev ? { ...prev, ...patch } : prev);
  }

  function updateAgent(id: string, patch: Partial<AgentDraft>) {
    setDraft(prev => prev ? {
      ...prev,
      agents: prev.agents.map(a => a.id === id ? { ...a, ...patch } : a),
    } : prev);
  }

  function addAgent() {
    const usedLayers = new Set(draft?.agents.map(a => a.layer));
    const nextLayer = LAYER_ORDER.find(l => !usedLayers.has(l)) ?? "foundation";
    const base = AGENT_BASE_KEYWORDS;
    const newAgent: AgentDraft = {
      id: newDraftId(),
      name: `New ${nextLayer.charAt(0).toUpperCase() + nextLayer.slice(1)} Agent`,
      layer: nextLayer,
      agent_base: "rules-context-manager",
      description: "",
      has_level: 1,
      routing_keywords: base["rules-context-manager"]?.routing ?? [],
      keywords: base["rules-context-manager"]?.context ?? [],
      concepts: [],
    };
    setDraft(prev => prev ? { ...prev, agents: [...prev.agents, newAgent] } : prev);
    setSelectedAgentId(newAgent.id);
  }

  function removeAgent(id: string) {
    setDraft(prev => prev ? { ...prev, agents: prev.agents.filter(a => a.id !== id) } : prev);
    if (selectedAgentId === id) setSelectedAgentId(null);
  }

  async function handleDeploy() {
    if (!draft || deploying) return;
    setDeploying(true); setDeployError(null);
    const deptColor = DEPARTMENTS.find(d => d.code === draft.departmentCode)?.color ?? "#00C8FF";
    try {
      const res = await fetch("/api/ori/deploy-domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain_code: draft.code, domain_name: draft.name,
          description: draft.description, department: draft.department,
          department_color: deptColor, icon: draft.icon, color: draft.color,
          agents: draft.agents.map((a, i) => ({
            code: `${draft.code}-${a.layer.slice(0, 1).toUpperCase()}${i + 1}`,
            name: a.name, layer: a.layer, description: a.description,
            has_level: a.has_level, agent_base: a.agent_base, model: "gpt-4o",
            routing_keywords: a.routing_keywords, keywords: a.keywords,
          })),
          knowledge: [],
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (draft.presetCode) setInstalled(prev => new Set([...prev, draft.presetCode!]));
        logActivity({ icon: "deploy", title: `${draft.name} deployed`, dept: draft.department,
          context: `${draft.code} · ${draft.agents.length} agents initialised` });
        addNotification({ category: "system", priority: "success", title: `${draft.name} is live`,
          body: `${draft.agents.length} agents deployed in ${draft.department}.`,
          dept: draft.department, domain: draft.code });
        setDeployDone(true);
        onDeployed();
      } else { setDeployError(data.message ?? "Deploy failed"); }
    } catch { setDeployError("Network error — try again"); }
    finally { setDeploying(false); }
  }

  // Derived: which preset this draft is based on (for lock/deploy status)
  const draftIsDeployed = draft?.presetCode ? installed.has(draft.presetCode) : false;
  const draftIsLocked   = draft?.presetCode
    ? getMissingChain(DOMAIN_PRESETS.find(p => p.code === draft.presetCode)!, installed).length > 0
    : false;

  const selectedAgent = draft?.agents.find(a => a.id === selectedAgentId) ?? null;

  return (
    <div className="flex-1 flex overflow-hidden">

      {/* ── LEFT: Domain Library (300px) ──────────────────────────────────── */}
      <div className="w-[300px] shrink-0 border-r border-border flex flex-col overflow-hidden bg-surface">

        {/* New domain + search */}
        <div className="px-3 py-3 border-b border-border space-y-2 shrink-0">
          <button type="button"
            onClick={() => { setDraft(createBlankDraft()); setTab("identity"); setSelectedAgentId(null); setDeployDone(false); setDeployError(null); }}
            className="w-full flex items-center justify-center gap-2 py-2 border border-primary text-primary text-[10px] font-mono uppercase tracking-widest hover:bg-primary/5 transition-colors"
          >
            <IconPlus size={10} />New Domain
          </button>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search presets…"
            className="w-full bg-background border border-border text-[9px] font-mono text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim px-2.5 py-1.5 transition-colors"
          />
        </div>

        {/* Dept filter chips */}
        <div className="px-3 py-2 border-b border-border-subtle flex flex-wrap gap-1 shrink-0">
          <button type="button" onClick={() => setFilterDept("all")}
            className={cn("h-5 px-2 text-[8px] font-mono border transition-colors",
              filterDept === "all" ? "border-primary text-primary" : "border-border text-foreground-dim hover:border-foreground-dim")}
          >ALL</button>
          {DEPARTMENTS.map(d => (
            <button key={d.code} type="button" onClick={() => setFilterDept(filterDept === d.code ? "all" : d.code)}
              className={cn("h-5 px-2 text-[8px] font-mono border transition-colors",
                filterDept === d.code ? "border-primary text-primary" : "border-border text-foreground-dim hover:border-foreground-dim")}
            >{d.code}</button>
          ))}
        </div>

        {/* Preset library by level */}
        <div className="flex-1 overflow-y-auto">
          {hierarchyLevels.map(({ level, label, presets }) => {
            const isOpen = expandedLevel.has(level);
            return (
              <div key={level} className="border-b border-border-subtle last:border-b-0">
                <button type="button"
                  onClick={() => setExpandedLevel(prev => { const n = new Set(prev); n.has(level) ? n.delete(level) : n.add(level); return n; })}
                  className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface-raised transition-colors text-left"
                >
                  <IconChevronDown size={9} className={cn("text-foreground-dim/40 transition-transform shrink-0", !isOpen && "-rotate-90")} />
                  <span className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest flex-1">{label}</span>
                  <span className="text-[7px] font-mono text-foreground-dim/30">{presets.length}</span>
                </button>
                {isOpen && (
                  <div className="pb-1">
                    {presets.map(p => {
                      const DIcon = (Icons as Record<string, AnyIcon>)[p.icon] ?? IconBot;
                      const isDraft = draft?.presetCode === p.code;
                      return (
                        <button key={p.code} type="button" onClick={() => openPreset(p.code)}
                          className={cn(
                            "w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors border-l-2",
                            isDraft
                              ? "bg-surface-raised"
                              : "hover:bg-surface-raised border-l-transparent",
                            p.isDeployed ? "opacity-70" : "",
                          )}
                          style={isDraft ? { borderLeftColor: p.color } : undefined}
                        >
                          <div className="w-5 h-5 flex items-center justify-center border shrink-0"
                            style={{ borderColor: `${p.color}40`, color: p.color }}>
                            {p.isLocked ? <IconLock size={8} /> : <DIcon size={9} strokeWidth={1.5} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-medium text-foreground truncate">{p.name}</span>
                              {p.isDeployed && <IconCheck size={8} className="text-success shrink-0" />}
                              {p.isLocked && <IconLock size={8} className="text-foreground-dim/30 shrink-0" />}
                            </div>
                            <div className="text-[8px] font-mono text-foreground-dim/50">{p.departmentCode} · {p.agents.length} agents</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── RIGHT: Domain Workspace ───────────────────────────────────────── */}
      {!draft ? (
        <div className="flex-1 flex items-center justify-center text-center px-12">
          <div className="space-y-4 max-w-sm">
            <div className="w-16 h-16 border border-border mx-auto flex items-center justify-center">
              <IconLayers size={24} className="text-foreground-dim/20" />
            </div>
            <div>
              <p className="text-module-sm text-foreground-muted mb-1">Select a preset or start fresh</p>
              <p className="text-body-sm text-foreground-dim">Pick a domain from the library to configure and deploy, or click New Domain to build from scratch.</p>
            </div>
            <button type="button"
              onClick={() => { setDraft(createBlankDraft()); setTab("identity"); }}
              className="mx-auto flex items-center gap-2 px-6 py-2.5 border border-primary text-primary text-body-sm hover:bg-primary/5 transition-colors"
            >
              <IconPlus size={12} />New Domain
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* Workspace header */}
          <div className="px-6 py-4 border-b border-border bg-surface-raised shrink-0"
            style={{ borderLeft: `3px solid ${draft.color}` }}>
            <div className="flex items-center gap-4">
              <div className="w-8 h-8 flex items-center justify-center border shrink-0"
                style={{ borderColor: `${draft.color}40`, color: draft.color }}>
                {(() => { const DI = (Icons as Record<string, AnyIcon>)[draft.icon] ?? IconBot; return <DI size={14} strokeWidth={1.5} />; })()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-module-sm text-foreground font-medium truncate">
                    {draft.name || "Unnamed Domain"}
                  </span>
                  {draft.code && (
                    <span className="text-[9px] font-mono shrink-0" style={{ color: draft.color }}>{draft.code}</span>
                  )}
                  {draftIsDeployed && (
                    <span className="flex items-center gap-1 text-[8px] font-mono text-success border border-success/30 px-1.5 py-px shrink-0">
                      <IconCheck size={7} />DEPLOYED
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[9px] font-mono text-foreground-dim/60">{draft.department}</span>
                  <span className="text-foreground-dim/30 text-[9px]">·</span>
                  <span className="text-[9px] font-mono text-foreground-dim/60">{draft.agents.length} agents</span>
                  <span className="text-foreground-dim/30 text-[9px]">·</span>
                  <span className="text-[9px] font-mono text-foreground-dim/60">
                    {draft.agents.reduce((s, a) => s + a.routing_keywords.length, 0)} routing
                    · {draft.agents.reduce((s, a) => s + a.keywords.length, 0)} context kws
                  </span>
                </div>
              </div>
              <button type="button" onClick={() => setDraft(null)}
                className="text-foreground-dim hover:text-foreground transition-colors shrink-0">
                <IconX size={14} />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border bg-surface shrink-0 px-6">
            {(["identity", "agents", "deploy"] as const).map(t => (
              <button key={t} type="button" onClick={() => setTab(t)}
                className={cn("px-5 py-3 text-[9px] font-mono uppercase tracking-widest border-b-2 transition-colors capitalize",
                  tab === t ? "border-primary text-primary" : "border-transparent text-foreground-dim hover:text-foreground-muted")}
              >
                {t === "agents" ? `Agents (${draft.agents.length})` : t}
              </button>
            ))}
          </div>

          {/* ── IDENTITY TAB ── */}
          {tab === "identity" && (
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-3xl px-8 py-8 space-y-8">

                {/* Name + Code */}
                <div className="grid grid-cols-[1fr_140px] gap-4">
                  <div>
                    <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-2">Domain Name</label>
                    <input value={draft.name} onChange={e => updateDraft({ name: e.target.value })}
                      placeholder="e.g. Brand Identity"
                      className="w-full bg-background border border-border text-module-sm text-foreground placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim px-4 py-3 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-2">Code</label>
                    <input value={draft.code}
                      onChange={e => updateDraft({ code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4) })}
                      placeholder="BI"
                      className="w-full bg-background border border-border text-module-sm text-foreground font-mono placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim px-4 py-3 transition-colors uppercase"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-2">Description</label>
                  <textarea value={draft.description} onChange={e => updateDraft({ description: e.target.value })}
                    rows={3} placeholder="What does this domain do? What problem does it solve?"
                    className="w-full bg-background border border-border text-body-md text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim px-4 py-3 resize-y transition-colors"
                  />
                </div>

                {/* Department */}
                <div>
                  <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-2">Department</label>
                  <div className="flex flex-wrap gap-2">
                    {DEPARTMENTS.map(d => (
                      <button key={d.code} type="button" onClick={() => updateDraft({ department: d.name, departmentCode: d.code })}
                        className={cn("flex items-center gap-2 px-3 py-2 border text-body-sm transition-colors",
                          draft.departmentCode === d.code ? "text-foreground" : "border-border text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted")}
                        style={draft.departmentCode === d.code ? { borderColor: d.color, color: d.color, background: `${d.color}0D` } : undefined}
                      >
                        <div className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                        {d.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color */}
                <div>
                  <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-2">Color</label>
                  <div className="flex items-center gap-3 flex-wrap">
                    {COLOR_PRESETS.map(c => (
                      <button key={c} type="button" onClick={() => updateDraft({ color: c })}
                        className={cn("w-7 h-7 border-2 transition-all", draft.color === c ? "border-foreground scale-110" : "border-transparent hover:scale-105")}
                        style={{ background: c }}
                      />
                    ))}
                    <div className="flex items-center gap-2 border border-border px-3 py-1.5">
                      <div className="w-4 h-4 shrink-0" style={{ background: draft.color }} />
                      <input type="text" value={draft.color}
                        onChange={e => { if (/^#[0-9A-Fa-f]{0,6}$/.test(e.target.value)) updateDraft({ color: e.target.value }); }}
                        className="bg-transparent text-[9px] font-mono text-foreground-muted focus:outline-none w-20"
                      />
                    </div>
                  </div>
                </div>

                {/* Icon */}
                <div>
                  <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-2">Icon</label>
                  <div className="flex flex-wrap gap-2">
                    {ICON_OPTIONS.map(iconName => {
                      const Ic = (Icons as Record<string, AnyIcon>)[iconName] ?? IconBot;
                      const isSelected = draft.icon === iconName;
                      return (
                        <button key={iconName} type="button" onClick={() => updateDraft({ icon: iconName })}
                          className={cn("w-9 h-9 flex items-center justify-center border transition-colors",
                            isSelected ? "border-primary bg-primary/5 text-primary" : "border-border text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted")}
                        >
                          <Ic size={14} strokeWidth={1.5} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Concept outputs */}
                <div>
                  <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Concept Outputs</label>
                  <p className="text-[8px] font-mono text-foreground-dim/40 mb-3">Knowledge this domain produces — click to add, click again to remove</p>

                  {/* Active concepts */}
                  {draft.concepts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4 pb-4 border-b border-border-subtle">
                      {draft.concepts.map(c => {
                        const meta = CONCEPT_OUTPUTS.find(x => x.id === c);
                        return (
                          <span key={c} title={meta?.description}
                            className="group flex items-center gap-1 text-[9px] font-mono px-2 py-1 border border-primary/40 text-primary/80 bg-primary/5">
                            {c}
                            <button type="button" onClick={() => updateDraft({ concepts: draft.concepts.filter(x => x !== c) })}
                              className="text-primary/40 hover:text-error transition-colors ml-0.5"><IconX size={8} /></button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Predefined concept grid */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {CONCEPT_OUTPUTS.map(concept => {
                      const isActive = draft.concepts.includes(concept.id);
                      return (
                        <button
                          key={concept.id}
                          type="button"
                          title={concept.description}
                          onClick={() => {
                            if (isActive) updateDraft({ concepts: draft.concepts.filter(x => x !== concept.id) });
                            else updateDraft({ concepts: [...draft.concepts, concept.id] });
                          }}
                          className={cn(
                            "text-[9px] font-mono px-2 py-1 border transition-colors",
                            isActive
                              ? "border-primary/40 text-primary/80 bg-primary/5"
                              : "border-border text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted",
                          )}
                        >
                          {isActive && <span className="mr-1 text-primary">✓</span>}
                          {concept.id}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom concept input */}
                  <div className="flex items-center gap-2">
                    <span className="text-[8px] font-mono text-foreground-dim/40 shrink-0">Custom:</span>
                    <input placeholder="type concept, press Enter"
                      className="flex-1 bg-background border border-border text-[9px] font-mono text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim px-3 py-1.5 transition-colors max-w-xs"
                      onKeyDown={e => {
                        if (e.key === "Enter") {
                          const v = (e.target as HTMLInputElement).value.trim().toLowerCase().replace(/\s+/g, "-");
                          if (v && !draft.concepts.includes(v)) updateDraft({ concepts: [...draft.concepts, v] });
                          (e.target as HTMLInputElement).value = "";
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Requires */}
                {draft.requires.length > 0 && (
                  <div>
                    <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-2">Requires</label>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.requires.map(code => {
                        const dep = DOMAIN_PRESETS.find(p => p.code === code);
                        const ok = installed.has(code);
                        return (
                          <span key={code} className={cn("flex items-center gap-1 text-[9px] font-mono px-2 py-1 border",
                            ok ? "border-success/30 text-success" : "border-warning/40 text-warning/80")}>
                            {ok ? <IconCheck size={8} /> : <IconAlertCircle size={8} />}
                            {dep?.name ?? code}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── AGENTS TAB ── */}
          {tab === "agents" && (
            <div className="flex-1 flex overflow-hidden">

              {/* Agent list (240px) */}
              <div className="w-[240px] shrink-0 border-r border-border flex flex-col overflow-hidden bg-surface">
                <div className="px-4 py-3 border-b border-border-subtle shrink-0 flex items-center justify-between">
                  <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Agents</span>
                  <button type="button" onClick={addAgent}
                    className="flex items-center gap-1 text-[9px] font-mono text-primary border border-primary/30 px-2 py-1 hover:bg-primary/5 transition-colors">
                    <IconPlus size={9} />Add
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {draft.agents.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-10 gap-2 px-4">
                      <IconBot size={16} className="text-foreground-dim/20" />
                      <p className="text-[9px] font-mono text-foreground-dim/40 text-center">No agents. Click Add to create one.</p>
                    </div>
                  )}
                  {draft.agents
                    .slice().sort((a, b) => LAYER_ORDER.indexOf(a.layer) - LAYER_ORDER.indexOf(b.layer))
                    .map(agent => {
                      const LayerIcon = LAYER_ICON[agent.layer] ?? IconBot;
                      const lm = LAYER_META[agent.layer];
                      const isSelected = selectedAgentId === agent.id;
                      return (
                        <div key={agent.id}
                          className={cn("flex items-center gap-2 px-4 py-3 border-b border-border-subtle cursor-pointer transition-colors group",
                            isSelected ? "bg-surface-raised border-r-2 border-primary" : "hover:bg-surface-raised")}
                          onClick={() => setSelectedAgentId(isSelected ? null : agent.id)}
                        >
                          <LayerIcon size={10} strokeWidth={1.5} style={{ color: lm?.color }} className="shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="text-[10px] font-medium text-foreground truncate">{agent.name}</div>
                            <div className="text-[8px] font-mono capitalize" style={{ color: `${lm?.color}80` }}>{agent.layer}</div>
                          </div>
                          <button type="button" onClick={e => { e.stopPropagation(); removeAgent(agent.id); }}
                            className="opacity-0 group-hover:opacity-100 text-foreground-dim/40 hover:text-error transition-all">
                            <IconX size={10} />
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Agent config + keyword explorer */}
              {selectedAgent ? (
                <div className="flex-1 flex flex-col overflow-hidden">

                  {/* Agent identity form */}
                  <div className="px-6 py-4 border-b border-border-subtle bg-surface shrink-0">
                    <div className="grid grid-cols-[1fr_180px_160px] gap-4">
                      <div>
                        <label className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider block mb-1">Name</label>
                        <input value={selectedAgent.name}
                          onChange={e => updateAgent(selectedAgent.id, { name: e.target.value })}
                          className="w-full bg-background border border-border text-body-md text-foreground placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim px-3 py-2 transition-colors"
                        />
                      </div>
                      <div>
                        <label className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider block mb-1">Layer</label>
                        <select value={selectedAgent.layer}
                          onChange={e => updateAgent(selectedAgent.id, { layer: e.target.value as LayerSlug })}
                          className="w-full bg-background border border-border text-body-sm text-foreground focus:outline-none focus:border-foreground-dim px-3 py-2 transition-colors"
                        >
                          {LAYER_ORDER.map(l => <option key={l} value={l}>{l}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider block mb-1">Agent base</label>
                        <select value={selectedAgent.agent_base}
                          onChange={e => updateAgent(selectedAgent.id, { agent_base: e.target.value })}
                          className="w-full bg-background border border-border text-body-sm text-foreground focus:outline-none focus:border-foreground-dim px-3 py-2 transition-colors"
                        >
                          {AGENT_BASES.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="mt-3">
                      <input value={selectedAgent.description}
                        onChange={e => updateAgent(selectedAgent.id, { description: e.target.value })}
                        placeholder="What does this agent do?"
                        className="w-full bg-background border border-border text-body-sm text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim px-3 py-2 transition-colors"
                      />
                    </div>
                    {/* Concepts */}
                    <div className="flex items-center gap-2 mt-3 flex-wrap">
                      <span className="text-[8px] font-mono text-foreground-dim/40 uppercase tracking-wider shrink-0">Concepts produced:</span>
                      {selectedAgent.concepts.map(c => (
                        <span key={c} className="flex items-center gap-0.5 text-[8px] font-mono px-1.5 py-0.5 border border-primary/25 text-primary/60">
                          {c}
                          <button type="button" onClick={() => updateAgent(selectedAgent.id, { concepts: selectedAgent.concepts.filter(x => x !== c) })}
                            className="hover:text-error transition-colors ml-0.5"><IconX size={7} /></button>
                        </span>
                      ))}
                      <input placeholder="+ concept" style={{ width: "100px" }}
                        className="bg-transparent border-b border-border-subtle text-[8px] font-mono text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim py-0.5 transition-colors"
                        onKeyDown={e => {
                          if (e.key === "Enter") {
                            const v = (e.target as HTMLInputElement).value.trim().toLowerCase().replace(/\s+/g, "-");
                            if (v && !selectedAgent.concepts.includes(v))
                              updateAgent(selectedAgent.id, { concepts: [...selectedAgent.concepts, v] });
                            (e.target as HTMLInputElement).value = "";
                          }
                        }}
                      />
                    </div>
                  </div>

                  {/* Keyword explorer — 3 columns, full remaining height */}
                  <div className="flex-1 flex overflow-hidden">
                    {/* Left: Concept tree */}
                    <div className="w-[240px] shrink-0 border-r border-border-subtle flex flex-col overflow-hidden">
                      <div className="px-3 py-1.5 border-b border-border-subtle bg-surface-raised shrink-0">
                        <span className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest">Concept Browser</span>
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <ConceptTreePanel
                          domainCode={draft.code || draft.presetCode}
                          layer={selectedAgent.layer}
                          activeKws={new Set([...selectedAgent.routing_keywords, ...selectedAgent.keywords])}
                          onAddKeyword={(kw, roles) => {
                            const addToRouting = roles.includes("routing");
                            const addToContext = roles.includes("context") || (!addToRouting);
                            updateAgent(selectedAgent.id, {
                              routing_keywords: addToRouting && !selectedAgent.routing_keywords.includes(kw)
                                ? [...selectedAgent.routing_keywords, kw] : selectedAgent.routing_keywords,
                              keywords: addToContext && !selectedAgent.keywords.includes(kw)
                                ? [...selectedAgent.keywords, kw] : selectedAgent.keywords,
                            });
                          }}
                        />
                      </div>
                    </div>

                    {/* Center: Routing + Context editors */}
                    <div className="flex-1 flex flex-col overflow-hidden border-r border-border-subtle">
                      <div className="flex-1 overflow-y-auto">
                        {/* Routing */}
                        <div className="px-5 py-4 border-b border-border-subtle">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Routing Keywords</span>
                            <span className="text-[7px] font-mono px-1 py-px border ml-auto shrink-0"
                              style={{ borderColor: "#00C8FF40", color: "#00C8FF" }}>R</span>
                            <span className="text-[8px] font-mono text-foreground-dim/40">{selectedAgent.routing_keywords.length}</span>
                          </div>
                          <p className="text-[8px] font-mono text-foreground-dim/40 mb-3">Dispatch triggers — routes incoming messages to this agent</p>
                          <ChipEditor
                            keywords={selectedAgent.routing_keywords}
                            presetPool={[]}
                            accentColor={LAYER_META[selectedAgent.layer]?.color ?? "#00C8FF"}
                            onChange={kws => updateAgent(selectedAgent.id, { routing_keywords: kws })}
                          />
                        </div>
                        {/* Context */}
                        <div className="px-5 py-4">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Context Keywords</span>
                            <span className="text-[7px] font-mono px-1 py-px border ml-auto shrink-0"
                              style={{ borderColor: "#9E87B540", color: "#9E87B5" }}>C</span>
                            <span className="text-[8px] font-mono text-foreground-dim/40">{selectedAgent.keywords.length}</span>
                          </div>
                          <p className="text-[8px] font-mono text-foreground-dim/40 mb-3">Knowledge scope — pulled into this agent's context window</p>
                          <ChipEditor
                            keywords={selectedAgent.keywords}
                            presetPool={[]}
                            accentColor={LAYER_META[selectedAgent.layer]?.color ?? "#9E87B5"}
                            onChange={kws => updateAgent(selectedAgent.id, { keywords: kws })}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Right: Suggestions */}
                    <div className="w-[240px] shrink-0 flex flex-col overflow-hidden">
                      <SuggestionsPanel
                        activeKws={toActiveKeywords(selectedAgent.routing_keywords, selectedAgent.keywords)}
                        domainCode={draft.code || draft.presetCode}
                        onAddKeyword={(kw, roles) => {
                          const toRouting = roles.includes("routing");
                          const toContext = roles.includes("context") || !toRouting;
                          updateAgent(selectedAgent.id, {
                            routing_keywords: toRouting && !selectedAgent.routing_keywords.includes(kw)
                              ? [...selectedAgent.routing_keywords, kw] : selectedAgent.routing_keywords,
                            keywords: toContext && !selectedAgent.keywords.includes(kw)
                              ? [...selectedAgent.keywords, kw] : selectedAgent.keywords,
                          });
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-center px-8">
                  <div className="space-y-2">
                    <IconBot size={20} className="text-foreground-dim/20 mx-auto" />
                    <p className="text-body-sm text-foreground-dim">Select an agent to configure its keywords</p>
                    <p className="text-[9px] font-mono text-foreground-dim/40">Or click Add to create a new agent</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── DEPLOY TAB ── */}
          {tab === "deploy" && (
            <div className="flex-1 overflow-y-auto">
              <div className="max-w-2xl px-8 py-8 space-y-6">
                {/* Summary card */}
                <div className="border border-border bg-surface p-6 space-y-5"
                  style={{ borderLeft: `3px solid ${draft.color}` }}>
                  <h2 className="text-module-sm text-foreground font-medium">Deployment Summary</h2>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider mb-1">Domain</div>
                      <div className="text-body-md text-foreground font-medium">{draft.name || "—"}</div>
                      <div className="text-[9px] font-mono text-foreground-dim/60">{draft.code} · {draft.department}</div>
                    </div>
                    <div>
                      <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider mb-1">Agents</div>
                      <div className="text-data-lg text-foreground font-mono">{draft.agents.length}</div>
                      <div className="text-[9px] font-mono text-foreground-dim/60">
                        {[...new Set(draft.agents.map(a => a.layer))].join(", ")}
                      </div>
                    </div>
                    <div>
                      <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider mb-1">Routing Keywords</div>
                      <div className="text-data-lg text-foreground font-mono">
                        {draft.agents.reduce((s, a) => s + a.routing_keywords.length, 0)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider mb-1">Context Keywords</div>
                      <div className="text-data-lg text-foreground font-mono">
                        {draft.agents.reduce((s, a) => s + a.keywords.length, 0)}
                      </div>
                    </div>
                  </div>

                  {/* Agent pipeline preview */}
                  <div>
                    <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider mb-2">Agent Pipeline</div>
                    <div className="space-y-1.5">
                      {draft.agents
                        .slice().sort((a, b) => LAYER_ORDER.indexOf(a.layer) - LAYER_ORDER.indexOf(b.layer))
                        .map(a => {
                          const LI = LAYER_ICON[a.layer] ?? IconBot;
                          const lm = LAYER_META[a.layer];
                          return (
                            <div key={a.id} className="flex items-center gap-2.5 py-1.5 border-b border-border-subtle last:border-b-0">
                              <LI size={10} strokeWidth={1.5} style={{ color: lm?.color }} className="shrink-0" />
                              <span className="text-[8px] font-mono uppercase tracking-wider shrink-0 w-20" style={{ color: `${lm?.color}80` }}>{a.layer}</span>
                              <span className="text-body-sm text-foreground flex-1 truncate">{a.name}</span>
                              <span className="text-[8px] font-mono text-foreground-dim/40 shrink-0">
                                {a.routing_keywords.length}R · {a.keywords.length}C
                              </span>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Concept outputs */}
                  {draft.concepts.length > 0 && (
                    <div>
                      <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider mb-2">Concept Outputs</div>
                      <div className="flex flex-wrap gap-1.5">
                        {draft.concepts.map(c => (
                          <span key={c} className="text-[9px] font-mono px-2 py-1 border border-primary/25 text-primary/70">{c}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Requires */}
                  {draft.requires.length > 0 && (
                    <div>
                      <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider mb-2">Dependencies</div>
                      <div className="flex flex-wrap gap-1.5">
                        {draft.requires.map(code => {
                          const dep = DOMAIN_PRESETS.find(p => p.code === code);
                          const ok = installed.has(code);
                          return (
                            <span key={code} className={cn("flex items-center gap-1 text-[9px] font-mono px-2 py-1 border",
                              ok ? "border-success/30 text-success" : "border-warning/40 text-warning/80")}>
                              {ok ? <IconCheck size={8} /> : <IconAlertCircle size={8} />}
                              {dep?.name ?? code}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Validation */}
                {!draft.name && (
                  <p className="flex items-center gap-1.5 text-[9px] font-mono text-warning/80">
                    <IconAlertCircle size={10} />Domain name is required
                  </p>
                )}
                {!draft.code && (
                  <p className="flex items-center gap-1.5 text-[9px] font-mono text-warning/80">
                    <IconAlertCircle size={10} />Domain code is required
                  </p>
                )}
                {draft.agents.length === 0 && (
                  <p className="flex items-center gap-1.5 text-[9px] font-mono text-warning/80">
                    <IconAlertCircle size={10} />Add at least one agent before deploying
                  </p>
                )}
                {draftIsLocked && (
                  <p className="flex items-center gap-1.5 text-[9px] font-mono text-warning/80">
                    <IconLock size={10} />Deploy required dependencies first: {draft.requires.filter(r => !installed.has(r)).join(", ")}
                  </p>
                )}
                {deployError && (
                  <p className="flex items-center gap-1.5 text-[9px] font-mono text-error">
                    <IconAlertCircle size={10} />{deployError}
                  </p>
                )}
                {deployDone && (
                  <p className="flex items-center gap-1.5 text-[9px] font-mono text-success">
                    <IconCheck size={10} />Domain deployed successfully
                  </p>
                )}

                {/* Deploy button */}
                <button
                  type="button"
                  disabled={!draft.name || !draft.code || draft.agents.length === 0 || draftIsLocked || deploying || deployDone}
                  onClick={handleDeploy}
                  className={cn(
                    "w-full flex items-center justify-center gap-3 py-4 border text-module-sm font-medium transition-colors",
                    deployDone
                      ? "border-success/40 text-success cursor-default"
                      : draftIsLocked || !draft.name || !draft.code || draft.agents.length === 0
                        ? "border-border text-foreground-dim/40 cursor-not-allowed"
                        : deploying
                          ? "border-primary/40 text-primary/60 cursor-wait"
                          : "border-primary text-primary hover:bg-primary/5",
                  )}
                >
                  {deploying ? (
                    <><IconLoader size={14} className="animate-spin" />Deploying {draft.name}…</>
                  ) : deployDone ? (
                    <><IconCheck size={14} />Deployed</>
                  ) : (
                    <><IconZap size={14} />Deploy {draft.name || "Domain"}</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Role constants ────────────────────────────────────────────────────────────

const ROLE_META: Record<KeywordRole, { label: string; short: string; color: string; description: string }> = {
  routing: { label: "Route",   short: "R", color: "#00C8FF", description: "Dispatch trigger — routes incoming messages to this agent" },
  context: { label: "Context", short: "C", color: "#9E87B5", description: "Knowledge scope — pulled into this agent's context window" },
  prompt:  { label: "Prompt",  short: "P", color: "#5FA89A", description: "System prompt — injected into this agent's instructions" },
  action:  { label: "Action",  short: "A", color: "#B89560", description: "Action trigger — activates a specific tool or capability" },
};

const ALL_ROLES: KeywordRole[] = ["routing", "context", "prompt", "action"];

// Convert flat routing+context arrays to ActiveKeyword list
function toActiveKeywords(routing: string[], context: string[]): ActiveKeyword[] {
  const map = new Map<string, Set<KeywordRole>>();
  routing.forEach(kw => { if (!map.has(kw)) map.set(kw, new Set()); map.get(kw)!.add("routing"); });
  context.forEach(kw => { if (!map.has(kw)) map.set(kw, new Set()); map.get(kw)!.add("context"); });
  return Array.from(map.entries()).map(([kw, roles]) => {
    const meta = getKeywordMeta(kw);
    return { kw, roles: Array.from(roles), conceptId: meta?.conceptId, custom: !meta };
  });
}

// ── Concept Tree (left panel of keyword explorer) ─────────────────────────────

function ConceptTreePanel({
  domainCode, layer, activeKws, onAddKeyword,
}: {
  domainCode?: string;
  layer?: LayerSlug;
  activeKws: Set<string>;
  onAddKeyword: (kw: string, roles: KeywordRole[]) => void;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [drillPath, setDrillPath] = useState<string[]>([]); // breadcrumb

  // Get visible concepts: root or children of last drilled item
  const visibleParent = drillPath[drillPath.length - 1]; // undefined = root
  const relevantConcepts = useMemo(() => {
    const domainFiltered = domainCode
      ? CONCEPT_NODES.filter(n => n.domains.length === 0 || n.domains.includes(domainCode))
      : CONCEPT_NODES;
    return domainFiltered.filter(n => n.parent === visibleParent);
  }, [domainCode, visibleParent]);

  const currentConcept = visibleParent ? CONCEPT_NODES.find(c => c.id === visibleParent) : null;

  function toggleExpand(id: string) {
    setExpanded(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function drillInto(id: string) {
    const hasChildren = CONCEPT_NODES.some(c => c.parent === id);
    if (hasChildren) setDrillPath(prev => [...prev, id]);
  }

  function drillUp(idx: number) {
    setDrillPath(prev => prev.slice(0, idx));
  }

  return (
    <div className="flex flex-col h-full">
      {/* Breadcrumb */}
      <div className="px-3 py-2 border-b border-border-subtle bg-surface-raised shrink-0">
        <div className="flex items-center gap-1 flex-wrap">
          <button type="button" onClick={() => setDrillPath([])}
            className={cn("text-[8px] font-mono transition-colors",
              drillPath.length === 0 ? "text-primary" : "text-foreground-dim hover:text-foreground-muted")}>
            Concepts
          </button>
          {drillPath.map((id, idx) => {
            const c = CONCEPT_NODES.find(n => n.id === id);
            return (
              <span key={id} className="flex items-center gap-1">
                <IconChevronRight size={8} className="text-foreground-dim/30" />
                <button type="button" onClick={() => drillUp(idx + 1)}
                  className={cn("text-[8px] font-mono transition-colors",
                    idx === drillPath.length - 1 ? "text-primary" : "text-foreground-dim hover:text-foreground-muted")}>
                  {c?.label ?? id}
                </button>
              </span>
            );
          })}
        </div>
      </div>

      {/* Concept list */}
      <div className="flex-1 overflow-y-auto">
        {currentConcept && (
          <div className="px-3 py-2 border-b border-border-subtle">
            <p className="text-[8px] font-mono text-foreground-dim/60 leading-relaxed">{currentConcept.description}</p>
          </div>
        )}

        {relevantConcepts.length === 0 && (
          <div className="px-3 py-6 text-center">
            <p className="text-[9px] font-mono text-foreground-dim/40">No sub-concepts</p>
          </div>
        )}

        {relevantConcepts.map(concept => {
          const hasChildren = CONCEPT_NODES.some(c => c.parent === concept.id);
          const isExpanded = expanded.has(concept.id);
          const activeCount = concept.keywords.filter(k => activeKws.has(k)).length;

          return (
            <div key={concept.id} className="border-b border-border-subtle last:border-b-0">
              {/* Concept header */}
              <div className="flex items-center gap-1 px-3 py-2 hover:bg-surface-raised transition-colors group">
                {hasChildren ? (
                  <button type="button" onClick={() => drillInto(concept.id)}
                    className="flex items-center gap-1.5 flex-1 text-left min-w-0">
                    <IconChevronRight size={9} className="text-foreground-dim/40 shrink-0 group-hover:text-primary transition-colors" />
                    <span className="text-[10px] font-medium text-foreground-muted truncate group-hover:text-foreground">{concept.label}</span>
                  </button>
                ) : (
                  <button type="button" onClick={() => toggleExpand(concept.id)}
                    className="flex items-center gap-1.5 flex-1 text-left min-w-0">
                    <IconChevronDown size={9} className={cn("text-foreground-dim/40 shrink-0 transition-transform", isExpanded && "rotate-0", !isExpanded && "-rotate-90")} />
                    <span className="text-[10px] font-medium text-foreground-muted truncate">{concept.label}</span>
                  </button>
                )}
                {activeCount > 0 && (
                  <span className="text-[7px] font-mono px-1 py-px border border-primary/30 text-primary/70 shrink-0">{activeCount}</span>
                )}
                {hasChildren && (
                  <button type="button" onClick={() => toggleExpand(concept.id)}
                    className="text-foreground-dim/30 hover:text-foreground-dim transition-colors ml-1 shrink-0">
                    <IconChevronDown size={9} className={cn("transition-transform", isExpanded && "rotate-0", !isExpanded && "-rotate-90")} />
                  </button>
                )}
              </div>

              {/* Keywords under concept */}
              {isExpanded && (
                <div className="px-3 pb-2 space-y-0.5">
                  {concept.keywords.map(kw => {
                    const isActive = activeKws.has(kw);
                    const meta = getKeywordMeta(kw);
                    return (
                      <button
                        key={kw}
                        type="button"
                        disabled={isActive}
                        onClick={() => onAddKeyword(kw, meta?.defaultRoles ?? ["context"])}
                        className={cn(
                          "w-full flex items-center gap-2 px-2 py-1.5 text-left transition-colors border",
                          isActive
                            ? "border-transparent text-foreground-dim/40 cursor-default"
                            : "border-transparent hover:border-border-subtle hover:bg-surface-raised text-foreground-muted hover:text-foreground",
                        )}
                      >
                        <span className="text-[9px] font-mono flex-1 truncate">{kw}</span>
                        {isActive ? (
                          <IconCheck size={8} className="text-success shrink-0" />
                        ) : (
                          <IconPlus size={8} className="text-foreground-dim/30 shrink-0 opacity-0 group-hover:opacity-100" />
                        )}
                        {meta && (
                          <div className="flex gap-0.5 shrink-0">
                            {meta.defaultRoles.map(r => (
                              <span key={r} className="text-[6px] font-mono px-0.5"
                                style={{ color: `${ROLE_META[r].color}60` }}>
                                {ROLE_META[r].short}
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                  {concept.keywords.length === 0 && (
                    <p className="text-[8px] font-mono text-foreground-dim/30 py-1 px-2">No keywords defined</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Active keywords panel (center) ────────────────────────────────────────────

function ActiveKeywordsPanel({
  activeKws, accentColor, onToggleRole, onRemove, onAddCustom,
}: {
  activeKws: ActiveKeyword[];
  accentColor: string;
  onToggleRole: (kw: string, role: KeywordRole) => void;
  onRemove: (kw: string) => void;
  onAddCustom: (kw: string) => void;
}) {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function addCustom(raw: string) {
    const kw = raw.trim().toLowerCase().replace(/\s+/g, "-");
    if (!kw || activeKws.some(a => a.kw === kw)) { setInput(""); return; }
    onAddCustom(kw); setInput("");
  }

  const routingCount = activeKws.filter(k => k.roles.includes("routing")).length;
  const contextCount = activeKws.filter(k => k.roles.includes("context")).length;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-border-subtle bg-surface-raised shrink-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Active Keywords</span>
          <span className="text-[8px] font-mono text-foreground-dim/40">{activeKws.length} total</span>
        </div>
        <div className="flex items-center gap-3">
          {ALL_ROLES.map(r => {
            const count = r === "routing" ? routingCount : r === "context" ? contextCount
              : activeKws.filter(k => k.roles.includes(r)).length;
            return (
              <div key={r} className="flex items-center gap-1">
                <span className="text-[7px] font-mono px-1 py-px border"
                  style={{ borderColor: `${ROLE_META[r].color}40`, color: ROLE_META[r].color }}>
                  {ROLE_META[r].short}
                </span>
                <span className="text-[8px] font-mono text-foreground-dim/40">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Keyword list */}
      <div className="flex-1 overflow-y-auto">
        {activeKws.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <p className="text-[9px] font-mono text-foreground-dim/40">No keywords set</p>
            <p className="text-[8px] font-mono text-foreground-dim/25">Browse concepts → or type below</p>
          </div>
        )}

        {activeKws.map(akw => {
          const meta = getKeywordMeta(akw.kw);
          const conceptNode = meta ? CONCEPT_NODES.find(c => c.id === meta.conceptId) : null;
          return (
            <div key={akw.kw} className="border-b border-border-subtle last:border-b-0 px-4 py-3">
              {/* Keyword + concept tag */}
              <div className="flex items-start gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-mono text-foreground font-medium">{akw.kw}</span>
                    {akw.custom && (
                      <span className="text-[7px] font-mono px-1 py-px border border-border text-foreground-dim/40">custom</span>
                    )}
                    {conceptNode && (
                      <span className="text-[7px] font-mono text-foreground-dim/40">{conceptNode.label}</span>
                    )}
                  </div>
                  {meta?.description && (
                    <p className="text-[8px] font-mono text-foreground-dim/50 mt-0.5 leading-relaxed">{meta.description}</p>
                  )}
                </div>
                <button type="button" onClick={() => onRemove(akw.kw)}
                  className="text-foreground-dim/30 hover:text-error transition-colors shrink-0 mt-0.5">
                  <IconX size={10} />
                </button>
              </div>

              {/* Role toggles */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[7px] font-mono text-foreground-dim/30 mr-1">role:</span>
                {ALL_ROLES.map(role => {
                  const active = akw.roles.includes(role);
                  const rm = ROLE_META[role];
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => onToggleRole(akw.kw, role)}
                      title={rm.description}
                      className={cn(
                        "flex items-center gap-1 text-[8px] font-mono px-1.5 py-0.5 border transition-colors",
                        active
                          ? "font-semibold"
                          : "border-border-subtle text-foreground-dim/30 hover:text-foreground-dim hover:border-border",
                      )}
                      style={active ? { borderColor: `${rm.color}50`, color: rm.color, background: `${rm.color}0D` } : undefined}
                    >
                      {rm.short} <span className="hidden sm:inline">{rm.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom add input */}
      <div className="px-4 py-3 border-t border-border-subtle shrink-0">
        <div className="flex items-center gap-2">
          <IconPlus size={10} className="text-foreground-dim/30 shrink-0" />
          <input
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && input.trim()) { e.preventDefault(); addCustom(input); } }}
            onBlur={() => { if (input.trim()) addCustom(input); }}
            placeholder="Add custom keyword…"
            className="flex-1 bg-transparent text-[9px] font-mono text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none border-b border-border-subtle focus:border-foreground-dim py-0.5 transition-colors"
          />
        </div>
      </div>
    </div>
  );
}

// ── Suggestions panel (right) ─────────────────────────────────────────────────

function SuggestionsPanel({
  activeKws, domainCode, onAddKeyword,
}: {
  activeKws: ActiveKeyword[];
  domainCode?: string;
  onAddKeyword: (kw: string, roles: KeywordRole[]) => void;
}) {
  const activeKwStrings = activeKws.map(a => a.kw);
  const suggestions = useMemo(
    () => getSuggestionsFor(activeKwStrings, domainCode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeKwStrings.join(","), domainCode]
  );

  // Group suggestions by concept
  const grouped = useMemo(() => {
    const map = new Map<string, typeof suggestions>();
    suggestions.forEach(s => {
      const concept = CONCEPT_NODES.find(c => c.id === s.conceptId);
      const key = concept?.label ?? "Other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    });
    return Array.from(map.entries());
  }, [suggestions]);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-2.5 border-b border-border-subtle bg-surface-raised shrink-0">
        <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Suggested Next</span>
        <p className="text-[8px] font-mono text-foreground-dim/40 mt-0.5">
          {suggestions.length > 0 ? `${suggestions.length} suggestions based on active keywords` : "Add keywords to see suggestions"}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto">
        {suggestions.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 gap-2">
            <IconHash size={16} className="text-foreground-dim/20" />
            <p className="text-[9px] font-mono text-foreground-dim/40 text-center px-4">
              Suggestions appear as you build your keyword set
            </p>
          </div>
        )}

        {grouped.map(([conceptLabel, sug]) => (
          <div key={conceptLabel} className="border-b border-border-subtle last:border-b-0">
            <div className="px-4 py-1.5 bg-surface-raised">
              <span className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider">{conceptLabel}</span>
            </div>
            {sug.map(s => (
              <button
                key={s.kw}
                type="button"
                onClick={() => onAddKeyword(s.kw, s.defaultRoles)}
                className="w-full flex items-start gap-2 px-4 py-2.5 hover:bg-surface-raised transition-colors text-left border-t border-border-subtle first:border-t-0"
              >
                <IconArrowRight size={9} className="text-foreground-dim/30 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-mono text-foreground-muted">{s.kw}</span>
                    <div className="flex gap-0.5">
                      {s.defaultRoles.map(r => (
                        <span key={r} className="text-[6px] font-mono px-0.5"
                          style={{ color: `${ROLE_META[r].color}70` }}>
                          {ROLE_META[r].short}
                        </span>
                      ))}
                    </div>
                  </div>
                  {s.description && (
                    <p className="text-[8px] font-mono text-foreground-dim/40 mt-0.5 truncate">{s.description}</p>
                  )}
                  <p className="text-[7px] font-mono text-foreground-dim/25 mt-0.5 italic">{s.reason}</p>
                </div>
                <span className="text-[8px] font-mono text-foreground-dim/25 shrink-0 mt-0.5">w{s.weight}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── AGENT CONFIG PANEL ────────────────────────────────────────────────────────

function AgentConfigPanel({
  agentId, presetAgent, domainCode, onSaved,
}: {
  agentId: string; presetAgent: PresetAgent | null; domainCode?: string; onSaved?: () => void;
}) {
  const [agent, setAgent]       = useState<AgentFull | null>(null);
  const [loading, setLoading]   = useState(true);
  const [activeKws, setActiveKws] = useState<ActiveKeyword[]>([]);
  const [instructions, setInstructions] = useState("");
  const [model, setModel]       = useState("gpt-4o");
  const [status, setStatus]     = useState<"active" | "idle">("active");
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [tab, setTab]           = useState<"keywords" | "config">("keywords");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/agents/${agentId}`)
      .then(r => r.json())
      .then((data: AgentFull) => {
        setAgent(data);
        const routing = data.routing_keywords?.length ? data.routing_keywords : presetAgent?.routing_keywords ?? [];
        const context = data.keywords?.length ? data.keywords : presetAgent?.keywords ?? [];
        setActiveKws(toActiveKeywords(routing, context));
        setInstructions(data.custom_instructions ?? "");
        setModel(data.llm_model ?? "gpt-4o");
        setStatus(data.status === "active" ? "active" : "idle");
      })
      .catch(() => setError("Failed to load agent"))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agentId]);

  function addKeyword(kw: string, roles: KeywordRole[]) {
    if (activeKws.some(a => a.kw === kw)) return;
    const meta = getKeywordMeta(kw);
    setActiveKws(prev => [...prev, { kw, roles, conceptId: meta?.conceptId, custom: !meta }]);
  }

  function toggleRole(kw: string, role: KeywordRole) {
    setActiveKws(prev => prev.map(a => {
      if (a.kw !== kw) return a;
      const has = a.roles.includes(role);
      const newRoles = has ? a.roles.filter(r => r !== role) : [...a.roles, role];
      // Always keep at least one role
      return { ...a, roles: newRoles.length > 0 ? newRoles : a.roles };
    }));
  }

  function removeKeyword(kw: string) {
    setActiveKws(prev => prev.filter(a => a.kw !== kw));
  }

  async function save() {
    setSaving(true); setError(null);
    const routing = activeKws.filter(k => k.roles.includes("routing")).map(k => k.kw);
    const context = activeKws.filter(k => k.roles.includes("context")).map(k => k.kw);
    // Prompt-role keywords: append as a block to custom_instructions
    const promptKws = activeKws.filter(k => k.roles.includes("prompt")).map(k => k.kw);
    let finalInstructions = instructions.replace(/\n\n### Prompt keywords:[\s\S]*$/, "").trimEnd();
    if (promptKws.length > 0) {
      finalInstructions += `\n\n### Prompt keywords:\n${promptKws.join(" · ")}`;
    }
    try {
      const res = await fetch(`/api/agents/${agentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          routing_keywords: routing, keywords: context,
          custom_instructions: finalInstructions, llm_model: model, status,
        }),
      });
      if (res.ok) { setSaved(true); setTimeout(() => setSaved(false), 2000); onSaved?.(); }
      else { const d = await res.json(); setError(d.error ?? "Save failed"); }
    } catch { setError("Network error"); }
    finally { setSaving(false); }
  }

  if (loading) return (
    <div className="flex-1 flex items-center justify-center gap-2 text-foreground-dim">
      <IconLoader size={14} className="animate-spin" />
      <span className="text-body-sm">Loading…</span>
    </div>
  );

  if (!agent) return (
    <div className="flex-1 flex items-center justify-center gap-2 text-error">
      <IconAlertCircle size={14} /><span className="text-body-sm">{error ?? "Agent not found"}</span>
    </div>
  );

  const LayerIcon = LAYER_ICON[agent.layer as LayerSlug] ?? IconBot;
  const layerMeta = LAYER_META[agent.layer as LayerSlug];
  const accentColor = layerMeta?.color ?? "#00C8FF";
  const activeKwSet = new Set(activeKws.map(a => a.kw));

  return (
    <div className="flex-1 flex flex-col overflow-hidden">

      {/* Agent header */}
      <div className="px-5 py-3.5 border-b border-border bg-surface-raised shrink-0"
        style={{ borderLeft: `3px solid ${accentColor}` }}>
        <div className="flex items-center gap-2 mb-1">
          <LayerIcon size={11} strokeWidth={1.5} style={{ color: accentColor }} />
          <span className="text-[9px] font-mono uppercase tracking-wider" style={{ color: accentColor }}>{agent.layer}</span>
          <span className="text-[8px] font-mono text-foreground-dim/40 ml-1">{agent.code}</span>
          <div className={cn("w-1.5 h-1.5 rounded-full ml-auto", agent.status === "active" ? "bg-success" : "bg-warning/60")} />
          <span className="text-[9px] font-mono text-foreground-dim">{agent.status}</span>
        </div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-module-sm text-foreground font-medium">{agent.name}</h2>
            <p className="text-body-sm text-foreground-muted mt-0.5 line-clamp-1">{agent.description}</p>
          </div>
          {presetAgent?.concepts && presetAgent.concepts.length > 0 && (
            <div className="flex flex-wrap gap-1 shrink-0">
              {presetAgent.concepts.map(c => (
                <span key={c} className="text-[7px] font-mono px-1.5 py-px border border-primary/25 text-primary/60">{c}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border bg-surface shrink-0">
        {(["keywords", "config"] as const).map(t => (
          <button key={t} type="button" onClick={() => setTab(t)}
            className={cn("px-5 py-2.5 text-[9px] font-mono uppercase tracking-widest border-b-2 transition-colors capitalize",
              tab === t ? "border-primary text-primary" : "border-transparent text-foreground-dim hover:text-foreground-muted")}
          >{t === "keywords" ? `Keywords (${activeKws.length})` : "Config"}</button>
        ))}
      </div>

      {/* Tab: Keywords — 3-column explorer */}
      {tab === "keywords" && (
        <div className="flex-1 flex overflow-hidden">

          {/* Left: Concept tree */}
          <div className="w-[220px] shrink-0 border-r border-border-subtle overflow-hidden flex flex-col">
            <div className="px-3 py-1.5 border-b border-border-subtle bg-surface shrink-0">
              <span className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest">Browse</span>
            </div>
            <div className="flex-1 overflow-hidden">
              <ConceptTreePanel
                domainCode={domainCode}
                layer={agent.layer as LayerSlug}
                activeKws={activeKwSet}
                onAddKeyword={addKeyword}
              />
            </div>
          </div>

          {/* Center: Active keywords */}
          <div className="flex-1 border-r border-border-subtle overflow-hidden flex flex-col">
            <ActiveKeywordsPanel
              activeKws={activeKws}
              accentColor={accentColor}
              onToggleRole={toggleRole}
              onRemove={removeKeyword}
              onAddCustom={kw => addKeyword(kw, ["context"])}
            />
          </div>

          {/* Right: Suggestions */}
          <div className="w-[230px] shrink-0 overflow-hidden flex flex-col">
            <SuggestionsPanel
              activeKws={activeKws}
              domainCode={domainCode}
              onAddKeyword={addKeyword}
            />
          </div>
        </div>
      )}

      {/* Tab: Config */}
      {tab === "config" && (
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-5 space-y-6">

            {/* Custom instructions */}
            <div>
              <div className="text-os-title-sm text-foreground-dim uppercase tracking-widest mb-2">Custom instructions</div>
              <textarea
                value={instructions}
                onChange={e => setInstructions(e.target.value)}
                rows={6}
                placeholder="Additional instructions appended to this agent's system prompt…"
                className="w-full bg-background border border-border text-body-sm text-foreground-muted placeholder:text-foreground-dim/30 focus:outline-none focus:border-foreground-dim p-3 font-mono resize-y transition-colors"
              />
              {activeKws.some(k => k.roles.includes("prompt")) && (
                <p className="text-[8px] font-mono text-foreground-dim/40 mt-1.5 flex items-center gap-1">
                  <span className="w-1 h-1 rounded-full bg-primary/60 shrink-0" />
                  {activeKws.filter(k => k.roles.includes("prompt")).length} prompt-role keywords will be appended on save
                </p>
              )}
            </div>

            {/* Model */}
            <div>
              <div className="text-os-title-sm text-foreground-dim uppercase tracking-widest mb-2">LLM model</div>
              <div className="grid grid-cols-2 gap-1.5">
                {LLM_MODELS.map(m => (
                  <button key={m.value} type="button" onClick={() => setModel(m.value)}
                    className={cn("flex flex-col items-start px-3 py-2 border text-left transition-colors",
                      model === m.value ? "border-primary bg-primary/5 text-primary" : "border-border text-foreground-muted hover:border-foreground-dim")}
                  >
                    <span className="text-body-sm font-medium">{m.label}</span>
                    <span className="text-[8px] font-mono text-foreground-dim/60">{m.provider}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Status */}
            <div>
              <div className="text-os-title-sm text-foreground-dim uppercase tracking-widest mb-2">Status</div>
              <div className="flex gap-2">
                {(["active", "idle"] as const).map(s => (
                  <button key={s} type="button" onClick={() => setStatus(s)}
                    className={cn("flex items-center gap-2 px-3 py-2 border text-body-sm transition-colors capitalize",
                      status === s
                        ? s === "active" ? "border-success/40 text-success bg-success/5" : "border-warning/40 text-warning/80"
                        : "border-border text-foreground-dim hover:border-foreground-dim")}
                  >
                    <div className={cn("w-1.5 h-1.5 rounded-full", s === "active" ? "bg-success" : "bg-warning/60")} />
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Save bar (always visible) */}
      <div className="px-5 py-3.5 border-t border-border bg-surface-raised shrink-0">
        {error && <p className="text-[9px] font-mono text-error mb-2">{error}</p>}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-[8px] font-mono text-foreground-dim/40">
            <span>{activeKws.filter(k => k.roles.includes("routing")).length} routing</span>
            <span>·</span>
            <span>{activeKws.filter(k => k.roles.includes("context")).length} context</span>
            <span>·</span>
            <span>{activeKws.filter(k => k.roles.includes("prompt")).length} prompt</span>
          </div>
          <button type="button" onClick={save} disabled={saving}
            className={cn("ml-auto flex items-center gap-2 px-5 py-2 border text-body-sm font-medium transition-colors",
              saved ? "border-success/40 text-success"
                : saving ? "border-primary/40 text-primary/60 cursor-wait"
                  : "border-primary text-primary hover:bg-primary/5")}
          >
            {saving ? <><IconLoader size={11} className="animate-spin" />Saving…</>
              : saved ? <><IconCheck size={11} />Saved</>
                : <><IconSettings2 size={11} />Save</>}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── AGENT BUILDER ─────────────────────────────────────────────────────────────

function AgentBuilderPanel({ onSwitchToDomain }: { onSwitchToDomain: () => void }) {
  const [agents, setAgents]             = useState<AgentRow[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [selectedId, setSelectedId]     = useState<string | null>(null);
  const [collapsed, setCollapsed]       = useState<Set<string>>(new Set());
  const [filterLayer, setFilterLayer]   = useState<string>("all");

  useEffect(() => {
    fetch("/api/agents")
      .then(r => r.json())
      .then(data => { if (Array.isArray(data)) setAgents(data); else setError(data.error ?? "Failed"); })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, []);

  // Group by domain
  const domainGroups = useMemo(() => {
    const map = new Map<string, { id: string; name: string; slug: string; agents: AgentRow[] }>();
    agents.forEach(a => {
      if (!map.has(a.domain_id)) map.set(a.domain_id, { id: a.domain_id, name: a.domain_name, slug: a.domain_slug, agents: [] });
      const filtered = filterLayer === "all" || a.layer === filterLayer;
      if (filtered) map.get(a.domain_id)!.agents.push(a);
    });
    return Array.from(map.values())
      .filter(g => g.agents.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [agents, filterLayer]);

  function toggleCollapse(id: string) {
    setCollapsed(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  const selectedAgent = agents.find(a => a.id === selectedId) ?? null;
  const selectedPreset = selectedAgent ? DOMAIN_PRESETS.find(p =>
    p.code.toLowerCase() === selectedAgent.domain_slug ||
    p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === selectedAgent.domain_slug
  ) ?? null : null;
  const presetAgent = selectedPreset?.agents.find(pa =>
    pa.layer === selectedAgent?.layer && pa.name === selectedAgent?.name
  ) ?? selectedPreset?.agents.find(pa => pa.layer === selectedAgent?.layer) ?? null;

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left tree */}
      <div className="w-[260px] shrink-0 border-r border-border flex flex-col overflow-hidden bg-surface">
        {/* Layer filter */}
        <div className="px-3 py-2.5 border-b border-border-subtle shrink-0">
          <div className="flex flex-wrap gap-1">
            <button type="button" onClick={() => setFilterLayer("all")}
              className={cn("h-5 px-2 text-[8px] font-mono border transition-colors",
                filterLayer === "all" ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim")}
            >all</button>
            {LAYER_ORDER.map(layer => (
              <button key={layer} type="button" onClick={() => setFilterLayer(filterLayer === layer ? "all" : layer)}
                className={cn("h-5 px-2 text-[8px] font-mono border transition-colors capitalize",
                  filterLayer === layer ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim")}
                style={filterLayer === layer ? {} : { color: `${LAYER_META[layer]?.color}70` }}
              >{layer.slice(0, 4)}</button>
            ))}
          </div>
        </div>

        {/* Tree */}
        <div className="flex-1 overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-8 gap-2 text-foreground-dim/60">
              <IconLoader size={12} className="animate-spin" />
              <span className="text-[9px] font-mono">Loading…</span>
            </div>
          )}
          {error && (
            <div className="flex items-center gap-1.5 px-3 py-4 text-error/70">
              <IconAlertCircle size={11} /><span className="text-[9px] font-mono">{error}</span>
            </div>
          )}
          {!loading && !error && domainGroups.length === 0 && (
            <div className="px-3 py-8 flex flex-col items-center gap-3 text-center">
              <IconBot size={18} className="text-foreground-dim/20" />
              <div className="space-y-1">
                <p className="text-[9px] font-mono text-foreground-dim/60">No agents deployed yet</p>
                <p className="text-[8px] font-mono text-foreground-dim/35 leading-relaxed px-2">
                  Deploy a domain first to see agents here
                </p>
              </div>
              <button type="button" onClick={onSwitchToDomain}
                className="flex items-center gap-1.5 text-[9px] font-mono text-primary border border-primary/40 px-3 py-1.5 hover:bg-primary/5 transition-colors"
              >
                <IconLayers size={9} />Domain Builder
              </button>
            </div>
          )}
          {domainGroups.map(group => {
            const isCollapsed = collapsed.has(group.id);
            const preset = DOMAIN_PRESETS.find(p =>
              p.code.toLowerCase() === group.slug ||
              p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === group.slug
            );
            const domainColor = preset?.color ?? "#00C8FF";
            return (
              <div key={group.id} className="border-b border-border-subtle last:border-b-0">
                <button type="button" onClick={() => toggleCollapse(group.id)}
                  className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-raised transition-colors text-left"
                  style={{ borderLeft: `2px solid ${domainColor}` }}
                >
                  <span className="text-[9px] font-medium text-foreground flex-1 truncate">{group.name}</span>
                  <span className="text-[8px] font-mono shrink-0" style={{ color: `${domainColor}80` }}>{group.agents.length}</span>
                  <IconChevronDown size={9} className={cn("text-foreground-dim/50 transition-transform shrink-0", isCollapsed && "-rotate-90")} />
                </button>
                {!isCollapsed && group.agents
                  .sort((a, b) => LAYER_ORDER.indexOf(a.layer as LayerSlug) - LAYER_ORDER.indexOf(b.layer as LayerSlug))
                  .map(agent => {
                    const layerMeta = LAYER_META[agent.layer as LayerSlug];
                    const LayerIcon = LAYER_ICON[agent.layer as LayerSlug] ?? IconBot;
                    const isSelected = selectedId === agent.id;
                    return (
                      <button key={agent.id} type="button" onClick={() => setSelectedId(isSelected ? null : agent.id)}
                        className={cn("w-full flex items-center gap-2 px-3 py-2 text-left transition-colors",
                          isSelected ? "bg-primary/8 border-r-2 border-primary" : "hover:bg-surface-raised")}
                      >
                        <LayerIcon size={9} strokeWidth={1.5} style={{ color: layerMeta?.color }} className="shrink-0" />
                        <span className={cn("text-[10px] flex-1 truncate", isSelected ? "text-primary" : "text-foreground-muted")}>
                          {agent.name}
                        </span>
                        <div className={cn("w-1 h-1 rounded-full shrink-0", agent.status === "active" ? "bg-success" : "bg-warning/60")} />
                      </button>
                    );
                  })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Right config panel */}
      {selectedId ? (
        <AgentConfigPanel
          key={selectedId}
          agentId={selectedId}
          presetAgent={presetAgent}
          domainCode={selectedPreset?.code}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-center px-8">
          {!loading && agents.length === 0 ? (
            <div className="space-y-4 max-w-sm">
              <div className="w-16 h-16 border border-border mx-auto flex items-center justify-center">
                <IconBot size={24} className="text-foreground-dim/20" />
              </div>
              <div>
                <p className="text-module-sm text-foreground-muted mb-1">No agents deployed</p>
                <p className="text-body-sm text-foreground-dim">
                  Agents appear here after you deploy a domain. Use Domain Builder to configure and deploy your first domain.
                </p>
              </div>
              <button type="button" onClick={onSwitchToDomain}
                className="mx-auto flex items-center gap-2 px-6 py-2.5 border border-primary text-primary text-body-sm hover:bg-primary/5 transition-colors"
              >
                <IconLayers size={12} />Open Domain Builder
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <IconSettings2 size={20} className="text-foreground-dim/20 mx-auto" />
              <p className="text-body-sm text-foreground-dim">Select an agent to configure keywords, instructions, and model</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── PAGE ──────────────────────────────────────────────────────────────────────

export default function BuilderPage() {
  const [mode, setMode]               = useState<BuilderMode>("domain");
  const [deployedCodes, setDeployedCodes] = useState<string[]>([]);
  const [loadingCodes, setLoadingCodes]   = useState(true);

  function loadDeployedCodes() {
    fetch("/api/agents")
      .then(r => r.json())
      .then(data => {
        if (!Array.isArray(data)) return;
        // Map domain slugs to preset codes
        const codes: string[] = [];
        (data as AgentRow[]).forEach(a => {
          const preset = DOMAIN_PRESETS.find(p =>
            p.code.toLowerCase() === a.domain_slug ||
            p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === a.domain_slug
          );
          if (preset && !codes.includes(preset.code)) codes.push(preset.code);
        });
        setDeployedCodes(codes);
      })
      .catch(() => {})
      .finally(() => setLoadingCodes(false));
  }

  useEffect(() => { loadDeployedCodes(); }, []);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Builder" },
        ]} />

        {/* Mode toggle */}
        <div className="flex items-center gap-0 border-b border-border bg-surface shrink-0 px-6">
          <button
            type="button"
            onClick={() => setMode("domain")}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-[10px] font-mono uppercase tracking-widest border-b-2 transition-colors",
              mode === "domain"
                ? "border-primary text-primary"
                : "border-transparent text-foreground-dim hover:text-foreground-muted",
            )}
          >
            <IconLayers size={11} />
            Domain Builder
          </button>
          <button
            type="button"
            onClick={() => setMode("agent")}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-[10px] font-mono uppercase tracking-widest border-b-2 transition-colors",
              mode === "agent"
                ? "border-primary text-primary"
                : "border-transparent text-foreground-dim hover:text-foreground-muted",
            )}
          >
            <IconSettings2 size={11} />
            Agent Builder
          </button>
          <div className="ml-auto flex items-center gap-3 py-2">
            <span className="text-[8px] font-mono text-foreground-dim/40">
              {loadingCodes ? "—" : `${deployedCodes.length} domains deployed`}
            </span>
          </div>
        </div>

        {/* Panel */}
        <div className="flex-1 flex overflow-hidden">
          {mode === "domain" && (
            <DomainBuilderPanel
              deployedCodes={deployedCodes}
              onDeployed={loadDeployedCodes}
            />
          )}
          {mode === "agent" && <AgentBuilderPanel onSwitchToDomain={() => setMode("domain")} />}
        </div>
      </div>
    </div>
  );
}
