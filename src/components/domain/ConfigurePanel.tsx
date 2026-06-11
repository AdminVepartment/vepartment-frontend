"use client";

import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  IconCheck, IconLoader, IconAlertCircle, IconChevronDown, IconChevronRight,
  IconBot, IconSettings2, IconRefresh, IconSave, IconX, IconPlus, IconZap,
  IconLock, IconArrowRight,
} from "@/components/icons";
import type { DashboardAgent } from "@/app/dashboard/dashboard-context";
import { LAYER_META, type LayerSlug } from "@/lib/knowledge/layers";
import { DOMAIN_PRESETS, isUnlocked, getMissingDeps, getRecommended, type DomainPreset } from "@/lib/builder/domain-presets";
import { DomainHierarchyModal } from "@/components/dashboard/domain-hierarchy-modal";

// ── Types ───────────────────────────────────────────────────────────────────

interface AgentFull {
  id: string; name: string; code: string; layer: string; description: string;
  status: string; has_level: number; llm_model: string; agent_base: string;
  keywords: string[]; routing_keywords: string[];
  custom_instructions: string;
}

interface ConfigurePanelProps {
  domain: { id: string; name: string; slug: string; status: string };
  domainColor: string;
  agents: DashboardAgent[];
  presetCode?: string;
  presetConcepts?: string[];
  presetDescription?: string;
  presetLevel?: number;
  presetRequires?: string[];
  presetUnlocks?: string[];
  presetKeywords?: string[];
  deptSlug: string;
  deptName?: string;
  deptCode?: string;
  deployedDomainCodes?: string[];
  brief?: {
    brand_name?: string; sector?: string; stage?: string; description?: string;
    target_audience?: string; differentiator?: string;
  } | null;
  hideSidebar?: boolean;
}

type Section = "domain" | "brief" | "agents" | "api-keys" | "usage" | "knowledge" | "domains" | "connections" | "danger";

interface ApiKeyStatus { set: boolean; masked: string }

const API_KEY_PROVIDERS = [
  { id: "anthropic", label: "Anthropic", desc: "Claude models — powers all agent LLM calls", category: "ai" },
  { id: "openai", label: "OpenAI", desc: "GPT models + embeddings for vector search", category: "ai" },
  { id: "google", label: "Google AI", desc: "Gemini models — alternative LLM provider", category: "ai" },
  { id: "mistral", label: "Mistral", desc: "Mistral models — European LLM provider", category: "ai" },
  { id: "cohere", label: "Cohere", desc: "Reranking + embeddings", category: "ai" },
  { id: "vercel", label: "Vercel", desc: "Deployment, Blob storage, Edge Config", category: "platform" },
  { id: "github", label: "GitHub", desc: "Repository access, CI/CD triggers", category: "platform" },
  { id: "linkedin", label: "LinkedIn", desc: "Publish posts, track engagement", category: "social" },
  { id: "instagram", label: "Instagram", desc: "Schedule content, monitor reach", category: "social" },
  { id: "slack", label: "Slack", desc: "Notifications, approvals, reports", category: "social" },
  { id: "hubspot", label: "HubSpot", desc: "CRM sync, lead data, contacts", category: "social" },
  { id: "google_analytics", label: "Google Analytics", desc: "Traffic data, conversion tracking", category: "social" },
] as const;

interface UsageData {
  period: string;
  chat: { total_tokens: number; message_count: number; user_messages: number; assistant_messages: number; conversations: number };
  agents: { total_tokens: number; total_cost: number; total_runs: number };
  total_tokens: number;
  model_breakdown: Record<string, { tokens: number; runs: number }>;
  daily: Record<string, { tokens: number; messages: number }>;
}

const LLM_MODELS = [
  { value: "claude-haiku-4-5-20251001", label: "Claude Haiku 4.5" },
  { value: "claude-sonnet-4-6", label: "Claude Sonnet 4.6" },
  { value: "gpt-4o-mini", label: "GPT-4o mini" },
  { value: "gpt-4o", label: "GPT-4o" },
];

// ── Main Component ──────────────────────────────────────────────────────────

export function ConfigurePanel({
  domain, domainColor, agents, presetCode, presetConcepts,
  presetDescription, presetLevel, presetRequires, presetUnlocks, presetKeywords,
  deptSlug, deptName, deptCode, deployedDomainCodes, brief, hideSidebar,
}: ConfigurePanelProps) {
  const [section, setSection] = useState<Section>("domain");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [agentFull, setAgentFull] = useState<AgentFull | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [reseeding, setReseeding] = useState(false);
  const [reseedResult, setReseedResult] = useState<string | null>(null);

  // Agent config form state
  const [agentStatus, setAgentStatus] = useState("active");
  const [agentLevel, setAgentLevel] = useState(1);
  const [agentModel, setAgentModel] = useState("claude-haiku-4-5-20251001");
  const [agentInstructions, setAgentInstructions] = useState("");

  // Archive confirm
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetResult, setResetResult] = useState<string | null>(null);

  // Brief editing
  const [briefForm, setBriefForm] = useState({
    brand_name: "", sector: "", stage: "", description: "",
    target_audience: "", audience_pain_points: "", differentiator: "",
    values: "", tone_guidelines: "",
  });
  const [briefLoaded, setBriefLoaded] = useState(false);
  const [savingBrief, setSavingBrief] = useState(false);
  const [briefMsg, setBriefMsg] = useState<string | null>(null);

  // New agent form
  const [showNewAgent, setShowNewAgent] = useState(false);
  const [newAgent, setNewAgent] = useState({ name: "", layer: "execution" as string, description: "", llm_model: "claude-haiku-4-5-20251001" });
  const [creatingAgent, setCreatingAgent] = useState(false);

  // Knowledge entries count
  const [keCount, setKeCount] = useState<number | null>(null);

  // API keys
  const [apiKeys, setApiKeys] = useState<Record<string, ApiKeyStatus>>({});
  const [apiKeysLoading, setApiKeysLoading] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);

  // Usage data
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [usagePeriod, setUsagePeriod] = useState("30");

  // Load brief into form when section opens
  useEffect(() => {
    if (section === "brief" && brief && !briefLoaded) {
      setBriefForm({
        brand_name: brief.brand_name ?? "",
        sector: brief.sector ?? "",
        stage: brief.stage ?? "",
        description: brief.description ?? "",
        target_audience: brief.target_audience ?? "",
        audience_pain_points: (brief as Record<string, string>).audience_pain_points ?? "",
        differentiator: brief.differentiator ?? "",
        values: (brief as Record<string, string>).values ?? "",
        tone_guidelines: (brief as Record<string, string>).tone_guidelines ?? "",
      });
      setBriefLoaded(true);
    }
  }, [section, brief, briefLoaded]);

  // Save brief
  const handleSaveBrief = useCallback(async () => {
    if (savingBrief) return;
    setSavingBrief(true);
    setBriefMsg(null);
    try {
      const r = await fetch(`/api/departments/${deptSlug}/brief`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...briefForm, status: "active" }),
      });
      if (r.ok) setBriefMsg("Brief saved");
      else setBriefMsg("Failed to save");
    } catch {
      setBriefMsg("Error saving");
    } finally {
      setSavingBrief(false);
      setTimeout(() => setBriefMsg(null), 2000);
    }
  }, [briefForm, savingBrief, deptSlug]);

  // Load agent details
  useEffect(() => {
    if (!selectedAgentId) { setAgentFull(null); return; }
    fetch(`/api/agents/${selectedAgentId}`)
      .then(r => r.json())
      .then((data: AgentFull) => {
        setAgentFull(data);
        setAgentStatus(data.status);
        setAgentLevel(data.has_level);
        setAgentModel(data.llm_model || "claude-haiku-4-5-20251001");
        setAgentInstructions(data.custom_instructions || "");
      })
      .catch(() => setAgentFull(null));
  }, [selectedAgentId]);

  // Load KE count
  useEffect(() => {
    fetch(`/api/knowledge?domain_id=${domain.id}&count_only=true`)
      .then(r => r.json())
      .then(d => setKeCount(d.count ?? d.entries?.length ?? 0))
      .catch(() => {});
  }, [domain.id]);

  // Load API keys
  useEffect(() => {
    if (section !== "api-keys") return;
    setApiKeysLoading(true);
    fetch("/api/settings/api-keys")
      .then(r => r.json())
      .then(d => setApiKeys(d.keys ?? {}))
      .catch(() => {})
      .finally(() => setApiKeysLoading(false));
  }, [section]);

  // Save API key
  const handleSaveKey = useCallback(async (provider: string) => {
    setSavingKey(true);
    try {
      const r = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key: keyInput }),
      });
      if (r.ok) {
        const d = await r.json();
        setApiKeys(prev => ({
          ...prev,
          [provider]: d.set
            ? { set: true, masked: keyInput.slice(0, 4) + "····" + keyInput.slice(-4) }
            : { set: false, masked: "" },
        }));
        setEditingKey(null);
        setKeyInput("");
      }
    } catch { /* silent */ } finally {
      setSavingKey(false);
    }
  }, [keyInput]);

  // Remove API key
  const handleRemoveKey = useCallback(async (provider: string) => {
    try {
      await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key: "" }),
      });
      setApiKeys(prev => ({ ...prev, [provider]: { set: false, masked: "" } }));
    } catch { /* silent */ }
  }, []);

  // Load usage data
  useEffect(() => {
    if (section !== "usage") return;
    setUsageLoading(true);
    fetch(`/api/usage?domain_id=${domain.id}&period=${usagePeriod}d`)
      .then(r => r.json())
      .then(d => setUsage(d))
      .catch(() => {})
      .finally(() => setUsageLoading(false));
  }, [domain.id, section, usagePeriod]);

  // Save agent config
  const handleSaveAgent = useCallback(async () => {
    if (!selectedAgentId || saving) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      const r = await fetch(`/api/agents/${selectedAgentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: agentStatus,
          has_level: agentLevel,
          llm_model: agentModel,
          custom_instructions: agentInstructions,
        }),
      });
      if (r.ok) setSaveMsg("Saved");
      else setSaveMsg("Failed to save");
    } catch {
      setSaveMsg("Error saving");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(null), 2000);
    }
  }, [selectedAgentId, agentStatus, agentLevel, agentModel, agentInstructions, saving]);

  // Create new agent
  const handleCreateAgent = useCallback(async () => {
    if (!newAgent.name.trim() || creatingAgent) return;
    setCreatingAgent(true);
    try {
      const code = `${presetCode ?? "DOM"}-${newAgent.layer[0].toUpperCase()}${agents.filter(a => a.layer === newAgent.layer).length + 1}`;
      const r = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain_id: domain.id,
          name: newAgent.name.trim(),
          code,
          layer: newAgent.layer,
          description: newAgent.description.trim(),
          llm_model: newAgent.llm_model,
          status: "active",
          has_level: 1,
        }),
      });
      if (r.ok) {
        setShowNewAgent(false);
        setNewAgent({ name: "", layer: "execution", description: "", llm_model: "claude-haiku-4-5-20251001" });
        // Reload page to refresh agent list from DB
        window.location.reload();
      }
    } catch { /* silent */ } finally {
      setCreatingAgent(false);
    }
  }, [newAgent, creatingAgent, domain.id, presetCode, agents]);

  // Reseed domain
  const handleReseed = useCallback(async () => {
    if (reseeding) return;
    setReseeding(true);
    setReseedResult(null);
    try {
      const r = await fetch("/api/ori/reseed-domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain_slug: domain.slug }),
      });
      const d = await r.json();
      if (r.ok) {
        setReseedResult(`Reseeded: ${d.seeded.agents} agents, ${d.seeded.knowledge} knowledge entries`);
      } else {
        setReseedResult(d.error || "Reseed failed");
      }
    } catch {
      setReseedResult("Reseed failed");
    } finally {
      setReseeding(false);
    }
  }, [domain.slug, reseeding]);

  // Group agents by layer
  const layerGroups: Record<string, DashboardAgent[]> = {};
  for (const a of agents) {
    if (!layerGroups[a.layer]) layerGroups[a.layer] = [];
    layerGroups[a.layer].push(a);
  }

  const sections: Array<{ id: Section; label: string; count?: number }> = [
    { id: "domain", label: "Domain Info" },
    { id: "brief", label: "Edit Brief" },
    { id: "agents", label: "Agents", count: agents.length },
    { id: "api-keys", label: "API Keys" },
    { id: "usage", label: "Usage & Tokens" },
    { id: "knowledge", label: "Knowledge", count: keCount ?? undefined },
    { id: "domains", label: "Domains & Deps" },
    { id: "connections", label: "Connections" },
    { id: "danger", label: "Danger Zone" },
  ];

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">

      {/* Mobile: horizontal tab bar */}
      {!hideSidebar && (
        <div className="md:hidden shrink-0 border-b border-border bg-surface overflow-x-auto scrollbar-none">
          <div className="flex">
            {sections.map(s => (
              <button key={s.id} onClick={() => setSection(s.id)}
                className={cn(
                  "px-3 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors",
                  section === s.id ? "bg-foreground text-background" : "text-foreground-dim",
                  s.id === "danger" && section !== s.id && "text-error",
                )}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Desktop: sidebar */}
      {!hideSidebar && (
        <aside className="w-56 shrink-0 border-r border-border bg-surface hidden md:flex flex-col overflow-hidden">
          <div className="shrink-0 px-3 py-3 border-b border-border">
            <p className="text-os-title-sm text-foreground-dim">CONFIGURE</p>
            <p className="text-[11px] text-foreground-muted mt-0.5">{domain.name}</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {sections.map(s => (
              <button key={s.id} onClick={() => setSection(s.id)}
                className={cn(
                  "w-full text-left px-3 py-2.5 border-b border-border-subtle transition-colors flex items-center justify-between",
                  section === s.id ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50",
                )}>
                <span className={cn("text-body-sm", s.id === "danger" && "text-error")}>{s.label}</span>
                {s.count !== undefined && <span className="text-[8px] font-mono text-foreground-dim">{s.count}</span>}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-background p-5 min-w-0">

        {/* ── Domain Info ────────────────────────────────────── */}
        {section === "domain" && (
          <div className="max-w-2xl space-y-4">

            {/* Identity */}
            <div className="border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 border flex items-center justify-center shrink-0"
                  style={{ borderColor: `${domainColor}50`, color: domainColor, backgroundColor: `${domainColor}08` }}>
                  <span className="text-[14px] font-mono font-bold">{(presetCode ?? domain.slug[0])?.slice(0, 2)}</span>
                </div>
                <div className="flex-1">
                  <h2 className="text-[16px] text-foreground font-medium">{domain.name}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] font-mono text-foreground-dim">{presetCode ?? domain.slug.toUpperCase()}</span>
                    <span className="text-[8px] text-foreground-dim">·</span>
                    <span className="text-[10px] font-mono text-foreground-dim">{deptName ?? deptSlug}</span>
                    {presetLevel !== undefined && (
                      <><span className="text-[8px] text-foreground-dim">·</span><span className="text-[8px] font-mono border border-border text-foreground-dim px-1.5 py-px">Level {presetLevel}</span></>
                    )}
                    <span className={cn("text-[8px] font-mono px-1.5 py-px border",
                      domain.status === "active" ? "border-success/40 text-success" : "border-border text-foreground-dim")}>
                      {domain.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
              {presetDescription && (
                <p className="text-[12px] text-foreground-muted leading-relaxed">{presetDescription}</p>
              )}
            </div>

            {/* Brand brief summary */}
            {brief && brief.brand_name && (
              <div className="border border-border bg-surface p-4 space-y-3">
                <p className="text-os-title-sm text-foreground-dim">BRAND BRIEF</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Brand</p>
                    <p className="text-[12px] text-foreground">{brief.brand_name}</p>
                  </div>
                  {brief.sector && (
                    <div>
                      <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Sector</p>
                      <p className="text-[12px] text-foreground-muted">{brief.sector}</p>
                    </div>
                  )}
                  {brief.stage && (
                    <div>
                      <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Stage</p>
                      <p className="text-[12px] text-foreground-muted">{brief.stage}</p>
                    </div>
                  )}
                  {brief.target_audience && (
                    <div>
                      <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Audience</p>
                      <p className="text-[12px] text-foreground-muted">{brief.target_audience}</p>
                    </div>
                  )}
                </div>
                {brief.description && (
                  <div>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">What you do</p>
                    <p className="text-[12px] text-foreground-muted leading-relaxed">{brief.description}</p>
                  </div>
                )}
                {brief.differentiator && (
                  <div>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Differentiator</p>
                    <p className="text-[12px] text-foreground-muted leading-relaxed">{brief.differentiator}</p>
                  </div>
                )}
              </div>
            )}

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{agents.length}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Agents</p>
              </div>
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{Object.keys(layerGroups).length}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Layers</p>
              </div>
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{presetConcepts?.length ?? 0}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Concepts</p>
              </div>
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{keCount ?? "—"}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Knowledge</p>
              </div>
            </div>

            {/* Layers */}
            <div className="border border-border bg-surface p-4 space-y-2">
              <p className="text-os-title-sm text-foreground-dim">ACTIVE LAYERS</p>
              <div className="space-y-1.5">
                {Object.entries(layerGroups).map(([layer, la]) => {
                  const meta = LAYER_META[layer as LayerSlug];
                  return (
                    <div key={layer} className="flex items-center gap-3 px-3 py-2 border border-border">
                      <div className="w-3 h-3 shrink-0" style={{ backgroundColor: meta?.color ?? "#71717A" }} />
                      <div className="flex-1">
                        <span className="text-[11px] font-mono text-foreground uppercase">{layer}</span>
                        <p className="text-[9px] text-foreground-dim">{meta?.description ?? ""}</p>
                      </div>
                      <span className="text-[9px] font-mono text-foreground-dim">{la.length} agent{la.length !== 1 ? "s" : ""}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Dependencies */}
            {(presetRequires?.length || presetUnlocks?.length) && (
              <div className="grid grid-cols-2 gap-3">
                {presetRequires && presetRequires.length > 0 && (
                  <div className="border border-border bg-surface p-4 space-y-2">
                    <p className="text-os-title-sm text-foreground-dim">REQUIRES</p>
                    <p className="text-[10px] text-foreground-dim">Domains that must be deployed before this one</p>
                    {presetRequires.map(r => (
                      <span key={r} className="inline-block text-[9px] font-mono px-2 py-0.5 border border-warning/30 text-warning mr-1">{r}</span>
                    ))}
                  </div>
                )}
                {presetUnlocks && presetUnlocks.length > 0 && (
                  <div className="border border-border bg-surface p-4 space-y-2">
                    <p className="text-os-title-sm text-foreground-dim">UNLOCKS</p>
                    <p className="text-[10px] text-foreground-dim">Domains this enables when completed</p>
                    {presetUnlocks.map(u => (
                      <span key={u} className="inline-block text-[9px] font-mono px-2 py-0.5 border border-success/30 text-success mr-1">{u}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Concepts */}
            <div className="border border-border bg-surface p-4 space-y-2">
              <p className="text-os-title-sm text-foreground-dim">CONCEPTS ({presetConcepts?.length ?? 0})</p>
              <p className="text-[10px] text-foreground-dim">Knowledge capabilities this domain produces and uses</p>
              {presetConcepts && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {presetConcepts.map(c => (
                    <span key={c} className="text-[8px] font-mono px-1.5 py-px border border-border text-foreground-dim hover:text-foreground-muted hover:border-foreground-dim transition-colors">{c}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Routing keywords */}
            {presetKeywords && presetKeywords.length > 0 && (
              <div className="border border-border bg-surface p-4 space-y-2">
                <p className="text-os-title-sm text-foreground-dim">ROUTING KEYWORDS ({presetKeywords.length})</p>
                <p className="text-[10px] text-foreground-dim">Natural language triggers that route messages to this domain</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {presetKeywords.map(kw => (
                    <span key={kw} className="text-[8px] font-mono px-1.5 py-px border border-primary/20 text-primary/60">{kw}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Technical */}
            <div className="border border-border bg-surface p-4 space-y-2">
              <p className="text-os-title-sm text-foreground-dim">TECHNICAL</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Domain ID</p>
                  <p className="text-[10px] font-mono text-foreground-muted break-all">{domain.id}</p>
                </div>
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Slug</p>
                  <p className="text-[10px] font-mono text-foreground-muted">{domain.slug}</p>
                </div>
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">Department</p>
                  <p className="text-[10px] font-mono text-foreground-muted">{deptName ?? deptSlug}</p>
                </div>
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-0.5">API Route</p>
                  <p className="text-[10px] font-mono text-foreground-muted">/api/chat/{domain.slug}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Edit Brief ──────────────────────────────────────── */}
        {section === "brief" && (
          <div className="max-w-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-os-title-sm text-foreground-dim">EDIT BRIEF</p>
                <p className="text-[11px] text-foreground-dim mt-0.5">Changes here update the brand brief used by all agents and Studio generation.</p>
              </div>
              <div className="flex items-center gap-2">
                {briefMsg && (
                  <span className={cn("text-[10px] font-mono", briefMsg === "Brief saved" ? "text-success" : "text-error")}>{briefMsg}</span>
                )}
                <button onClick={handleSaveBrief} disabled={savingBrief}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-primary text-primary text-[10px] font-mono hover:bg-primary/5 transition-colors">
                  {savingBrief ? <IconLoader size={10} className="animate-spin" /> : <IconSave size={10} />}
                  Save Brief
                </button>
              </div>
            </div>

            <div className="border border-border bg-surface p-4 space-y-4">
              {/* Brand name */}
              <div>
                <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Brand Name</p>
                <input value={briefForm.brand_name} onChange={e => setBriefForm(p => ({ ...p, brand_name: e.target.value }))}
                  placeholder="e.g. Vepartment"
                  className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors" />
              </div>

              {/* Sector + Stage */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Sector</p>
                  <input value={briefForm.sector} onChange={e => setBriefForm(p => ({ ...p, sector: e.target.value }))}
                    placeholder="e.g. AI / SaaS"
                    className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors" />
                </div>
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Stage</p>
                  <input value={briefForm.stage} onChange={e => setBriefForm(p => ({ ...p, stage: e.target.value }))}
                    placeholder="e.g. Seed"
                    className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors" />
                </div>
              </div>

              {/* Description */}
              <div>
                <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">What You Do</p>
                <textarea value={briefForm.description} onChange={e => setBriefForm(p => ({ ...p, description: e.target.value }))}
                  rows={3} placeholder="We build..."
                  className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-y" />
              </div>

              {/* Target audience */}
              <div>
                <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Target Audience</p>
                <textarea value={briefForm.target_audience} onChange={e => setBriefForm(p => ({ ...p, target_audience: e.target.value }))}
                  rows={2} placeholder="Who specifically?"
                  className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-y" />
              </div>

              {/* Pain points */}
              <div>
                <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Pain Points</p>
                <textarea value={briefForm.audience_pain_points} onChange={e => setBriefForm(p => ({ ...p, audience_pain_points: e.target.value }))}
                  rows={2} placeholder="What problems do they face?"
                  className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-y" />
              </div>

              {/* Differentiator */}
              <div>
                <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Key Differentiator</p>
                <textarea value={briefForm.differentiator} onChange={e => setBriefForm(p => ({ ...p, differentiator: e.target.value }))}
                  rows={2} placeholder="What makes you different?"
                  className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-y" />
              </div>

              {/* Values + Tone */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Core Values</p>
                  <input value={briefForm.values} onChange={e => setBriefForm(p => ({ ...p, values: e.target.value }))}
                    placeholder="Precision, Transparency, ..."
                    className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors" />
                </div>
                <div>
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Brand Tone</p>
                  <input value={briefForm.tone_guidelines} onChange={e => setBriefForm(p => ({ ...p, tone_guidelines: e.target.value }))}
                    placeholder="Technical, Direct, ..."
                    className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors" />
                </div>
              </div>
            </div>

            {/* Save at bottom too */}
            <div className="flex justify-end">
              <button onClick={handleSaveBrief} disabled={savingBrief}
                className="flex items-center gap-1.5 px-4 py-2 border border-primary text-primary text-[11px] font-mono hover:bg-primary/5 transition-colors">
                {savingBrief ? <IconLoader size={10} className="animate-spin" /> : <IconSave size={10} />}
                Save Brief
              </button>
            </div>
          </div>
        )}

        {/* ── Agents ─────────────────────────────────────────── */}
        {section === "agents" && (
          <div className="max-w-3xl space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-os-title-sm text-foreground-dim">{agents.length} AGENTS</p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              {/* Agent list */}
              <div className="w-full sm:w-64 shrink-0 border border-border bg-surface">
                {Object.entries(layerGroups).map(([layer, layerAgents]) => (
                  <div key={layer}>
                    <div className="flex items-center gap-2 px-3 py-1.5 border-b border-border bg-surface-raised">
                      <div className="w-2 h-2" style={{ backgroundColor: LAYER_META[layer as LayerSlug]?.color ?? "#71717A" }} />
                      <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">{layer}</span>
                    </div>
                    {layerAgents.map(a => (
                      <button key={a.id} onClick={() => setSelectedAgentId(a.id)}
                        className={cn(
                          "w-full text-left px-3 py-2 border-b border-border-subtle flex items-center gap-2 transition-colors",
                          selectedAgentId === a.id ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/40",
                        )}>
                        <div className={cn("w-1.5 h-1.5 shrink-0", a.status === "active" ? "bg-success" : "bg-warning")} />
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] truncate">{a.name}</p>
                          <p className="text-[9px] font-mono text-foreground-dim">{a.code}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                ))}
                {agents.length === 0 && (
                  <div className="p-4 text-center">
                    <IconBot size={14} className="text-foreground-dim mx-auto mb-1" />
                    <p className="text-[10px] font-mono text-foreground-dim">No agents</p>
                  </div>
                )}

                {/* Add agent button */}
                <button
                  onClick={() => { setShowNewAgent(true); setSelectedAgentId(null); }}
                  className={cn(
                    "w-full flex items-center justify-center gap-1.5 px-3 py-2.5 border-b border-border-subtle transition-colors",
                    showNewAgent
                      ? "bg-primary/5 text-primary"
                      : "text-foreground-dim hover:text-primary hover:bg-surface-raised/50",
                  )}
                >
                  <IconPlus size={10} />
                  <span className="text-[10px] font-mono">Add Agent</span>
                </button>
              </div>

              {/* Agent config / New agent form */}
              <div className="flex-1 min-w-0">
                {showNewAgent ? (
                  <div className="border border-border bg-surface">
                    <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                      <div>
                        <p className="text-[13px] text-foreground font-medium">New Agent</p>
                        <p className="text-[10px] font-mono text-foreground-dim">Add a custom agent to this domain</p>
                      </div>
                      <button onClick={() => setShowNewAgent(false)} className="p-1 text-foreground-dim hover:text-foreground-muted transition-colors">
                        <IconX size={12} />
                      </button>
                    </div>
                    <div className="p-4 space-y-4">
                      {/* Name */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Agent Name</p>
                        <input
                          value={newAgent.name}
                          onChange={e => setNewAgent(p => ({ ...p, name: e.target.value }))}
                          placeholder="e.g. Trend Analyst, Compliance Checker"
                          className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors"
                        />
                      </div>

                      {/* Layer */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Layer</p>
                        <div className="flex flex-wrap gap-1.5">
                          {(["foundation", "strategy", "execution", "monitoring", "growth", "innovation"] as const).map(l => (
                            <button key={l} onClick={() => setNewAgent(p => ({ ...p, layer: l }))}
                              className={cn("text-[10px] font-mono px-3 py-1 border transition-colors flex items-center gap-1.5",
                                newAgent.layer === l ? "border-primary/50 text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              <div className="w-2 h-2" style={{ backgroundColor: LAYER_META[l]?.color ?? "#71717A" }} />
                              {l}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Description */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Description</p>
                        <textarea
                          value={newAgent.description}
                          onChange={e => setNewAgent(p => ({ ...p, description: e.target.value }))}
                          rows={3}
                          placeholder="What does this agent do? What's its role in the domain?"
                          className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-none"
                        />
                      </div>

                      {/* LLM Model */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">LLM Model</p>
                        <div className="flex flex-wrap gap-1.5">
                          {LLM_MODELS.map(m => (
                            <button key={m.value} onClick={() => setNewAgent(p => ({ ...p, llm_model: m.value }))}
                              className={cn("text-[10px] font-mono px-3 py-1 border transition-colors",
                                newAgent.llm_model === m.value ? "border-primary/50 text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Create button */}
                      <div className="flex gap-2 pt-2 border-t border-border">
                        <button
                          onClick={handleCreateAgent}
                          disabled={creatingAgent || !newAgent.name.trim()}
                          className={cn(
                            "flex items-center gap-1.5 px-4 py-2 border text-[11px] font-mono transition-colors",
                            creatingAgent || !newAgent.name.trim()
                              ? "border-border text-foreground-dim cursor-not-allowed"
                              : "border-primary text-primary hover:bg-primary/5",
                          )}
                        >
                          {creatingAgent ? <IconLoader size={10} className="animate-spin" /> : <IconPlus size={10} />}
                          {creatingAgent ? "Creating..." : "Create Agent"}
                        </button>
                        <button onClick={() => setShowNewAgent(false)}
                          className="px-4 py-2 border border-border text-foreground-dim text-[11px] font-mono hover:text-foreground-muted transition-colors">
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                ) : !agentFull ? (
                  <div className="border border-dashed border-border p-8 text-center">
                    <IconSettings2 size={16} className="text-foreground-dim mx-auto mb-2" />
                    <p className="text-body-sm text-foreground-muted">Select an agent to configure</p>
                  </div>
                ) : (
                  <div className="border border-border bg-surface space-y-0">
                    {/* Header */}
                    <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                      <div>
                        <p className="text-[13px] text-foreground font-medium">{agentFull.name}</p>
                        <p className="text-[10px] font-mono text-foreground-dim">{agentFull.code} · {agentFull.layer} · L{agentFull.has_level}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {saveMsg && (
                          <span className={cn("text-[10px] font-mono", saveMsg === "Saved" ? "text-success" : "text-error")}>{saveMsg}</span>
                        )}
                        <button onClick={handleSaveAgent} disabled={saving}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-primary text-primary text-[10px] font-mono hover:bg-primary/5 transition-colors">
                          {saving ? <IconLoader size={10} className="animate-spin" /> : <IconSave size={10} />}
                          Save
                        </button>
                      </div>
                    </div>

                    <div className="p-4 space-y-4">
                      {/* Description */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1">Description</p>
                        <p className="text-[12px] text-foreground-muted">{agentFull.description}</p>
                      </div>

                      {/* Status */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Status</p>
                        <div className="flex gap-1.5">
                          {(["active", "idle"] as const).map(s => (
                            <button key={s} onClick={() => setAgentStatus(s)}
                              className={cn("text-[10px] font-mono px-3 py-1 border transition-colors",
                                agentStatus === s
                                  ? s === "active" ? "border-success/50 text-success bg-success/5" : "border-warning/50 text-warning bg-warning/5"
                                  : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              {s.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* HAS Level */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Agency Level (HAS)</p>
                        <div className="flex gap-1.5">
                          {[1, 2, 3].map(l => (
                            <button key={l} onClick={() => setAgentLevel(l)}
                              className={cn("text-[10px] font-mono px-3 py-1 border transition-colors",
                                agentLevel === l ? "border-primary/50 text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              L{l}
                            </button>
                          ))}
                        </div>
                        <p className="text-[9px] text-foreground-dim mt-1">
                          {agentLevel === 1 ? "Autonomous — executes without approval" : agentLevel === 2 ? "Supervised — drafts need human review" : "Restricted — requires approval for all actions"}
                        </p>
                      </div>

                      {/* LLM Model */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">LLM Model</p>
                        <div className="flex flex-wrap gap-1.5">
                          {LLM_MODELS.map(m => (
                            <button key={m.value} onClick={() => setAgentModel(m.value)}
                              className={cn("text-[10px] font-mono px-3 py-1 border transition-colors",
                                agentModel === m.value ? "border-primary/50 text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Custom Instructions */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Custom Instructions</p>
                        <textarea
                          value={agentInstructions}
                          onChange={e => setAgentInstructions(e.target.value)}
                          rows={4}
                          placeholder="Add custom rules or context that this agent should always follow..."
                          className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-y font-mono"
                        />
                        <p className="text-[9px] text-foreground-dim mt-1">Injected into every prompt this agent processes.</p>
                      </div>

                      {/* Routing Keywords */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Routing Keywords</p>
                        <div className="flex flex-wrap gap-1">
                          {agentFull.routing_keywords.map(kw => (
                            <span key={kw} className="text-[9px] font-mono px-2 py-0.5 border border-primary/20 text-primary/70">{kw}</span>
                          ))}
                          {agentFull.routing_keywords.length === 0 && <span className="text-[9px] text-foreground-dim">None</span>}
                        </div>
                      </div>

                      {/* Context Keywords */}
                      <div>
                        <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Context Keywords</p>
                        <div className="flex flex-wrap gap-1">
                          {agentFull.keywords.map(kw => (
                            <span key={kw} className="text-[9px] font-mono px-2 py-0.5 border border-border text-foreground-dim">{kw}</span>
                          ))}
                          {agentFull.keywords.length === 0 && <span className="text-[9px] text-foreground-dim">None</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── API Keys ────────────────────────────────────────── */}
        {section === "api-keys" && (
          <div className="max-w-2xl space-y-4">
            <div className="space-y-1">
              <p className="text-os-title-sm text-foreground-dim">API KEYS</p>
              <p className="text-[11px] text-foreground-dim">
                API keys are stored at the workspace level and shared across all domains. Keys are encrypted at rest.
              </p>
            </div>

            {apiKeysLoading && (
              <div className="flex items-center justify-center py-8 gap-2 text-foreground-dim">
                <IconLoader size={14} className="animate-spin" /> <span className="text-label-sm font-mono">Loading...</span>
              </div>
            )}

            {!apiKeysLoading && (
              <>
                {/* AI Providers */}
                <div className="border border-border bg-surface">
                  <div className="px-4 py-2.5 border-b border-border bg-surface-raised">
                    <p className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider">AI Providers</p>
                    <p className="text-[9px] text-foreground-dim/60">Powers agent LLM calls, embeddings, and generation</p>
                  </div>
                  {API_KEY_PROVIDERS.filter(p => p.category === "ai").map(provider => {
                    const status = apiKeys[provider.id];
                    const isEditing = editingKey === provider.id;
                    return (
                      <div key={provider.id} className="px-4 py-3 border-b border-border-subtle last:border-b-0">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-[12px] text-foreground font-medium">{provider.label}</p>
                              {status?.set && (
                                <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px">CONNECTED</span>
                              )}
                            </div>
                            <p className="text-[10px] text-foreground-dim mt-0.5">{provider.desc}</p>
                            {status?.set && !isEditing && (
                              <p className="text-[10px] font-mono text-foreground-muted mt-1">{status.masked}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-3">
                            {status?.set && !isEditing && (
                              <button onClick={() => handleRemoveKey(provider.id)}
                                className="text-[9px] font-mono text-error border border-error/30 px-2 py-0.5 hover:bg-error/5 transition-colors">
                                Remove
                              </button>
                            )}
                            <button
                              onClick={() => { setEditingKey(isEditing ? null : provider.id); setKeyInput(""); }}
                              className={cn("text-[9px] font-mono px-2 py-0.5 border transition-colors",
                                isEditing ? "border-primary text-primary" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              {isEditing ? "Cancel" : status?.set ? "Update" : "Add Key"}
                            </button>
                          </div>
                        </div>
                        {isEditing && (
                          <div className="flex gap-2 mt-2">
                            <input
                              type="password"
                              value={keyInput}
                              onChange={e => setKeyInput(e.target.value)}
                              onKeyDown={e => { if (e.key === "Enter" && keyInput.trim()) handleSaveKey(provider.id); }}
                              placeholder={`sk-... or ${provider.label} API key`}
                              autoFocus
                              className="flex-1 bg-background border border-border px-3 py-1.5 text-[11px] font-mono text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors"
                            />
                            <button onClick={() => handleSaveKey(provider.id)}
                              disabled={savingKey || !keyInput.trim()}
                              className={cn("px-3 py-1.5 border text-[10px] font-mono transition-colors",
                                savingKey || !keyInput.trim() ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}>
                              {savingKey ? <IconLoader size={10} className="animate-spin" /> : "Save"}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Platform Integrations */}
                <div className="border border-border bg-surface">
                  <div className="px-4 py-2.5 border-b border-border bg-surface-raised">
                    <p className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider">Platform & Integrations</p>
                    <p className="text-[9px] text-foreground-dim/60">Deployment, version control, and infrastructure</p>
                  </div>
                  {API_KEY_PROVIDERS.filter(p => p.category === "platform").map(provider => {
                    const status = apiKeys[provider.id];
                    const isEditing = editingKey === provider.id;
                    return (
                      <div key={provider.id} className="px-4 py-3 border-b border-border-subtle last:border-b-0">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-[12px] text-foreground font-medium">{provider.label}</p>
                              {status?.set && <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px">CONNECTED</span>}
                            </div>
                            <p className="text-[10px] text-foreground-dim mt-0.5">{provider.desc}</p>
                            {status?.set && !isEditing && <p className="text-[10px] font-mono text-foreground-muted mt-1">{status.masked}</p>}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-3">
                            {status?.set && !isEditing && (
                              <button onClick={() => handleRemoveKey(provider.id)}
                                className="text-[9px] font-mono text-error border border-error/30 px-2 py-0.5 hover:bg-error/5 transition-colors">Remove</button>
                            )}
                            <button onClick={() => { setEditingKey(isEditing ? null : provider.id); setKeyInput(""); }}
                              className={cn("text-[9px] font-mono px-2 py-0.5 border transition-colors",
                                isEditing ? "border-primary text-primary" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              {isEditing ? "Cancel" : status?.set ? "Update" : "Add Key"}
                            </button>
                          </div>
                        </div>
                        {isEditing && (
                          <div className="flex gap-2 mt-2">
                            <input type="password" value={keyInput} onChange={e => setKeyInput(e.target.value)}
                              onKeyDown={e => { if (e.key === "Enter" && keyInput.trim()) handleSaveKey(provider.id); }}
                              placeholder={`${provider.label} API key or token`} autoFocus
                              className="flex-1 bg-background border border-border px-3 py-1.5 text-[11px] font-mono text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors" />
                            <button onClick={() => handleSaveKey(provider.id)}
                              disabled={savingKey || !keyInput.trim()}
                              className={cn("px-3 py-1.5 border text-[10px] font-mono transition-colors",
                                savingKey || !keyInput.trim() ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}>
                              {savingKey ? <IconLoader size={10} className="animate-spin" /> : "Save"}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Social & Marketing */}
                <div className="border border-border bg-surface">
                  <div className="px-4 py-2.5 border-b border-border bg-surface-raised">
                    <p className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider">Social & Marketing</p>
                    <p className="text-[9px] text-foreground-dim/60">Publishing, analytics, and CRM integrations</p>
                  </div>
                  {API_KEY_PROVIDERS.filter(p => p.category === "social").map(provider => {
                    const status = apiKeys[provider.id];
                    const isEditing = editingKey === provider.id;
                    return (
                      <div key={provider.id} className="px-4 py-3 border-b border-border-subtle last:border-b-0">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-[12px] text-foreground font-medium">{provider.label}</p>
                              {status?.set && <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px">CONNECTED</span>}
                            </div>
                            <p className="text-[10px] text-foreground-dim mt-0.5">{provider.desc}</p>
                            {status?.set && !isEditing && <p className="text-[10px] font-mono text-foreground-muted mt-1">{status.masked}</p>}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-3">
                            {status?.set && !isEditing && (
                              <button onClick={() => handleRemoveKey(provider.id)}
                                className="text-[9px] font-mono text-error border border-error/30 px-2 py-0.5 hover:bg-error/5 transition-colors">Remove</button>
                            )}
                            <button onClick={() => { setEditingKey(isEditing ? null : provider.id); setKeyInput(""); }}
                              className={cn("text-[9px] font-mono px-2 py-0.5 border transition-colors",
                                isEditing ? "border-primary text-primary" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                              {isEditing ? "Cancel" : status?.set ? "Update" : "Add Key"}
                            </button>
                          </div>
                        </div>
                        {isEditing && (
                          <div className="flex gap-2 mt-2">
                            <input type="password" value={keyInput} onChange={e => setKeyInput(e.target.value)}
                              onKeyDown={e => { if (e.key === "Enter" && keyInput.trim()) handleSaveKey(provider.id); }}
                              placeholder={`${provider.label} API key or token`} autoFocus
                              className="flex-1 bg-background border border-border px-3 py-1.5 text-[11px] font-mono text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors" />
                            <button onClick={() => handleSaveKey(provider.id)}
                              disabled={savingKey || !keyInput.trim()}
                              className={cn("px-3 py-1.5 border text-[10px] font-mono transition-colors",
                                savingKey || !keyInput.trim() ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}>
                              {savingKey ? <IconLoader size={10} className="animate-spin" /> : "Save"}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Note */}
                <div className="flex items-start gap-2 px-3 py-2 border border-border bg-surface">
                  <IconAlertCircle size={10} className="text-foreground-dim shrink-0 mt-0.5" />
                  <p className="text-[10px] text-foreground-dim">
                    Keys are workspace-wide — all domains and agents use the same keys. Keys stored in <code className="text-[9px] font-mono text-foreground-muted">.env.local</code> take priority over keys stored here.
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Usage & Tokens ─────────────────────────────────── */}
        {section === "usage" && (
          <div className="max-w-2xl space-y-4">

            {/* Period selector */}
            <div className="flex items-center justify-between">
              <p className="text-os-title-sm text-foreground-dim">TOKEN USAGE</p>
              <div className="flex gap-1">
                {[{ v: "7", l: "7d" }, { v: "30", l: "30d" }, { v: "90", l: "90d" }].map(p => (
                  <button key={p.v} onClick={() => setUsagePeriod(p.v)}
                    className={cn("text-[9px] font-mono px-2.5 py-1 border transition-colors",
                      usagePeriod === p.v ? "border-primary/50 text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                    {p.l}
                  </button>
                ))}
              </div>
            </div>

            {usageLoading && (
              <div className="flex items-center justify-center py-8 gap-2 text-foreground-dim">
                <IconLoader size={14} className="animate-spin" /> <span className="text-label-sm font-mono">Loading usage...</span>
              </div>
            )}

            {usage && !usageLoading && (
              <>
                {/* Summary cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="border border-border bg-surface px-3 py-3">
                    <p className="text-data-lg font-mono text-foreground">{usage.total_tokens.toLocaleString()}</p>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase mt-0.5">Total Tokens</p>
                  </div>
                  <div className="border border-border bg-surface px-3 py-3">
                    <p className="text-data-lg font-mono text-foreground">{usage.chat.message_count}</p>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase mt-0.5">Messages</p>
                  </div>
                  <div className="border border-border bg-surface px-3 py-3">
                    <p className="text-data-lg font-mono text-foreground">{usage.agents.total_runs}</p>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase mt-0.5">Agent Runs</p>
                  </div>
                  <div className="border border-border bg-surface px-3 py-3">
                    <p className="text-data-lg font-mono text-foreground">${usage.agents.total_cost.toFixed(4)}</p>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase mt-0.5">Est. Cost</p>
                  </div>
                </div>

                {/* Breakdown */}
                <div className="grid grid-cols-2 gap-3">
                  {/* Chat usage */}
                  <div className="border border-border bg-surface p-4 space-y-3">
                    <p className="text-os-title-sm text-foreground-dim">CHAT</p>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-[11px] text-foreground-dim">Conversations</span>
                        <span className="text-data-sm font-mono text-foreground">{usage.chat.conversations}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-foreground-dim">User messages</span>
                        <span className="text-data-sm font-mono text-foreground">{usage.chat.user_messages}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-foreground-dim">AI responses</span>
                        <span className="text-data-sm font-mono text-foreground">{usage.chat.assistant_messages}</span>
                      </div>
                      <div className="flex justify-between border-t border-border pt-1.5">
                        <span className="text-[11px] text-foreground-muted">Chat tokens</span>
                        <span className="text-data-sm font-mono text-foreground">{usage.chat.total_tokens.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Agent usage */}
                  <div className="border border-border bg-surface p-4 space-y-3">
                    <p className="text-os-title-sm text-foreground-dim">AGENTS</p>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-[11px] text-foreground-dim">Total runs</span>
                        <span className="text-data-sm font-mono text-foreground">{usage.agents.total_runs}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[11px] text-foreground-dim">Agent tokens</span>
                        <span className="text-data-sm font-mono text-foreground">{usage.agents.total_tokens.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between border-t border-border pt-1.5">
                        <span className="text-[11px] text-foreground-muted">Estimated cost</span>
                        <span className="text-data-sm font-mono text-foreground">${usage.agents.total_cost.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Model breakdown */}
                {Object.keys(usage.model_breakdown).length > 0 && (
                  <div className="border border-border bg-surface p-4 space-y-3">
                    <p className="text-os-title-sm text-foreground-dim">BY MODEL</p>
                    <div className="space-y-1.5">
                      {Object.entries(usage.model_breakdown).map(([model, data]) => {
                        const pct = usage.total_tokens > 0 ? Math.round((data.tokens / usage.total_tokens) * 100) : 0;
                        return (
                          <div key={model} className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-mono text-foreground-muted">{model}</span>
                              <span className="text-[10px] font-mono text-foreground-dim">{data.tokens.toLocaleString()} tokens · {data.runs} runs</span>
                            </div>
                            <div className="w-full h-1 bg-border">
                              <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Daily activity (simple bar visualization) */}
                {Object.keys(usage.daily).length > 0 && (
                  <div className="border border-border bg-surface p-4 space-y-3">
                    <p className="text-os-title-sm text-foreground-dim">DAILY ACTIVITY</p>
                    <div className="flex items-end gap-px h-20">
                      {(() => {
                        const entries = Object.entries(usage.daily).sort(([a], [b]) => a.localeCompare(b));
                        const maxTokens = Math.max(...entries.map(([, d]) => d.tokens), 1);
                        return entries.map(([day, data]) => (
                          <div key={day} className="flex-1 flex flex-col items-center gap-0.5" title={`${day}: ${data.tokens.toLocaleString()} tokens, ${data.messages} messages`}>
                            <div className="w-full bg-primary/60 transition-all" style={{ height: `${Math.max((data.tokens / maxTokens) * 100, 2)}%` }} />
                            <span className="text-[6px] font-mono text-foreground-dim/40 -rotate-45 origin-top-left">{day.slice(5)}</span>
                          </div>
                        ));
                      })()}
                    </div>
                  </div>
                )}

                {/* Usage limits */}
                <div className="border border-border bg-surface p-4 space-y-3">
                  <p className="text-os-title-sm text-foreground-dim">PLAN LIMITS</p>
                  <div className="space-y-2.5">
                    {[
                      { label: "Monthly tokens", used: usage.total_tokens, limit: 500000 },
                      { label: "Agent runs / day", used: usage.agents.total_runs, limit: 100 },
                      { label: "Conversations", used: usage.chat.conversations, limit: 50 },
                    ].map(item => {
                      const pct = Math.min((item.used / item.limit) * 100, 100);
                      const warn = pct > 80;
                      return (
                        <div key={item.label} className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-foreground-dim">{item.label}</span>
                            <span className={cn("text-[10px] font-mono", warn ? "text-warning" : "text-foreground-muted")}>
                              {item.used.toLocaleString()} / {item.limit.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-border">
                            <div className={cn("h-full transition-all", warn ? "bg-warning" : "bg-primary")} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-[9px] text-foreground-dim border-t border-border pt-2">
                    Free plan limits. Upgrade to Pro for higher limits.
                  </p>
                </div>
              </>
            )}

            {!usage && !usageLoading && (
              <div className="border border-dashed border-border p-8 text-center">
                <p className="text-body-sm text-foreground-muted">No usage data yet</p>
                <p className="text-[10px] font-mono text-foreground-dim mt-1">Start chatting or generating content to see token usage</p>
              </div>
            )}
          </div>
        )}

        {/* ── Knowledge ──────────────────────────────────────── */}
        {section === "knowledge" && (
          <KnowledgeExplorer domainId={domain.id} presetCode={presetCode} presetConcepts={presetConcepts} agentCount={agents.length} />
        )}

        {/* ── Domains & Dependencies ──────────────────────────── */}
        {section === "domains" && (() => {
          const deployed = deployedDomainCodes ?? [];
          const currentPreset = DOMAIN_PRESETS.find(p => p.code === presetCode);
          const deployedSet = new Set(deployed);

          return (
            <div className="space-y-4">

              {/* Current domain summary bar */}
              {currentPreset && (
                <div className="border border-border bg-surface px-4 py-3 flex items-center gap-4">
                  <div className="w-8 h-8 border flex items-center justify-center shrink-0"
                    style={{ borderColor: `${domainColor}50`, color: domainColor }}>
                    <span className="text-[10px] font-mono font-bold">{currentPreset.code}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] text-foreground font-medium">{currentPreset.name}</p>
                    <p className="text-[9px] text-foreground-dim">{currentPreset.department} · L{currentPreset.level} · {currentPreset.agents.length} agents · {currentPreset.concepts.length} concepts</p>
                  </div>
                  <span className="text-[7px] font-mono text-success border border-success/30 px-2 py-0.5 shrink-0">DEPLOYED</span>
                </div>
              )}

              {/* Full hierarchy diagram — embedded */}
              <div className="border border-border" style={{ height: "calc(100vh - 280px)", minHeight: 500 }}>
                <DomainHierarchyModal
                  deployedCodes={deployed}
                  onClose={() => {}}
                  onDeployed={() => window.location.reload()}
                  initialDept={deptCode}
                  embedded
                />
              </div>

              {/* Legacy: concept flow kept for quick reference */}
              {currentPreset && currentPreset.requires.length + currentPreset.unlocks.length > 0 && (
                <div className="border border-border bg-surface p-4 space-y-2">
                  <p className="text-os-title-sm text-foreground-dim">CONCEPT FLOW</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {currentPreset.requires.map(code => {
                      const dep = DOMAIN_PRESETS.find(p => p.code === code);
                      return <span key={code} className="text-[9px] font-mono px-2 py-1 border border-border text-foreground-dim">{dep?.name ?? code}</span>;
                    })}
                    {currentPreset.requires.length > 0 && <IconArrowRight size={10} className="text-foreground-dim" />}
                    <span className="text-[9px] font-mono px-2 py-1 border border-primary/40 text-primary font-medium">{currentPreset.name}</span>
                    {currentPreset.unlocks.length > 0 && <IconArrowRight size={10} className="text-foreground-dim" />}
                    {currentPreset.unlocks.map(name => (
                      <span key={name} className="text-[9px] font-mono px-2 py-1 border border-border text-foreground-dim">{name}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* ── Connections ────────────────────────────────────── */}
        {section === "connections" && (
          <div className="max-w-2xl space-y-4">
            <div className="space-y-1">
              <p className="text-os-title-sm text-foreground-dim">PLATFORM CONNECTIONS</p>
              <p className="text-[11px] text-foreground-dim">
                Connect external platforms to enable publishing, monitoring, and data import.
              </p>
            </div>

            <div className="border border-border bg-surface">
              {[
                { name: "LinkedIn", code: "LI", desc: "Publish posts, track engagement, import company data", category: "Publishing" },
                { name: "Instagram", code: "IG", desc: "Schedule content, monitor reach, import visual assets", category: "Publishing" },
                { name: "Slack", code: "SL", desc: "Notifications, approvals, agent reports, team alerts", category: "Communication" },
                { name: "Google Analytics", code: "GA", desc: "Traffic data, conversion tracking, audience insights", category: "Analytics" },
                { name: "HubSpot", code: "HS", desc: "CRM sync, lead data, contact enrichment", category: "CRM" },
              ].map((c, i) => (
                <div key={c.name} className={cn("flex items-center gap-3 px-4 py-3", i > 0 && "border-t border-border-subtle")}>
                  <div className="w-8 h-8 border border-border flex items-center justify-center shrink-0 bg-surface-raised">
                    <span className="text-[9px] font-mono font-bold text-foreground-dim">{c.code}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[12px] text-foreground font-medium">{c.name}</p>
                      <span className="text-[7px] font-mono text-foreground-dim/40 border border-border-subtle px-1 py-px">{c.category.toUpperCase()}</span>
                    </div>
                    <p className="text-[10px] text-foreground-dim mt-0.5">{c.desc}</p>
                  </div>
                  <span className="text-[8px] font-mono text-foreground-dim/50 border border-border-subtle px-2 py-0.5 shrink-0">
                    COMING SOON
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2 px-3 py-2 border border-border bg-surface">
              <IconAlertCircle size={10} className="text-foreground-dim shrink-0 mt-0.5" />
              <p className="text-[10px] text-foreground-dim">
                Platform connections are workspace-wide. Once connected, all domains can publish and import data from these platforms. API keys can be configured in the <button onClick={() => setSection("api-keys")} className="text-primary hover:text-primary/80 underline transition-colors">API Keys</button> section.
              </p>
            </div>
          </div>
        )}

        {/* ── Danger Zone ────────────────────────────────────── */}
        {section === "danger" && (
          <div className="max-w-2xl space-y-4">
            <div className="border border-error/20 bg-error/[0.02] p-4 space-y-3">
              <p className="text-os-title-sm text-error">DANGER ZONE</p>

              {/* Reseed */}
              <div className="border border-border p-3 space-y-2">
                <p className="text-[12px] text-foreground font-medium">Reseed Domain</p>
                <p className="text-[11px] text-foreground-dim">
                  Delete and re-create all agents and seeded knowledge entries from the latest presets. Conversations, studio assets, and brief are preserved.
                </p>
                {reseedResult && (
                  <p className={cn("text-[10px] font-mono", reseedResult.startsWith("Reseeded") ? "text-success" : "text-error")}>{reseedResult}</p>
                )}
                <button
                  onClick={handleReseed}
                  disabled={reseeding}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-warning text-warning text-[10px] font-mono hover:bg-warning/5 transition-colors"
                >
                  {reseeding ? <IconLoader size={10} className="animate-spin" /> : <IconRefresh size={10} />}
                  {reseeding ? "Reseeding..." : "Reseed Agents & Knowledge"}
                </button>
              </div>

              {/* Reset — delete all data, start fresh */}
              <div className="border border-border p-3 space-y-2">
                <p className="text-[12px] text-foreground font-medium">Reset Domain</p>
                <p className="text-[11px] text-foreground-dim">
                  Delete ALL data — brief, knowledge, conversations, assets, agents, studio progress. The domain will restart from scratch as if newly created.
                </p>
                {resetResult && (
                  <p className={cn("text-[10px] font-mono", resetResult.startsWith("Reset") ? "text-success" : "text-error")}>{resetResult}</p>
                )}
                {!confirmReset ? (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-error/40 text-error text-[10px] font-mono hover:bg-error/5 transition-colors"
                  >
                    Reset Domain
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[10px] text-error font-mono">This will permanently delete ALL domain data. This cannot be undone.</p>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          setResetting(true);
                          setResetResult(null);
                          try {
                            const res = await fetch(`/api/domains/${domain.slug}/reset`, { method: "POST" });
                            const data = await res.json();
                            if (data.success) {
                              setResetResult(`Reset complete. Deleted: ${Object.entries(data.deleted).map(([k, v]) => `${k}: ${v}`).join(", ")}`);
                              // Clear localStorage caches
                              const keysToRemove: string[] = [];
                              for (let i = 0; i < localStorage.length; i++) {
                                const key = localStorage.key(i);
                                if (key && (key.includes(domain.slug) || key.startsWith("vepartment-studio") || key.startsWith("vepartment-v2-") || key.startsWith("persona-img-"))) {
                                  keysToRemove.push(key);
                                }
                              }
                              keysToRemove.forEach(k => localStorage.removeItem(k));
                              // Redirect to setup after 1.5s
                              setTimeout(() => {
                                window.location.href = `/dashboard/${deptSlug}/${domain.slug}/setup?return=v2`;
                              }, 1500);
                            } else {
                              setResetResult(`Error: ${data.error ?? "Unknown error"}`);
                            }
                          } catch {
                            setResetResult("Error: Request failed");
                          } finally {
                            setResetting(false);
                            setConfirmReset(false);
                          }
                        }}
                        disabled={resetting}
                        className="flex items-center gap-1.5 px-3 py-1.5 border border-error text-error text-[10px] font-mono hover:bg-error/10 transition-colors"
                      >
                        {resetting ? <IconLoader size={10} className="animate-spin" /> : null}
                        {resetting ? "Resetting..." : "Confirm Reset — Delete Everything"}
                      </button>
                      <button
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-1.5 border border-border text-foreground-dim text-[10px] font-mono hover:text-foreground-muted transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Archive */}
              <div className="border border-border p-3 space-y-2">
                <p className="text-[12px] text-foreground font-medium">Archive Domain</p>
                <p className="text-[11px] text-foreground-dim">
                  Deactivate this domain. Agents stop processing, but all data is preserved.
                </p>
                {!confirmArchive ? (
                  <button
                    onClick={() => setConfirmArchive(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-error/40 text-error text-[10px] font-mono hover:bg-error/5 transition-colors"
                  >
                    Archive Domain
                  </button>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[10px] text-error font-mono">Are you sure? This will deactivate all agents in this domain.</p>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          setArchiving(true);
                          try {
                            await fetch(`/api/domains/${domain.slug}/archive`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                            });
                            window.location.href = `/dashboard/${deptSlug}`;
                          } catch {
                            setConfirmArchive(false);
                          } finally {
                            setArchiving(false);
                          }
                        }}
                        disabled={archiving}
                        className="flex items-center gap-1.5 px-3 py-1.5 border border-error text-error text-[10px] font-mono hover:bg-error/10 transition-colors"
                      >
                        {archiving ? <IconLoader size={10} className="animate-spin" /> : null}
                        {archiving ? "Archiving..." : "Confirm Archive"}
                      </button>
                      <button
                        onClick={() => setConfirmArchive(false)}
                        className="px-3 py-1.5 border border-border text-foreground-dim text-[10px] font-mono hover:text-foreground-muted transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// KNOWLEDGE EXPLORER — Concept tree, keyword map, knowledge entries overview
// ═══════════════════════════════════════════════════════════════════════════════

interface KGConcept {
  id: string; label: string; description: string; parent: string | null;
  layers: string[]; uiType?: string;
  keywords: Array<{ kw: string; weight: number; description: string; roles: string[]; suggests: string[] }>;
  children: Array<{ id: string; label: string }>;
  knowledge_entries: number; studio_assets: number; approved_assets: number; has_content: boolean;
}

interface KGOverview {
  concepts: KGConcept[];
  entries: { total: number; by_category: Record<string, number>; by_source: Record<string, number>; by_injection: Record<string, number> };
  assets: { total: number; approved: number; draft: number };
  keywords: { total: number };
}

function KnowledgeExplorer({ domainId, presetCode, presetConcepts, agentCount }: {
  domainId: string; presetCode?: string; presetConcepts?: string[]; agentCount: number;
}) {
  const [data, setData] = useState<KGOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedConcept, setSelectedConcept] = useState<string | null>(null);
  const [view, setView] = useState<"concepts" | "entries" | "graph">("concepts");
  const [seedingConcepts, setSeedingConcepts] = useState(false);
  const [seedResult, setSeedResult] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/knowledge/overview?domain_id=${domainId}&domain_code=${presetCode ?? ""}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [domainId, presetCode]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 gap-2 text-foreground-dim">
        <IconLoader size={14} className="animate-spin" /><span className="text-[10px] font-mono">Loading knowledge graph...</span>
      </div>
    );
  }

  if (!data) return null;

  const rootConcepts = data.concepts.filter(c => !c.parent);
  const activeConcept = selectedConcept ? data.concepts.find(c => c.id === selectedConcept) : null;

  return (
    <div className="max-w-3xl space-y-4">

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        <div className="border border-border bg-surface px-3 py-2.5">
          <p className="text-data-lg font-mono text-foreground">{data.concepts.length}</p>
          <p className="text-[8px] font-mono text-foreground-dim uppercase">Concepts</p>
        </div>
        <div className="border border-border bg-surface px-3 py-2.5">
          <p className="text-data-lg font-mono text-foreground">{data.keywords.total}</p>
          <p className="text-[8px] font-mono text-foreground-dim uppercase">Keywords</p>
        </div>
        <div className="border border-border bg-surface px-3 py-2.5">
          <p className="text-data-lg font-mono text-foreground">{data.entries.total}</p>
          <p className="text-[8px] font-mono text-foreground-dim uppercase">KE Entries</p>
        </div>
        <div className="border border-border bg-surface px-3 py-2.5">
          <p className="text-data-lg font-mono text-foreground">{data.assets.approved}</p>
          <p className="text-[8px] font-mono text-foreground-dim uppercase">Approved</p>
        </div>
        <div className="border border-border bg-surface px-3 py-2.5">
          <p className="text-data-lg font-mono text-foreground">{agentCount}</p>
          <p className="text-[8px] font-mono text-foreground-dim uppercase">Agents</p>
        </div>
      </div>

      {/* View tabs */}
      <div className="flex gap-px border border-border">
        {([
          { id: "concepts" as const, label: "Concept Tree" },
          { id: "entries" as const, label: "Knowledge Entries" },
          { id: "graph" as const, label: "Keyword Map" },
        ]).map(t => (
          <button key={t.id} onClick={() => setView(t.id)}
            className={cn("flex-1 py-2 text-[10px] font-mono uppercase tracking-wider transition-colors",
              view === t.id ? "bg-foreground text-background" : "text-foreground-dim hover:text-foreground bg-surface")}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Concept Tree ─────────────────────────────────────── */}
      {view === "concepts" && (
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Tree */}
          <div className="w-full sm:w-64 shrink-0 border border-border bg-surface max-h-[500px] overflow-y-auto">
            {rootConcepts.map(concept => {
              const children = data.concepts.filter(c => c.parent === concept.id);
              const isSelected = selectedConcept === concept.id;
              const childSelected = children.some(c => c.id === selectedConcept);

              return (
                <div key={concept.id}>
                  <button onClick={() => setSelectedConcept(concept.id)}
                    className={cn("w-full text-left px-3 py-2 border-b border-border-subtle flex items-center gap-2 transition-colors",
                      isSelected ? "bg-surface-raised text-foreground" : childSelected ? "text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/40")}>
                    <div className={cn("w-2 h-2 shrink-0", concept.has_content ? "bg-success" : "bg-border")} />
                    <span className="text-[11px] flex-1 truncate">{concept.label}</span>
                    <span className="text-[8px] font-mono text-foreground-dim">{concept.knowledge_entries + concept.studio_assets}</span>
                  </button>
                  {(isSelected || childSelected) && children.map(child => (
                    <button key={child.id} onClick={() => setSelectedConcept(child.id)}
                      className={cn("w-full text-left pl-7 pr-3 py-1.5 border-b border-border-subtle/50 flex items-center gap-2 transition-colors",
                        selectedConcept === child.id ? "bg-surface-raised text-foreground" : "text-foreground-dim hover:text-foreground-muted")}>
                      <div className={cn("w-1.5 h-1.5 shrink-0", child.has_content ? "bg-success" : "bg-border")} />
                      <span className="text-[10px] truncate flex-1">{child.label}</span>
                      <span className="text-[7px] font-mono text-foreground-dim">{child.knowledge_entries}</span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          {/* Detail */}
          <div className="flex-1 min-w-0">
            {!activeConcept ? (
              <div className="border border-dashed border-border p-6 text-center">
                <p className="text-body-sm text-foreground-muted">Select a concept to view details</p>
              </div>
            ) : (
              <div className="border border-border bg-surface space-y-0">
                {/* Header */}
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-[13px] text-foreground font-medium">{activeConcept.label}</p>
                  <p className="text-[10px] text-foreground-dim mt-0.5">{activeConcept.description}</p>
                  <div className="flex gap-1.5 mt-2">
                    {activeConcept.layers.map(l => (
                      <span key={l} className="text-[8px] font-mono px-1.5 py-px border border-border text-foreground-dim uppercase">{l}</span>
                    ))}
                    {activeConcept.uiType && (
                      <span className="text-[8px] font-mono px-1.5 py-px border border-primary/20 text-primary">{activeConcept.uiType}</span>
                    )}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-px border-b border-border bg-border">
                  <div className="px-3 py-2 bg-surface">
                    <p className="text-data-sm font-mono text-foreground">{activeConcept.knowledge_entries}</p>
                    <p className="text-[8px] font-mono text-foreground-dim">KE Entries</p>
                  </div>
                  <div className="px-3 py-2 bg-surface">
                    <p className="text-data-sm font-mono text-foreground">{activeConcept.approved_assets}</p>
                    <p className="text-[8px] font-mono text-foreground-dim">Approved</p>
                  </div>
                  <div className="px-3 py-2 bg-surface">
                    <p className="text-data-sm font-mono text-foreground">{activeConcept.keywords.length}</p>
                    <p className="text-[8px] font-mono text-foreground-dim">Keywords</p>
                  </div>
                </div>

                {/* Keywords */}
                {activeConcept.keywords.length > 0 && (
                  <div className="px-4 py-3 border-b border-border space-y-2">
                    <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Keywords</p>
                    <div className="space-y-1.5">
                      {activeConcept.keywords.map(kw => (
                        <div key={kw.kw} className="flex items-start gap-2">
                          <div className="flex items-center gap-1 shrink-0 mt-0.5">
                            {Array.from({ length: kw.weight }).map((_, i) => (
                              <div key={i} className="w-1 h-1 bg-primary" />
                            ))}
                            {Array.from({ length: 5 - kw.weight }).map((_, i) => (
                              <div key={i} className="w-1 h-1 bg-border" />
                            ))}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-foreground">{kw.kw}</span>
                              {kw.roles.map(r => (
                                <span key={r} className={cn("text-[7px] font-mono px-1 py-px border",
                                  r === "routing" ? "border-primary/30 text-primary" :
                                  r === "context" ? "border-border text-foreground-dim" :
                                  r === "prompt" ? "border-warning/30 text-warning" :
                                  "border-success/30 text-success")}>{r}</span>
                              ))}
                            </div>
                            <p className="text-[9px] text-foreground-dim">{kw.description}</p>
                            {kw.suggests.length > 0 && (
                              <div className="flex gap-1 mt-0.5">
                                <span className="text-[7px] text-foreground-dim/50">→</span>
                                {kw.suggests.slice(0, 4).map(s => (
                                  <span key={s} className="text-[7px] font-mono text-foreground-dim/60">{s}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Children */}
                {activeConcept.children.length > 0 && (
                  <div className="px-4 py-3 space-y-1.5">
                    <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Child Concepts</p>
                    {activeConcept.children.map(ch => (
                      <button key={ch.id} onClick={() => setSelectedConcept(ch.id)}
                        className="flex items-center gap-2 text-[10px] text-primary hover:text-primary/80 transition-colors">
                        → {ch.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Knowledge Entries ─────────────────────────────────── */}
      {view === "entries" && (
        <div className="space-y-4">
          {/* By category */}
          <div className="border border-border bg-surface p-4 space-y-3">
            <p className="text-os-title-sm text-foreground-dim">BY CATEGORY</p>
            <div className="space-y-1">
              {Object.entries(data.entries.by_category).sort(([, a], [, b]) => b - a).map(([cat, count]) => {
                const pct = data.entries.total > 0 ? (count / data.entries.total) * 100 : 0;
                return (
                  <div key={cat} className="flex items-center gap-3">
                    <span className="text-[10px] font-mono text-foreground-muted w-32 truncate">{cat}</span>
                    <div className="flex-1 h-1 bg-border">
                      <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[10px] font-mono text-foreground-dim w-8 text-right">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* By source */}
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-border bg-surface p-4 space-y-2">
              <p className="text-os-title-sm text-foreground-dim">BY SOURCE</p>
              {Object.entries(data.entries.by_source).map(([src, count]) => (
                <div key={src} className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-foreground-muted">{src}</span>
                  <span className="text-data-sm font-mono text-foreground">{count}</span>
                </div>
              ))}
            </div>
            <div className="border border-border bg-surface p-4 space-y-2">
              <p className="text-os-title-sm text-foreground-dim">BY INJECTION POINT</p>
              {Object.entries(data.entries.by_injection).map(([ip, count]) => (
                <div key={ip} className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-foreground-muted">{ip}</span>
                  <span className="text-data-sm font-mono text-foreground">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Studio assets */}
          <div className="border border-border bg-surface p-4 space-y-2">
            <p className="text-os-title-sm text-foreground-dim">STUDIO ASSETS</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <p className="text-data-md font-mono text-foreground">{data.assets.total}</p>
                <p className="text-[9px] font-mono text-foreground-dim">Total</p>
              </div>
              <div>
                <p className="text-data-md font-mono text-success">{data.assets.approved}</p>
                <p className="text-[9px] font-mono text-foreground-dim">Approved</p>
              </div>
              <div>
                <p className="text-data-md font-mono text-warning">{data.assets.draft}</p>
                <p className="text-[9px] font-mono text-foreground-dim">Draft</p>
              </div>
            </div>
          </div>

          {/* Seed button */}
          <div className="border border-border bg-surface p-4 space-y-2">
            <p className="text-os-title-sm text-foreground-dim">SEED CONCEPTS</p>
            <p className="text-[11px] text-foreground-dim">Seed all concepts from the keyword graph into MongoDB for this workspace.</p>
            {seedResult && (
              <p className={cn("text-[10px] font-mono", seedResult.startsWith("Seeded") ? "text-success" : "text-error")}>{seedResult}</p>
            )}
            <button
              disabled={seedingConcepts}
              onClick={async () => {
                setSeedingConcepts(true);
                setSeedResult(null);
                try {
                  const r = await fetch("/api/concepts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "seed" }) });
                  const d = await r.json();
                  if (r.ok) setSeedResult(`Seeded ${d.seeded} concepts, updated ${d.updated}, total ${d.total}`);
                  else setSeedResult("Seed failed");
                } catch {
                  setSeedResult("Seed failed");
                } finally {
                  setSeedingConcepts(false);
                }
              }}
              className={cn(
                "text-[10px] font-mono border px-3 py-1.5 transition-colors flex items-center gap-1.5",
                seedingConcepts ? "border-border text-foreground-dim" : "text-primary border-primary/30 hover:bg-primary/5",
              )}>
              {seedingConcepts ? <IconLoader size={10} className="animate-spin" /> : <IconZap size={10} />}
              {seedingConcepts ? "Seeding..." : "Seed Concepts"}
            </button>
          </div>
        </div>
      )}

      {/* ── Keyword Map ──────────────────────────────────────── */}
      {view === "graph" && (
        <div className="space-y-4">
          <p className="text-[11px] text-foreground-dim">Keyword relationships across concepts. Lines show <span className="text-primary font-mono text-[10px]">suggests</span> connections — keywords that logically follow each other.</p>

          {rootConcepts.map(concept => {
            const allKws = data.concepts
              .filter(c => c.id === concept.id || c.parent === concept.id)
              .flatMap(c => c.keywords);
            if (allKws.length === 0) return null;

            return (
              <div key={concept.id} className="border border-border bg-surface">
                <div className="px-4 py-2 border-b border-border bg-surface-raised flex items-center gap-2">
                  <div className="w-2 h-2 bg-primary shrink-0" />
                  <span className="text-[10px] font-mono text-foreground uppercase tracking-wider">{concept.label}</span>
                  <span className="text-[8px] font-mono text-foreground-dim">{allKws.length} keywords</span>
                </div>
                <div className="p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {allKws.map(kw => (
                      <div key={kw.kw} className="group relative">
                        <span className={cn(
                          "text-[9px] font-mono px-2 py-0.5 border cursor-default transition-colors",
                          kw.weight >= 4 ? "border-primary/40 text-primary" :
                          kw.weight >= 3 ? "border-foreground-dim/30 text-foreground-muted" :
                          "border-border text-foreground-dim",
                        )}>
                          {kw.kw}
                        </span>
                        {/* Tooltip */}
                        <div className="absolute z-30 bottom-full left-0 mb-1 hidden group-hover:block w-56">
                          <div className="border border-border bg-surface-raised p-2 shadow-lg">
                            <p className="text-[10px] text-foreground font-medium">{kw.kw}</p>
                            <p className="text-[9px] text-foreground-dim mt-0.5">{kw.description}</p>
                            <div className="flex gap-1 mt-1">
                              {kw.roles.map(r => (
                                <span key={r} className="text-[7px] font-mono px-1 py-px border border-border text-foreground-dim">{r}</span>
                              ))}
                            </div>
                            {kw.suggests.length > 0 && (
                              <div className="mt-1 pt-1 border-t border-border-subtle">
                                <span className="text-[7px] text-foreground-dim/50">Suggests: </span>
                                <span className="text-[8px] font-mono text-primary/60">{kw.suggests.join(", ")}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
