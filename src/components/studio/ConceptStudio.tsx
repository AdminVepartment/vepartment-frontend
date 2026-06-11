"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { IconCheck, IconChevronDown, IconChevronRight, IconAlertCircle, IconX, IconArrowRight, IconLock } from "@/components/icons";
import { CONCEPT_NODES, getConceptUIType, getConceptsByPhase, type ConceptNode, type ConceptUIType } from "@/lib/builder/keyword-graph";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";
import { useKnowledgeGraph } from "@/lib/knowledge-graph-store";
import { SetupRenderer } from "./renderers/SetupRenderer";
import { StrategyRenderer } from "./renderers/StrategyRenderer";
import { ProduceRenderer } from "./renderers/ProduceRenderer";
import { MonitorRenderer } from "./renderers/MonitorRenderer";
import { BrandIdentityStudio, BI_STEP_META } from "./BrandIdentityStudio";
import { ImportZone } from "@/components/ui/import-zone";
import { BrandImport } from "./BrandImport";

// ── Types ───────────────────────────────────────────────────────────────────

interface Section { title: string; body: string; approved: boolean }

interface ConceptState {
  status: "empty" | "generating" | "draft" | "approved";
  setupValues: Record<string, string>;
  sections: Section[];
  versions: Array<{ id: string; content: string; selected: boolean }>;
}

type PhaseKey = "define" | "design" | "strategize" | "produce" | "monitor";

const PHASE_META: Record<PhaseKey, { label: string; hint: string; color: string }> = {
  define:     { label: "DEFINE",      hint: "Business fundamentals",                color: "#22C55E" },
  design:     { label: "DESIGN",      hint: "Visual & sensory identity",            color: "#06B6D4" },
  strategize: { label: "STRATEGIZE",  hint: "Voice, positioning & messaging",       color: "#3B82F6" },
  produce:    { label: "PRODUCE",     hint: "Create content and deliverables",      color: "#F59E0B" },
  monitor:    { label: "MEASURE",     hint: "Track health and performance",         color: "#8B5CF6" },
};

const UI_TO_PHASE: Record<ConceptUIType, PhaseKey> = {
  setup: "define", design: "design", strategy: "strategize", produce: "produce", monitor: "monitor",
};

const STORAGE_KEY = "vepartment-studio";

// ── Concept glyph — 5 distinct visual states ──────────────────────────────

function ConceptGlyph({ status, locked, small }: { status: string; locked: boolean; small?: boolean }) {
  const size = small ? 6 : 8;
  const cls = "shrink-0 block";

  if (locked && status === "empty") {
    return <IconLock size={small ? 8 : 10} strokeWidth={1.5} className="text-foreground-dim shrink-0" />;
  }
  if (status === "approved") {
    return <svg width={size} height={size} viewBox="0 0 8 8" className={cls}><circle cx="4" cy="4" r="4" fill="#22C55E" /></svg>;
  }
  if (status === "generating") {
    return <svg width={size} height={size} viewBox="0 0 8 8" className={cn(cls, "animate-pulse")}><circle cx="4" cy="4" r="4" fill="#00C8FF" /></svg>;
  }
  if (status === "draft") {
    return <svg width={size} height={size} viewBox="0 0 8 8" className={cls}><circle cx="4" cy="4" r="3.5" fill="none" stroke="#F59E0B" strokeWidth="1" /><path d="M4,0 A4,4 0 0,0 4,8" fill="#F59E0B" /></svg>;
  }
  return <svg width={size} height={size} viewBox="0 0 8 8" className={cls}><circle cx="4" cy="4" r="3" fill="none" stroke="#71717A" strokeWidth="1.5" /></svg>;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function parseSections(content: string): Section[] {
  const hasH2 = /^## /m.test(content);
  const hasH1 = /^# /m.test(content);
  const hasBold = /^\*\*[A-Z].*\*\*$/m.test(content);
  let re: RegExp;
  if (hasH2) re = /^## (.+)$/;
  else if (hasH1) re = /^# (.+)$/;
  else if (hasBold) re = /^\*\*(.+)\*\*$/;
  else return content.trim() ? [{ title: "Output", body: content.trim(), approved: false }] : [];

  const lines = content.split("\n");
  const start = lines.findIndex(l => re.test(l));
  if (start < 0) return content.trim() ? [{ title: "Output", body: content.trim(), approved: false }] : [];

  const secs: Section[] = [];
  let title = "", body: string[] = [];
  for (let i = start; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (m) {
      if (title && body.length) secs.push({ title, body: body.join("\n").trim(), approved: false });
      title = m[1].trim(); body = [];
    } else body.push(lines[i]);
  }
  if (title && body.length) secs.push({ title, body: body.join("\n").trim(), approved: false });
  return secs.length > 0 ? secs : content.trim() ? [{ title: "Output", body: content.trim(), approved: false }] : [];
}

// ── Hierarchy-aware prompt builder ──────────────────────────────────────────
// Collects approved content from ancestor and sibling concepts,
// enforces keyword coverage, and respects the concept dependency chain.

function buildPrompt(
  concept: ConceptNode,
  brief: string,
  allConcepts: ConceptNode[],
  conceptStates: Record<string, { status: string; sections: Array<{ title: string; body: string; approved: boolean }> }>,
): string {
  const parts: string[] = [];

  // 1. Role
  parts.push(`You are a senior brand strategist producing content for "${concept.label}".`);

  // 2. Concept context
  parts.push(`\nCONCEPT: ${concept.label}`);
  parts.push(`DESCRIPTION: ${concept.description}`);
  parts.push(`KEYWORDS TO COVER: ${concept.keywords.join(", ")}`);

  // 3. Brand brief (always included)
  if (brief) {
    parts.push(`\n── BRAND BRIEF (source of truth) ──`);
    parts.push(brief);
  }

  // 4. Hierarchy: walk up to parent, gather approved ancestor content
  const ancestors: string[] = [];
  let parentId = concept.parent;
  while (parentId) {
    const parent = allConcepts.find(c => c.id === parentId);
    if (!parent) break;
    const parentState = conceptStates[parent.id];
    if (parentState?.status === "approved" && parentState.sections?.length > 0) {
      ancestors.push(`[${parent.label}]\n${parentState.sections.map(s => `${s.title}: ${s.body.slice(0, 300)}`).join("\n")}`);
    }
    parentId = parent.parent;
  }
  if (ancestors.length > 0) {
    parts.push(`\n── APPROVED PARENT CONCEPTS (your foundation — build on this) ──`);
    parts.push(ancestors.join("\n\n"));
  }

  // 5. Sibling concepts that are approved (peer context)
  const siblings = allConcepts.filter(c =>
    c.parent === concept.parent && c.id !== concept.id
  );
  const approvedSiblings: string[] = [];
  for (const sib of siblings) {
    const sibState = conceptStates[sib.id];
    if (sibState?.status === "approved" && sibState.sections?.length > 0) {
      approvedSiblings.push(`[${sib.label}] ${sibState.sections.map(s => s.body.slice(0, 150)).join(" | ")}`);
    }
  }
  if (approvedSiblings.length > 0) {
    parts.push(`\n── APPROVED SIBLING CONCEPTS (maintain consistency with these) ──`);
    parts.push(approvedSiblings.join("\n"));
  }

  // 6. Required prerequisite concepts (from different branches)
  // Brand Identity brief is always a prerequisite
  const biState = conceptStates["brand-identity"];
  if (concept.id !== "brand-identity" && biState?.status === "approved" && biState.sections?.length > 0) {
    parts.push(`\n── BRAND IDENTITY (always required) ──`);
    parts.push(biState.sections.map(s => `${s.title}: ${s.body.slice(0, 200)}`).join("\n"));
  }

  // 7. Instructions
  parts.push(`\n── GENERATION RULES ──`);
  parts.push(`- Every keyword listed above MUST be addressed in your output`);
  parts.push(`- Build ON TOP of approved parent/sibling content — don't contradict it`);
  parts.push(`- If parent concept defined tone/voice, follow it exactly`);
  parts.push(`- Be specific to this brand — no generic advice`);
  parts.push(`- FORMAT: Use ## headers. No ** bold. No JSON. 1-2 lines per item. Complete every section.`);

  return parts.join("\n");
}

// ── Welcome Modal ───────────────────────────────────────────────────────────

function WelcomeModal({ domainName, domainDescription, phases, onStart, onClose }: {
  domainName: string;
  domainDescription: string;
  phases: { define: ConceptNode[]; design: ConceptNode[]; strategize: ConceptNode[]; produce: ConceptNode[]; monitor: ConceptNode[] };
  onStart: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-50 bg-background/90" onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-surface border border-border w-full max-w-lg max-h-[85vh] overflow-y-auto mx-2 sm:mx-0">

          {/* Header */}
          <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-border">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-os-title-sm text-foreground-dim mb-1">WELCOME TO</p>
                <h2 className="text-module-lg text-foreground">{domainName}</h2>
              </div>
              <button onClick={onClose} className="w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors">
                <IconX size={12} />
              </button>
            </div>
            {domainDescription && (
              <p className="text-body-sm text-foreground-muted mt-3 leading-relaxed">{domainDescription}</p>
            )}
          </div>

          {/* Process overview */}
          <div className="px-6 py-5 space-y-4">
            <p className="text-os-title-sm text-foreground-dim">HOW IT WORKS</p>

            {[
              { phase: "define", num: "1", label: "Define", desc: "Set up your business fundamentals — brand name, sector, audience, values. You fill in the details.", count: phases.define.length, color: "#22C55E" },
              { phase: "design", num: "2", label: "Design", desc: "Build your visual and sensory identity — colors, typography, logo, photography, motion. AI co-creates with you.", count: phases.design.length, color: "#06B6D4" },
              { phase: "strategize", num: "3", label: "Strategize", desc: "AI generates brand voice, positioning, persona, and messaging. You review and approve.", count: phases.strategize.length, color: "#3B82F6" },
              { phase: "produce", num: "4", label: "Produce", desc: "Create content — social posts, campaigns, collateral. AI generates versions, you pick and publish.", count: phases.produce.length, color: "#F59E0B" },
              { phase: "monitor", num: "5", label: "Measure", desc: "Track brand health, compliance scores, and performance. Auto-updated by agents.", count: phases.monitor.length, color: "#8B5CF6" },
            ].map((step, i) => (
              <div key={step.phase} className="flex items-start gap-3">
                <div className="w-6 h-6 flex items-center justify-center border shrink-0 mt-0.5" style={{ borderColor: step.color, color: step.color }}>
                  <span className="text-[10px] font-mono font-bold">{step.num}</span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-body-sm text-foreground font-medium">{step.label}</span>
                    <span className="text-[8px] font-mono text-foreground-dim border border-border px-1.5 py-px">{step.count} concepts</span>
                  </div>
                  <p className="text-[11px] text-foreground-muted mt-0.5">{step.desc}</p>
                </div>
                {i < 4 && <div className="text-foreground-dim mt-2"><IconArrowRight size={10} /></div>}
              </div>
            ))}
          </div>

          {/* Tips */}
          <div className="px-6 py-4 border-t border-border bg-surface-raised/50">
            <p className="text-os-title-sm text-foreground-dim mb-2">TIPS</p>
            <ul className="space-y-1.5">
              <li className="text-[11px] text-foreground-muted flex items-start gap-2">
                <span className="text-foreground-dim mt-0.5">1.</span>
                <span>Start with <strong className="text-foreground">Brand Identity</strong> in the Define section — everything else builds on it</span>
              </li>
              <li className="text-[11px] text-foreground-muted flex items-start gap-2">
                <span className="text-foreground-dim mt-0.5">2.</span>
                <span>Work top-to-bottom through the sidebar — each concept unlocks the next</span>
              </li>
              <li className="text-[11px] text-foreground-muted flex items-start gap-2">
                <span className="text-foreground-dim mt-0.5">3.</span>
                <span>Use <strong className="text-foreground">Chat</strong> anytime for custom requests or questions</span>
              </li>
            </ul>
          </div>

          {/* Start button */}
          <div className="px-6 py-4 border-t border-border">
            <button
              onClick={onStart}
              className="w-full flex items-center justify-center gap-2 py-3 border border-primary text-primary hover:bg-primary/5 text-body-sm font-medium transition-colors"
            >
              Start Building <IconArrowRight size={12} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────

interface Props {
  domainSlug: string;
  domainCode?: string;
  deptSlug?: string;
}

export function ConceptStudio({ domainSlug, domainCode, deptSlug = "branding" }: Props) {
  const { data: session } = useSession();
  const wsId = (session?.user as Record<string, unknown> | undefined)?.workspace_id as string | undefined;
  const scopedStorageKey = useMemo(() => wsId ? `${STORAGE_KEY}-${wsId}-${domainSlug}` : null, [wsId, domainSlug]);
  const kg = useKnowledgeGraph();
  const code = domainCode ?? domainSlug.split("-").map(w => w[0]?.toUpperCase()).join("").slice(0, 3);

  const phases = useMemo(() => getConceptsByPhase(code), [code]);
  const phaseOrder: PhaseKey[] = ["define", "design", "strategize", "produce", "monitor"];

  const [states, setStates] = useState<Record<string, ConceptState>>({});
  const [activeConcept, setActiveConcept] = useState<string | null>(phases.define?.[0]?.id ?? null);
  const [expandedPhases, setExpandedPhases] = useState<Set<string>>(new Set(["define"]));
  const [showWelcome, setShowWelcome] = useState(false);
  const [activeBiStep, setActiveBiStep] = useState<string | null>(null);
  const [expandedConcepts, setExpandedConcepts] = useState<Set<string>>(new Set());

  // Domain preset info for welcome
  const preset = useMemo(() => DOMAIN_PRESETS.find(p =>
    p.code === code || p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === domainSlug
  ), [code, domainSlug]);

  // Hydrate
  useEffect(() => {
    if (!scopedStorageKey) { setShowWelcome(true); return; }
    try {
      const s = localStorage.getItem(scopedStorageKey);
      if (s) {
        const p = JSON.parse(s);
        if (p.states) setStates(p.states);
        if (p.active) setActiveConcept(p.active);
        // Don't show welcome if user has already started
        if (p.welcomeDismissed) setShowWelcome(false);
        else setShowWelcome(true);
      } else {
        // First visit — show welcome
        setShowWelcome(true);
      }
    } catch {
      setShowWelcome(true);
    }
  }, [scopedStorageKey]);

  // Persist
  useEffect(() => {
    if (scopedStorageKey) localStorage.setItem(scopedStorageKey, JSON.stringify({ states, active: activeConcept, welcomeDismissed: !showWelcome }));
  }, [states, activeConcept, scopedStorageKey]);

  // Brief context
  const briefCtx = useMemo(() => {
    const b = kg.brief;
    if (!b) return "";
    return [b.brand_name && `Brand: ${b.brand_name}`, b.sector && `Sector: ${b.sector}`, b.description && `Description: ${b.description}`,
      b.target_audience && `Audience: ${b.target_audience}`, b.differentiator && `Differentiator: ${b.differentiator}`,
      b.values && `Values: ${b.values}`, b.tone_guidelines && `Tone: ${b.tone_guidelines}`].filter(Boolean).join("\n");
  }, [kg.brief]);

  const hasBrief = !!(kg.brief?.brand_name && kg.brief?.sector);

  // State helpers
  function getState(id: string): ConceptState {
    return states[id] ?? { status: "empty", setupValues: {}, sections: [], versions: [] };
  }
  function setState(id: string, update: Partial<ConceptState>) {
    setStates(prev => ({ ...prev, [id]: { ...getState(id), ...update } }));
  }

  // Stats
  const totalConcepts = phases.all.length;
  const completedConcepts = phases.all.filter(c => getState(c.id).status === "approved").length;

  // Generate for strategy concepts
  // ── Prerequisite lock checker ──────────────────────────────────────
  // A concept is locked if its parent or required ancestors aren't approved.
  // brand-identity (brief) is always required for non-setup concepts.
  function getConceptLock(concept: ConceptNode): { locked: boolean; reason: string } {
    // Setup concepts are never locked (they ARE the first step)
    if (getConceptUIType(concept) === "setup") return { locked: false, reason: "" };

    const missing: string[] = [];

    // Brief is always required for strategy/produce/monitor
    if (!hasBrief) {
      missing.push("Brand Brief (DEFINE phase)");
    }

    // Check parent concept is approved
    if (concept.parent) {
      const parent = phases.all.find(c => c.id === concept.parent);
      if (parent && getState(parent.id).status !== "approved") {
        // Parent of brand-identity children = brand-identity, which is a setup concept
        // BrandIdentityStudio handles its own steps, so don't block on BI parent
        if (concept.parent !== "brand-identity") {
          missing.push(parent.label);
        }
      }
    }

    // For produce concepts, check that at least one strategy sibling is approved
    if (getConceptUIType(concept) === "produce") {
      const stratConcepts = phases.strategize || [];
      const anyStratApproved = stratConcepts.some(c => getState(c.id).status === "approved");
      if (!anyStratApproved && stratConcepts.length > 0) {
        missing.push("At least one STRATEGIZE concept");
      }
    }

    if (missing.length > 0) {
      return {
        locked: true,
        reason: `Complete first: ${missing.join(", ")}`,
      };
    }
    return { locked: false, reason: "" };
  }

  // Build concept states map for prompt builder
  const conceptStatesMap = useMemo(() => {
    const map: Record<string, { status: string; sections: Array<{ title: string; body: string; approved: boolean }> }> = {};
    for (const c of phases.all) {
      const s = getState(c.id);
      map[c.id] = { status: s.status, sections: s.sections };
    }
    return map;
  }, [phases.all, states]);

  const generate = useCallback(async (concept: ConceptNode) => {
    setState(concept.id, { status: "generating", sections: [] });
    try {
      const res = await fetch("/api/studio/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: buildPrompt(concept, briefCtx, phases.all, conceptStatesMap) }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setState(concept.id, { status: "draft", sections: parseSections(data.text ?? "") });
    } catch {
      setState(concept.id, { status: "empty", sections: [] });
    }
  }, [briefCtx, phases.all, conceptStatesMap]);

  // Generate versions for produce concepts
  const generateVersions = useCallback(async (concept: ConceptNode, prompt: string) => {
    setState(concept.id, { status: "generating", versions: [] });
    try {
      const fullPrompt = `${buildPrompt(concept, briefCtx, phases.all, conceptStatesMap)}\n\nSPECIFIC REQUEST: ${prompt}\n\nGenerate 3 different versions. Separate each with "---VERSION---"`;
      const res = await fetch("/api/studio/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: fullPrompt }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const parts = (data.text ?? "").split(/---VERSION---/i).filter((p: string) => p.trim());
      const versions = (parts.length > 0 ? parts : [data.text ?? ""]).map((content: string, i: number) => ({
        id: `v${i}-${Date.now()}`, content: content.trim(), selected: i === 0,
      }));
      setState(concept.id, { status: "draft", versions });
    } catch {
      setState(concept.id, { status: "empty", versions: [] });
    }
  }, [briefCtx, phases.all, conceptStatesMap]);

  // Save approved concept sections to DB
  const saveConceptToDb = useCallback(async (concept: ConceptNode, sections: Array<{ title: string; body: string; approved: boolean }>) => {
    const approvedSections = sections.filter(s => s.approved);
    if (approvedSections.length === 0) return;

    for (const sec of approvedSections) {
      try {
        await fetch("/api/studio/assets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            department_id: deptSlug,
            domain_id: domainSlug,
            step_id: `${concept.id}--${sec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
            label: sec.title,
            content: sec.body,
            status: "approved",
            source_prompt: buildPrompt(concept, briefCtx, phases.all, conceptStatesMap).slice(0, 2000),
            brief_snapshot: kg.brief ? {
              brand_name: kg.brief.brand_name,
              sector: kg.brief.sector,
              stage: kg.brief.stage,
            } : {},
            linked_concepts: [concept.id, ...(concept.parent ? [concept.parent] : [])],
          }),
        });
      } catch { /* non-blocking */ }
    }
    // Refresh knowledge graph so other tabs see new data
    await kg.refresh();
  }, [deptSlug, domainSlug, briefCtx, kg]);

  // Active concept
  const active = activeConcept ? phases.all.find(c => c.id === activeConcept) : null;
  const activeState = activeConcept ? getState(activeConcept) : null;
  const activeUIType = active ? getConceptUIType(active) : null;

  function togglePhase(phase: string) {
    setExpandedPhases(prev => { const n = new Set(prev); if (n.has(phase)) n.delete(phase); else n.add(phase); return n; });
  }

  function dismissWelcome() {
    setShowWelcome(false);
    // Open first DEFINE concept
    if (phases.define.length > 0) {
      setActiveConcept(phases.define[0].id);
      setExpandedPhases(new Set(["define"]));
    }
  }

  // ── Brand Import collapsible section ──────────────────────────────────────
  function BrandImportSection() {
    const [open, setOpen] = useState(false);
    return (
      <div className="border border-border-subtle mb-4">
        <button
          onClick={() => setOpen(!open)}
          className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-surface/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-foreground-dim uppercase tracking-wider">Import from website</span>
          </div>
          <span className="text-[10px] font-mono text-foreground-dim">{open ? "Close" : "Open"}</span>
        </button>
        {open && (
          <div className="px-4 pb-4 border-t border-border-subtle pt-4">
            <BrandImport onImport={(data) => {
              // Auto-fill brief fields from Brandfetch data
              if (data.name && kg.brief) {
                kg.updateBrief({
                  brand_name: data.name,
                  description: data.description ?? kg.brief.description,
                });
              }
            }} />
          </div>
        )}
      </div>
    );
  }

  // Mobile concept label
  const activeConceptLabel = activeConcept
    ? phases.all.find(c => c.id === activeConcept)?.label ?? activeConcept.replace(/-/g, " ")
    : "Select concept";

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">

      {/* Mobile: concept navigator */}
      <div className="md:hidden shrink-0 border-b border-border bg-surface">
        {/* Header row with label + progress */}
        <div className="px-3 pt-2 pb-1 flex items-center justify-between">
          <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Select concept to edit</p>
          <div className="flex items-center gap-2">
            <div className="w-16 h-1 bg-border">
              <div className="h-full bg-success transition-all" style={{ width: `${totalConcepts ? (completedConcepts / totalConcepts) * 100 : 0}%` }} />
            </div>
            <span className="text-[9px] font-mono text-foreground-dim">{completedConcepts}/{totalConcepts}</span>
          </div>
        </div>

        {/* Concept selector with icon + status */}
        <div className="px-3 pb-2 flex items-center gap-2">
          <div className="flex-1 relative">
            <select
              value={activeConcept ?? ""}
              onChange={e => { setActiveConcept(e.target.value); setActiveBiStep(null); }}
              className="w-full bg-background border border-border pl-3 pr-8 py-2 text-[12px] text-foreground appearance-none cursor-pointer"
            >
              {!activeConcept && <option value="" disabled>Choose a concept...</option>}
              {phaseOrder.map(phase => {
                const items = phases[phase];
                if (!items?.length) return null;
                const meta = PHASE_META[phase];
                return (
                  <optgroup key={phase} label={`${meta.label.toUpperCase()} (${items.filter(c => getState(c.id).status === "approved").length}/${items.length})`}>
                    {items.map(c => {
                      const st = getState(c.id).status;
                      const prefix = st === "approved" ? "\u2713 " : st === "generating" ? "\u25CB " : "  ";
                      return <option key={c.id} value={c.id}>{prefix}{c.label}</option>;
                    })}
                  </optgroup>
                );
              })}
            </select>
            {/* Dropdown chevron */}
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
              <IconChevronDown size={12} className="text-foreground-dim" />
            </div>
          </div>

          {/* Current status badge */}
          {activeConcept && (() => {
            const st = getState(activeConcept).status;
            return (
              <span className={cn(
                "text-[8px] font-mono px-2 py-1 border shrink-0",
                st === "approved" ? "border-success/40 text-success" :
                st === "generating" ? "border-primary/40 text-primary" :
                st === "empty" ? "border-border text-foreground-dim" :
                "border-warning/40 text-warning"
              )}>
                {st === "approved" ? "DONE" : st === "generating" ? "GEN..." : st === "empty" ? "TODO" : st.toUpperCase()}
              </span>
            );
          })()}
        </div>
      </div>

      {/* Welcome Modal */}
      {showWelcome && (
        <WelcomeModal
          domainName={preset?.name ?? domainSlug.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
          domainDescription={preset?.description ?? `Set up and manage your ${domainSlug.replace(/-/g, " ")} domain.`}
          phases={phases}
          onStart={dismissWelcome}
          onClose={dismissWelcome}
        />
      )}

      {/* ── Sidebar ────────────────────────────────────────────────── */}
      <aside className="w-[248px] shrink-0 border-r border-border hidden md:flex flex-col overflow-hidden pt-1">
        <div className="flex-1 overflow-y-auto">
          {phaseOrder.map(phase => {
            const allInPhase = phases[phase];
            if (!allInPhase || allInPhase.length === 0) return null;
            const phaseIds = new Set(allInPhase.map(c => c.id));
            const rootConcepts = allInPhase.filter(c => !c.parent || !phaseIds.has(c.parent));
            if (rootConcepts.length === 0) return null;
            const meta = PHASE_META[phase];
            const done = allInPhase.filter(c => getState(c.id).status === "approved").length;

            return (
              <div key={phase} className="mb-2">
                <div className="flex items-center justify-between px-3.5 pt-4 pb-2">
                  <span className="text-os-title-sm text-foreground-dim">{meta.label}</span>
                  <span className="text-[11px] font-mono text-foreground-dim">{done}/{allInPhase.length}</span>
                </div>
                {rootConcepts.map(concept => {
                  const st = getState(concept.id).status;
                  const isActive = activeConcept === concept.id;
                  const isBi = concept.id === "brand-identity";
                  const children = !isBi ? phases.all.filter(c => c.parent === concept.id) : [];
                  const childIsActive = children.some(c => c.id === activeConcept);
                  const biStepActive = isBi && activeBiStep !== null && activeConcept === "brand-identity";
                  const isOpen = isActive || childIsActive || biStepActive || expandedConcepts.has(concept.id);
                  const locked = getConceptLock(concept).locked && st === "empty";

                  return (
                    <div key={concept.id}>
                      {/* Concept row */}
                      <button
                        onClick={() => {
                          if (locked) return;
                          setActiveConcept(concept.id);
                          if (isBi) setActiveBiStep(null);
                          if (!isActive && !childIsActive) {
                            setExpandedConcepts(prev => { const n = new Set(prev); n.add(concept.id); return n; });
                          }
                        }}
                        className={cn(
                          "w-full h-8 flex items-center gap-3 pl-4 pr-3.5 text-[12px] transition-colors border-l-2",
                          isActive || childIsActive || biStepActive ? "text-foreground" : "",
                          isActive ? "bg-surface border-l-foreground" : "border-l-transparent",
                          locked ? "text-foreground-dim cursor-not-allowed" : !isActive ? "text-foreground-muted hover:text-foreground cursor-pointer" : "",
                        )}
                      >
                        <div className="w-2 h-2 shrink-0 flex items-center justify-center">
                          <ConceptGlyph status={st} locked={locked} />
                        </div>
                        <span className="text-left flex-1 truncate">{concept.label}</span>
                      </button>

                      {/* BI sub-steps */}
                      {isBi && isOpen && BI_STEP_META.map(step => {
                        const stepActive = activeBiStep === step.id && activeConcept === "brand-identity";
                        return (
                          <button key={step.id}
                            onClick={() => { setActiveConcept("brand-identity"); setActiveBiStep(step.id); }}
                            className={cn(
                              "w-full h-7 flex items-center gap-3 pl-10 pr-3.5 text-[11px] transition-colors border-l-2",
                              stepActive ? "text-foreground bg-surface border-l-foreground" : "border-l-transparent text-foreground-dim hover:text-foreground-muted",
                            )}>
                            <div className="w-2 h-2 shrink-0 flex items-center justify-center">
                              <ConceptGlyph status={stepActive ? "draft" : "empty"} locked={false} small />
                            </div>
                            <span className="truncate">{step.label}</span>
                          </button>
                        );
                      })}

                      {/* Child concepts */}
                      {!isBi && isOpen && children.map(child => {
                        const childSt = getState(child.id).status;
                        const isChildActive = activeConcept === child.id;
                        return (
                          <button key={child.id}
                            onClick={() => setActiveConcept(child.id)}
                            className={cn(
                              "w-full h-7 flex items-center gap-3 pl-10 pr-3.5 text-[11px] transition-colors border-l-2",
                              isChildActive ? "text-foreground bg-surface border-l-foreground" : "border-l-transparent text-foreground-dim hover:text-foreground-muted",
                            )}>
                            <div className="w-2 h-2 shrink-0 flex items-center justify-center">
                              <ConceptGlyph status={childSt} locked={false} small />
                            </div>
                            <span className="truncate">{child.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </aside>

      {/* ── Content ──────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        {!active ? (
          <div className="px-12 py-10 max-w-[820px] space-y-6">
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-2.5">STUDIO</div>
              <h2 className="text-[22px] font-medium text-foreground tracking-tight mb-2">Domain Studio</h2>
              <p className="text-[13px] text-foreground-muted max-w-[560px]">Select a concept from the sidebar to start. Work through each phase: Define your brand, build strategy with AI, then create content.</p>
            </div>
            {!hasBrief && (
              <div className="border border-warning/30 border-l-2 border-l-warning px-4 py-3 flex items-start gap-3">
                <IconAlertCircle size={14} className="text-warning shrink-0 mt-0.5" />
                <div>
                  <p className="text-[13px] font-medium text-foreground mb-1">Start with Brand Identity</p>
                  <p className="text-[12px] text-foreground-muted">Click &quot;Brand Identity&quot; in the DEFINE section to set up your brand name, sector, and audience. This is required before AI can generate anything.</p>
                </div>
              </div>
            )}
            {/* Phase overview */}
            {phaseOrder.map(phase => {
              const concepts = phases[phase];
              if (!concepts || concepts.length === 0) return null;
              const meta = PHASE_META[phase];
              const done = concepts.filter(c => getState(c.id).status === "approved").length;
              return (
                <button key={phase} onClick={() => { setExpandedPhases(new Set([phase])); setActiveConcept(concepts[0].id); }}
                  className="w-full flex items-center gap-3 py-3.5 border-b border-border-subtle hover:bg-surface/50 transition-colors text-left">
                  <div className="w-3 h-3 shrink-0" style={{ backgroundColor: meta.color }} />
                  <div className="flex-1">
                    <span className="text-[13px] text-foreground">{meta.label}</span>
                    <span className="text-[11px] font-mono text-foreground-dim ml-2">{meta.hint}</span>
                  </div>
                  <span className="text-data-sm font-mono text-foreground-dim">{done}/{concepts.length}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="px-8 sm:px-12 py-8 sm:py-10 max-w-[820px] space-y-6">
            {/* Concept header */}
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-2.5">
                {PHASE_META[UI_TO_PHASE[activeUIType!]].label} / {active.label.toUpperCase()}
              </div>
              <div className="flex items-baseline justify-between mb-2">
                <h2 className="text-[22px] font-medium text-foreground tracking-tight">{active.label}</h2>
                <ImportZone
                  compact
                  onImport={async (data) => {
                    const msg = data.type === "url"
                      ? `Import this URL for ${active.label}: ${data.url}`
                      : data.type === "file"
                      ? `Import this file for ${active.label} (${data.filename}): ${data.content.slice(0, 3000)}`
                      : `Import this data for ${active.label}: ${data.content.slice(0, 3000)}`;
                    await fetch(`/api/chat/${domainSlug}`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ message: msg }),
                    });
                  }}
                />
              </div>
              <p className="text-[13px] text-foreground-muted max-w-[560px]">{active.description}</p>
              <div className="flex flex-wrap gap-1.5 mt-4">
                {active.keywords.slice(0, 10).map(kw => (
                  <span key={kw} className="text-[10px] font-mono px-2 py-0.5 border border-border text-foreground-dim">{kw}</span>
                ))}
                {active.keywords.length > 10 && <span className="text-[10px] font-mono text-foreground-dim">+{active.keywords.length - 10}</span>}
              </div>
            </div>

            {/* Brand Import — pull logos, colors, fonts from any domain */}
            {(active.id === "brand-identity" || active.id === "visual-identity" || active.id === "color-palette") && (
              <BrandImportSection />
            )}

            {/* Brand Identity — use the full BrandIdentityStudio brief form */}
            {active.id === "brand-identity" && (
              <div className="overflow-hidden" style={{ minHeight: 400 }}>
                <BrandIdentityStudio domainSlug={domainSlug} embedded initialStep={activeBiStep ?? undefined} />
              </div>
            )}

            {/* Other setup concepts — generic form */}
            {activeUIType === "setup" && active.id !== "brand-identity" && (
              <SetupRenderer
                concept={active}
                value={activeState!.setupValues}
                onChange={vals => setState(active.id, { setupValues: vals })}
                onSave={async () => {
                  // Save to brief or knowledge graph
                  const vals = getState(active.id).setupValues;
                  if (active.id === "brand-identity" || active.id === "audience-profile") {
                    await kg.updateBrief({
                      brand_name: vals.brand_name ?? kg.brief?.brand_name,
                      sector: vals.sector ?? kg.brief?.sector,
                      stage: vals.stage ?? kg.brief?.stage,
                      description: vals.description ?? kg.brief?.description,
                      target_audience: vals.target_audience ?? kg.brief?.target_audience,
                      audience_pain_points: vals.pain_points ?? kg.brief?.audience_pain_points,
                    });
                  }
                  setState(active.id, { status: "approved" });
                }}
                saved={activeState!.status === "approved"}
              />
            )}

            {(activeUIType === "strategy" || activeUIType === "design") && (
              <StrategyRenderer
                concept={active}
                sections={activeState!.sections}
                status={activeState!.status}
                briefContext={briefCtx}
                onGenerate={() => generate(active)}
                onApproveSection={idx => {
                  const secs = [...activeState!.sections];
                  secs[idx] = { ...secs[idx], approved: true };
                  const allDone = secs.every(s => s.approved);
                  setState(active.id, { sections: secs, status: allDone ? "approved" : "draft" });
                  saveConceptToDb(active, [secs[idx]]);
                }}
                onApproveAll={() => {
                  const approved = activeState!.sections.map(s => ({ ...s, approved: true }));
                  setState(active.id, { sections: approved, status: "approved" });
                  saveConceptToDb(active, approved);
                }}
                onEditSection={(idx, body) => {
                  const secs = [...activeState!.sections];
                  secs[idx] = { ...secs[idx], body, approved: false };
                  setState(active.id, { sections: secs });
                }}
                onRegenerate={() => generate(active)}
                locked={getConceptLock(active).locked}
                lockReason={getConceptLock(active).reason}
              />
            )}

            {activeUIType === "produce" && (
              <ProduceRenderer
                concept={active}
                versions={activeState!.versions}
                briefContext={briefCtx}
                onGenerate={prompt => generateVersions(active, prompt)}
                onSelect={vid => {
                  setState(active.id, { versions: activeState!.versions.map(v => ({ ...v, selected: v.id === vid })) });
                }}
                onPublish={async () => {
                  setState(active.id, { status: "approved" });
                  const sel = activeState!.versions.find(v => v.selected);
                  if (sel) {
                    saveConceptToDb(active, [{ title: active.label, body: sel.content, approved: true }]);
                  }
                }}
                generating={activeState!.status === "generating"}
                locked={getConceptLock(active).locked}
                lockReason={getConceptLock(active).reason}
                conceptStatuses={Object.fromEntries(phases.all.map(c => [c.id, getState(c.id).status]))}
              />
            )}

            {activeUIType === "monitor" && (
              <MonitorRenderer concept={active} domainSlug={domainSlug} />
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-border-subtle">
              <button onClick={() => {
                const idx = phases.all.findIndex(c => c.id === activeConcept);
                if (idx > 0) setActiveConcept(phases.all[idx - 1].id);
              }} disabled={phases.all.findIndex(c => c.id === activeConcept) <= 0}
                className="text-[12px] text-foreground-dim hover:text-foreground transition-colors disabled:opacity-30">← Previous</button>
              <span className="text-[11px] font-mono text-foreground-dim">{phases.all.findIndex(c => c.id === activeConcept) + 1} / {totalConcepts}</span>
              <button onClick={() => {
                const idx = phases.all.findIndex(c => c.id === activeConcept);
                if (idx < phases.all.length - 1) setActiveConcept(phases.all[idx + 1].id);
              }} disabled={phases.all.findIndex(c => c.id === activeConcept) >= phases.all.length - 1}
                className="text-[12px] text-foreground-dim hover:text-foreground transition-colors disabled:opacity-30">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
