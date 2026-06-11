"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import {
  IconPlus, IconSearch, IconCheck, IconX, IconTrash,
  IconLoader, IconChevronDown, IconChevronRight, IconEdit,
} from "@/components/icons";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

interface KwMeta {
  // Identity
  kw: string;
  label: string;
  description: string;
  // Routing & injection
  weight: number;
  defaultRoles: string[];
  layers: string[];
  injection_point: string;
  always_include: boolean;
  // Access control
  scope: string;
  domain_lock: string[];
  sensitive: boolean;
  locked: boolean;
  // Content
  content: string;
  can_generate: boolean;
  // Approval
  akl_status: "pending" | "approved" | "rejected";
  source: "human" | "ai" | "imported";
  // Graph
  suggests: string[];
}

interface Concept {
  id: string;
  concept_id: string;
  label: string;
  description: string;
  parent: string | null;
  requires: string[];        // explicit deps beyond parent
  domains: string[];
  layers: string[];
  defaultRoles: string[];
  keywords: KwMeta[];
  status: "pending" | "approved" | "modified";
  priority?: number;         // computed — not stored
}

// ── Priority computation (topological depth) ──────────────────────────────────

function computePriorities(concepts: Concept[]): Map<string, number> {
  const allIds = new Set(concepts.map(c => c.concept_id));
  const deps = new Map<string, string[]>();
  for (const c of concepts) {
    const d: string[] = [];
    if (c.parent && allIds.has(c.parent)) d.push(c.parent);
    (c.requires ?? []).forEach(r => { if (allIds.has(r)) d.push(r); });
    deps.set(c.concept_id, d);
  }
  const memo = new Map<string, number>();
  const visiting = new Set<string>();
  function depth(id: string): number {
    if (memo.has(id)) return memo.get(id)!;
    if (visiting.has(id)) return 1; // cycle guard
    visiting.add(id);
    const d = deps.get(id) ?? [];
    const p = d.length === 0 ? 1 : Math.max(...d.map(depth)) + 1;
    memo.set(id, p);
    visiting.delete(id);
    return p;
  }
  for (const c of concepts) depth(c.concept_id);
  return memo;
}

// ── Constants ──────────────────────────────────────────────────────────────────

const DOMAIN_TABS = [
  { code: "ALL",  label: "All" },
  { code: "BI",   label: "Brand Identity" },
  { code: "SM",   label: "Social" },
  { code: "MKT",  label: "Marketing" },
  { code: "SLS",  label: "Sales" },
  { code: "OPS",  label: "Operations" },
  { code: "PRD",  label: "Product" },
  { code: "PPL",  label: "People" },
];

const LAYER_OPTIONS      = ["foundation", "strategy", "execution", "monitoring", "growth", "innovation"];
const ROLE_OPTIONS       = ["context", "routing", "prompt", "action"];
const INJECTION_OPTIONS  = ["system", "rules", "context", "examples", "output_format", "dynamic"];
const SCOPE_OPTIONS      = ["global", "domain", "agent"];
const SOURCE_OPTIONS     = ["human", "ai", "imported"];

const AKL_STATUS_STYLE: Record<string, string> = {
  pending:  "text-foreground-dim border-border bg-surface",
  approved: "text-success border-success/40 bg-success/5",
  rejected: "text-error border-error/40 bg-error/5",
};
const STATUS_STYLE: Record<string, string> = {
  pending:  "text-warning border-warning/40",
  approved: "text-success border-success/40",
  modified: "text-primary border-primary/40",
};

// ── Inline chip input ──────────────────────────────────────────────────────────

function ChipInput({
  label, values, onChange, options,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  options?: string[];
}) {
  const [input, setInput] = useState("");

  function add(val: string) {
    const v = val.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setInput("");
  }

  function remove(v: string) { onChange(values.filter(x => x !== v)); }

  return (
    <div>
      <label className="text-os-title-sm text-foreground-dim block mb-1">{label}</label>
      <div className="flex flex-wrap gap-1 mb-1.5 min-h-[24px]">
        {values.map(v => (
          <span key={v} className="flex items-center gap-1 text-[9px] font-mono border border-border text-foreground-muted px-1.5 py-0.5">
            {v}
            <button onClick={() => remove(v)} className="text-foreground-dim hover:text-error transition-colors">
              <IconX size={8} />
            </button>
          </span>
        ))}
      </div>
      {options ? (
        <select
          value=""
          onChange={e => { if (e.target.value) add(e.target.value); }}
          className="w-full h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground-muted focus:outline-none appearance-none"
        >
          <option value="">+ Add {label.toLowerCase()}...</option>
          {options.filter(o => !values.includes(o)).map(o => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      ) : (
        <div className="flex gap-1">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(input); } }}
            placeholder={`Type and press Enter…`}
            className="flex-1 h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted"
          />
          <button onClick={() => add(input)} className="h-7 px-2 border border-border text-foreground-dim hover:text-foreground transition-colors">
            <IconPlus size={9} />
          </button>
        </div>
      )}
    </div>
  );
}

// ── Prompt reference parser ────────────────────────────────────────────────────
// Keyword:  [Label:keyword-id]           e.g. [Brand Voice:brand-voice]
// Concept:  [Label:concept:concept-id]   e.g. [Brand Identity:concept:brand-identity]

const REF_REGEX = /\[([^\]:]+):(?:(concept):)?([^\]]+)\]/g;

type RefPart =
  | { type: "text"; text: string }
  | { type: "kw-ref";      label: string; id: string }
  | { type: "concept-ref"; label: string; id: string };

function parsePromptRefs(content: string): RefPart[] {
  const parts: RefPart[] = [];
  let last = 0;
  for (const match of content.matchAll(REF_REGEX)) {
    if (match.index! > last) parts.push({ type: "text", text: content.slice(last, match.index) });
    const isConcept = match[2] === "concept";
    parts.push(isConcept
      ? { type: "concept-ref", label: match[1], id: match[3] }
      : { type: "kw-ref",     label: match[1], id: match[3] });
    last = match.index! + match[0].length;
  }
  if (last < content.length) parts.push({ type: "text", text: content.slice(last) });
  return parts;
}

const PRIORITY_COLOR: Record<number, string> = {
  1: "text-success border-success/40",
  2: "text-primary border-primary/40",
  3: "text-warning border-warning/40",
};

function PromptPreview({
  content, allKeywords, allConcepts,
}: {
  content: string;
  allKeywords: KwMeta[];
  allConcepts: Concept[];
}) {
  if (!content?.trim()) return (
    <p className="text-[8px] font-mono text-foreground-dim/30 italic py-2">No content — preview empty</p>
  );
  const kwIndex   = new Map(allKeywords.map(k => [k.kw, k]));
  const conIndex  = new Map(allConcepts.map(c => [c.concept_id, c]));
  const priorities = computePriorities(allConcepts);
  const parts = parsePromptRefs(content);

  return (
    <div className="text-[9px] font-mono text-foreground-muted leading-relaxed whitespace-pre-wrap break-words p-2.5 bg-background border border-border-subtle">
      {parts.map((p, i) => {
        if (p.type === "text") return <span key={i}>{p.text}</span>;

        if (p.type === "kw-ref") {
          const ref = kwIndex.get(p.id);
          const status = ref?.akl_status ?? "missing";
          const color =
            status === "approved" ? "text-success border-success/40 bg-success/5" :
            status === "pending"  ? "text-warning border-warning/40 bg-warning/5" :
            status === "rejected" ? "text-error border-error/40 bg-error/5" :
                                    "text-foreground-dim border-border bg-surface-raised";
          return (
            <span key={i} className={cn("inline-flex items-center gap-1 border px-1.5 py-px mx-0.5 align-middle", color)}
              title={ref ? `${ref.description} · ${status}` : "Keyword not found"}>
              <span className="text-[7px] opacity-50">#kw</span>
              <span>{p.label}</span>
              <span className="text-[7px] opacity-40">:{p.id}</span>
              {!ref && <span className="text-[7px] text-error">?</span>}
            </span>
          );
        }

        // concept-ref
        const con = conIndex.get(p.id);
        const pNum = priorities.get(p.id) ?? 0;
        const conStatus = con?.status ?? "missing";
        const color =
          conStatus === "approved" ? "text-success border-success/40 bg-success/5" :
          conStatus === "modified" ? "text-primary border-primary/40 bg-primary/5" :
          conStatus === "pending"  ? "text-warning border-warning/40 bg-warning/5" :
                                     "text-foreground-dim border-border bg-surface-raised";
        const pColor = PRIORITY_COLOR[pNum] ?? "text-foreground-dim border-border";
        return (
          <span key={i} className={cn("inline-flex items-center gap-1 border px-1.5 py-px mx-0.5 align-middle", color)}
            title={con ? `P${pNum} · ${con.description} · ${conStatus}` : "Concept not found"}>
            <span className={cn("text-[7px] border px-0.5 leading-[12px]", pColor)}>P{pNum || "?"}</span>
            <span className="text-[7px] opacity-50">concept</span>
            <span>{p.label}</span>
            <span className="text-[7px] opacity-40">:{p.id}</span>
            {!con && <span className="text-[7px] text-error">?</span>}
          </span>
        );
      })}
    </div>
  );
}

// ── Role colour map ────────────────────────────────────────────────────────────

const ROLE_COLOR: Record<string, string> = {
  routing: "text-primary border-primary/40",
  context: "text-foreground-dim border-border",
  prompt:  "text-warning border-warning/40",
  action:  "text-success border-success/40",
};

// ── Keyword row editor ─────────────────────────────────────────────────────────

function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={cn(
        "flex items-center gap-1.5 h-7 px-2.5 border text-[8px] font-mono transition-colors",
        value ? "border-primary/40 text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground-muted",
      )}
    >
      <div className={cn("w-1.5 h-1.5 rounded-full transition-colors", value ? "bg-primary" : "bg-border")} />
      {label}
    </button>
  );
}

function KwRow({
  kw, index, onChange, onDelete, allKeywords, allConcepts, concept,
}: {
  kw: KwMeta;
  index: number;
  onChange: (updated: KwMeta) => void;
  onDelete: () => void;
  allKeywords: KwMeta[];
  allConcepts: Concept[];
  concept: Concept;
}) {
  const [open, setOpen] = useState(false);
  const [refSearch, setRefSearch] = useState("");
  const [showRefPicker, setShowRefPicker] = useState(false);
  const [refTab, setRefTab] = useState<"keywords" | "concepts">("keywords");
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const priorities = computePriorities(allConcepts);

  async function handleGenerate() {
    setGenerating(true);
    setGenError(null);
    try {
      const priority = priorities.get(concept.concept_id) ?? 1;
      const siblings = concept.keywords.filter(k => k.kw !== kw.kw);
      const res = await fetch("/api/concepts/generate-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kw:             kw.kw,
          label:          kw.label,
          description:    kw.description,
          layers:         kw.layers,
          injection_point:kw.injection_point,
          weight:         kw.weight,
          suggests:       kw.suggests,
          scope:          kw.scope,
          conceptId:      concept.concept_id,
          conceptLabel:   concept.label,
          priority,
          parentId:       concept.parent,
          siblings,
          allKeywords,
        }),
      });
      const data = await res.json();
      if (data.error) { setGenError(data.error); return; }
      onChange({ ...kw, content: data.content, can_generate: true, source: "ai" });
    } catch (e: unknown) {
      setGenError(e instanceof Error ? e.message : "Network error");
    } finally {
      setGenerating(false);
    }
  }
  const primaryRole = kw.defaultRoles[0] ?? "context";
  const aklStatus = kw.akl_status ?? "pending";

  return (
    <div className={cn(
      "border transition-colors",
      open ? "border-border bg-surface" : "border-border-subtle bg-surface-raised",
      aklStatus === "approved" && "border-l-2 border-l-success",
      aklStatus === "rejected" && "border-l-2 border-l-error",
    )}>
      {/* ── Collapsed summary ── */}
      <div className="flex items-start gap-2.5 px-3 py-2.5">
        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
          <span className="text-[8px] font-mono text-foreground-dim w-4 text-right">{index + 1}</span>
          <button onClick={() => setOpen(o => !o)} className="text-foreground-dim hover:text-foreground-muted transition-colors">
            {open ? <IconChevronDown size={9} /> : <IconChevronRight size={9} />}
          </button>
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          {/* Row 1: kw + weight + role + akl status */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono text-foreground font-medium truncate">{kw.kw || <span className="text-foreground-dim italic">untitled</span>}</span>
            {kw.label && <span className="text-[8px] text-foreground-muted truncate">— {kw.label}</span>}
            <div className="flex items-center gap-1 ml-auto shrink-0">
              {/* Weight */}
              <div className="flex gap-0.5" title={`Weight: ${kw.weight}/5`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <button key={i} onClick={() => onChange({ ...kw, weight: i + 1 })}
                    className="w-3 h-1 transition-colors hover:opacity-80"
                    style={{ backgroundColor: i < kw.weight ? "#00C8FF" : "#2A2A2E" }} />
                ))}
              </div>
              <span className="text-[7px] font-mono text-foreground-dim">w{kw.weight}</span>
              {/* Role */}
              <span className={cn("text-[7px] font-mono border px-1.5 py-px", ROLE_COLOR[primaryRole])}>{primaryRole}</span>
              {/* AKL status */}
              <span className={cn("text-[7px] font-mono border px-1.5 py-px", AKL_STATUS_STYLE[aklStatus])}>
                {aklStatus === "approved" ? "✓ AKL" : aklStatus === "rejected" ? "✗ REJ" : "· PENDING"}
              </span>
            </div>
          </div>

          {/* Row 2: description */}
          {kw.description && (
            <p className="text-[8px] font-mono text-foreground-muted leading-snug line-clamp-1">{kw.description}</p>
          )}

          {/* Row 3: layers + injection + scope */}
          <div className="flex items-center gap-1 flex-wrap">
            {(kw.layers ?? []).length > 0 ? (
              <>
                <span className="text-[7px] font-mono text-foreground-dim/40">layer</span>
                {(kw.layers ?? []).map(l => (
                  <span key={l} className={cn("text-[7px] font-mono border px-1 leading-[14px]", LAYER_COLOR[l] ?? "text-foreground-dim border-border")}>{l}</span>
                ))}
              </>
            ) : (
              <span className="text-[7px] font-mono text-foreground-dim/30 italic">no layer</span>
            )}
            {kw.injection_point && (
              <span className="text-[7px] font-mono border border-border-subtle text-foreground-dim px-1 leading-[14px] ml-1">
                inject:{kw.injection_point}
              </span>
            )}
            {kw.scope && kw.scope !== "global" && (
              <span className="text-[7px] font-mono border border-warning/30 text-warning/70 px-1 leading-[14px]">{kw.scope}</span>
            )}
            {kw.always_include && <span className="text-[7px] font-mono text-success/70">always</span>}
            {kw.sensitive && <span className="text-[7px] font-mono text-warning/70">sensitive</span>}
          </div>

          {/* Row 4: suggests */}
          {(kw.suggests ?? []).length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              <span className="text-[7px] font-mono text-foreground-dim/40">→</span>
              {kw.suggests.slice(0, 4).map(s => (
                <span key={s} className="text-[7px] font-mono text-foreground-dim border border-border-subtle px-1 leading-[14px]">{s}</span>
              ))}
              {kw.suggests.length > 4 && <span className="text-[7px] font-mono text-foreground-dim/40">+{kw.suggests.length - 4}</span>}
            </div>
          )}
        </div>

        {/* Quick approve / delete */}
        <div className="flex flex-col gap-1 shrink-0">
          <button
            onClick={() => onChange({ ...kw, akl_status: aklStatus === "approved" ? "pending" : "approved" })}
            className={cn("w-5 h-5 flex items-center justify-center border transition-colors",
              aklStatus === "approved" ? "border-success/40 text-success bg-success/10" : "border-border text-foreground-dim hover:border-success/40 hover:text-success"
            )}
          ><IconCheck size={8} /></button>
          <button onClick={onDelete} className="w-5 h-5 flex items-center justify-center border border-border text-foreground-dim hover:text-error hover:border-error/40 transition-colors">
            <IconTrash size={8} />
          </button>
        </div>
      </div>

      {/* ── Expanded edit form ── */}
      {open && (
        <div className="border-t border-border-subtle px-3 py-4 space-y-3 bg-background/50">

          {/* Identity */}
          <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest mb-1">Identity</div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-os-title-sm text-foreground-dim block mb-1">KEYWORD ID</label>
              <input value={kw.kw} onChange={e => onChange({ ...kw, kw: e.target.value })}
                className="w-full h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground focus:outline-none focus:border-foreground-muted" />
            </div>
            <div>
              <label className="text-os-title-sm text-foreground-dim block mb-1">LABEL (human name)</label>
              <input value={kw.label ?? ""} onChange={e => onChange({ ...kw, label: e.target.value })}
                placeholder="e.g. Brand Voice"
                className="w-full h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted" />
            </div>
          </div>
          <div>
            <label className="text-os-title-sm text-foreground-dim block mb-1">DESCRIPTION</label>
            <input value={kw.description} onChange={e => onChange({ ...kw, description: e.target.value })}
              className="w-full h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground focus:outline-none focus:border-foreground-muted" />
          </div>

          {/* Content */}
          <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest pt-1">Content</div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-os-title-sm text-foreground-dim">CONTENT (injected into agent prompt)</label>
              <div className="flex items-center gap-1.5">
              {/* Generate button */}
              <button
                onClick={handleGenerate}
                disabled={generating || !kw.kw}
                className={cn(
                  "flex items-center gap-1 h-6 px-2 border text-[8px] font-mono transition-colors",
                  generating
                    ? "border-primary/40 text-primary/60"
                    : "border-primary/30 text-primary hover:border-primary hover:bg-primary/5",
                  "disabled:opacity-40",
                )}
              >
                {generating
                  ? <><IconLoader size={8} className="animate-spin" /> Generating…</>
                  : <><span className="text-[9px]">✦</span> Generate</>}
              </button>
              {/* Insert reference button */}
              <div className="relative">
                <button
                  onClick={() => { setShowRefPicker(p => !p); setRefSearch(""); }}
                  className="flex items-center gap-1 h-6 px-2 border border-border text-[8px] font-mono text-foreground-dim hover:text-primary hover:border-primary/40 transition-colors"
                >
                  <IconPlus size={8} /> Insert ref
                </button>
                {showRefPicker && (
                  <div className="absolute right-0 top-7 z-20 w-72 bg-surface border border-border shadow-lg">
                    {/* Tabs */}
                    <div className="flex border-b border-border-subtle">
                      {(["keywords", "concepts"] as const).map(t => (
                        <button key={t} onClick={() => setRefTab(t)}
                          className={cn("flex-1 text-[8px] font-mono py-1.5 transition-colors",
                            refTab === t ? "text-primary border-b-2 border-primary" : "text-foreground-dim hover:text-foreground-muted border-b-2 border-transparent"
                          )}>{t}</button>
                      ))}
                    </div>
                    <div className="px-2 py-1.5 border-b border-border-subtle">
                      <input autoFocus value={refSearch} onChange={e => setRefSearch(e.target.value)}
                        placeholder={refTab === "keywords" ? "Search keywords…" : "Search concepts…"}
                        className="w-full bg-background border border-border px-2 h-6 text-[9px] font-mono text-foreground placeholder:text-foreground-dim focus:outline-none" />
                    </div>
                    <div className="max-h-52 overflow-y-auto">
                      {refTab === "keywords"
                        ? allKeywords
                            .filter(k => k.kw !== kw.kw && (!refSearch ||
                              k.kw.toLowerCase().includes(refSearch.toLowerCase()) ||
                              (k.label ?? "").toLowerCase().includes(refSearch.toLowerCase())))
                            .slice(0, 30)
                            .map(k => (
                              <button key={k.kw} onClick={() => {
                                  const ref = `[${k.label || k.kw}:${k.kw}]`;
                                  const el = contentRef.current;
                                  const cur = kw.content ?? "";
                                  if (el) {
                                    const s = el.selectionStart ?? cur.length;
                                    const e2 = el.selectionEnd ?? s;
                                    onChange({ ...kw, content: cur.slice(0, s) + ref + cur.slice(e2) });
                                  } else onChange({ ...kw, content: cur + ref });
                                  setShowRefPicker(false);
                                }}
                                className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-surface-raised transition-colors text-left">
                                <div className={cn("w-1 h-1 rounded-full shrink-0",
                                  k.akl_status === "approved" ? "bg-success" : k.akl_status === "rejected" ? "bg-error" : "bg-border")} />
                                <span className="text-[8px] font-mono text-foreground-dim shrink-0">#kw</span>
                                <span className="text-[9px] font-mono text-foreground truncate flex-1">{k.kw}</span>
                                {k.label && <span className="text-[7px] text-foreground-dim/60 truncate">{k.label}</span>}
                              </button>
                            ))
                        : allConcepts
                            .filter(c => (!refSearch ||
                              c.concept_id.toLowerCase().includes(refSearch.toLowerCase()) ||
                              c.label.toLowerCase().includes(refSearch.toLowerCase())))
                            .sort((a, b) => (priorities.get(a.concept_id) ?? 0) - (priorities.get(b.concept_id) ?? 0))
                            .slice(0, 30)
                            .map(c => {
                              const p = priorities.get(c.concept_id) ?? 0;
                              return (
                                <button key={c.concept_id} onClick={() => {
                                    const ref = `[${c.label || c.concept_id}:concept:${c.concept_id}]`;
                                    const el = contentRef.current;
                                    const cur = kw.content ?? "";
                                    if (el) {
                                      const s = el.selectionStart ?? cur.length;
                                      const e2 = el.selectionEnd ?? s;
                                      onChange({ ...kw, content: cur.slice(0, s) + ref + cur.slice(e2) });
                                    } else onChange({ ...kw, content: cur + ref });
                                    setShowRefPicker(false);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-surface-raised transition-colors text-left">
                                  <span className={cn("text-[7px] font-mono border px-1 shrink-0",
                                    PRIORITY_COLOR[p] ?? "text-foreground-dim border-border")}>P{p}</span>
                                  <div className={cn("w-1 h-1 rounded-full shrink-0",
                                    c.status === "approved" ? "bg-success" : c.status === "modified" ? "bg-primary" : "bg-border")} />
                                  <span className="text-[9px] font-mono text-foreground truncate flex-1">{c.concept_id}</span>
                                  {c.label && <span className="text-[7px] text-foreground-dim/60 truncate">{c.label}</span>}
                                </button>
                              );
                            })
                      }
                    </div>
                    <div className="px-2 py-1 border-t border-border-subtle">
                      <span className="text-[7px] font-mono text-foreground-dim/40">
                        {refTab === "keywords" ? "→ [Label:keyword-id]" : "→ [Label:concept:concept-id]"}
                      </span>
                    </div>
                  </div>
                )}
              </div>
              </div>{/* end button group */}
            </div>
            {genError && (
              <p className="text-[8px] font-mono text-error/80 border border-error/20 px-2 py-1">{genError}</p>
            )}
            <textarea
              ref={contentRef}
              value={kw.content ?? ""}
              onChange={e => onChange({ ...kw, content: e.target.value })}
              rows={4}
              placeholder={"Write content and reference other keywords using [Label:keyword-id]\ne.g. The brand voice defined in [Brand Voice:brand-voice] must align with [Brand Prism:brand-prism]."}
              className="w-full bg-background border border-border px-2 py-1.5 text-[9px] font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted resize-none"
            />
            {/* Live prompt preview */}
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-os-title-sm text-foreground-dim">PROMPT PREVIEW</span>
                <span className="text-[7px] font-mono text-foreground-dim/40">— references resolved</span>
              </div>
              <PromptPreview content={kw.content ?? ""} allKeywords={allKeywords} allConcepts={allConcepts} />
            </div>
          </div>

          {/* Routing */}
          <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest pt-1">Routing & Injection</div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-os-title-sm text-foreground-dim block mb-1">WEIGHT (1–5)</label>
              <div className="flex gap-1 h-7 items-center">
                {Array.from({ length: 5 }).map((_, i) => (
                  <button key={i} onClick={() => onChange({ ...kw, weight: i + 1 })}
                    className="flex-1 h-5 border border-border-subtle hover:opacity-80 transition-colors flex items-center justify-center"
                    style={{ backgroundColor: i < kw.weight ? "#00C8FF22" : "#1C1C1F", borderColor: i < kw.weight ? "#00C8FF44" : undefined }}>
                    <span className="text-[7px] font-mono" style={{ color: i < kw.weight ? "#00C8FF" : "#52525B" }}>{i + 1}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-os-title-sm text-foreground-dim block mb-1">INJECTION POINT</label>
              <select value={kw.injection_point ?? "context"} onChange={e => onChange({ ...kw, injection_point: e.target.value })}
                className="w-full h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground focus:outline-none appearance-none">
                {INJECTION_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <ChipInput label="LAYERS" values={kw.layers ?? []} onChange={v => onChange({ ...kw, layers: v })} options={LAYER_OPTIONS} />
            <ChipInput label="ROLES" values={kw.defaultRoles} onChange={v => onChange({ ...kw, defaultRoles: v })} options={ROLE_OPTIONS} />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Toggle value={kw.always_include ?? false} onChange={v => onChange({ ...kw, always_include: v })} label="Always include" />
            <Toggle value={kw.can_generate ?? false} onChange={v => onChange({ ...kw, can_generate: v })} label="AI can generate" />
            <Toggle value={kw.sensitive ?? false} onChange={v => onChange({ ...kw, sensitive: v })} label="Sensitive" />
            <Toggle value={kw.locked ?? false} onChange={v => onChange({ ...kw, locked: v })} label="Locked" />
          </div>

          {/* Access control */}
          <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest pt-1">Access Control</div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-os-title-sm text-foreground-dim block mb-1">SCOPE</label>
              <select value={kw.scope ?? "global"} onChange={e => onChange({ ...kw, scope: e.target.value })}
                className="w-full h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground focus:outline-none appearance-none">
                {SCOPE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="text-os-title-sm text-foreground-dim block mb-1">SOURCE</label>
              <select value={kw.source ?? "human"} onChange={e => onChange({ ...kw, source: e.target.value as KwMeta["source"] })}
                className="w-full h-7 bg-background border border-border px-2 text-[9px] font-mono text-foreground focus:outline-none appearance-none">
                {SOURCE_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          </div>
          <ChipInput label="DOMAIN LOCK (blank = all domains)" values={kw.domain_lock ?? []} onChange={v => onChange({ ...kw, domain_lock: v })} />

          {/* Graph */}
          <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest pt-1">Knowledge Graph</div>
          <ChipInput label="SUGGESTS (related keywords)" values={kw.suggests ?? []} onChange={v => onChange({ ...kw, suggests: v })} />

          {/* AKL approval */}
          <div className="text-[8px] font-mono text-foreground-dim/50 uppercase tracking-widest pt-1">AKL Status</div>
          <div className="flex items-center gap-2">
            {(["pending", "approved", "rejected"] as const).map(s => (
              <button key={s} onClick={() => onChange({ ...kw, akl_status: s })}
                className={cn("h-7 px-3 border text-[9px] font-mono transition-colors",
                  kw.akl_status === s ? AKL_STATUS_STYLE[s] : "border-border text-foreground-dim hover:text-foreground-muted"
                )}>
                {s === "approved" ? "✓ Approve to AKL" : s === "rejected" ? "✗ Reject" : "· Pending"}
              </button>
            ))}
          </div>

        </div>
      )}
    </div>
  );
}

// ── Detail panel ───────────────────────────────────────────────────────────────

function DetailPanel({
  concept,
  allConcepts,
  onSave,
  onApprove,
  onDelete,
  saving,
}: {
  concept: Concept;
  allConcepts: Concept[];
  onSave: (updated: Concept) => void;
  onApprove: () => void;
  onDelete: () => void;
  saving: boolean;
}) {
  const [draft, setDraft] = useState<Concept>(concept);
  const prevId = useRef(concept.id);

  // Reset draft when selected concept changes
  useEffect(() => {
    if (concept.id !== prevId.current) {
      setDraft(concept);
      prevId.current = concept.id;
    }
  }, [concept]);

  function updateKw(i: number, updated: KwMeta) {
    const kws = [...draft.keywords];
    kws[i] = updated;
    setDraft({ ...draft, keywords: kws });
  }

  function deleteKw(i: number) {
    setDraft({ ...draft, keywords: draft.keywords.filter((_, j) => j !== i) });
  }

  function addKw() {
    setDraft({
      ...draft,
      keywords: [
        ...draft.keywords,
        {
          kw: "", label: "", description: "", content: "",
          weight: 3, defaultRoles: ["context"], layers: [],
          injection_point: "context", always_include: false,
          scope: "global", domain_lock: [], sensitive: false, locked: false,
          can_generate: false, akl_status: "pending", source: "human", suggests: [],
        },
      ],
    });
  }

  const isDirty = JSON.stringify(draft) !== JSON.stringify(concept);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-os-title-sm text-foreground-dim">CONCEPT</span>
          <span className={cn("text-[8px] font-mono border px-1.5 py-0.5", STATUS_STYLE[draft.status])}>
            {draft.status.toUpperCase()}
          </span>
          {isDirty && (
            <span className="text-[8px] font-mono text-foreground-dim border border-border px-1.5 py-0.5">UNSAVED</span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={onDelete}
            className="h-7 px-3 border border-border text-[9px] font-mono text-foreground-dim hover:text-error hover:border-error/40 transition-colors"
          >
            Delete
          </button>
          <button
            onClick={onApprove}
            disabled={saving}
            className="h-7 px-3 border border-success/40 text-[9px] font-mono text-success hover:bg-success/10 transition-colors disabled:opacity-40"
          >
            <IconCheck size={9} className="inline mr-1" />Approve
          </button>
          <button
            onClick={() => onSave(draft)}
            disabled={!isDirty || saving}
            className="h-7 px-3 bg-foreground text-background text-[9px] font-mono disabled:opacity-30 hover:bg-foreground/90 transition-colors"
          >
            {saving ? <IconLoader size={9} className="inline animate-spin mr-1" /> : null}
            Save
          </button>
        </div>
      </div>

      {/* Scrollable form */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {/* Identity row */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-os-title-sm text-foreground-dim block mb-1">CONCEPT ID</label>
            <input
              value={draft.concept_id}
              onChange={e => setDraft({ ...draft, concept_id: e.target.value })}
              className="w-full h-8 bg-background border border-border px-2.5 text-body-sm font-mono text-foreground focus:outline-none focus:border-foreground-muted"
            />
          </div>
          <div>
            <label className="text-os-title-sm text-foreground-dim block mb-1">LABEL</label>
            <input
              value={draft.label}
              onChange={e => setDraft({ ...draft, label: e.target.value })}
              className="w-full h-8 bg-background border border-border px-2.5 text-body-sm text-foreground focus:outline-none focus:border-foreground-muted"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-os-title-sm text-foreground-dim block mb-1">DESCRIPTION</label>
          <textarea
            value={draft.description}
            onChange={e => setDraft({ ...draft, description: e.target.value })}
            rows={3}
            className="w-full bg-background border border-border px-2.5 py-2 text-body-sm font-mono text-foreground focus:outline-none focus:border-foreground-muted resize-none"
          />
        </div>

        {/* Parent */}
        <div>
          <label className="text-os-title-sm text-foreground-dim block mb-1">PARENT CONCEPT</label>
          <select
            value={draft.parent ?? ""}
            onChange={e => setDraft({ ...draft, parent: e.target.value || null })}
            className="w-full h-8 bg-background border border-border px-2.5 text-body-sm font-mono text-foreground focus:outline-none appearance-none"
          >
            <option value="">— none (root) —</option>
            {allConcepts
              .filter(c => c.concept_id !== draft.concept_id)
              .map(c => (
                <option key={c.concept_id} value={c.concept_id}>{c.concept_id}</option>
              ))}
          </select>
        </div>

        {/* Requires (explicit deps beyond parent) */}
        <ChipInput
          label="REQUIRES (explicit dependencies)"
          values={draft.requires ?? []}
          onChange={v => setDraft({ ...draft, requires: v })}
          options={allConcepts.filter(c => c.concept_id !== draft.concept_id).map(c => c.concept_id)}
        />

        {/* Domains + Layers + Roles */}
        <div className="grid grid-cols-3 gap-3">
          <ChipInput
            label="DOMAINS"
            values={draft.domains}
            onChange={v => setDraft({ ...draft, domains: v })}
          />
          <ChipInput
            label="LAYERS"
            values={draft.layers}
            onChange={v => setDraft({ ...draft, layers: v })}
            options={LAYER_OPTIONS}
          />
          <ChipInput
            label="DEFAULT ROLES"
            values={draft.defaultRoles}
            onChange={v => setDraft({ ...draft, defaultRoles: v })}
            options={ROLE_OPTIONS}
          />
        </div>

        {/* Keywords */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-os-title-sm text-foreground-dim">
              KEYWORDS <span className="text-foreground-dim/50">({draft.keywords.length})</span>
            </label>
            <button
              onClick={addKw}
              className="flex items-center gap-1 text-[9px] font-mono text-foreground-dim border border-border-subtle px-2 py-1 hover:text-foreground hover:border-border transition-colors"
            >
              <IconPlus size={9} /> Add keyword
            </button>
          </div>
          <div className="space-y-1">
            {draft.keywords.map((kw, i) => (
              <KwRow
                key={`${kw.kw}-${i}`}
                kw={kw}
                index={i}
                onChange={u => updateKw(i, u)}
                onDelete={() => deleteKw(i)}
                allKeywords={allConcepts.flatMap(c => c.keywords)}
                allConcepts={allConcepts}
                concept={draft}
              />
            ))}
            {draft.keywords.length === 0 && (
              <p className="text-[9px] font-mono text-foreground-dim text-center py-4 border border-dashed border-border">
                No keywords — add one above
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Concept list row ───────────────────────────────────────────────────────────

const LAYER_COLOR: Record<string, string> = {
  foundation: "text-foreground-dim border-border",
  strategy:   "text-warning/80 border-warning/30",
  execution:  "text-primary/80 border-primary/30",
  monitoring: "text-foreground-muted border-border",
  growth:     "text-success/80 border-success/30",
  innovation: "text-primary border-primary/40",
};

function ConceptRow({
  concept, selected, onSelect, onApprove, onDelete, priority,
}: {
  concept: Concept;
  selected: boolean;
  onSelect: () => void;
  onApprove: () => void;
  onDelete: () => void;
  priority: number;
}) {
  return (
    <div
      onClick={onSelect}
      className={cn(
        "flex items-start gap-2.5 px-3 py-3 cursor-pointer border-b border-border-subtle transition-colors group",
        selected ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-surface-raised border-l-2 border-l-transparent",
      )}
    >
      {/* Priority + status */}
      <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
        <span className={cn("text-[8px] font-mono border px-1 leading-[14px]",
          PRIORITY_COLOR[priority] ?? "text-foreground-dim border-border"
        )}>P{priority}</span>
        <div className={cn("w-1 h-1 rounded-full mt-0.5",
          concept.status === "approved" ? "bg-success" :
          concept.status === "modified" ? "bg-primary" : "bg-border"
        )} />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-1">
        {/* Row 1: concept_id + parent chain */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-mono text-foreground font-medium truncate">{concept.concept_id}</span>
          {concept.parent && (
            <span className="text-[7px] font-mono text-foreground-dim/40 shrink-0">← {concept.parent}</span>
          )}
          {(concept.requires ?? []).map(r => (
            <span key={r} className="text-[7px] font-mono text-warning/60 border border-warning/20 px-0.5 leading-[14px]">needs {r}</span>
          ))}
        </div>

        {/* Row 2: human label */}
        <p className="text-[9px] text-foreground-muted leading-tight truncate">{concept.label}</p>

        {/* Row 3: description excerpt */}
        {concept.description && (
          <p className="text-[8px] font-mono text-foreground-dim leading-snug line-clamp-1 opacity-70">{concept.description}</p>
        )}

        {/* Row 4: domains + layers + kw count */}
        <div className="flex items-center gap-1 flex-wrap pt-0.5">
          {concept.domains.map(d => (
            <span key={d} className="text-[7px] font-mono border border-primary/30 text-primary/70 px-1 leading-[14px]">{d}</span>
          ))}
          {concept.layers.map(l => (
            <span key={l} className={cn("text-[7px] font-mono border px-1 leading-[14px]", LAYER_COLOR[l] ?? "text-foreground-dim border-border")}>
              {l.slice(0, 3).toUpperCase()}
            </span>
          ))}
          {concept.defaultRoles.map(r => (
            <span key={r} className={cn("text-[7px] font-mono border px-1 leading-[14px]", ROLE_COLOR[r])}>
              {r}
            </span>
          ))}
          <span className="text-[7px] font-mono text-foreground-dim/50 ml-auto shrink-0">{concept.keywords.length} kw</span>
        </div>
      </div>

      {/* Quick actions */}
      <div className={cn("flex flex-col items-center gap-1 shrink-0 pt-0.5 transition-opacity", selected ? "opacity-100" : "opacity-0 group-hover:opacity-100")}>
        <button
          onClick={e => { e.stopPropagation(); onApprove(); }}
          className="w-5 h-5 flex items-center justify-center border border-success/40 text-success hover:bg-success/10 transition-colors"
        >
          <IconCheck size={8} />
        </button>
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className="w-5 h-5 flex items-center justify-center border border-border text-foreground-dim hover:text-error hover:border-error/40 transition-colors"
        >
          <IconTrash size={8} />
        </button>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ConceptsReviewPage() {
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [seeding,  setSeeding]  = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [domain,   setDomain]   = useState("ALL");
  const [search,   setSearch]   = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showNew,  setShowNew]  = useState(false);
  const [newId,    setNewId]    = useState("");

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/concepts");
      const data = await res.json();
      setConcepts(Array.isArray(data) ? data : []);
    } catch {
      setConcepts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Seed from keyword-graph.ts
  async function handleSeed() {
    setSeeding(true);
    try {
      const res = await fetch("/api/concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed" }),
      });
      await res.json();
      await fetchAll();
    } finally {
      setSeeding(false);
    }
  }

  // Save / update
  async function handleSave(updated: Concept) {
    setSaving(true);
    try {
      const res = await fetch(`/api/concepts/${updated.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      const data = await res.json();
      setConcepts(prev => prev.map(c => c.id === updated.id ? { ...data, id: data.id ?? updated.id } : c));
    } finally {
      setSaving(false);
    }
  }

  // Approve
  async function handleApprove(id: string) {
    setSaving(true);
    try {
      const res = await fetch(`/api/concepts/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "approved" }),
      });
      const data = await res.json();
      setConcepts(prev => prev.map(c => c.id === id ? { ...c, status: data.status } : c));
    } finally {
      setSaving(false);
    }
  }

  // Delete
  async function handleDelete(id: string) {
    try {
      await fetch(`/api/concepts/${id}`, { method: "DELETE" });
      setConcepts(prev => prev.filter(c => c.id !== id));
      if (selectedId === id) setSelectedId(null);
    } catch { /* */ }
  }

  // Create new
  async function handleCreate() {
    if (!newId.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/concepts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concept_id: newId.trim(), label: "", description: "", domains: [], layers: [], defaultRoles: ["context"], keywords: [] }),
      });
      const data = await res.json();
      setConcepts(prev => [...prev, data]);
      setSelectedId(data.id);
      setShowNew(false);
      setNewId("");
    } finally {
      setSaving(false);
    }
  }

  // Filtered list
  const filtered = concepts.filter(c => {
    if (domain !== "ALL" && !c.domains.includes(domain)) return false;
    if (search) {
      const q = search.toLowerCase();
      return c.concept_id.toLowerCase().includes(q)
        || c.label.toLowerCase().includes(q)
        || c.keywords.some(k => k.kw.toLowerCase().includes(q));
    }
    return true;
  });

  const priorities = computePriorities(concepts);
  const selected = concepts.find(c => c.id === selectedId) ?? null;

  // Stats
  const approved = concepts.filter(c => c.status === "approved").length;
  const modified  = concepts.filter(c => c.status === "modified").length;
  const pending   = concepts.filter(c => c.status === "pending").length;

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Builder", href: "/dashboard/builder" },
          { label: "Concept Review" },
        ]} />

        {/* Top bar */}
        <div className="border-b border-border bg-surface shrink-0 px-5 py-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-os-title-lg text-foreground tracking-widest">CONCEPT REVIEW</h1>
              <p className="text-[9px] font-mono text-foreground-dim mt-0.5">
                {concepts.length} total · {approved} approved · {modified} modified · {pending} pending
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSeed}
                disabled={seeding}
                className="h-8 px-4 border border-border text-label-sm font-mono text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
              >
                {seeding ? <IconLoader size={11} className="inline animate-spin mr-1.5" /> : null}
                {seeding ? "Syncing…" : concepts.length === 0 ? "Load from keyword-graph.ts" : "Sync & backfill keywords"}
              </button>
              <button
                onClick={() => setShowNew(true)}
                className="flex items-center gap-1.5 h-8 px-3 border border-border text-label-sm font-mono text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
              >
                <IconPlus size={11} /> New concept
              </button>
            </div>
          </div>

          {/* AKL progress */}
          {concepts.length > 0 && (
            <div className="w-full h-1 bg-border mb-3 overflow-hidden">
              <div className="h-full bg-success transition-all" style={{ width: `${(approved / concepts.length) * 100}%` }} />
            </div>
          )}

          {/* Domain tabs */}
          <div className="flex items-center gap-0 border-b border-border-subtle">
            {DOMAIN_TABS.map(tab => (
              <button
                key={tab.code}
                onClick={() => setDomain(tab.code)}
                className={cn(
                  "text-[9px] font-mono px-3 py-1.5 border-b-2 transition-colors whitespace-nowrap",
                  domain === tab.code
                    ? "border-primary text-primary"
                    : "border-transparent text-foreground-dim hover:text-foreground-muted",
                )}
              >
                {tab.label}
                {tab.code !== "ALL" && (
                  <span className="ml-1 text-foreground-dim/50">
                    ({concepts.filter(c => c.domains.includes(tab.code)).length})
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Split panes */}
        <div className="flex-1 flex overflow-hidden">

          {/* ── Left: concept list ── */}
          <div className="w-[340px] shrink-0 flex flex-col border-r border-border overflow-hidden">
            {/* Search */}
            <div className="px-3 py-2 border-b border-border-subtle bg-surface shrink-0">
              <div className="relative">
                <IconSearch size={10} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-foreground-dim" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search concepts or keywords…"
                  className="w-full h-7 bg-background border border-border pl-7 pr-3 text-[9px] font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted"
                />
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <IconLoader size={14} className="text-foreground-dim animate-spin" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <span className="text-[9px] font-mono text-foreground-dim">
                    {concepts.length === 0 ? "No concepts loaded" : "No match"}
                  </span>
                  {concepts.length === 0 && (
                    <button
                      onClick={handleSeed}
                      disabled={seeding}
                      className="text-[9px] font-mono text-primary/70 hover:text-primary transition-colors"
                    >
                      Load from keyword-graph.ts →
                    </button>
                  )}
                </div>
              ) : (
                [...filtered]
                  .sort((a, b) => (priorities.get(a.concept_id) ?? 1) - (priorities.get(b.concept_id) ?? 1))
                  .map(c => (
                  <ConceptRow
                    key={c.id}
                    concept={c}
                    priority={priorities.get(c.concept_id) ?? 1}
                    selected={c.id === selectedId}
                    onSelect={() => setSelectedId(c.id)}
                    onApprove={() => handleApprove(c.id)}
                    onDelete={() => handleDelete(c.id)}
                  />
                ))
              )}
            </div>

            {/* Count footer */}
            <div className="border-t border-border-subtle px-3 py-1.5 bg-surface shrink-0">
              <span className="text-[8px] font-mono text-foreground-dim">
                {filtered.length} of {concepts.length} concepts
              </span>
            </div>
          </div>

          {/* ── Right: detail panel ── */}
          <div className="flex-1 overflow-hidden">
            {selected ? (
              <DetailPanel
                key={selected.id}
                concept={selected}
                allConcepts={concepts}
                onSave={handleSave}
                onApprove={() => handleApprove(selected.id)}
                onDelete={() => handleDelete(selected.id)}
                saving={saving}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <IconEdit size={20} className="text-foreground-dim/30" />
                <span className="text-[9px] font-mono text-foreground-dim">Select a concept to edit</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* New concept modal */}
      {showNew && (
        <>
          <div className="fixed inset-0 z-40 bg-background/60" onClick={() => setShowNew(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-[400px] bg-surface border border-border p-5">
              <h2 className="text-module-sm text-foreground mb-4">New Concept</h2>
              <label className="text-os-title-sm text-foreground-dim block mb-1">CONCEPT ID</label>
              <input
                value={newId}
                onChange={e => setNewId(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleCreate(); }}
                placeholder="e.g. brand-refresh"
                autoFocus
                className="w-full h-9 bg-background border border-border px-3 text-body-sm font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted mb-4"
              />
              <div className="flex items-center justify-end gap-2">
                <button onClick={() => setShowNew(false)} className="h-8 px-4 border border-border text-label-sm text-foreground-dim">Cancel</button>
                <button onClick={handleCreate} disabled={!newId.trim() || saving} className="h-8 px-4 bg-foreground text-background text-label-sm font-mono disabled:opacity-40">
                  Create
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
