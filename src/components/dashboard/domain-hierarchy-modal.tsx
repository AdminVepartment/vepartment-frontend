"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import * as Icons from "@/components/icons";
import {
  IconX, IconLock, IconCheck, IconLoader, IconArrowRight,
  IconAlertCircle, IconLayers, IconChevronRight, IconBot,
  IconTarget, IconWorkflow, IconActivity, IconTrendingUp,
  IconLightbulb, IconHash, IconPlus, IconChevronDown,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";
import { AGENT_BASES, AGENT_BASE_KEYWORDS } from "@/lib/builder/defaults";
import { LAYER_ORDER, LAYER_META } from "@/lib/knowledge/layers";
import type { DomainPreset, PresetAgent } from "@/lib/builder/domain-presets";
import type { LayerSlug } from "@/lib/knowledge/layers";
import { useActivity } from "@/lib/activity-store";
import { useNotifications } from "@/lib/notification-store";
import type { ComponentType, CSSProperties } from "react";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

// ── Constants ─────────────────────────────────────────────────────────────────

const DEPT_META: Record<string, { color: string; icon: string }> = {
  OPS: { color: "#00C8FF", icon: "IconSettings" },
  MKT: { color: "#7B9EB8", icon: "IconMarketing" },
  SLS: { color: "#7BA680", icon: "IconSales" },
  BRD: { color: "#9E87B5", icon: "IconBranding" },
  PPL: { color: "#8C90A0", icon: "IconUsers" },
  PRD: { color: "#5FA89A", icon: "IconBox" },
  CSX: { color: "#B89560", icon: "IconHeart" },
};

const LEVEL_LABELS: Record<number, string> = {
  0: "L0 — ROOTS",
  1: "L1 — CORE",
  2: "L2 — OPERATIONAL",
  3: "L3 — ADVANCED",
  4: "L4 — FULL STACK",
};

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

// ── Agent keyword config ──────────────────────────────────────────────────────

interface AgentKwConfig {
  routing: string[];
  context: string[];
}

function defaultKwConfig(agent: PresetAgent): AgentKwConfig {
  const base = AGENT_BASE_KEYWORDS[agent.agent_base];
  return {
    // Prefer domain-specific keywords defined on the agent; fall back to generic agent_base defaults
    routing: agent.routing_keywords ?? base?.routing ?? [],
    context: agent.keywords        ?? base?.context  ?? [],
  };
}

// ── Keyword tag editor ────────────────────────────────────────────────────────

function KeywordEditor({
  label,
  color,
  keywords,
  onChange,
}: {
  label: string;
  color: string;
  keywords: string[];
  onChange: (next: string[]) => void;
}) {
  const [input, setInput] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function add(raw: string) {
    const kw = raw.trim().toLowerCase();
    if (!kw || keywords.includes(kw)) { setInput(""); return; }
    onChange([...keywords, kw]);
    setInput("");
  }

  function remove(kw: string) {
    onChange(keywords.filter(k => k !== kw));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      add(input);
    } else if (e.key === "Backspace" && input === "" && keywords.length > 0) {
      remove(keywords[keywords.length - 1]);
    }
  }

  return (
    <div className="mt-2">
      <span
        className="text-[8px] font-mono uppercase tracking-wider block mb-1.5"
        style={{ color: `${color}80` }}
      >
        {label}
      </span>
      <div
        className="flex flex-wrap gap-1 p-2 border border-border-subtle bg-background min-h-[32px] cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {keywords.map(kw => (
          <span
            key={kw}
            className="flex items-center gap-0.5 text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim group"
          >
            {kw}
            <button
              type="button"
              onClick={e => { e.stopPropagation(); remove(kw); }}
              className="ml-0.5 text-foreground-dim/40 hover:text-foreground-dim transition-colors"
            >
              <IconX size={7} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => { if (input.trim()) add(input); }}
          placeholder={keywords.length === 0 ? "type keyword, press Enter" : "+"}
          className="text-[8px] font-mono bg-transparent text-foreground-dim placeholder:text-foreground-dim/30 focus:outline-none min-w-[60px] flex-1"
        />
      </div>
    </div>
  );
}

// ── Dependency helpers ────────────────────────────────────────────────────────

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

// ── Props ─────────────────────────────────────────────────────────────────────

interface DomainHierarchyModalProps {
  deployedCodes: string[];
  onClose: () => void;
  onDeployed: () => void;
  initialDept?: string;
  /** Render inline instead of as a modal overlay */
  embedded?: boolean;
}

// ── Modal ─────────────────────────────────────────────────────────────────────

export function DomainHierarchyModal({
  deployedCodes,
  onClose,
  onDeployed,
  initialDept,
  embedded = false,
}: DomainHierarchyModalProps) {
  const { log: logActivity }     = useActivity();
  const { add: addNotification } = useNotifications();

  const [hierDept, setHierDept]         = useState<string>(initialDept ?? "all");
  const [installed, setInstalled]       = useState<Set<string>>(() => new Set(deployedCodes));
  const [installing, setInstalling]     = useState<string | null>(null);
  const [error, setError]               = useState<string | null>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [expandedAgent, setExpandedAgent] = useState<string | null>(null);

  // Per-agent keyword configs — keyed by "${presetCode}_${agentIndex}"
  const [agentConfigs, setAgentConfigs] = useState<Record<string, AgentKwConfig>>({});

  // ── All dept codes ──────────────────────────────────────────────────────────
  const allDepts = useMemo(() =>
    Array.from(
      new Map<string, { code: string; name: string; color: string }>(
        DOMAIN_PRESETS.map(p => [
          p.departmentCode,
          { code: p.departmentCode, name: p.department, color: DEPT_META[p.departmentCode]?.color ?? "#8C90A0" },
        ])
      ).values()
    ),
  []);

  // ── Hierarchy levels ────────────────────────────────────────────────────────
  const hierarchyLevels = useMemo(() => {
    const presetByCode = new Map(DOMAIN_PRESETS.map(p => [p.code, p]));
    const byLevel = new Map<number, DomainPreset[]>();
    DOMAIN_PRESETS.forEach(p => {
      if (!byLevel.has(p.level)) byLevel.set(p.level, []);
      byLevel.get(p.level)!.push(p);
    });
    byLevel.forEach(presets => presets.sort((a, b) => a.priority - b.priority));

    return Array.from(byLevel.entries())
      .sort(([a], [b]) => a - b)
      .map(([level, presets]) => ({
        level,
        label: LEVEL_LABELS[level] ?? `L${level}`,
        presets: presets.map(p => {
          const isDeployed = installed.has(p.code);
          const isLocked   = !isDeployed && getMissingChain(p, installed).length > 0;
          const crossDeptRequires = p.requires
            .map(code => presetByCode.get(code))
            .filter((dep): dep is DomainPreset => !!dep && dep.departmentCode !== p.departmentCode)
            .map(dep => ({ code: dep.code, name: dep.name, dept: dep.department, deptCode: dep.departmentCode }));
          const feedsDepts = [
            ...new Map(
              DOMAIN_PRESETS
                .filter(other => other.departmentCode !== p.departmentCode && other.requires.includes(p.code))
                .map(other => [other.departmentCode, { name: other.department, deptCode: other.departmentCode }])
            ).values(),
          ];
          const conceptConsumers = Object.fromEntries(
            p.concepts.map(c => [c, feedsDepts.map(fd => fd.deptCode)])
          );
          return { ...p, isDeployed, isLocked, crossDeptRequires, feedsDepts, conceptConsumers };
        }),
      }));
  }, [installed]);

  // ── Selected preset ─────────────────────────────────────────────────────────
  const selectedPreset = useMemo(() => {
    if (!selectedCode) return null;
    const flat = hierarchyLevels.flatMap(l => l.presets);
    return flat.find(p => p.code === selectedCode) ?? null;
  }, [selectedCode, hierarchyLevels]);

  // ── Concept consumers map ───────────────────────────────────────────────────
  const conceptConsumerMap = useMemo(() => {
    const map = new Map<string, { code: string; name: string }[]>();
    DOMAIN_PRESETS.forEach(p => {
      p.requires.forEach(req => {
        const reqPreset = DOMAIN_PRESETS.find(r => r.code === req);
        if (!reqPreset) return;
        reqPreset.concepts.forEach(c => {
          if (!map.has(c)) map.set(c, []);
          const existing = map.get(c)!;
          if (!existing.some(e => e.code === p.code)) {
            existing.push({ code: p.code, name: p.name });
          }
        });
      });
    });
    return map;
  }, []);

  // ── Select domain — initialise agent keyword configs ────────────────────────
  const selectDomain = useCallback((code: string | null) => {
    setSelectedCode(code);
    setExpandedAgent(null);
    if (!code) return;
    const preset = DOMAIN_PRESETS.find(p => p.code === code);
    if (!preset) return;
    const init: Record<string, AgentKwConfig> = {};
    preset.agents.forEach((agent, i) => {
      const key = `${code}_${i}`;
      // Keep existing configs if already customised
      init[key] = agentConfigs[key] ?? defaultKwConfig(agent);
    });
    setAgentConfigs(prev => ({ ...prev, ...init }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateAgentKw(presetCode: string, agentIndex: number, type: "routing" | "context", keywords: string[]) {
    const key = `${presetCode}_${agentIndex}`;
    setAgentConfigs(prev => ({
      ...prev,
      [key]: { ...prev[key], [type]: keywords },
    }));
  }

  // ── Deploy ──────────────────────────────────────────────────────────────────
  async function handleInstall(preset: DomainPreset & { isLocked: boolean }) {
    if (preset.isLocked || installed.has(preset.code) || installing) return;
    setInstalling(preset.code);
    setError(null);

    try {
      const deptMeta = DEPT_META[preset.departmentCode];
      const res = await fetch("/api/ori/deploy-domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain_code:      preset.code,
          domain_name:      preset.name,
          description:      preset.description,
          department:       preset.department,
          department_color: deptMeta?.color ?? "#00C8FF",
          icon:             preset.icon,
          color:            preset.color,
          agents: preset.agents.map((a, i) => {
            const cfg = agentConfigs[`${preset.code}_${i}`] ?? defaultKwConfig(a);
            return {
              code:             `${preset.code}-${a.layer.slice(0, 1).toUpperCase()}${i + 1}`,
              name:             a.name,
              layer:            a.layer,
              description:      a.description,
              has_level:        a.has_level,
              agent_base:       a.agent_base,
              model:            "gpt-4o",
              routing_keywords: cfg.routing,
              keywords:         cfg.context,
            };
          }),
          knowledge: [],
        }),
      });
      const data = await res.json();

      if (data.success) {
        setInstalled(prev => new Set([...prev, preset.code]));
        logActivity({
          icon: "deploy",
          title: `${preset.name} deployed`,
          dept: preset.department,
          context: `${preset.code} · L${preset.level} · ${preset.agents.length} agent${preset.agents.length !== 1 ? "s" : ""} initialised`,
        });
        addNotification({
          category: "system",
          priority: "success",
          title: `${preset.name} is live`,
          body: `${preset.agents.length} agent${preset.agents.length !== 1 ? "s" : ""} initialised in ${preset.department}. Concepts: ${preset.concepts.slice(0, 2).join(", ")}${preset.concepts.length > 2 ? ` +${preset.concepts.length - 2} more` : ""}.`,
          dept: preset.department,
          domain: preset.code,
          actionLabel: "View domain",
          actionHref: `/dashboard/${preset.department.toLowerCase().replace(/\s+/g, "-")}/${preset.code.toLowerCase()}`,
        });
        onDeployed();
      } else {
        setError(data.message ?? "Deploy failed");
      }
    } catch {
      setError("Network error — try again");
    } finally {
      setInstalling(null);
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  const content = (
      <div className={cn(
        "flex flex-col bg-surface border border-border",
        embedded ? "h-full" : "relative w-full max-w-[1340px] mx-4 h-[88vh] shadow-xl",
      )}>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0 bg-surface-raised">
          <div className="flex items-center gap-3">
            <IconLayers size={13} className="text-foreground-muted" />
            <span className="text-os-title-sm text-foreground-muted uppercase tracking-widest">Add Domain</span>
            <div className="w-px h-3.5 bg-border" />
            <span className="text-label-sm text-foreground-dim font-mono">
              {installed.size} deployed · {DOMAIN_PRESETS.length - installed.size} available
            </span>
          </div>
          {!embedded && (
            <button type="button" onClick={onClose} className="text-foreground-dim hover:text-foreground transition-colors">
              <IconX size={13} />
            </button>
          )}
        </div>

        {/* Dept filter strip */}
        <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-border bg-surface shrink-0 overflow-x-auto">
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
              style={hierDept !== d.code ? { borderColor: `${d.color}30`, color: `${d.color}90` } : {}}
            >
              {d.name}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">

          {/* ── Level columns ──────────────────────────────────────────────── */}
          <div
            className="flex flex-row overflow-x-auto overflow-y-hidden"
            style={{ flex: selectedPreset ? "0 0 auto" : "1", borderRight: selectedPreset ? "1px solid #2A2A2E" : "none" }}
          >
            {hierarchyLevels.map(({ level, label, presets }) => {
              const visible = hierDept === "all" ? presets : presets.filter(p => p.departmentCode === hierDept);
              const deployedCount = visible.filter(p => p.isDeployed).length;

              return (
                <div key={level} className="flex flex-col w-[196px] shrink-0 border-r border-border last:border-r-0">
                  <div className="px-3 py-2.5 border-b border-border bg-surface-raised shrink-0">
                    <span className="text-os-title-sm text-foreground-muted uppercase tracking-widest block">{label}</span>
                    {visible.length > 0
                      ? <span className="text-[9px] font-mono text-foreground-dim mt-0.5 block">{deployedCount}/{visible.length} deployed</span>
                      : <span className="text-[9px] font-mono text-foreground-dim/40 mt-0.5 block">—</span>
                    }
                  </div>

                  <div className="flex-1 overflow-y-auto">
                    {visible.length === 0 ? (
                      <div className="flex flex-col items-center justify-center h-full gap-1.5 py-8 opacity-30">
                        <div className="w-6 h-px bg-border-subtle" />
                        <span className="text-[8px] font-mono text-foreground-dim text-center px-3 leading-relaxed">
                          no domains at this level
                        </span>
                      </div>
                    ) : (
                      visible.map(preset => {
                        const DomIcon = (Icons as Record<string, AnyIcon>)[preset.icon] ?? IconLayers;
                        const isSelected = selectedCode === preset.code;
                        const deptColor = DEPT_META[preset.departmentCode]?.color ?? "#8C90A0";

                        return (
                          <button
                            key={preset.code}
                            type="button"
                            onClick={() => selectDomain(isSelected ? null : preset.code)}
                            className={cn(
                              "w-full text-left p-3 border-b border-border-subtle transition-colors",
                              isSelected && "bg-surface-raised",
                              !isSelected && !preset.isLocked && "hover:bg-surface-raised/60",
                              preset.isLocked && "opacity-50",
                            )}
                            style={isSelected
                              ? { borderLeft: `2px solid ${preset.color}` }
                              : preset.isDeployed
                                ? { borderLeft: `2px solid ${preset.color}50` }
                                : { borderLeft: "2px solid transparent" }
                            }
                          >
                            <div className="flex items-start gap-2 mb-1.5">
                              <div
                                className="w-5 h-5 flex items-center justify-center border shrink-0 mt-px"
                                style={{
                                  borderColor: preset.isDeployed ? `${preset.color}50` : preset.isLocked ? "#2A2A2E" : `${preset.color}30`,
                                  color: preset.isDeployed ? preset.color : preset.isLocked ? "#4A4A50" : "#71717A",
                                }}
                              >
                                {preset.isLocked ? <IconLock size={9} strokeWidth={1.5} /> : <DomIcon size={10} strokeWidth={1.5} />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className={cn(
                                  "text-body-sm leading-tight block",
                                  preset.isDeployed ? "text-foreground" : preset.isLocked ? "text-foreground-dim" : "text-foreground-muted"
                                )}>
                                  {preset.name}
                                </span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[9px] font-mono text-primary">{preset.code}</span>
                                  {hierDept === "all" && (
                                    <span className="text-[8px] font-mono border px-1 py-px leading-none"
                                      style={{ color: `${deptColor}90`, borderColor: `${deptColor}30` }}>
                                      {preset.departmentCode}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {isSelected && <IconChevronRight size={10} className="text-primary shrink-0 mt-1" />}
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-[8px] font-mono text-foreground-dim">
                                {preset.agents.length} agents
                              </span>
                              {preset.isDeployed ? (
                                <span className="text-[8px] font-mono text-success flex items-center gap-0.5">
                                  <IconCheck size={8} />active
                                </span>
                              ) : preset.isLocked ? (
                                <span className="text-[8px] font-mono text-foreground-dim flex items-center gap-0.5">
                                  <IconLock size={8} />locked
                                </span>
                              ) : (
                                <span className="text-[8px] font-mono text-primary/60">configure →</span>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Detail panel ───────────────────────────────────────────────── */}
          {selectedPreset ? (
            <div className="w-[480px] shrink-0 flex flex-col overflow-hidden bg-background">

              {/* Panel header */}
              <div className="px-5 py-4 border-b border-border bg-surface-raised shrink-0">
                <div className="flex items-start gap-3">
                  <div
                    className="w-8 h-8 flex items-center justify-center border shrink-0"
                    style={{ borderColor: `${selectedPreset.color}50`, color: selectedPreset.color }}
                  >
                    {(() => {
                      const DomIcon = (Icons as Record<string, AnyIcon>)[selectedPreset.icon] ?? IconLayers;
                      return <DomIcon size={15} strokeWidth={1.5} />;
                    })()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className="text-module-sm text-foreground font-medium">{selectedPreset.name}</span>
                      <span className="text-[9px] font-mono text-primary border border-primary/30 px-1 py-px">{selectedPreset.code}</span>
                      <span className="text-[9px] font-mono text-foreground-dim">L{selectedPreset.level}</span>
                      <span
                        className="text-[9px] font-mono border px-1 py-px"
                        style={{ color: `${DEPT_META[selectedPreset.departmentCode]?.color ?? "#8C90A0"}90`, borderColor: `${DEPT_META[selectedPreset.departmentCode]?.color ?? "#8C90A0"}30` }}
                      >
                        {selectedPreset.department}
                      </span>
                      {selectedPreset.isDeployed && (
                        <span className="text-[9px] font-mono text-success flex items-center gap-0.5">
                          <IconCheck size={8} />active
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-foreground-dim leading-relaxed line-clamp-2 mt-1">
                      {selectedPreset.description}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-border-subtle">

                {/* ── Agent Pipeline ─────────────────────────────────────── */}
                <div className="px-4 py-4">
                  <div className="flex items-center gap-2 mb-3">
                    <IconBot size={10} className="text-foreground-dim shrink-0" />
                    <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Agent Pipeline</span>
                    <span className="text-[8px] font-mono text-foreground-dim/40 ml-auto">click agent to configure keywords</span>
                  </div>

                  <div className="space-y-0">
                    {LAYER_ORDER
                      .filter(layer => selectedPreset.agents.some(a => a.layer === layer))
                      .map((layer, idx, arr) => {
                        const LayerIcon = LAYER_ICON[layer];
                        const meta = LAYER_META[layer];
                        const layerAgents = selectedPreset.agents
                          .map((a, i) => ({ ...a, idx: i }))
                          .filter(a => a.layer === layer);
                        const isLast = idx === arr.length - 1;

                        return (
                          <div key={layer}>
                            {/* Layer block */}
                            <div className="border border-border-subtle">
                              {/* Layer label */}
                              <div
                                className="flex items-center gap-2 px-3 py-1.5 bg-surface-raised"
                                style={{ borderLeft: `2px solid ${meta.color}` }}
                              >
                                <LayerIcon size={9} strokeWidth={1.5} style={{ color: meta.color }} className="shrink-0" />
                                <span className="text-[8px] font-mono uppercase tracking-wider" style={{ color: meta.color }}>
                                  {layer}
                                </span>
                                <span className="text-[8px] font-mono text-foreground-dim/40 ml-auto">
                                  {meta.description.split(".")[0]}
                                </span>
                              </div>

                              {/* Agents */}
                              {layerAgents.map((agent, ai) => {
                                const agentKey = `${selectedPreset.code}_${agent.idx}`;
                                const isExpanded = expandedAgent === agentKey;
                                const cfg = agentConfigs[agentKey] ?? defaultKwConfig(agent);
                                const totalKw = cfg.routing.length + cfg.context.length;

                                return (
                                  <div key={ai} className={cn("border-t border-border-subtle", ai === 0 && "border-t-0")}>
                                    {/* Agent header row — click to expand */}
                                    <button
                                      type="button"
                                      onClick={() => setExpandedAgent(isExpanded ? null : agentKey)}
                                      className="w-full flex items-center gap-2 px-3 py-2.5 hover:bg-surface-raised/50 transition-colors text-left"
                                    >
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 mb-0.5">
                                          <span className="text-body-sm text-foreground">{agent.name}</span>
                                          <span className="text-[8px] font-mono text-foreground-dim border border-border px-1 py-px">
                                            L{agent.has_level}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <span
                                            className="text-[8px] font-mono px-1.5 py-0.5 border"
                                            style={{ color: `${meta.color}80`, borderColor: `${meta.color}25` }}
                                          >
                                            {AGENT_BASE_LABEL[agent.agent_base] ?? agent.agent_base}
                                          </span>
                                          <span className="text-[8px] font-mono text-foreground-dim/50">
                                            {totalKw} keyword{totalKw !== 1 ? "s" : ""}
                                          </span>
                                        </div>
                                      </div>
                                      <IconChevronDown
                                        size={11}
                                        className={cn("text-foreground-dim shrink-0 transition-transform", isExpanded && "rotate-180")}
                                      />
                                    </button>

                                    {/* Expanded: description + keyword editors */}
                                    {isExpanded && (
                                      <div className="px-3 pb-3 bg-background border-t border-border-subtle">
                                        {/* Description */}
                                        <p className="text-[9px] font-mono text-foreground-dim leading-relaxed pt-2 pb-3 border-b border-border-subtle mb-3">
                                          {agent.description}
                                        </p>

                                        {/* Agent-specific concepts (or domain-level fallback) */}
                                        {(() => {
                                          const agentConcepts = agent.concepts ?? [];
                                          const domainConcepts = selectedPreset.concepts;
                                          const hasConcepts = agentConcepts.length > 0 || domainConcepts.length > 0;
                                          if (!hasConcepts) return null;
                                          return (
                                            <div className="mb-3">
                                              <span className="text-[8px] font-mono uppercase tracking-wider text-foreground-dim/50 block mb-1.5">
                                                {agentConcepts.length > 0 ? "Concepts this agent produces" : "Domain concept outputs"}
                                              </span>
                                              <div className="flex flex-wrap gap-1">
                                                {(agentConcepts.length > 0 ? agentConcepts : domainConcepts).map(c => (
                                                  <span
                                                    key={c}
                                                    className="text-[8px] font-mono px-1.5 py-0.5 border border-primary/30 text-primary/70"
                                                  >
                                                    {c}
                                                  </span>
                                                ))}
                                              </div>
                                            </div>
                                          );
                                        })()}

                                        {/* Routing keywords editor */}
                                        <KeywordEditor
                                          label="Routing keywords — triggers that dispatch to this agent"
                                          color={meta.color}
                                          keywords={cfg.routing}
                                          onChange={kws => updateAgentKw(selectedPreset.code, agent.idx, "routing", kws)}
                                        />

                                        {/* Context keywords editor */}
                                        <KeywordEditor
                                          label="Context keywords — domain knowledge this agent uses"
                                          color={meta.color}
                                          keywords={cfg.context}
                                          onChange={kws => updateAgentKw(selectedPreset.code, agent.idx, "context", kws)}
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Flow arrow */}
                            {!isLast && (
                              <div className="flex justify-center h-4 items-center">
                                <div className="w-px h-4 bg-border-subtle" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* ── Domain routing keywords ───────────────────────────── */}
                <div className="px-4 py-4">
                  <div className="flex items-center gap-2 mb-3">
                    <IconHash size={10} className="text-foreground-dim shrink-0" />
                    <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Domain Routing Keywords</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {selectedPreset.keywords.map(kw => (
                      <span key={kw} className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>

                {/* ── Concept outputs ───────────────────────────────────── */}
                {selectedPreset.concepts.length > 0 && (
                  <div className="px-4 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <IconArrowRight size={10} className="text-primary shrink-0" />
                      <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Concept Outputs</span>
                    </div>
                    <div className="space-y-1.5">
                      {selectedPreset.concepts.map(concept => {
                        const consumers = conceptConsumerMap.get(concept) ?? [];
                        return (
                          <div key={concept} className="flex items-start gap-2">
                            <div className="w-1.5 h-1.5 bg-primary/40 shrink-0 mt-1.5" />
                            <div className="flex-1 min-w-0">
                              <span className="text-[10px] font-mono text-foreground">{concept}</span>
                              {consumers.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-0.5">
                                  <span className="text-[8px] font-mono text-foreground-dim/40">→</span>
                                  {consumers.map(c => (
                                    <button
                                      key={c.code}
                                      type="button"
                                      onClick={() => selectDomain(c.code)}
                                      className="text-[8px] font-mono text-primary/60 border border-primary/15 px-1 py-px hover:border-primary/40 transition-colors"
                                    >
                                      {c.code}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── Requires ──────────────────────────────────────────── */}
                {selectedPreset.requires.length > 0 && (
                  <div className="px-4 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <IconLock size={10} className="text-warning/60 shrink-0" />
                      <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Requires</span>
                    </div>
                    <div className="space-y-1.5">
                      {selectedPreset.requires.map(req => {
                        const reqPreset = DOMAIN_PRESETS.find(p => p.code === req);
                        const isOk = installed.has(req);
                        return (
                          <div key={req} className="flex items-center gap-2">
                            <div className={cn("w-1.5 h-1.5 shrink-0", isOk ? "bg-success" : "bg-warning/50")} />
                            <button
                              type="button"
                              onClick={() => selectDomain(req)}
                              className="flex items-center gap-1.5 hover:text-foreground transition-colors group"
                            >
                              <span className="text-[9px] font-mono text-primary group-hover:underline">{req}</span>
                              {reqPreset && <span className="text-[9px] font-mono text-foreground-dim">{reqPreset.name}</span>}
                            </button>
                            {reqPreset && reqPreset.concepts.length > 0 && (
                              <span className="text-[8px] font-mono text-foreground-dim/40 ml-auto">
                                → {reqPreset.concepts.slice(0, 2).join(", ")}{reqPreset.concepts.length > 2 ? "…" : ""}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── Unlocks ───────────────────────────────────────────── */}
                {selectedPreset.unlocks.length > 0 && (
                  <div className="px-4 py-4">
                    <div className="flex items-center gap-2 mb-3">
                      <IconLightbulb size={10} className="text-foreground-dim shrink-0" />
                      <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Enables</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {selectedPreset.unlocks.map(u => (
                        <span key={u} className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim">
                          {u}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Deploy / status footer */}
              <div className="shrink-0 border-t border-border px-4 py-3 bg-surface-raised">
                {selectedPreset.isDeployed ? (
                  <div className="flex items-center gap-2 text-success">
                    <IconCheck size={12} />
                    <span className="text-label-sm font-mono">Active — {selectedPreset.code} is deployed</span>
                  </div>
                ) : selectedPreset.isLocked ? (
                  <div>
                    <div className="flex items-center gap-2 text-foreground-dim mb-1.5">
                      <IconLock size={11} />
                      <span className="text-label-sm font-mono">Locked — deploy required domains first</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {getMissingChain(selectedPreset, installed).map(code => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => selectDomain(code)}
                          className="text-[8px] font-mono text-warning border border-warning/30 px-1.5 py-0.5 hover:border-warning/60 transition-colors"
                        >
                          {code} →
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleInstall(selectedPreset)}
                    disabled={!!installing}
                    className={cn(
                      "flex items-center justify-center gap-2 w-full h-9 border text-label-sm font-mono transition-colors",
                      installing
                        ? "border-border text-foreground-dim cursor-not-allowed"
                        : "border-primary text-primary hover:bg-primary/5",
                    )}
                  >
                    {installing === selectedPreset.code ? (
                      <><IconLoader size={11} className="animate-spin" />Deploying {selectedPreset.code}…</>
                    ) : (
                      <>Deploy {selectedPreset.name} <IconArrowRight size={11} /></>
                    )}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-center px-8 border-l border-border bg-background">
              <IconLayers size={18} className="text-foreground-dim/30" />
              <p className="text-body-sm text-foreground-dim">Select a domain to configure its agents,</p>
              <p className="text-body-sm text-foreground-dim">keywords, and concept outputs.</p>
            </div>
          )}
        </div>

        {error && (
          <div className="shrink-0 border-t border-border px-5 py-2.5 flex items-center gap-2 bg-surface-raised">
            <IconAlertCircle size={11} className="text-error shrink-0" />
            <span className="text-label-sm text-error font-mono">{error}</span>
          </div>
        )}
      </div>
  );

  if (embedded) return content;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-background/80" onClick={onClose} />
      {content}
    </div>
  );
}
