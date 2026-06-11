"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import * as Icons from "@/components/icons";
import * as VIcons from "@/components/icons/vepartment";
import {
  IconBot, IconLoader, IconAlertCircle, IconZap, IconChevronDown, IconChevronRight,
  IconArrowUpRight, IconX, IconPlus, IconPlay,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useDashboard } from "@/app/dashboard/dashboard-context";
import { KnowledgeGraphProvider, useKnowledgeGraph, type KnowledgeGraphState } from "@/lib/knowledge-graph-store";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";
import type { ComponentType, CSSProperties } from "react";
import { CalendarPanel } from "@/components/domain/CalendarPanel";
import { AssetsPanel } from "@/components/domain/AssetsPanel";
import { ConfigurePanel } from "@/components/domain/ConfigurePanel";
import { DomainDashboard } from "@/components/domain/DomainDashboard";
import { BriefField } from "@/components/studio/BriefField";
// Shell components (new design)
import { DomainShellHeader } from "@/components/domain/shell/DomainShellHeader";
import { DomainTabBar, type DomainTab, type TaskMode, type HealthSub } from "@/components/domain/shell/DomainTabBar";
import { DomainChatSidePanel } from "@/components/domain/shell/DomainChatSidePanel";
import { ConceptStudio } from "@/components/studio/ConceptStudio";
import { TasksView } from "@/components/domain/shell/mock-views/TasksView";
import { HealthView, ActivityView } from "@/components/domain/shell/mock-views/HealthView";
import { DomainV2Workspace } from "@/components/domain/v2/DomainV2Workspace";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

// ── Types ─────────────────────────────────────────────────────────────────────

interface SelectedAgent {
  id: string;
  name: string;
  code: string;
  layer: string;
  description: string;
  status: string;
  has_level: number;
  llm_model: string;
  keywords: string[];
  routing_keywords: string[];
}

// ── Radar Chart SVG ──────────────────────────────────────────────────────────

function RadarChart({ dimensions, size = 280 }: { dimensions: { label: string; value: number; color: string }[]; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 40;
  const n = dimensions.length;
  const angleStep = (Math.PI * 2) / n;

  function point(i: number, pct: number) {
    const angle = angleStep * i - Math.PI / 2;
    return { x: cx + r * pct * Math.cos(angle), y: cy + r * pct * Math.sin(angle) };
  }

  // Grid rings
  const rings = [0.25, 0.5, 0.75, 1.0];

  // Data polygon
  const dataPoints = dimensions.map((d, i) => point(i, d.value / 100));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";

  // Target polygon (100%)
  const targetPoints = dimensions.map((_, i) => point(i, 1));
  const targetPath = targetPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";

  return (
    <svg width={size} height={size} className="mx-auto">
      {/* Grid rings */}
      {rings.map(pct => {
        const pts = dimensions.map((_, i) => point(i, pct));
        const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";
        return <path key={pct} d={path} fill="none" stroke="hsl(var(--border))" strokeWidth={0.5} opacity={0.5} />;
      })}

      {/* Axis lines */}
      {dimensions.map((_, i) => {
        const p = point(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="hsl(var(--border))" strokeWidth={0.5} opacity={0.3} />;
      })}

      {/* Target outline (dotted) */}
      <path d={targetPath} fill="none" stroke="hsl(var(--border))" strokeWidth={1} strokeDasharray="3,3" opacity={0.4} />

      {/* Data fill */}
      <path d={dataPath} fill="hsl(var(--primary))" opacity={0.08} />
      <path d={dataPath} fill="none" stroke="hsl(var(--primary))" strokeWidth={1.5} opacity={0.6} />

      {/* Data points */}
      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} fill={dimensions[i].color} stroke="hsl(var(--background))" strokeWidth={1.5} />
      ))}

      {/* Labels */}
      {dimensions.map((d, i) => {
        const labelP = point(i, 1.2);
        const textAnchor = labelP.x < cx - 10 ? "end" : labelP.x > cx + 10 ? "start" : "middle";
        return (
          <g key={i}>
            <text x={labelP.x} y={labelP.y - 6} textAnchor={textAnchor} className="text-[9px] font-mono fill-foreground-muted">{d.label}</text>
            <text x={labelP.x} y={labelP.y + 6} textAnchor={textAnchor} className="text-[10px] font-mono font-bold" fill={d.color}>{d.value}%</text>
          </g>
        );
      })}

      {/* Center score */}
      <text x={cx} y={cy - 4} textAnchor="middle" className="text-[18px] font-mono font-bold fill-foreground">
        {Math.round(dimensions.reduce((s, d) => s + d.value, 0) / dimensions.length)}%
      </text>
      <text x={cx} y={cy + 10} textAnchor="middle" className="text-[8px] font-mono fill-foreground-dim uppercase tracking-wider">readiness</text>
    </svg>
  );
}


// ── Domain workspace page ─────────────────────────────────────────────────────

export default function DomainWorkspacePage() {
  const params = useParams<{ deptSlug: string; domainSlug: string }>();
  return (
    <KnowledgeGraphProvider deptSlug={params.deptSlug} domainSlug={params.domainSlug}>
      <DomainWorkspaceInner />
    </KnowledgeGraphProvider>
  );
}

// ── Brief presets ───────────────────────────────────────────────────────────

const BRIEF_SECTORS = ["SaaS / Cloud","AI / Machine Learning","Fintech","Healthcare","E-commerce","Education / EdTech","Real Estate / PropTech","Media / Content","Cybersecurity","Supply Chain / Logistics","HR / People Tech","Legal Tech","Climate / Clean Tech","Dev Tools / Infrastructure","Marketing Tech","Consumer Apps"];
const BRIEF_STAGES = ["Pre-seed","Seed","Series A","Series B","Series C+","Growth","Public","Bootstrapped"];
const BRIEF_VALUES = ["Precision","Autonomy","Transparency","Innovation","Simplicity","Trust","Speed","Quality","Empathy","Accountability","Modularity","Security","Collaboration","Boldness","Resilience","Integrity","Curiosity","Efficiency","Inclusivity","Excellence"];
const BRIEF_TONES = ["Confident","Approachable","Technical","Warm","Authoritative","Playful","Minimal","Bold","Calm","Direct","Professional","Conversational","Inspiring","Witty","Formal"];

// ── Inline dropdown for brief ───────────────────────────────────────────────

function BriefDropdown({ label, options, value, onChange, placeholder }: {
  label: string; options: string[]; value: string; onChange: (v: string) => void; placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1">
      <p className="text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em]">{label}</p>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={cn(
            "w-full bg-background border border-border px-3 py-2 text-[13px] text-left flex items-center justify-between transition-colors",
            open && "border-primary/50",
            value ? "text-foreground" : "text-foreground-dim/40",
          )}
        >
          <span className="truncate">{value || placeholder}</span>
          <IconChevronDown size={12} className={cn("shrink-0 text-foreground-dim transition-transform", open && "rotate-180")} />
        </button>
        {open && (
          <div className="absolute z-20 top-full left-0 right-0 mt-px border border-border bg-surface max-h-48 overflow-y-auto">
            {options.map(opt => (
              <button key={opt} type="button"
                onClick={() => { onChange(opt); setOpen(false); }}
                className={cn(
                  "w-full text-left px-3 py-1.5 text-[12px] hover:bg-surface-raised transition-colors",
                  opt === value ? "text-primary bg-primary/5" : "text-foreground-muted",
                )}>
                {opt}
              </button>
            ))}
            {/* Custom input */}
            <div className="border-t border-border px-3 py-1.5">
              <input
                placeholder="Type custom..."
                className="w-full bg-transparent text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none"
                onKeyDown={e => {
                  if (e.key === "Enter" && (e.target as HTMLInputElement).value.trim()) {
                    onChange((e.target as HTMLInputElement).value.trim());
                    setOpen(false);
                  }
                }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Inline chip picker for brief ────────────────────────────────────────────

function BriefChipPicker({ label, hint, presets, value, onChange, max, initialShow = 8 }: {
  label: string; hint: string; presets: string[]; value: string; onChange: (v: string) => void; max?: number; initialShow?: number;
}) {
  const selected = value ? value.split(",").map(s => s.trim()).filter(Boolean) : [];
  const atMax = max ? selected.length >= max : false;
  const [expanded, setExpanded] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [custom, setCustom] = useState("");

  // Custom chips that aren't in presets
  const customChips = selected.filter(s => !presets.includes(s));

  // Visible presets: show all selected first, then fill with unselected up to limit
  const selectedPresets = presets.filter(p => selected.includes(p));
  const unselectedPresets = presets.filter(p => !selected.includes(p));
  const visiblePresets = expanded
    ? presets
    : [...selectedPresets, ...unselectedPresets].slice(0, Math.max(initialShow, selectedPresets.length));
  const hasMore = !expanded && presets.length > visiblePresets.length;

  function toggle(chip: string) {
    if (selected.includes(chip)) {
      onChange(selected.filter(s => s !== chip).join(", "));
    } else if (!atMax) {
      onChange([...selected, chip].join(", "));
    }
  }

  function addCustom() {
    const val = custom.trim();
    if (!val || atMax) return;
    if (!selected.includes(val)) {
      onChange([...selected, val].join(", "));
    }
    setCustom("");
    setShowAdd(false);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em]">{label}</p>
          <p className="text-[9px] font-mono text-foreground-dim/60">{hint}</p>
        </div>
        <span className="text-[9px] font-mono text-foreground-dim">{selected.length}{max ? `/${max}` : ""}</span>
      </div>

      {/* Chips */}
      <div className="flex flex-wrap gap-1.5">
        {visiblePresets.map(chip => {
          const active = selected.includes(chip);
          return (
            <button key={chip} type="button" onClick={() => toggle(chip)}
              disabled={!active && atMax}
              className={cn(
                "text-[10px] font-mono px-2.5 py-1 border transition-colors",
                active
                  ? "border-primary/50 text-primary bg-primary/5"
                  : atMax
                    ? "border-border text-foreground-dim/30 cursor-not-allowed"
                    : "border-border text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted",
              )}>
              {chip}
            </button>
          );
        })}

        {/* Custom chips */}
        {customChips.map(chip => (
          <button key={chip} type="button" onClick={() => toggle(chip)}
            className="text-[10px] font-mono px-2.5 py-1 border border-primary/50 text-primary bg-primary/5 transition-colors">
            {chip} <IconX size={8} className="inline ml-0.5 opacity-60" />
          </button>
        ))}
      </div>

      {/* Show more / less + Add custom buttons */}
      <div className="flex items-center gap-2">
        {hasMore && (
          <button type="button" onClick={() => setExpanded(true)}
            className="text-[10px] font-mono text-primary border border-primary/30 px-2.5 py-1 hover:bg-primary/5 transition-colors flex items-center gap-1">
            <IconChevronDown size={9} /> Show {presets.length - visiblePresets.length} more
          </button>
        )}
        {expanded && presets.length > initialShow && (
          <button type="button" onClick={() => setExpanded(false)}
            className="text-[10px] font-mono text-foreground-dim border border-border px-2.5 py-1 hover:text-foreground-muted transition-colors">
            Show less
          </button>
        )}

        {!showAdd && !atMax && (
          <button type="button" onClick={() => setShowAdd(true)}
            className="text-[10px] font-mono text-foreground-dim border border-border px-2.5 py-1 hover:border-primary hover:text-primary transition-colors flex items-center gap-1">
            <IconPlus size={9} /> Add custom
          </button>
        )}
      </div>

      {/* Custom input */}
      {showAdd && !atMax && (
        <div className="flex gap-1.5">
          <input
            value={custom}
            onChange={e => setCustom(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") addCustom(); if (e.key === "Escape") { setShowAdd(false); setCustom(""); } }}
            placeholder="Type and press Enter..."
            autoFocus
            className="flex-1 bg-background border border-border px-2.5 py-1 text-[11px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors"
          />
          <button type="button" onClick={addCustom} disabled={!custom.trim()}
            className={cn(
              "px-2.5 py-1 border text-[10px] font-mono transition-colors",
              custom.trim() ? "border-primary text-primary hover:bg-primary/5" : "border-border text-foreground-dim cursor-not-allowed",
            )}>
            Add
          </button>
          <button type="button" onClick={() => { setShowAdd(false); setCustom(""); }}
            className="px-2 py-1 border border-border text-foreground-dim text-[10px] font-mono hover:text-foreground-muted transition-colors">
            <IconX size={9} />
          </button>
        </div>
      )}
    </div>
  );
}

// ── Domain Brief Onboarding ─────────────────────────────────────────────────
// Shown when a domain has no brief yet — the seed data gate.

function DomainBriefOnboarding({
  domain, domainSlug, deptSlug, deptName, domainColor, DomainIcon, kg,
}: {
  domain: { id: string; name: string; slug: string; status: string };
  domainSlug: string;
  deptSlug: string;
  deptName: string;
  domainColor: string;
  DomainIcon: AnyIcon;
  kg: KnowledgeGraphState;
}) {
  const [brief, setBrief] = useState({
    brand_name: "", sector: "", stage: "", description: "",
    target_audience: "", audience_pain_points: "", differentiator: "",
    values: "", tone_guidelines: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  // API key state
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [apiKeyStatus, setApiKeyStatus] = useState<"unknown" | "checking" | "set" | "missing" | "trial">("unknown");
  const [savingKey, setSavingKey] = useState(false);
  const [keyMsg, setKeyMsg] = useState<string | null>(null);
  const [activatingTrial, setActivatingTrial] = useState(false);
  const [showOwnKey, setShowOwnKey] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState("anthropic");
  const [connectedProvider, setConnectedProvider] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Check API key on mount
  useEffect(() => {
    setApiKeyStatus("checking");
    fetch("/api/settings/api-keys")
      .then(r => r.json())
      .then(d => {
        const keys = d.keys ?? {};
        // Check any provider key
        const connected = ["anthropic", "openai", "google"].find(p => keys[p]?.set);
        if (connected) {
          setApiKeyStatus("set");
          setConnectedProvider(connected);
        } else if (d.trial_active) {
          setApiKeyStatus("trial");
        } else {
          setApiKeyStatus("missing");
        }
      })
      .catch(() => setApiKeyStatus("missing"));
  }, []);

  async function handleActivateTrial() {
    setActivatingTrial(true);
    setKeyMsg(null);
    try {
      const r = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "anthropic", activate_trial: true }),
      });
      if (r.ok) {
        setApiKeyStatus("trial");
        setKeyMsg("Trial activated");
      } else {
        const d = await r.json().catch(() => ({}));
        setKeyMsg(d.error || "Could not activate trial");
      }
    } catch {
      setKeyMsg("Network error");
    } finally {
      setActivatingTrial(false);
    }
  }

  async function handleSaveApiKey() {
    if (!apiKeyInput.trim() || savingKey) return;
    setSavingKey(true);
    setKeyMsg(null);
    // Auto-detect provider from key prefix
    const key = apiKeyInput.trim();
    let provider = selectedProvider;
    if (key.startsWith("sk-ant")) provider = "anthropic";
    else if (key.startsWith("sk-proj") || key.startsWith("sk-")) provider = "openai";
    else if (key.startsWith("AIza")) provider = "google";
    try {
      const r = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key }),
      });
      if (r.ok) {
        setApiKeyStatus("set");
        setConnectedProvider(provider);
        setKeyMsg("API key saved");
        setApiKeyInput("");
      } else {
        setKeyMsg("Failed to save");
      }
    } catch {
      setKeyMsg("Error saving key");
    } finally {
      setSavingKey(false);
    }
  }

  function upd(key: string, val: string) {
    setBrief(prev => ({ ...prev, [key]: val }));
  }

  // Auto-fill all brief fields from extracted text
  async function extractAndFill(rawText: string) {
    setImporting(true);
    setError(null);
    try {
      const r = await fetch("/api/studio/extract-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: rawText }),
      });
      if (!r.ok) { setError("Could not extract information. Try filling in manually."); return; }
      const { extracted } = await r.json();
      if (extracted && typeof extracted === "object") {
        setBrief(prev => ({
          brand_name: extracted.brand_name || prev.brand_name,
          sector: extracted.sector || prev.sector,
          stage: extracted.stage || prev.stage,
          description: extracted.description || prev.description,
          target_audience: extracted.target_audience || prev.target_audience,
          audience_pain_points: extracted.audience_pain_points || prev.audience_pain_points,
          differentiator: extracted.differentiator || prev.differentiator,
          values: extracted.values || prev.values,
          tone_guidelines: extracted.tone_guidelines || prev.tone_guidelines,
        }));
      }
    } catch {
      setError("Extraction failed. Try filling in manually.");
    } finally {
      setImporting(false);
    }
  }

  // Handle file upload → extract text → fill brief
  async function handleFileUpload(file: File) {
    setImporting(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const r = await fetch("/api/studio/upload", { method: "POST", body: formData });
      if (!r.ok) { setError("Could not read file."); setImporting(false); return; }
      const d = await r.json();
      if (d.text) {
        await extractAndFill(d.text);
      } else {
        setError(d.message || "Could not extract text from file.");
        setImporting(false);
      }
    } catch {
      setError("Upload failed.");
      setImporting(false);
    }
  }

  // URL validation
  const urlTrimmed = importUrl.trim();
  const urlValid = /^https?:\/\/.+\..+/.test(urlTrimmed);
  const urlError = urlTrimmed.length > 0 && !urlValid;

  // Handle URL → fetch + extract brief in one call
  async function handleUrlImport() {
    if (!urlValid) return;
    setImporting(true);
    setError(null);
    try {
      const r = await fetch("/api/studio/extract-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: importUrl.trim() }),
      });
      const d = await r.json();
      if (!r.ok) {
        setError(d.error || "Could not read URL. Try uploading a document instead.");
        return;
      }
      if (d.extracted && typeof d.extracted === "object") {
        setBrief(prev => ({
          brand_name: d.extracted.brand_name || prev.brand_name,
          sector: d.extracted.sector || prev.sector,
          stage: d.extracted.stage || prev.stage,
          description: d.extracted.description || prev.description,
          target_audience: d.extracted.target_audience || prev.target_audience,
          audience_pain_points: d.extracted.audience_pain_points || prev.audience_pain_points,
          differentiator: d.extracted.differentiator || prev.differentiator,
          values: d.extracted.values || prev.values,
          tone_guidelines: d.extracted.tone_guidelines || prev.tone_guidelines,
        }));
        setShowUrlInput(false);
        setImportUrl("");
      }
    } catch {
      setError("URL import failed. Try uploading a document instead.");
    } finally {
      setImporting(false);
    }
  }

  const errors: string[] = [];
  if (brief.brand_name.trim().length < 2) errors.push("Brand name is required");
  if (brief.description.trim().length < 20) errors.push("Describe what you do (at least a sentence)");
  if (brief.target_audience.trim().length < 10) errors.push("Describe your target audience");
  const ok = errors.length === 0;

  async function handleSave() {
    if (!ok || saving) return;
    setSaving(true);
    setError(null);
    try {
      const success = await kg.updateBrief({
        brand_name: brief.brand_name.trim(),
        sector: brief.sector.trim(),
        stage: brief.stage.trim(),
        description: brief.description.trim(),
        target_audience: brief.target_audience.trim(),
        audience_pain_points: brief.audience_pain_points.trim(),
        differentiator: brief.differentiator.trim(),
        values: brief.values.trim(),
        tone_guidelines: brief.tone_guidelines.trim(),
        status: "active",
      });
      if (!success) {
        setError("Failed to save brief. Try again.");
      } else {
        // Send Ori a welcome message in the background — introduces the system to the user
        fetch("/api/ori/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `The user just activated their first domain: "${domain.name}" for brand "${brief.brand_name.trim()}". They are new to the platform. Send them a brief, warm welcome message. Introduce yourself as Ori, explain what you can help with (workspace operations, agent management, cross-department intelligence), and suggest 2-3 specific first actions they should take now that their domain is active (like exploring Studio, chatting with agents, or checking the dashboard). Keep it under 150 words, structured with bullet points.`,
          }),
        }).catch(() => {}); // fire and forget
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: deptName, href: `/dashboard/${deptSlug}` },
          { label: domain.name },
        ]} />

        <div className="flex-1 overflow-y-auto">
          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">

            {/* Header */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 flex items-center justify-center border shrink-0"
                  style={{ borderColor: `${domainColor}50`, color: domainColor, backgroundColor: `${domainColor}08` }}
                >
                  <DomainIcon size={18} strokeWidth={1.5} />
                </div>
                <div>
                  <h1 className="text-[20px] font-medium text-foreground">{domain.name}</h1>
                  <p className="text-[10px] font-mono text-foreground-dim uppercase tracking-[0.1em]">Domain Setup</p>
                </div>
              </div>

              <div className="border-l-2 pl-4 space-y-1" style={{ borderColor: domainColor }}>
                <p className="text-body-md text-foreground-muted leading-relaxed">
                  Before we activate this domain, tell us about your brand. This is the seed data that feeds every AI agent and generation.
                </p>
                <p className="text-body-sm text-foreground-dim">
                  Fill in manually, or import from a document / website to auto-fill everything.
                </p>
              </div>
            </div>

            {/* ── Error (sticky at top) ──────────────────────────── */}
            {error && (
              <div className="border border-error/30 bg-error/5 px-4 py-3 flex items-start gap-2 sticky top-0 z-10">
                <IconAlertCircle size={14} className="text-error shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] text-error font-medium">{error}</p>
                </div>
                <button onClick={() => setError(null)} className="text-error/50 hover:text-error transition-colors shrink-0">
                  <IconX size={12} />
                </button>
              </div>
            )}

            {/* ── Step 1: AI Connection ────────────────────────────── */}
            {apiKeyStatus === "checking" ? (
              <div className="border border-border bg-surface px-4 py-3 flex items-center gap-2 text-foreground-dim">
                <IconLoader size={10} className="animate-spin" />
                <span className="text-[10px] font-mono">Checking AI connection...</span>
              </div>
            ) : apiKeyStatus === "missing" && !showOwnKey ? (
              /* ── Two options: Trial or Own Key ──────────────────── */
              <div className="border-2 border-primary/30 bg-primary/[0.03] p-4 space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 flex items-center justify-center border border-primary/50 text-primary shrink-0">
                    <span className="text-[11px] font-mono font-bold">1</span>
                  </div>
                  <div>
                    <p className="text-[12px] text-foreground font-medium">Connect your AI</p>
                    <p className="text-[11px] text-foreground-dim">Choose how to power your agents</p>
                  </div>
                </div>

                {keyMsg && <p className={cn("text-[10px] font-mono", keyMsg.includes("activated") || keyMsg.includes("saved") ? "text-success" : "text-error")}>{keyMsg}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option A: Free Trial */}
                  <button
                    onClick={handleActivateTrial}
                    disabled={activatingTrial}
                    className="border border-primary/40 bg-primary/5 p-4 text-left space-y-2 hover:bg-primary/10 transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-primary font-bold tracking-wider">FREE TRIAL</span>
                      <span className="text-[8px] font-mono text-primary/60 border border-primary/30 px-1.5 py-px">RECOMMENDED</span>
                    </div>
                    <p className="text-[13px] text-foreground font-medium">Start instantly</p>
                    <p className="text-[11px] text-foreground-dim leading-relaxed">
                      Use our API — no key needed. Limited to 50 messages to try the full platform.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      {activatingTrial ? (
                        <><IconLoader size={11} className="animate-spin text-primary" /><span className="text-[11px] font-mono text-primary">Activating...</span></>
                      ) : (
                        <span className="text-[11px] font-mono text-primary group-hover:underline">Activate free trial →</span>
                      )}
                    </div>
                  </button>

                  {/* Option B: Own Key */}
                  <button
                    onClick={() => setShowOwnKey(true)}
                    className="border border-border p-4 text-left space-y-2 hover:border-foreground-muted transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-foreground-dim font-bold tracking-wider">OWN KEY</span>
                      <span className="text-[8px] font-mono text-foreground-dim/50 border border-border px-1.5 py-px">UNLIMITED</span>
                    </div>
                    <p className="text-[13px] text-foreground font-medium">Use your API key</p>
                    <p className="text-[11px] text-foreground-dim leading-relaxed">
                      Bring your own key from Anthropic, OpenAI, or Google. Unlimited usage.
                    </p>
                    <span className="text-[11px] font-mono text-foreground-dim group-hover:text-foreground transition-colors">Enter API key →</span>
                  </button>
                </div>
              </div>
            ) : apiKeyStatus === "missing" && showOwnKey ? (
              /* ── Own Key input form with provider selector ─────── */
              <div className="border-2 border-warning/40 bg-warning/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 flex items-center justify-center border border-warning/50 text-warning shrink-0">
                      <span className="text-[11px] font-mono font-bold">1</span>
                    </div>
                    <div>
                      <p className="text-[12px] text-foreground font-medium">Enter your API key</p>
                      <p className="text-[11px] text-foreground-dim">Unlimited usage — you pay the provider directly</p>
                    </div>
                  </div>
                  <button onClick={() => setShowOwnKey(false)} className="text-[9px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors">← Back</button>
                </div>

                {/* Provider selector */}
                <div className="flex gap-1.5">
                  {([
                    { id: "anthropic", label: "Anthropic", hint: "Claude models" },
                    { id: "openai", label: "OpenAI", hint: "GPT models" },
                    { id: "google", label: "Google AI", hint: "Gemini models" },
                  ] as const).map(p => (
                    <button key={p.id} onClick={() => setSelectedProvider(p.id)}
                      className={cn("flex-1 py-2 px-2 border text-center transition-colors",
                        selectedProvider === p.id ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground-muted")}>
                      <span className="text-[11px] font-medium block">{p.label}</span>
                      <span className="text-[8px] font-mono text-foreground-dim">{p.hint}</span>
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-foreground-muted">
                  {selectedProvider === "anthropic" ? <>Get your key at <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" className="text-primary underline">console.anthropic.com</a></>
                   : selectedProvider === "openai" ? <>Get your key at <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary underline">platform.openai.com</a></>
                   : <>Get your key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-primary underline">aistudio.google.com</a></>}
                </p>

                <div className="flex gap-2">
                  <input type="password" value={apiKeyInput === " " ? "" : apiKeyInput} onChange={e => setApiKeyInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && apiKeyInput.trim() && apiKeyInput !== " ") handleSaveApiKey(); }}
                    placeholder={selectedProvider === "anthropic" ? "sk-ant-..." : selectedProvider === "openai" ? "sk-proj-..." : "AIza..."}
                    autoFocus
                    className="flex-1 bg-background border border-border px-3 py-2.5 text-[13px] font-mono text-foreground placeholder:text-foreground-dim/30 focus:outline-none focus:border-primary/50 transition-colors min-w-0" />
                  <button onClick={handleSaveApiKey} disabled={savingKey || !apiKeyInput.trim() || apiKeyInput === " "}
                    className={cn("px-5 py-2.5 border text-[12px] font-mono font-medium transition-colors shrink-0",
                      savingKey || !apiKeyInput.trim() || apiKeyInput === " " ? "border-border text-foreground-dim" : "border-primary bg-primary/5 text-primary hover:bg-primary/10")}>
                    {savingKey ? <IconLoader size={12} className="animate-spin" /> : "Connect"}
                  </button>
                </div>
                {keyMsg && <p className={cn("text-[10px] font-mono", keyMsg === "API key saved" ? "text-success" : "text-error")}>{keyMsg}</p>}
                <p className="text-[9px] text-foreground-dim/50">Encrypted at rest. Only used for your workspace. Auto-detected from key prefix.</p>
              </div>
            ) : apiKeyStatus === "trial" ? (
              /* ── Trial active ──────────────────────────────────── */
              <div className="border border-primary/20 bg-primary/5 px-4 py-3 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-primary" />
                  <span className="text-[11px] text-foreground-muted">Free trial active — 50 messages included</span>
                </div>
                <button onClick={() => { setShowOwnKey(true); setApiKeyStatus("missing"); }} className="text-[9px] font-mono text-primary hover:text-primary/80 transition-colors">Upgrade to own key</button>
              </div>
            ) : (
              /* ── Connected (own key) ───────────────────────────── */
              <div className="border border-success/20 bg-success/5 px-4 py-3 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 bg-success" />
                  <span className="text-[11px] text-foreground-muted">
                    AI connected — {connectedProvider === "openai" ? "OpenAI" : connectedProvider === "google" ? "Google AI" : "Anthropic"} key active
                  </span>
                </div>
                <button onClick={() => setApiKeyInput(" ")} className="text-[9px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors">Change</button>
              </div>
            )}
            {/* Change key inline (when clicking Change on connected state) */}
            {(apiKeyStatus === "set" || apiKeyStatus === "trial") && apiKeyInput && (
              <div className="border border-border bg-surface p-3 space-y-2">
                <div className="flex gap-2">
                  <input type="password" value={apiKeyInput === " " ? "" : apiKeyInput} onChange={e => setApiKeyInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && apiKeyInput.trim() && apiKeyInput !== " ") handleSaveApiKey(); }}
                    placeholder="sk-ant-..." autoFocus
                    className="flex-1 bg-background border border-border px-3 py-2 text-[12px] font-mono text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors min-w-0" />
                  <button onClick={handleSaveApiKey} disabled={savingKey || !apiKeyInput.trim() || apiKeyInput === " "}
                    className={cn("px-4 py-2 border text-[11px] font-mono transition-colors shrink-0",
                      savingKey || !apiKeyInput.trim() || apiKeyInput === " " ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}>
                    {savingKey ? <IconLoader size={10} className="animate-spin" /> : "Save"}
                  </button>
                  <button onClick={() => setApiKeyInput("")} className="px-3 py-2 border border-border text-foreground-dim text-[11px] font-mono hover:text-foreground-muted transition-colors shrink-0">Cancel</button>
                </div>
                {keyMsg && <p className={cn("text-[10px] font-mono", keyMsg === "API key saved" ? "text-success" : "text-error")}>{keyMsg}</p>}
              </div>
            )}

            {/* ── Quick Import ───────────────────────────────────── */}
            <div className="border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em]">Quick Import</p>
                  <p className="text-[11px] text-foreground-dim">Upload a pitch deck, brand doc, mood board, or paste your website — AI reads visuals and text to fill all fields</p>
                </div>
                {importing && (
                  <div className="flex items-center gap-2 text-primary">
                    <IconLoader size={12} className="animate-spin" />
                    <span className="text-[10px] font-mono">Extracting...</span>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {/* Upload doc */}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
                  className="hidden"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f);
                    e.target.value = "";
                  }}
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={importing}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 border text-[11px] font-mono transition-colors",
                    importing
                      ? "border-border text-foreground-dim cursor-not-allowed"
                      : "border-border text-foreground-muted hover:border-primary hover:text-primary",
                  )}
                >
                  <Icons.IconUpload size={12} />
                  Upload File
                </button>

                {/* URL import */}
                <button
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  disabled={importing}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 border text-[11px] font-mono transition-colors",
                    showUrlInput
                      ? "border-primary text-primary"
                      : importing
                        ? "border-border text-foreground-dim cursor-not-allowed"
                        : "border-border text-foreground-muted hover:border-primary hover:text-primary",
                  )}
                >
                  <Icons.IconLink size={12} />
                  From Website
                </button>
              </div>

              {/* URL input */}
              {showUrlInput && (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={importUrl}
                      onChange={e => setImportUrl(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter" && urlValid) handleUrlImport(); }}
                      placeholder="https://yourcompany.com"
                      disabled={importing}
                      className={cn(
                        "flex-1 bg-background border px-3 py-2 text-[13px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none transition-colors",
                        urlError ? "border-error focus:border-error" : "border-border focus:border-primary/50",
                      )}
                    />
                    <button
                      onClick={handleUrlImport}
                      disabled={importing || !urlValid}
                      className={cn(
                        "px-4 py-2 border text-[11px] font-mono transition-colors shrink-0",
                        importing || !urlValid
                          ? "border-border text-foreground-dim cursor-not-allowed"
                          : "border-primary text-primary hover:bg-primary/5",
                      )}
                    >
                      {importing ? <IconLoader size={12} className="animate-spin" /> : "Extract"}
                    </button>
                  </div>
                  {urlError && (
                    <p className="text-[10px] text-error font-mono flex items-center gap-1.5">
                      <IconAlertCircle size={9} /> Enter a valid URL starting with https:// or http://
                    </p>
                  )}
                </div>
              )}

              {/* Accepted formats */}
              <p className="text-[9px] font-mono text-foreground-dim/50 tracking-[0.04em]">
                Accepted: PDF, DOC, DOCX, TXT, PNG, JPG, WEBP (mood boards, brand boards, pitch decks, style guides)
              </p>
            </div>

            {/* ── Step 2 label + divider ─────────────────────────── */}
            <div className="flex items-center gap-3 pt-2">
              <div className="w-6 h-6 flex items-center justify-center border border-border text-foreground-dim shrink-0">
                <span className="text-[11px] font-mono font-bold">2</span>
              </div>
              <div className="flex-1">
                <p className="text-[12px] text-foreground font-medium">Tell us about your brand</p>
                <p className="text-[11px] text-foreground-dim">Import above or fill in manually below</p>
              </div>
            </div>

            {/* Brief fields */}
            <div className="space-y-5">
              <div className="space-y-1">
                <p className="text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em]">Brand name</p>
                <input
                  value={brief.brand_name}
                  onChange={e => upd("brand_name", e.target.value)}
                  placeholder="e.g. Vepartment"
                  className="w-full bg-background border border-border px-3 py-2 text-[13px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <BriefDropdown label="Sector" options={BRIEF_SECTORS} value={brief.sector} onChange={v => upd("sector", v)} placeholder="Pick or type..." />
                <BriefDropdown label="Stage" options={BRIEF_STAGES} value={brief.stage} onChange={v => upd("stage", v)} placeholder="Company lifecycle..." />
              </div>

              <BriefField
                fieldKey="description"
                label="What you do"
                hint="Write rough — use Help for guidance, Improve to polish"
                placeholder="We build... / We help..."
                value={brief.description}
                onChange={v => upd("description", v)}
                rows={3}
                domainSlug={domainSlug}
              />

              <BriefField
                fieldKey="target_audience"
                label="Target audience"
                hint="Who specifically? Upload a doc or provide a URL"
                placeholder="e.g. CTOs at mid-size SaaS companies who need..."
                value={brief.target_audience}
                onChange={v => upd("target_audience", v)}
                rows={2}
                domainSlug={domainSlug}
              />

              <BriefField
                fieldKey="audience_pain_points"
                label="Pain points"
                hint="What problems do they face?"
                placeholder="e.g. Managing 10+ tools, no unified ops view"
                value={brief.audience_pain_points}
                onChange={v => upd("audience_pain_points", v)}
                rows={2}
                domainSlug={domainSlug}
              />

              <BriefField
                fieldKey="differentiator"
                label="Key differentiator"
                hint="One thing that makes you different"
                placeholder="e.g. Only platform treating departments as AI modules"
                value={brief.differentiator}
                onChange={v => upd("differentiator", v)}
                rows={2}
                domainSlug={domainSlug}
              />

              <BriefChipPicker label="Core values" hint="Pick 3–6 or add your own" presets={BRIEF_VALUES} value={brief.values} onChange={v => upd("values", v)} max={6} />
              <BriefChipPicker label="Brand tone" hint="How should it sound? Pick 3–5" presets={BRIEF_TONES} value={brief.tone_guidelines} onChange={v => upd("tone_guidelines", v)} max={5} />
            </div>

            {/* Validation */}
            {errors.length > 0 && (
              <div className="border border-warning/30 bg-warning/5 px-4 py-2.5 space-y-1">
                <p className="text-[10px] font-mono text-warning uppercase tracking-wider">Complete these to continue</p>
                {errors.map((e, i) => (
                  <p key={i} className="text-[11px] text-foreground-muted flex items-center gap-2">
                    <IconAlertCircle size={9} className="text-warning shrink-0" /> {e}
                  </p>
                ))}
              </div>
            )}


            {/* Save & enter */}
            <button
              onClick={handleSave}
              disabled={saving || !ok}
              className={cn(
                "w-full flex items-center justify-center gap-2 py-3.5 text-[13px] font-medium transition-all",
                ok && !saving
                  ? "bg-primary text-primary-foreground hover:opacity-90"
                  : "border border-border text-foreground-dim cursor-not-allowed opacity-50",
              )}
            >
              {saving ? (
                <><IconLoader size={14} className="animate-spin" /> Activating domain...</>
              ) : (
                <><IconPlay size={14} /> Activate {domain.name}</>
              )}
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}

function DomainWorkspaceInner() {
  const params = useParams<{ deptSlug: string; domainSlug: string }>();
  const { departments, domains, agents } = useDashboard();
  const knowledgeGraph = useKnowledgeGraph();

  // HAS level routing: level >= 3 uses the V2 co-creation workspace
  const hasLevel = parseInt(knowledgeGraph.brief?.has_level ?? "0") || 0;
  const useV2 = hasLevel >= 3 && !!knowledgeGraph.brief?.brand_name;

  const [tab, setTab] = useState<DomainTab>("studio");
  const [taskMode, setTaskMode] = useState<TaskMode>("doc");
  const [healthSub, setHealthSub] = useState<HealthSub>("pipeline");
  const [activeTask, setActiveTask] = useState<string | null>(null);
  const [showOriBanner, setShowOriBanner] = useState(false);

  // Resolve domain + preset
  const dept = departments.find(d => d.slug === params.deptSlug);
  const domain = domains.find(d =>
    d.slug === params.domainSlug && (dept ? d.department_id === dept.id : true)
  );

  const preset = useMemo(() => {
    if (!domain) return null;
    return DOMAIN_PRESETS.find(p =>
      p.code.toLowerCase() === domain.slug ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === domain.slug ||
      domain.name.toLowerCase().includes(p.name.toLowerCase())
    ) ?? null;
  }, [domain]);

  const domainAgents = domain ? agents.filter(a => a.domain_id === domain.id) : [];
  const domainColor = dept?.color ?? preset?.color ?? "#00C8FF";

  const AllIcons = { ...Icons, ...VIcons } as Record<string, AnyIcon>;
  const DomainIcon = preset?.icon ? (AllIcons[preset.icon] ?? IconBot) : IconBot;

  // Show Ori welcome banner once per domain
  useEffect(() => {
    if (!domain) return;
    const key = `ori-welcome-${domain.id}`;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, "1");
      setShowOriBanner(true);
      setTimeout(() => setShowOriBanner(false), 15000);
    }
  }, [domain]);

  // ── Brief gate hooks (must be before any early returns) ─────────────────────
  const router = useRouter();
  const searchParams = useSearchParams();
  const fromSetup = searchParams.get("setup") === "done";
  const briefEmpty = !knowledgeGraph.brief?.brand_name;
  const redirectedRef = useRef(false);
  useEffect(() => {
    // Skip redirect if we just came from setup (brief may still be loading into KG)
    if (fromSetup || useV2) return;
    if (briefEmpty && !knowledgeGraph.loading && !redirectedRef.current) {
      redirectedRef.current = true;
      router.replace(`/dashboard/${params.deptSlug}/${params.domainSlug}/setup`);
    }
  }, [briefEmpty, knowledgeGraph.loading, params.deptSlug, params.domainSlug, router, fromSetup, useV2]);

  // ── HAS 3+ routing: use V2 co-creation workspace ─────────────────────────────
  if (useV2) {
    return <DomainV2Workspace deptSlug={params.deptSlug} domainSlug={params.domainSlug} />;
  }

  // Still loading brief — show clean loading instead of V1 shell flash
  if (knowledgeGraph.loading) {
    return (
      <div className="flex h-screen bg-background items-center justify-center">
        <IconLoader size={16} className="animate-spin text-foreground-dim" />
      </div>
    );
  }

  // ── Not found ────────────────────────────────────────────────────────────────
  if (!domain) {
    return (
      <div className="flex h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <DashboardHeader breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: dept?.name ?? params.deptSlug, href: `/dashboard/${params.deptSlug}` },
            { label: params.domainSlug },
          ]} />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              <IconAlertCircle size={24} className="text-foreground-dim mx-auto" />
              <p className="text-body-md text-foreground-muted">Domain not deployed</p>
              <p className="text-body-sm text-foreground-dim font-mono">{params.domainSlug}</p>
              <Link href={`/dashboard/${params.deptSlug}`} className="inline-flex items-center gap-1.5 px-4 py-2 border border-primary text-primary text-body-sm hover:bg-primary/5 transition-colors mt-2">
                <IconZap size={12} /> Deploy from department
              </Link>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!fromSetup && briefEmpty && !knowledgeGraph.loading) {
    return (
      <div className="flex h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex items-center justify-center">
          <IconLoader size={16} className="animate-spin text-foreground-dim" />
        </div>
      </div>
    );
  }

  // ── Shell layout ────────────────────────────────────────────────────────────
  return (
    <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
      <DashboardSidebar defaultCollapsed />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <DomainShellHeader
          domainName={domain.name}
          domainSlug={domain.slug}
          domainColor={domainColor}
          domainStatus={domain.status}
          presetCode={preset?.code}
          DomainIcon={DomainIcon}
          deptSlug={params.deptSlug}
          deptName={dept?.name}
          activeTab={tab}
        />

        <DomainTabBar
          activeTab={tab}
          onTabChange={setTab}
          taskMode={taskMode}
          onTaskModeChange={setTaskMode}
          healthSub={healthSub}
          onHealthSubChange={setHealthSub}
        />

        {/* Ori welcome banner */}
        {showOriBanner && (
          <div className="shrink-0 border-b border-border bg-surface px-6 py-2.5 flex items-center gap-3">
            <div className="w-6 h-6 flex items-center justify-center border border-primary/30 bg-primary/5 shrink-0">
              <IconBot size={11} className="text-primary" />
            </div>
            <p className="text-[11px] text-foreground-muted flex-1 min-w-0">
              <span className="text-primary font-medium">Ori</span> has a welcome message — your COO agent is ready to help.
            </p>
            <Link href="/dashboard/agent" className="text-[9px] font-mono text-primary border border-primary/30 px-2.5 py-0.5 hover:bg-primary/5 transition-colors shrink-0">
              Open Ori
            </Link>
            <button onClick={() => setShowOriBanner(false)} className="text-foreground-dim/40 hover:text-foreground-dim transition-colors shrink-0">
              <IconX size={10} />
            </button>
          </div>
        )}

        {/* Content + right-side chat */}
        <div className="flex-1 flex min-h-0">
          {/* Tab content */}
          <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden flex-col">
            {tab === "studio" && (
              <ConceptStudio domainSlug={domain.slug} domainCode={preset?.code} deptSlug={params.deptSlug} />
            )}
            {tab === "tasks" && (
              <div className="flex-1 flex min-h-0">
                <TasksView taskMode={taskMode} activeTask={activeTask} onSelectTask={setActiveTask} />
              </div>
            )}
            {tab === "assets" && (
              <AssetsPanel knowledgeGraph={knowledgeGraph} domainSlug={domain.slug} deptSlug={params.deptSlug} />
            )}
            {tab === "calendar" && (
              <CalendarPanel domainId={domain.id} />
            )}
            {tab === "dashboard" && (
              <DomainDashboard
                domain={domain} domainColor={domainColor} agents={domainAgents}
                presetCode={preset?.code} presetConcepts={preset?.concepts}
                kg={knowledgeGraph} onSwitchTab={(t) => setTab(t as DomainTab)}
              />
            )}
            {tab === "health" && (
              <div className="flex-1 flex min-h-0">
                <HealthView sub={healthSub} />
              </div>
            )}
            {tab === "activity" && (
              <ActivityView />
            )}
            {tab === "configure" && (
              <ConfigurePanel
                domain={domain} domainColor={domainColor} agents={domainAgents}
                presetCode={preset?.code} presetConcepts={preset?.concepts}
                presetDescription={preset?.description} presetLevel={preset?.level}
                presetRequires={preset?.requires} presetUnlocks={preset?.unlocks}
                presetKeywords={preset?.keywords} deptSlug={params.deptSlug}
                deptName={dept?.name} deptCode={preset?.departmentCode}
                deployedDomainCodes={domains.map(d => {
                  const p = DOMAIN_PRESETS.find(pr => pr.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === d.slug);
                  return p?.code ?? "";
                }).filter(Boolean)}
                brief={knowledgeGraph.brief}
              />
            )}
          </div>

          {/* Persistent right-side chat panel */}
          <DomainChatSidePanel
            domainSlug={domain.slug}
            domainName={domain.name}
            domainColor={domainColor}
            domainCode={preset?.code ?? ""}
            deptSlug={params.deptSlug}
            knowledgeGraph={knowledgeGraph}
            DomainIcon={DomainIcon}
            activeSection={tab}
            studioStep={tab === "studio" ? "studio" : undefined}
          />
        </div>
      </main>
    </div>
  );
}
