"use client";

import { useState, useCallback, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  IconCheck, IconLoader, IconZap, IconRefresh, IconSend, IconLock,
  IconChevronDown, IconEdit, IconX, IconCopy, IconSparkles, IconAlertCircle,
} from "@/components/icons";
import type { ConceptNode } from "@/lib/builder/keyword-graph";

// ── Prerequisites per concept — what must be approved before producing ───────

const PREREQUISITES: Record<string, Array<{ conceptId: string; label: string; required: boolean }>> = {
  "content-format-system": [
    { conceptId: "brand-identity", label: "Brand Brief", required: true },
    { conceptId: "brand-voice", label: "Brand Voice", required: true },
    { conceptId: "brand-messaging", label: "Messaging Framework", required: false },
    { conceptId: "editorial-standards", label: "Editorial Standards", required: false },
  ],
  "verbal-identity": [
    { conceptId: "brand-identity", label: "Brand Brief", required: true },
    { conceptId: "brand-purpose", label: "Brand Purpose", required: false },
    { conceptId: "audience-profile", label: "Audience Profile", required: false },
  ],
  "brand-avatar": [
    { conceptId: "brand-identity", label: "Brand Brief", required: true },
    { conceptId: "brand-voice", label: "Brand Voice", required: true },
    { conceptId: "audience-profile", label: "Audience Profile", required: false },
  ],
  "sonic-identity": [
    { conceptId: "brand-identity", label: "Brand Brief", required: true },
    { conceptId: "brand-voice", label: "Brand Voice", required: true },
  ],
  "employer-brand-activation": [
    { conceptId: "brand-identity", label: "Brand Brief", required: true },
    { conceptId: "employer-brand", label: "Employer Brand", required: true },
  ],
  default: [
    { conceptId: "brand-identity", label: "Brand Brief", required: true },
    { conceptId: "brand-voice", label: "Brand Voice", required: false },
  ],
};

// ── Content type templates per concept ──────────────────────────────────────

interface ContentType {
  id: string;
  label: string;
  description: string;
  prompt: string;
}

const CONTENT_TYPES: Record<string, ContentType[]> = {
  default: [
    { id: "full", label: "Full Document", description: "Complete, structured output", prompt: "Create a comprehensive, well-structured document for" },
    { id: "summary", label: "Executive Summary", description: "Concise summary for stakeholders", prompt: "Create a concise executive summary for" },
    { id: "checklist", label: "Checklist", description: "Actionable checklist format", prompt: "Create an actionable checklist for" },
  ],
  "content-format-system": [
    { id: "brief", label: "Brief Template", description: "Reusable brief format", prompt: "Create a reusable brief template format for" },
    { id: "email", label: "Email Template", description: "Brand-aligned email format", prompt: "Create a brand-aligned email template for" },
    { id: "social", label: "Social Post Format", description: "Platform-specific social format", prompt: "Create a social media post format for" },
    { id: "press", label: "Press Release", description: "Press release template", prompt: "Create a press release template for" },
    { id: "case-study", label: "Case Study", description: "Case study structure", prompt: "Create a case study template for" },
    { id: "blog", label: "Blog Post", description: "Blog article structure", prompt: "Create a blog post template for" },
  ],
  "brand-book": [
    { id: "brand-book-full", label: "Full Brand Book", description: "Complete brand book — text only, no visuals (visuals come from Visual Identity domain)", prompt: "Compile a comprehensive Brand Book document. Include: Brand Overview, Purpose & Values, Voice & Tone Guide, Personality Profile, Messaging Framework, Audience Profile, Brand Guidelines & Rules, Content Standards. TEXT ONLY — visual identity (colors, typography, logo) is handled in the Visual Identity domain. For" },
    { id: "brand-book-quick", label: "Quick Reference Card", description: "One-page brand cheat sheet for the team", prompt: "Create a one-page Brand Quick Reference Card with the most important rules, voice guidelines, and dos/donts. Text only. For" },
    { id: "brand-book-onboarding", label: "Brand Onboarding Guide", description: "New team member brand intro", prompt: "Create a brand onboarding guide for new team members. Cover: who we are, how we sound, what we never do, key messages. Text only. For" },
  ],
  "verbal-identity": [
    { id: "voice-card", label: "Voice Card", description: "One-page voice quick reference", prompt: "Create a one-page brand voice reference card for" },
    { id: "copy-samples", label: "Copy Samples", description: "Example copy in brand voice", prompt: "Write 5 copy samples in the approved brand voice for" },
    { id: "tone-matrix", label: "Tone Matrix", description: "Tone shifts by context and audience", prompt: "Create a tone-of-voice matrix showing how tone shifts across contexts for" },
    { id: "dos-donts", label: "Writing Do's & Don'ts", description: "Clear rules with examples", prompt: "Create a writing do's and don'ts guide with concrete examples for" },
  ],
  "brand-avatar": [
    { id: "character-sheet", label: "Character Sheet", description: "Full character description", prompt: "Create a detailed brand avatar character sheet for" },
    { id: "usage-guide", label: "Usage Guide", description: "When and how to use the avatar", prompt: "Create an avatar usage guide for" },
  ],
  "sonic-identity": [
    { id: "sonic-brief", label: "Sonic Brief", description: "Brief for audio production", prompt: "Create a sonic identity brief for" },
    { id: "voice-spec", label: "Voiceover Spec", description: "Casting specification", prompt: "Create a voiceover casting specification for" },
  ],
};

function getContentTypes(conceptId: string): ContentType[] {
  return CONTENT_TYPES[conceptId] || CONTENT_TYPES.default;
}

function getPrerequisites(conceptId: string) {
  return PREREQUISITES[conceptId] || PREREQUISITES.default;
}

// ── Types ───────────────────────────────────────────────────────────────────

interface Version {
  id: string;
  content: string;
  selected: boolean;
}

interface ProduceRendererProps {
  concept: ConceptNode;
  versions: Version[];
  briefContext: string;
  onGenerate: (prompt: string) => Promise<void>;
  onSelect: (versionId: string) => void;
  onPublish: (versionId: string) => Promise<void>;
  generating: boolean;
  locked?: boolean;
  lockReason?: string;
  /** Map of concept ID → status for prerequisite checking */
  conceptStatuses?: Record<string, string>;
}

// ── Main Component ──────────────────────────────────────────────────────────

export function ProduceRenderer({
  concept, versions, briefContext, onGenerate, onSelect, onPublish,
  generating, locked, lockReason, conceptStatuses = {},
}: ProduceRendererProps) {
  const [customPrompt, setCustomPrompt] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [showTypes, setShowTypes] = useState(true);
  const [publishing, setPublishing] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [improving, setImproving] = useState<string | null>(null);

  const contentTypes = getContentTypes(concept.id);
  const prerequisites = getPrerequisites(concept.id);
  const selected = versions.find(v => v.selected);

  // Check prerequisites
  const prereqStatus = useMemo(() => {
    return prerequisites.map(p => ({
      ...p,
      done: conceptStatuses[p.conceptId] === "approved" || !!briefContext,
    }));
  }, [prerequisites, conceptStatuses, briefContext]);

  const requiredMissing = prereqStatus.filter(p => p.required && !p.done);
  const optionalMissing = prereqStatus.filter(p => !p.required && !p.done);
  const allRequiredMet = requiredMissing.length === 0;

  // ── Improve a version ─────────────────────────────────────────
  const handleImprove = useCallback(async (version: Version) => {
    if (improving) return;
    setImproving(version.id);
    try {
      const r = await fetch("/api/studio/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: version.content, field: concept.label }),
      });
      if (r.ok) {
        const d = await r.json();
        if (d.improved) {
          await onGenerate(`Improve and refine this ${concept.label} content. Keep the structure but make it sharper and more brand-aligned:\n\n${version.content}`);
        }
      }
    } catch { /* silent */ } finally {
      setImproving(null);
    }
  }, [improving, concept.label, onGenerate]);

  const handleCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
  }, []);

  // ── Locked state ──────────────────────────────────────────────
  if (locked) {
    return (
      <div className="border border-border bg-surface p-6 flex items-center gap-3">
        <IconLock size={16} className="text-foreground-dim" />
        <div>
          <p className="text-body-sm text-foreground">This concept is locked</p>
          <p className="text-label-sm text-foreground-dim mt-0.5">{lockReason ?? "Complete strategy concepts first."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {/* ── Prerequisites ──────────────────────────────────────── */}
      <div className="border border-border bg-surface p-3 sm:p-4 space-y-3">
        <p className="text-os-title-sm text-foreground-dim">REQUIREMENTS</p>

        <div className="space-y-1.5">
          {prereqStatus.map(p => (
            <div key={p.conceptId} className="flex items-center gap-2">
              <div className={cn(
                "w-3.5 h-3.5 border flex items-center justify-center shrink-0",
                p.done ? "border-success/50 bg-success/10" : p.required ? "border-warning/50" : "border-border",
              )}>
                {p.done && <IconCheck size={8} className="text-success" />}
              </div>
              <span className={cn(
                "text-[11px]",
                p.done ? "text-foreground-muted" : p.required ? "text-warning" : "text-foreground-dim",
              )}>
                {p.label}
              </span>
              {p.required && !p.done && (
                <span className="text-[8px] font-mono text-warning border border-warning/30 px-1.5 py-px">REQUIRED</span>
              )}
              {!p.required && !p.done && (
                <span className="text-[8px] font-mono text-foreground-dim border border-border px-1.5 py-px">OPTIONAL</span>
              )}
              {p.done && (
                <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px">DONE</span>
              )}
            </div>
          ))}
        </div>

        {!allRequiredMet && (
          <div className="flex items-start gap-2 pt-2 border-t border-border">
            <IconAlertCircle size={12} className="text-warning shrink-0 mt-0.5" />
            <p className="text-[11px] text-warning">
              Complete the required items above before generating. The AI needs this context to produce brand-aligned content.
            </p>
          </div>
        )}

        {allRequiredMet && optionalMissing.length > 0 && (
          <p className="text-[10px] text-foreground-dim pt-1 border-t border-border">
            Optional items will enrich the output but aren&apos;t required to start.
          </p>
        )}
      </div>

      {/* ── Context bar ────────────────────────────────────────── */}
      {briefContext && (
        <div className="border border-border bg-surface px-4 py-2.5">
          <details>
            <summary className="flex items-center gap-2 cursor-pointer list-none text-[10px] font-mono text-foreground-dim uppercase tracking-wider">
              <IconChevronDown size={9} className="transition-transform [details[open]_&]:rotate-180" />
              Available Context
              <span className="text-[8px] text-foreground-dim/50 normal-case tracking-normal ml-1">from brief &amp; approved strategy</span>
            </summary>
            <p className="text-[11px] text-foreground-dim mt-2 whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto">{briefContext}</p>
          </details>
        </div>
      )}

      {/* ── Content type selector ──────────────────────────────── */}
      {showTypes && versions.length === 0 && !generating && (
        <div className="border border-border bg-surface p-4 space-y-3">
          <p className="text-os-title-sm text-foreground-dim">CHOOSE CONTENT TYPE</p>

          {/* Visual identity note for brand-book */}
          {concept.id === "brand-book" && (
            <div className="flex items-start gap-2 px-3 py-2 border border-border bg-background">
              <IconAlertCircle size={10} className="text-foreground-dim shrink-0 mt-0.5" />
              <p className="text-[10px] text-foreground-dim">
                Brand Book generates <strong className="text-foreground-muted">text content only</strong> — voice, messaging, guidelines, rules.
                Visual assets (logo, colors, typography) are produced in the <strong className="text-foreground-muted">Visual Identity</strong> domain.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {contentTypes.map(ct => (
              <button
                key={ct.id}
                onClick={() => { setSelectedType(ct.id); setCustomPrompt(""); }}
                disabled={!allRequiredMet}
                className={cn(
                  "text-left border p-3 transition-colors",
                  !allRequiredMet
                    ? "border-border text-foreground-dim/50 cursor-not-allowed"
                    : selectedType === ct.id
                      ? "border-primary/40 bg-primary/[0.03]"
                      : "border-border hover:border-foreground-dim/30",
                )}
              >
                <p className="text-[12px] text-foreground font-medium">{ct.label}</p>
                <p className="text-[10px] text-foreground-dim mt-0.5">{ct.description}</p>
              </button>
            ))}
          </div>

          {/* Custom prompt */}
          <textarea
            value={customPrompt}
            onChange={e => setCustomPrompt(e.target.value)}
            rows={2}
            disabled={!allRequiredMet}
            placeholder={selectedType
              ? `Add details for ${contentTypes.find(c => c.id === selectedType)?.label ?? "content"}...`
              : `Or describe exactly what you need for ${concept.label}...`
            }
            className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-none disabled:opacity-40"
          />

          {/* Generate */}
          <button
            onClick={() => {
              const typePrompt = selectedType
                ? contentTypes.find(c => c.id === selectedType)?.prompt ?? ""
                : "";
              const full = [typePrompt, concept.label, customPrompt].filter(Boolean).join(". ");
              onGenerate(full || `Create production-ready content for ${concept.label}`);
              setShowTypes(false);
            }}
            disabled={generating || !allRequiredMet}
            className={cn(
              "w-full flex items-center justify-center gap-2 py-2.5 border text-[12px] font-medium transition-colors",
              generating || !allRequiredMet
                ? "border-border text-foreground-dim cursor-not-allowed"
                : "border-primary text-primary hover:bg-primary/5",
            )}
          >
            {!allRequiredMet
              ? <><IconLock size={12} /> Complete requirements first</>
              : generating
                ? <><IconLoader size={12} className="animate-spin" /> Generating...</>
                : <><IconZap size={12} /> Generate {selectedType ? contentTypes.find(c => c.id === selectedType)?.label : "Content"}</>
            }
          </button>
        </div>
      )}

      {/* ── Generating state ───────────────────────────────────── */}
      {generating && versions.length === 0 && (
        <div className="border border-primary/20 bg-primary/[0.02] p-8 flex flex-col items-center gap-3">
          <IconLoader size={20} className="animate-spin text-primary" />
          <p className="text-body-sm text-foreground-muted">Generating versions...</p>
          <p className="text-[10px] font-mono text-foreground-dim">Using brand context + approved strategy</p>
        </div>
      )}

      {/* ── Versions ───────────────────────────────────────────── */}
      {versions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-os-title-sm text-foreground-dim">
              {versions.length} VERSION{versions.length > 1 ? "S" : ""} GENERATED
            </p>
            <button onClick={() => setShowTypes(true)}
              className="text-[10px] font-mono text-foreground-dim border border-border px-2.5 py-1 hover:text-foreground-muted transition-colors flex items-center gap-1">
              <IconRefresh size={9} /> New prompt
            </button>
          </div>

          {versions.map((v, i) => {
            const isEditing = editingId === v.id;
            return (
              <div key={v.id} className={cn("border transition-colors",
                v.selected ? "border-primary/40 bg-primary/[0.02]" : "border-border bg-surface hover:border-foreground-dim/20")}>
                <div className="flex items-center justify-between px-4 py-2 border-b border-border/50">
                  <button onClick={() => onSelect(v.id)} className="flex items-center gap-2">
                    <div className={cn("w-4 h-4 border flex items-center justify-center transition-colors",
                      v.selected ? "border-primary bg-primary" : "border-border")}>
                      {v.selected && <IconCheck size={10} className="text-background" />}
                    </div>
                    <span className="text-[11px] font-mono text-foreground-dim">Version {i + 1}</span>
                    {v.selected && <span className="text-[8px] font-mono text-primary border border-primary/30 px-1.5 py-px">SELECTED</span>}
                  </button>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleCopy(v.content)} className="p-1 text-foreground-dim hover:text-foreground-muted transition-colors" title="Copy"><IconCopy size={11} /></button>
                    <button onClick={() => { setEditingId(isEditing ? null : v.id); setEditContent(v.content); }}
                      className={cn("p-1 transition-colors", isEditing ? "text-primary" : "text-foreground-dim hover:text-foreground-muted")} title="Edit"><IconEdit size={11} /></button>
                    <button onClick={() => handleImprove(v)} disabled={improving === v.id}
                      className="p-1 text-foreground-dim hover:text-primary transition-colors" title="Improve">
                      {improving === v.id ? <IconLoader size={11} className="animate-spin" /> : <IconSparkles size={11} />}
                    </button>
                  </div>
                </div>
                <div className="px-4 py-3">
                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea value={editContent} onChange={e => setEditContent(e.target.value)} rows={8}
                        className="w-full bg-background border border-border px-3 py-2 text-[12px] text-foreground focus:outline-none focus:border-primary/50 transition-colors resize-y font-mono" />
                      <div className="flex gap-1.5">
                        <button onClick={() => setEditingId(null)} className="px-3 py-1 border border-primary text-primary text-[10px] font-mono hover:bg-primary/5 transition-colors">Save edit</button>
                        <button onClick={() => setEditingId(null)} className="px-3 py-1 border border-border text-foreground-dim text-[10px] font-mono hover:text-foreground-muted transition-colors">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-[12px] text-foreground-muted whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">{v.content}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Actions bar ────────────────────────────────────────── */}
      {selected && (
        <div className="flex items-center gap-2 pt-2 border-t border-border">
          <button
            onClick={async () => {
              setPublishing(selected.id);
              try { await onPublish(selected.id); } finally { setPublishing(null); }
            }}
            disabled={!!publishing}
            className="flex items-center gap-2 px-4 py-2 border border-success/60 text-success hover:bg-success/5 text-[12px] font-medium transition-colors"
          >
            {publishing ? <IconLoader size={12} className="animate-spin" /> : <IconSend size={12} />}
            Approve &amp; Save
          </button>
          <button onClick={() => setShowTypes(true)} disabled={generating}
            className="flex items-center gap-2 px-3 py-2 border border-border text-foreground-dim hover:text-foreground text-[12px] transition-colors">
            <IconRefresh size={12} /> Generate more
          </button>
        </div>
      )}

      {/* ── Empty state ────────────────────────────────────────── */}
      {versions.length === 0 && !generating && !showTypes && (
        <button onClick={() => setShowTypes(true)}
          className="w-full border border-dashed border-border p-6 text-center hover:border-foreground-dim/30 transition-colors">
          <IconZap size={16} className="text-foreground-dim mx-auto mb-2" />
          <p className="text-body-sm text-foreground-muted">Ready to create</p>
          <p className="text-[10px] font-mono text-foreground-dim mt-1">Click to choose a content type and generate</p>
        </button>
      )}
    </div>
  );
}
