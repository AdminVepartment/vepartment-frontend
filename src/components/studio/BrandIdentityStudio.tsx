"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import {
  IconCheck, IconLoader, IconChevronRight,
  IconPlay, IconAlertCircle, IconRefresh, IconX,
  IconEdit, IconSave, IconPlus, IconSparkles,
  IconMessageSquare, IconPalette, IconTarget, IconBookOpen,
  IconEye, IconList, IconHash, IconQuote, IconShield, IconChevronDown,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { useKnowledgeGraph } from "@/lib/knowledge-graph-store";
import { BriefField } from "./BriefField";

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════════

interface BriefData {
  brand_name: string;
  sector: string;
  stage: string;
  description: string;
  target_audience: string;
  audience_pain_points: string;
  differentiator: string;
  values: string[];
  tone_guidelines: string[];
  dos: string[];
  donts: string[];
}

type StepStatus = "idle" | "generating" | "draft" | "approved" | "rejected" | "error";
type SectionType = "statement" | "selector" | "trait-list" | "two-column" | "color-palette" | "checklist" | "context-card" | "narrative" | "reference" | "default";

interface Step { id: string; label: string; description: string; prompt: (b: BriefData, prev: Record<string, string>) => string }
interface StudioState { brief: BriefData; outputs: Record<string, string>; statuses: Record<string, StepStatus>; sectionStatuses: Record<string, "draft"|"approved"|"rejected">; briefDone: boolean }

// ═══════════════════════════════════════════════════════════════════════════════
// SHARED STYLES — single source for all inputs, labels, hints
// ═══════════════════════════════════════════════════════════════════════════════

const S = {
  label:       "text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em]",
  hint:        "text-[9px] font-mono text-foreground-dim/60",
  input:       "w-full bg-background border border-border px-3 py-2 text-[13px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors",
  textarea:    "w-full bg-background border border-border px-3 py-2 text-[13px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-none",
  chip:        "text-[10px] font-mono px-2.5 py-1 border transition-colors",
  chipActive:  "border-primary/50 text-primary bg-primary/5",
  chipIdle:    "border-border text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted",
  btnPrimary:  "flex items-center gap-1.5 px-3 py-1.5 border border-primary text-primary text-[11px] font-mono hover:bg-primary/5 transition-colors",
  btnGhost:    "flex items-center gap-1.5 px-3 py-1.5 border border-border text-foreground-dim text-[11px] font-mono hover:text-foreground transition-colors",
  btnSuccess:  "flex items-center gap-1.5 px-3 py-1.5 bg-success/10 border border-success/30 text-success text-[11px] font-mono hover:bg-success/20 transition-colors",
  btnDanger:   "flex items-center gap-1.5 px-3 py-1.5 border border-border text-foreground-dim text-[11px] font-mono hover:border-error hover:text-error transition-colors",
  sectionHead: "text-[10px] font-mono text-foreground uppercase tracking-[0.08em]",
  editField:   "w-full bg-transparent border-b border-dashed border-primary/20 focus:border-primary py-0.5 focus:outline-none transition-colors",
} as const;

// ═══════════════════════════════════════════════════════════════════════════════
// PRESETS
// ═══════════════════════════════════════════════════════════════════════════════

const SECTORS = ["SaaS / Cloud","AI / Machine Learning","Fintech","Healthcare","E-commerce","Education / EdTech","Real Estate / PropTech","Media / Content","Cybersecurity","Supply Chain / Logistics","HR / People Tech","Legal Tech","Climate / Clean Tech","Dev Tools / Infrastructure","Marketing Tech","Consumer Apps"];
const STAGES = ["Pre-seed","Seed","Series A","Series B","Series C+","Growth","Public","Bootstrapped"];
const VALUES = ["Precision","Autonomy","Transparency","Innovation","Simplicity","Trust","Speed","Quality","Empathy","Accountability","Modularity","Security","Collaboration","Boldness","Resilience","Integrity","Curiosity","Efficiency","Inclusivity","Excellence"];
const TONES = ["Confident","Approachable","Technical","Warm","Authoritative","Playful","Minimal","Bold","Calm","Direct","Professional","Conversational","Inspiring","Witty","Formal"];
const DOS = ["Use active voice","Lead with benefits","Be specific, not vague","Back claims with data","Speak to the user directly","Keep sentences short","Use real examples","Show, don't tell"];
const DONTS = ["Never mention competitors by name","Avoid jargon without explanation","No superlatives without proof","Don't use passive voice","Never make health/safety claims","Avoid buzzwords","No all-caps text","Don't over-promise"];

const DEFAULT_BRIEF: BriefData = { brand_name:"",sector:"",stage:"",description:"",target_audience:"",audience_pain_points:"",differentiator:"",values:[],tone_guidelines:[],dos:[],donts:[] };
const STORAGE_KEY_PREFIX = "vepartment:studio:bi:v3";

// ═══════════════════════════════════════════════════════════════════════════════
// SECTION TYPE MAPPING
// ═══════════════════════════════════════════════════════════════════════════════

const SEC: Record<string, { icon: typeof IconTarget; type: SectionType }> = {
  "voice essence":{ icon:IconQuote, type:"statement" },
  "voice characteristics":{ icon:IconList, type:"trait-list" },
  "tone variation":{ icon:IconMessageSquare, type:"context-card" },
  "word choice":{ icon:IconBookOpen, type:"two-column" },
  "writing rule":{ icon:IconEdit, type:"checklist" },
  "brand archetype":{ icon:IconTarget, type:"statement" },
  "personality trait":{ icon:IconList, type:"trait-list" },
  "character profile":{ icon:IconTarget, type:"narrative" },
  "anti-trait":{ icon:IconShield, type:"checklist" },
  "brand promise":{ icon:IconQuote, type:"statement" },
  "color":{ icon:IconPalette, type:"color-palette" },
  "typography":{ icon:IconHash, type:"trait-list" },
  "visual principle":{ icon:IconEye, type:"checklist" },
  "photography":{ icon:IconEye, type:"two-column" },
  "layout":{ icon:IconList, type:"checklist" },
  "tagline":{ icon:IconQuote, type:"selector" },
  "positioning":{ icon:IconTarget, type:"statement" },
  "elevator":{ icon:IconQuote, type:"statement" },
  "core message":{ icon:IconMessageSquare, type:"trait-list" },
  "never":{ icon:IconShield, type:"checklist" },
  "overview":{ icon:IconBookOpen, type:"narrative" },
  "quick reference":{ icon:IconList, type:"reference" },
  "brand rule":{ icon:IconShield, type:"checklist" },
  "10 brand":{ icon:IconShield, type:"checklist" },
  "channel":{ icon:IconList, type:"context-card" },
  "health":{ icon:IconCheck, type:"checklist" },
  "confidence":{ icon:IconCheck, type:"narrative" },
  "rationale":{ icon:IconCheck, type:"narrative" },
};

function secMeta(title: string) {
  const l = title.toLowerCase();
  for (const [k, v] of Object.entries(SEC)) { if (l.includes(k)) return v; }
  return { icon: IconBookOpen, type: "default" as SectionType };
}

// ═══════════════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════════════

function loadStored(domainSlug?: string, workspaceId?: string): StudioState | null {
  // Never load from localStorage without a real workspace ID — prevents cross-account data leaks
  if (!workspaceId || !domainSlug) return null;
  try {
    const key = `${STORAGE_KEY_PREFIX}:${workspaceId}:${domainSlug}`;
    const r = localStorage.getItem(key);
    if (!r) return null;
    const parsed = JSON.parse(r);
    if (typeof parsed !== "object" || parsed === null) return null;
    return parsed;
  } catch { return null; }
}

function clean(raw: string): string {
  let t = raw;
  // Remove agent metadata JSON blocks
  t = t.replace(/\n?\{[\s\n]*"confidence"[\s\S]*?"step_complete"[\s\S]*?\}/g, "");
  t = t.replace(/\n?\{[\s\n]*"step_complete"[\s\S]*?"confidence"[\s\S]*?\}/g, "");
  // Remove code blocks
  t = t.replace(/```json[\s\S]*?```/g, "");
  t = t.replace(/```[\s\S]*?```/g, "");
  // Convert JSON array-of-objects to plain text (e.g. visual identity output)
  // Match lines like: "hex": "#F97316", "name": "Orange"
  if (/"hex"\s*:/.test(t) || /"element"\s*:/.test(t) || /"principle"\s*:/.test(t)) {
    t = t.replace(/[{}\[\]]/g, "");
    t = t.replace(/"(\w+)":\s*"([^"]+)",?/g, (_, key, val) => {
      if (key === "hex") return val;
      if (key === "name" || key === "element" || key === "rule") return ` ${val} —`;
      return ` ${val}`;
    });
    t = t.replace(/",?\s*$/gm, "");
    t = t.replace(/^\s*"?\w+"?\s*:\s*$/gm, "");
  }
  // Markdown cleanup
  t = t.replace(/\*\*\*(.+?)\*\*\*/g, "$1");
  t = t.replace(/\*\*(.+?)\*\*/g, "$1");
  t = t.replace(/__(.+?)__/g, "$1");
  t = t.replace(/^###\s+/gm, "");
  t = t.replace(/^\*\*\*+$/gm, "");
  t = t.replace(/^---+$/gm, "");
  t = t.replace(/^- \[ \]\s*/gm, "- ");
  t = t.replace(/^- \[x\]\s*/gm, "- [done] ");
  t = t.replace(/\n{3,}/g, "\n\n");
  return t.trim();
}

function lines(body: string) {
  return body.split("\n").filter(l => {
    const t = l.trim();
    if (!t || t === "{" || t === "}") return false;
    if (/^"(kids_used|tool_calls|step_complete|next_step)"/.test(t)) return false;
    if (/^```/.test(t)) return false;
    return true;
  });
}

function parseSections(content: string) {
  let cleaned = clean(content);

  // Detect which header format the LLM used
  const hasH2 = /^## /m.test(cleaned);
  const hasH1 = /^# /m.test(cleaned);
  const hasBold = /^\*\*[A-Z].*\*\*$/m.test(cleaned);

  // Determine header pattern
  let headerRegex: RegExp;
  if (hasH2) {
    headerRegex = /^## (.+)$/;
  } else if (hasH1) {
    headerRegex = /^# (.+)$/;
  } else if (hasBold) {
    headerRegex = /^\*\*(.+)\*\*$/;
  } else {
    // No recognizable headers — return entire content as one section
    const stripped = cleaned.replace(/^[\s\S]*?(?=\w)/m, "").trim();
    return stripped ? [{ title: "Output", body: stripped }] : [];
  }

  // Strip preamble before first header
  const lines = cleaned.split("\n");
  let startIdx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (headerRegex.test(lines[i])) { startIdx = i; break; }
  }

  const secs: { title: string; body: string }[] = [];
  let title = "", body: string[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const match = lines[i].match(headerRegex);
    if (match) {
      if (title && body.length) secs.push({ title, body: body.join("\n").trim() });
      title = match[1].trim();
      body = [];
    } else {
      body.push(lines[i]);
    }
  }
  if (title && body.length) secs.push({ title, body: body.join("\n").trim() });

  // If parsing found nothing, return full content as one section
  if (secs.length === 0 && cleaned.trim()) {
    return [{ title: "Output", body: cleaned.trim() }];
  }

  return secs;
}

function briefCtx(b: BriefData) {
  return [
    `Brand: ${b.brand_name}`, `Sector: ${b.sector}`, `Stage: ${b.stage}`,
    `Description: ${b.description}`, `Target audience: ${b.target_audience}`,
    b.audience_pain_points ? `Pain points: ${b.audience_pain_points}` : "",
    `Differentiator: ${b.differentiator}`, `Values: ${b.values.join(", ")}`,
    b.tone_guidelines.length ? `Tone: ${b.tone_guidelines.join(", ")}` : "",
    b.dos.length ? `Do: ${b.dos.join("; ")}` : "",
    b.donts.length ? `Don't: ${b.donts.join("; ")}` : "",
  ].filter(Boolean).join("\n");
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROMPTS
// ═══════════════════════════════════════════════════════════════════════════════

const FMT = `\nFORMAT: ## for sections. No ** bold. No JSON. Use "1. Name: description" for items. Max 1-2 lines per item. Ultra-concise. Complete every section. No filler.`;

/** Exported step metadata for ConceptStudio sidebar */
export const BI_STEP_META = [
  { id: "voice", label: "Brand Voice & Tone" },
  { id: "personality", label: "Brand Personality" },
  { id: "visual", label: "Visual Identity" },
  { id: "messaging", label: "Messaging Framework" },
  { id: "guidelines", label: "Brand Guidelines" },
];

const STEPS: Step[] = [
  { id:"voice", label:"Brand Voice & Tone", description:"How your brand speaks",
    prompt:(b)=>`Brand strategist. Voice guide. Keep each item to 1 line max.\n${briefCtx(b)}${FMT}\n\n## Voice Essence\nOne sentence only.\n\n## Voice Characteristics\n1. Name: one-line description\n(3 items, each exactly "Name: description" format)\n\n## Tone Variations\n1. Formal: one line\n2. Casual: one line\n3. Crisis: one line\n\n## Words We Use\n- word (10 items, one per line)\n\n## Words We Avoid\n- word (10 items, one per line)\n\n## Writing Rules\n1. Rule: one line (5 items)` },
  { id:"personality", label:"Brand Personality", description:"Archetype, traits, character",
    prompt:(b,p)=>`Brand expert. Personality specialist. Max 1 line per item.\n${briefCtx(b)}${p.voice?`\nApproved Voice: ${p.voice.slice(0,200)}`:""}

IMPORTANT: Brand personality defines WHO the brand is as a character — archetype, traits, and promise. It does NOT define visual direction (colors, fonts, imagery). Keep personality strictly about character, behavior, and emotional attributes.${FMT}

## Brand Archetype
CRITICAL: Score ALL 12 of Jung's brand archetypes as a percentage (0-100) showing how much the brand aligns with each. The top archetype is the primary. Use EXACT names from this list only.

Format — one per line, highest score first:
1. Sage: 85% — one sentence why
2. Creator: 60% — one sentence why
3. Hero: 45% — one sentence why
4. Explorer: 40% — one sentence why
5. Magician: 35% — reason
6. Ruler: 30% — reason
7. Caregiver: 25% — reason
8. Everyman: 20% — reason
9. Rebel: 15% — reason
10. Innocent: 10% — reason
11. Lover: 10% — reason
12. Jester: 5% — reason

List ALL 12. The top one is the primary archetype. Scores should reflect genuine brand alignment, not just fill numbers.

## Personality Traits
1. Trait: behavioral description — how this trait shows in communication (5 items)

## Character Profile
3 short sentences describing the brand as a person — how they talk, what they care about, how they make people feel.

## Anti-Traits
1. Trait: why the brand is never this (3 items)

## Brand Promise
One sentence — the emotional/functional commitment to the audience.` },
  { id:"visual", label:"Visual Identity", description:"Colors, typography, visual language",
    prompt:(b,p)=>`Creative director. Visual identity specialist. Concise.\n${briefCtx(b)}${p.personality?`\nApproved Personality: ${p.personality.slice(0,250)}`:""}${p.voice?`\nApproved Voice: ${p.voice.slice(0,150)}`:""}

IMPORTANT: Visual identity MUST express the personality through visual choices.

CRITICAL FORMAT RULES:
- Use ## for section headers
- Use "1. text" for numbered items
- Use "- text" for bullet items
- NEVER output JSON, objects, arrays, curly braces, or quotes around keys
- NEVER use { } [ ] or "key": "value" format
- Write plain text only, one line per item
- Max 1-2 lines per item. Ultra-concise.

## Color Palette
1. #hex Name — why this color expresses [personality trait] (list 5 colors: 3 primary + 2 secondary)
Example format: 1. #F97316 Opportunity Orange — Caregiver warmth, signals forward motion

## Typography
1. Headings: font recommendation and size — personality connection
2. Body: font and size — readability meets personality
3. Hierarchy: weight and spacing rule

## Visual Principles
1. Principle name — how this embodies [personality trait] (5 items)

## Photography
- Show: subjects and mood that match brand character
- Avoid: imagery that contradicts brand personality

## Layout
1. Rule name — structural principle that reflects brand character (3 items)` },
  { id:"messaging", label:"Messaging Framework", description:"Tagline, positioning, core messages",
    prompt:(b,p)=>`Copywriter. Messaging. Short and sharp.\n${briefCtx(b)}${p.voice?`\nApproved Voice: ${p.voice.slice(0,150)}`:""}${p.personality?`\nApproved Personality: ${p.personality.slice(0,150)}`:""}${p.visual?`\nApproved Visual Direction: ${p.visual.slice(0,100)}`:""}${FMT}\n\n## Tagline Options\n1. "Tagline": rationale (3 items, under 8 words each)\n\n## Positioning Statement\nOne sentence: For [who] who [need], [brand] is [what] that [benefit].\n\n## Elevator Pitch\n2 sentences max.\n\n## Core Messages\n1. Headline: one supporting line (3 items)\n\n## Never Say\n1. Phrase: why (5 items)` },
  { id:"guidelines", label:"Brand Guidelines", description:"Complete document for your team",
    prompt:(b,p)=>`Brand director. Guidelines. Keep tight.\n${briefCtx(b)}\nVoice: ${p.voice?.slice(0,200)??"—"}\nPersonality: ${p.personality?.slice(0,200)??"—"}\nVisual: ${p.visual?.slice(0,200)??"—"}\nMessaging: ${p.messaging?.slice(0,200)??"—"}${FMT}\n\n## Brand Overview\n2 short paragraphs.\n\n## Quick Reference\n- Voice: value\n- Archetype: value\n- Color: value\n- Tagline: value\n\n## Brand Rules\n1. Rule: one line (10 items)\n\n## Channel Usage\n1. Channel: one line (4 items)\n\n## Brand Health Check\n1. Question? (5 items)` },
];

// Skeleton structures — show what will be generated
const SKELETONS: Record<string, { title: string; rows: string[] }[]> = {
  voice: [
    { title: "Voice Essence", rows: ["Your brand voice in one sentence"] },
    { title: "Voice Characteristics", rows: ["1. Trait name: description", "2. Trait name: description", "3. Trait name: description"] },
    { title: "Tone Variations", rows: ["1. Formal: tone shift", "2. Casual: tone shift", "3. Crisis: tone shift"] },
    { title: "Words We Use", rows: ["- word", "- word", "- word", "- word", "- word"] },
    { title: "Words We Avoid", rows: ["- word", "- word", "- word", "- word", "- word"] },
    { title: "Writing Rules", rows: ["1. Rule: description", "2. Rule: description", "3. Rule: description", "4. Rule: description", "5. Rule: description"] },
  ],
  personality: [
    { title: "Brand Archetype", rows: ["Archetype: why this character fits your brand"] },
    { title: "Personality Traits", rows: ["1. Trait: behavioral description", "2. Trait: behavioral description", "3. Trait: behavioral description", "4. Trait: behavioral description", "5. Trait: behavioral description"] },
    { title: "Character Profile", rows: ["How the brand talks, what it cares about, how it makes people feel"] },
    { title: "Anti-Traits", rows: ["1. Anti-trait: why the brand is never this", "2. Anti-trait: reason", "3. Anti-trait: reason"] },
    { title: "Brand Promise", rows: ["One sentence commitment to your audience"] },
  ],
  visual: [
    { title: "Color Palette", rows: ["1. #000000 Name: expresses [personality trait]", "2. #000000 Name: expresses [trait]", "3. #000000 Name: expresses [trait]"] },
    { title: "Typography", rows: ["1. Headings: style — reflects brand character", "2. Body: style — readability meets personality", "3. Hierarchy: spacing/weight rule"] },
    { title: "Visual Principles", rows: ["1. Principle: embodies [personality trait]", "2. Principle: embodies [trait]", "3. Principle: embodies [trait]"] },
    { title: "Photography", rows: ["- Show: subjects matching brand character", "- Avoid: imagery contradicting personality"] },
    { title: "Layout", rows: ["1. Rule: reflects brand character", "2. Rule: structural principle", "3. Rule: composition approach"] },
  ],
  messaging: [
    { title: "Tagline Options", rows: ["1. \"Tagline here\": rationale", "2. \"Tagline here\": rationale", "3. \"Tagline here\": rationale"] },
    { title: "Positioning Statement", rows: ["For [audience] who [need], [brand] is [category] that [benefit]"] },
    { title: "Elevator Pitch", rows: ["Two sentences about what you do and why it matters"] },
    { title: "Core Messages", rows: ["1. Headline: supporting point", "2. Headline: supporting point", "3. Headline: supporting point"] },
    { title: "Never Say", rows: ["1. Phrase: why to avoid", "2. Phrase: why to avoid", "3. Phrase: why to avoid"] },
  ],
  guidelines: [
    { title: "Brand Overview", rows: ["Two paragraphs about who you are and what you stand for"] },
    { title: "Quick Reference", rows: ["- Voice: value", "- Archetype: value", "- Primary color: value", "- Tagline: value"] },
    { title: "Brand Rules", rows: ["1. Rule", "2. Rule", "3. Rule", "4. Rule", "5. Rule"] },
    { title: "Channel Usage", rows: ["1. Web: guideline", "2. Social: guideline", "3. Email: guideline", "4. Presentations: guideline"] },
    { title: "Brand Health Check", rows: ["1. Question?", "2. Question?", "3. Question?", "4. Question?", "5. Question?"] },
  ],
};

function SkeletonTimeline({ stepId }: { stepId: string }) {
  const secs = SKELETONS[stepId] ?? [];
  return (
    <div className="space-y-0 opacity-40">
      {secs.map((sec, i) => {
        const meta = secMeta(sec.title);
        const Icon = meta.icon;
        const isLast = i === secs.length - 1;
        return (
          <div key={i} className="flex gap-0">
            <div className="flex flex-col items-center w-8 shrink-0">
              <div className="w-4 h-4 rounded-full border-2 border-border bg-background shrink-0 z-10" />
              {!isLast && <div className="w-0.5 flex-1 min-h-[20px] bg-border" />}
            </div>
            <div className={cn("flex-1 pb-4 -mt-0.5", isLast && "pb-0")}>
              <div className="flex items-center gap-2 mb-2">
                <Icon size={11} className="text-foreground-dim" />
                <span className="text-[11px] font-mono text-foreground-dim uppercase tracking-[0.06em]">{sec.title}</span>
              </div>
              <div className="ml-7 border border-border-subtle overflow-hidden">
                {sec.rows.map((row, j) => {
                  const isNum = /^\d+\./.test(row);
                  const isBullet = /^-/.test(row);
                  return (
                    <div key={j} className="flex gap-2 px-3 py-1.5 border-b border-border-subtle/50 bg-surface-raised">
                      {isNum && <span className="text-[10px] font-mono text-foreground-dim/40 w-4 shrink-0 text-right">{row.match(/^\d+/)?.[0]}.</span>}
                      {isBullet && <span className="text-foreground-dim/40 text-[7px] mt-1 shrink-0">&#9670;</span>}
                      <div className="flex-1 flex gap-2">
                        <div className="h-3 bg-border/50 rounded-sm flex-1 mt-0.5" />
                        {isNum && <div className="h-3 bg-border/30 rounded-sm w-1/3 mt-0.5" />}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// BRIEF FORM COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

function ChipPicker({ label, hint, presets, value, onChange, max }: { label:string; hint:string; presets:string[]; value:string[]; onChange:(v:string[])=>void; max?:number }) {
  const [custom, setCustom] = useState("");
  const set = new Set(value);
  return (
    <div className="space-y-2">
      <div><p className={S.label}>{label}</p><p className={S.hint}>{hint}</p></div>
      <div className="flex flex-wrap gap-1.5">
        {presets.map(p => (
          <button key={p} type="button" onClick={() => set.has(p) ? onChange(value.filter(v=>v!==p)) : (!max||value.length<max) && onChange([...value,p])}
            className={cn(S.chip, set.has(p) ? S.chipActive : S.chipIdle)}>
            {set.has(p) ? "✓ " : ""}{p}
          </button>
        ))}
      </div>
      <div className="flex gap-1.5">
        <input value={custom} onChange={e=>setCustom(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();const v=custom.trim();if(v&&!set.has(v)){onChange([...value,v]);setCustom("");}}}}
          placeholder="Add your own…" className={cn(S.input, "flex-1 text-[10px] font-mono py-1")} />
        <button onClick={()=>{const v=custom.trim();if(v&&!set.has(v)){onChange([...value,v]);setCustom("");}}} className="px-2 border border-border text-foreground-dim hover:text-foreground transition-colors"><IconPlus size={9} /></button>
      </div>
      {max && <p className={S.hint}>{value.length}/{max}</p>}
    </div>
  );
}

function Dropdown({ label, hint, options, value, onChange, placeholder }: { label:string; hint:string; options:string[]; value:string; onChange:(v:string)=>void; placeholder:string }) {
  const [open, setOpen] = useState(false);
  const filtered = value ? options.filter(o=>o.toLowerCase().includes(value.toLowerCase())) : options;
  return (
    <div className="space-y-1 relative">
      <p className={S.label}>{label}</p><p className={S.hint}>{hint}</p>
      <div className="relative">
        <input value={value} onChange={e=>{onChange(e.target.value);setOpen(true);}} onFocus={()=>setOpen(true)} onBlur={()=>setTimeout(()=>setOpen(false),150)}
          placeholder={placeholder} className={cn(S.input, "pr-8")} />
        <IconChevronDown size={10} className="absolute right-3 top-2.5 text-foreground-dim pointer-events-none" />
      </div>
      {open && filtered.length > 0 && (
        <div className="absolute z-20 w-full mt-1 border border-border bg-surface max-h-44 overflow-y-auto">
          {filtered.map(o => <button key={o} type="button" onMouseDown={()=>{onChange(o);setOpen(false);}} className={cn("w-full text-left px-3 py-1.5 text-[13px]", o===value?"bg-primary/10 text-primary":"text-foreground-muted hover:bg-surface-raised")}>{o}</button>)}
        </div>
      )}
    </div>
  );
}

function SmartField({ label, hint, placeholder, value, onChange, rows }: { label:string; hint:string; placeholder:string; value:string; onChange:(v:string)=>void; rows:number }) {
  const [improving, setImproving] = useState(false);
  async function improve() {
    if (!value.trim() || value.length < 15 || improving) return;
    setImproving(true);
    try { const r = await fetch("/api/studio/improve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:value,field:label})}); if(r.ok){const d=await r.json();if(d.improved)onChange(d.improved);} } catch{} finally{setImproving(false);}
  }
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <div><p className={S.label}>{label}</p><p className={S.hint}>{hint}</p></div>
        {value.trim().length > 15 && (
          <button onClick={improve} disabled={improving} className={cn(S.chip, improving ? "border-border text-foreground-dim" : "border-primary/30 text-primary hover:bg-primary/5")}>
            {improving ? <IconLoader size={8} className="animate-spin" /> : <IconSparkles size={8} />} {improving ? "..." : "Improve"}
          </button>
        )}
      </div>
      <textarea value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} rows={rows} className={S.textarea} />
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════════════════════
// CONTENT LINES — renders body lines with proper formatting
// ═══════════════════════════════════════════════════════════════════════════════
// ARCHETYPE WHEEL — Jung's 12 brand archetypes
// ═══════════════════════════════════════════════════════════════════════════════

// SVG icons — geometric, 1.5px stroke, butt caps, miter joins (Vepartment visual language)
function ArchIcon({ name, size = 16, color = "currentColor" }: { name: string; size?: number; color?: string }) {
  const s = { width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: color, strokeWidth: 1.5, strokeLinecap: "butt" as const, strokeLinejoin: "miter" as const };
  switch (name) {
    case "Innocent": return <svg {...s}><circle cx="8" cy="8" r="5" /><line x1="8" y1="3" x2="8" y2="5" /><line x1="8" y1="11" x2="8" y2="13" /><line x1="3" y1="8" x2="5" y2="8" /><line x1="11" y1="8" x2="13" y2="8" /></svg>;
    case "Explorer": return <svg {...s}><polygon points="8,2 14,14 2,14" /><line x1="8" y1="6" x2="8" y2="11" /></svg>;
    case "Sage": return <svg {...s}><rect x="3" y="4" width="10" height="9" /><line x1="3" y1="7" x2="13" y2="7" /><line x1="6" y1="4" x2="6" y2="13" /></svg>;
    case "Hero": return <svg {...s}><polygon points="8,1 10,6 15,6 11,9.5 12.5,14.5 8,11.5 3.5,14.5 5,9.5 1,6 6,6" /></svg>;
    case "Magician": return <svg {...s}><line x1="8" y1="2" x2="8" y2="14" /><line x1="2" y1="8" x2="14" y2="8" /><line x1="4" y1="4" x2="12" y2="12" /><line x1="12" y1="4" x2="4" y2="12" /></svg>;
    case "Ruler": return <svg {...s}><polygon points="3,6 8,2 13,6" /><rect x="4" y="6" width="8" height="7" /><line x1="8" y1="6" x2="8" y2="13" /></svg>;
    case "Creator": return <svg {...s}><polygon points="8,2 11,7 14,12 2,12 5,7" /><circle cx="8" cy="9" r="2" /></svg>;
    case "Caregiver": return <svg {...s}><path d="M8,13 L3,8 C1,5.5 4,2.5 8,6 C12,2.5 15,5.5 13,8 Z" /></svg>;
    case "Everyman": return <svg {...s}><circle cx="8" cy="5" r="3" /><path d="M3,14 C3,10 13,10 13,14" /></svg>;
    case "Jester": return <svg {...s}><circle cx="8" cy="9" r="5" /><line x1="5" y1="8" x2="5" y2="8.5" /><line x1="11" y1="8" x2="11" y2="8.5" /><path d="M5.5,11 Q8,13 10.5,11" /><polygon points="5,4 8,2 11,4" /></svg>;
    case "Lover": return <svg {...s}><polygon points="8,3 13,8 8,13 3,8" /><circle cx="8" cy="8" r="2" /></svg>;
    case "Rebel": return <svg {...s}><polygon points="8,2 14,14 2,14" /><line x1="8" y1="6" x2="8" y2="10" /><line x1="8" y1="11.5" x2="8" y2="12" /></svg>;
    default: return <svg {...s}><circle cx="8" cy="8" r="5" /></svg>;
  }
}

const ARCHETYPES: { name: string; motto: string; drive: string; group: string; color: string }[] = [
  { name: "Innocent",   motto: "Free to be me",          drive: "Safety & happiness",     group: "Freedom",  color: "#22C55E" },
  { name: "Explorer",   motto: "Don't fence me in",      drive: "Freedom & discovery",    group: "Freedom",  color: "#14B8A6" },
  { name: "Sage",       motto: "The truth will set you free", drive: "Knowledge & truth", group: "Freedom",  color: "#06B6D4" },
  { name: "Hero",       motto: "Where there's a will",   drive: "Mastery & courage",      group: "Order",    color: "#EF4444" },
  { name: "Magician",   motto: "I make things happen",   drive: "Transformation",         group: "Order",    color: "#8B5CF6" },
  { name: "Ruler",      motto: "Power isn't everything",  drive: "Control & leadership",  group: "Order",    color: "#F59E0B" },
  { name: "Creator",    motto: "If it can be imagined",   drive: "Innovation & vision",   group: "Ego",      color: "#EC4899" },
  { name: "Caregiver",  motto: "Love your neighbour",     drive: "Service & protection",  group: "Ego",      color: "#10B981" },
  { name: "Everyman",   motto: "All are created equal",   drive: "Belonging & connection", group: "Ego",     color: "#6B7280" },
  { name: "Jester",     motto: "You only live once",      drive: "Enjoyment & fun",       group: "Social",   color: "#F97316" },
  { name: "Lover",      motto: "You're the only one",     drive: "Intimacy & passion",    group: "Social",   color: "#E11D48" },
  { name: "Rebel",      motto: "Rules are made to break",  drive: "Liberation & change",  group: "Social",   color: "#DC2626" },
];

// Common aliases LLMs use instead of Jung's canonical names
const ARCHETYPE_ALIASES: Record<string, string> = {
  mentor: "Sage", guide: "Sage", teacher: "Sage", advisor: "Sage", scholar: "Sage", philosopher: "Sage", thinker: "Sage", oracle: "Sage", expert: "Sage",
  outlaw: "Rebel", revolutionary: "Rebel", maverick: "Rebel", disruptor: "Rebel", anarchist: "Rebel", provocateur: "Rebel",
  warrior: "Hero", champion: "Hero", crusader: "Hero", protector: "Hero", guardian: "Hero", soldier: "Hero", rescuer: "Hero",
  wizard: "Magician", alchemist: "Magician", visionary: "Magician", inventor: "Magician", shaman: "Magician", transformer: "Magician",
  king: "Ruler", queen: "Ruler", boss: "Ruler", leader: "Ruler", sovereign: "Ruler", commander: "Ruler", governor: "Ruler",
  artist: "Creator", builder: "Creator", innovator: "Creator", maker: "Creator", designer: "Creator", architect: "Creator", craftsman: "Creator",
  mother: "Caregiver", nurse: "Caregiver", healer: "Caregiver", helper: "Caregiver", saint: "Caregiver", altruist: "Caregiver", nurturer: "Caregiver",
  citizen: "Everyman", neighbor: "Everyman", friend: "Everyman", regular: "Everyman", "regular guy": "Everyman", realist: "Everyman", democrat: "Everyman",
  fool: "Jester", trickster: "Jester", comedian: "Jester", clown: "Jester", entertainer: "Jester", prankster: "Jester",
  romantic: "Lover", partner: "Lover", sensualist: "Lover", companion: "Lover", enthusiast: "Lover", matchmaker: "Lover",
  child: "Innocent", optimist: "Innocent", utopian: "Innocent", purist: "Innocent", naif: "Innocent",
  adventurer: "Explorer", wanderer: "Explorer", seeker: "Explorer", pioneer: "Explorer", pilgrim: "Explorer", individualist: "Explorer",
};

function parseArchetypeScores(body: string): Record<string, number> {
  const scores: Record<string, number> = {};
  const lower = body.toLowerCase();

  // Parse "Name: 85%" or "Name: 85% —" patterns
  for (const arch of ARCHETYPES) {
    const name = arch.name.toLowerCase();
    // Try: "Sage: 85%" or "Sage: 85% —"
    const re = new RegExp(`${name}[:\\s]+?(\\d{1,3})\\s*%`, "i");
    const m = lower.match(re);
    if (m) scores[arch.name] = Math.min(parseInt(m[1]), 100);
  }

  // Also try alias names
  for (const [alias, canonical] of Object.entries(ARCHETYPE_ALIASES)) {
    if (scores[canonical]) continue;
    const re = new RegExp(`${alias}[:\\s]+?(\\d{1,3})\\s*%`, "i");
    const m = lower.match(re);
    if (m) scores[canonical] = Math.min(parseInt(m[1]), 100);
  }

  return scores;
}

function findSelectedArchetype(body: string): typeof ARCHETYPES[0] | undefined {
  // Check if there's a numbered list — the #1 entry is the user's selection
  const firstLine = body.split("\n").find(l => /^\s*1\.\s/.test(l));
  if (firstLine) {
    for (const a of ARCHETYPES) {
      if (firstLine.toLowerCase().includes(a.name.toLowerCase())) return a;
    }
  }

  // Fallback: highest score
  const scores = parseArchetypeScores(body);
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (sorted.length > 0) return ARCHETYPES.find(a => a.name === sorted[0][0]);

  // Fallback: name matching for bodies without scores
  const lower = body.toLowerCase();
  const firstPart = lower.split(/[:.\-—]/)[0].trim().replace(/^the\s+/, "").replace(/^\d+\.\s*/, "");

  const direct = ARCHETYPES.find(a => {
    const name = a.name.toLowerCase();
    if (firstPart === name) return true;
    if (lower.includes(name)) return true;
    return false;
  });
  if (direct) return direct;

  const alias = ARCHETYPE_ALIASES[firstPart];
  if (alias) return ARCHETYPES.find(a => a.name === alias);
  for (const [key, canonical] of Object.entries(ARCHETYPE_ALIASES)) {
    if (lower.includes(key)) return ARCHETYPES.find(a => a.name === canonical);
  }

  return undefined;
}

function rebuildArchetypeBody(selectedName: string, currentBody: string): string {
  const scores = parseArchetypeScores(currentBody);
  const arch = ARCHETYPES.find(a => a.name === selectedName);
  if (!arch) return currentBody;

  if (Object.keys(scores).length > 0) {
    // Keep all original scores — just reorder so selected is #1
    const sorted = ARCHETYPES
      .map(a => ({ name: a.name, pct: scores[a.name] ?? 0, motto: a.motto, drive: a.drive }))
      .sort((a, b) => a.name === selectedName ? -1 : b.name === selectedName ? 1 : b.pct - a.pct);

    return sorted
      .map((a, i) => `${i + 1}. ${a.name}: ${a.pct}% — ${a.motto}. ${a.drive}.`)
      .join("\n");
  }

  return `${arch.name}: ${arch.motto}. ${arch.drive}.`;
}

function ArchetypeWheel({ selectedName, editing, onSelect }: { selectedName: string; editing?: boolean; onSelect?: (name: string) => void }) {
  const selected = findSelectedArchetype(selectedName);
  const scores = parseArchetypeScores(selectedName);
  const hasScores = Object.keys(scores).length > 0;
  const maxScore = Math.max(...Object.values(scores), 1);

  return (
    <div className="space-y-3">
      {editing && <p className="text-[9px] font-mono text-foreground-dim">Click to select your primary brand archetype</p>}

      {/* Grid of all 12 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {ARCHETYPES.map(a => {
          const isSelected = a === selected;
          const pct = scores[a.name] ?? 0;
          const barWidth = hasScores ? Math.max((pct / maxScore) * 100, 4) : 0;
          const Wrapper = editing ? "button" : "div";
          return (
            <Wrapper key={a.name} type={editing ? "button" : undefined}
              onClick={editing ? () => onSelect?.(a.name) : undefined}
              className={cn(
                "border px-2.5 py-2.5 transition-all text-left relative overflow-hidden",
                isSelected
                  ? "z-10"
                  : editing
                    ? "border-border-subtle hover:border-foreground-dim cursor-pointer"
                    : "border-border-subtle",
                !isSelected && !hasScores && "opacity-30",
              )}
              style={isSelected ? {
                borderColor: `${a.color}60`,
                backgroundColor: `${a.color}08`,
              } : undefined}
            >
              {/* Selected: thin top accent line */}
              {isSelected && (
                <div className="absolute left-0 right-0 top-0 h-[2px]" style={{ backgroundColor: a.color }} />
              )}

              {/* Score bar background */}
              {hasScores && pct > 0 && (
                <div className="absolute bottom-0 left-0 h-[3px]" style={{ width: `${barWidth}%`, backgroundColor: `${a.color}${isSelected ? "80" : "40"}` }} />
              )}

              <div className="flex items-center gap-2 mb-1">
                <div className={cn("w-7 h-7 flex items-center justify-center border shrink-0", isSelected ? "" : "border-border-subtle")}
                  style={isSelected ? { borderColor: `${a.color}40`, backgroundColor: `${a.color}10` } : undefined}>
                  <ArchIcon name={a.name} size={16} color={isSelected ? a.color : pct > 0 ? `${a.color}90` : "#52525B"} />
                </div>
                <div className="flex-1 min-w-0">
                  <span className={cn("font-mono block truncate", isSelected ? "text-[11px] font-medium" : "text-[10px] text-foreground-dim")}
                    style={isSelected ? { color: a.color } : undefined}>{a.name}</span>
                  {isSelected && <span className="text-[7px] font-mono uppercase tracking-wider block text-foreground-dim">Primary</span>}
                </div>
                {/* Percentage */}
                {hasScores && (
                  <span className={cn("text-[11px] font-mono font-medium shrink-0", isSelected ? "" : "text-foreground-dim")}
                    style={isSelected ? { color: a.color } : pct >= 50 ? { color: `${a.color}CC` } : undefined}>
                    {pct}%
                  </span>
                )}
              </div>
              <p className={cn("text-[8px] font-mono leading-tight", isSelected ? "text-foreground-muted" : "text-foreground-dim/40")}>{a.motto}</p>
            </Wrapper>
          );
        })}
      </div>

      {/* Selected detail — your brand's archetype */}
      {selected && (
        <div className="border-2 px-4 py-3 flex items-start gap-4" style={{ borderColor: `${selected.color}60`, backgroundColor: `${selected.color}08` }}>
          <div className="w-12 h-12 flex items-center justify-center border shrink-0" style={{ borderColor: `${selected.color}40`, backgroundColor: `${selected.color}15` }}>
            <ArchIcon name={selected.name} size={28} color={selected.color} />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <p className="text-[15px] font-bold" style={{ color: selected.color }}>{selected.name}</p>
              <span className="text-[8px] font-mono px-1.5 py-0.5 border" style={{ borderColor: `${selected.color}30`, color: selected.color }}>YOUR ARCHETYPE</span>
            </div>
            <p className="text-[11px] font-mono font-medium mt-1" style={{ color: `${selected.color}CC` }}>{selected.motto}</p>
            <p className="text-[10px] text-foreground-muted mt-1">Drive: {selected.drive}</p>
            <p className="text-[9px] text-foreground-dim mt-0.5">Group: {selected.group}</p>
          </div>
        </div>
      )}

      {/* Group legend */}
      <div className="flex items-center gap-4">
        {["Freedom", "Order", "Ego", "Social"].map(g => {
          const groupArchs = ARCHETYPES.filter(a => a.group === g);
          const isActiveGroup = selected && selected.group === g;
          return (
            <div key={g} className="flex items-center gap-1.5">
              <div className="flex gap-0.5">
                {groupArchs.map(a => <div key={a.name} className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: a.color, opacity: isActiveGroup ? 1 : 0.3 }} />)}
              </div>
              <span className={cn("text-[8px] font-mono uppercase tracking-wider", isActiveGroup ? "text-foreground-muted" : "text-foreground-dim/40")}>{g}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// PERSONALITY DIMENSIONS — Aaker's 5 Brand Personality framework
// ═══════════════════════════════════════════════════════════════════════════════

function PersonalityDimIcon({ name, size = 16, color = "currentColor" }: { name: string; size?: number; color?: string }) {
  const s = { width: size, height: size, viewBox: "0 0 16 16", fill: "none", stroke: color, strokeWidth: 1.5, strokeLinecap: "butt" as const, strokeLinejoin: "miter" as const };
  switch (name) {
    case "Sincerity": return <svg {...s}><circle cx="8" cy="8" r="5" /><line x1="5.5" y1="7" x2="5.5" y2="7.5" /><line x1="10.5" y1="7" x2="10.5" y2="7.5" /><path d="M5.5,10 Q8,12 10.5,10" /></svg>;
    case "Excitement": return <svg {...s}><polygon points="8,1 10,6 15,7 11,10.5 12,15 8,12.5 4,15 5,10.5 1,7 6,6" /></svg>;
    case "Competence": return <svg {...s}><rect x="3" y="3" width="10" height="10" /><line x1="3" y1="8" x2="13" y2="8" /><line x1="8" y1="3" x2="8" y2="13" /><line x1="3" y1="3" x2="13" y2="13" /></svg>;
    case "Sophistication": return <svg {...s}><polygon points="8,2 13,8 8,14 3,8" /><polygon points="8,5 10.5,8 8,11 5.5,8" /></svg>;
    case "Ruggedness": return <svg {...s}><polygon points="2,14 8,2 14,14" /><line x1="5" y1="10" x2="11" y2="10" /><line x1="8" y1="6" x2="8" y2="10" /></svg>;
    default: return <svg {...s}><circle cx="8" cy="8" r="5" /></svg>;
  }
}

const DIMENSIONS: { name: string; facets: string[]; color: string; description: string }[] = [
  { name: "Sincerity",       facets: ["Honest", "Wholesome", "Cheerful", "Down-to-earth"],        color: "#22C55E", description: "Genuine, kind, family-oriented, honest" },
  { name: "Excitement",      facets: ["Daring", "Spirited", "Imaginative", "Up-to-date"],         color: "#F59E0B", description: "Trendy, cool, young, bold, energetic" },
  { name: "Competence",      facets: ["Reliable", "Intelligent", "Successful", "Leader"],          color: "#3B82F6", description: "Accomplished, influential, competent" },
  { name: "Sophistication",  facets: ["Upper class", "Charming", "Glamorous", "Smooth"],           color: "#8B5CF6", description: "Elegant, prestigious, pretentious" },
  { name: "Ruggedness",      facets: ["Outdoorsy", "Tough", "Rugged", "Athletic"],                 color: "#EF4444", description: "Masculine, strong, outdoorsy" },
];

function PersonalityChart({ body, editing, onUpdate }: { body: string; editing?: boolean; onUpdate?: (body: string) => void }) {
  // Parse traits from content — detect which dimensions are represented
  const bodyLower = body.toLowerCase();
  const lines = body.split("\n").filter(l => l.trim());

  // Score each dimension by keyword matching
  const scores: Record<string, number> = {};
  for (const dim of DIMENSIONS) {
    let score = 0;
    if (bodyLower.includes(dim.name.toLowerCase())) score += 3;
    for (const facet of dim.facets) {
      if (bodyLower.includes(facet.toLowerCase())) score += 2;
    }
    // Check for related words
    const related: Record<string, string[]> = {
      Sincerity: ["honest", "genuine", "authentic", "warm", "trust", "humble", "kind", "real"],
      Excitement: ["bold", "daring", "energetic", "innovative", "dynamic", "fresh", "creative", "passionate"],
      Competence: ["reliable", "professional", "expert", "precise", "capable", "smart", "efficient", "quality"],
      Sophistication: ["elegant", "refined", "premium", "luxury", "sleek", "polished", "exclusive", "curated"],
      Ruggedness: ["strong", "tough", "resilient", "grit", "endurance", "raw", "robust", "durable"],
    };
    for (const w of related[dim.name] ?? []) {
      if (bodyLower.includes(w)) score += 1;
    }
    scores[dim.name] = Math.min(score, 10);
  }

  const maxScore = Math.max(...Object.values(scores), 1);
  const activeDims = DIMENSIONS.filter(d => scores[d.name] > 0).sort((a, b) => scores[b.name] - scores[a.name]);
  const [selectedDim, setSelectedDim] = useState<string | null>(activeDims[0]?.name ?? null);

  return (
    <div className="space-y-3">
      {editing && <p className="text-[9px] font-mono text-foreground-dim">Your brand personality dimensions — detected from traits</p>}

      {/* Horizontal bar chart */}
      <div className="space-y-1.5">
        {DIMENSIONS.map(dim => {
          const score = scores[dim.name];
          const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
          const isActive = score > 0;
          const isSel = selectedDim === dim.name;

          return (
            <button key={dim.name} onClick={() => setSelectedDim(isSel ? null : dim.name)}
              className={cn("w-full flex items-center gap-2.5 px-3 py-2 border transition-all text-left",
                isSel ? "ring-1" : "",
                isActive ? "opacity-100" : "opacity-30",
                editing && !isActive ? "hover:opacity-50 cursor-pointer" : "",
              )}
              style={{
                borderColor: isActive ? `${dim.color}40` : undefined,
                backgroundColor: isSel ? `${dim.color}08` : undefined,
                boxShadow: isSel ? `0 0 0 1px ${dim.color}30` : undefined,
              }}
            >
              {/* Icon */}
              <div className="w-7 h-7 flex items-center justify-center border shrink-0"
                style={{ borderColor: isActive ? `${dim.color}40` : undefined, backgroundColor: isActive ? `${dim.color}10` : undefined }}>
                <PersonalityDimIcon name={dim.name} size={16} color={isActive ? dim.color : "#71717A"} />
              </div>

              {/* Name + bar */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className={cn("font-mono", isActive ? "text-[11px] font-bold" : "text-[10px] text-foreground-dim font-medium")}
                    style={isActive ? { color: dim.color } : undefined}>{dim.name}</span>
                  {isActive && <span className="text-[8px] font-mono" style={{ color: `${dim.color}99` }}>{Math.round(pct)}%</span>}
                </div>
                {/* Bar */}
                <div className="h-1.5 bg-border w-full">
                  <div className="h-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: dim.color }} />
                </div>
              </div>

              {/* Active indicator */}
              {isActive && <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dim.color }} />}
            </button>
          );
        })}
      </div>

      {/* Selected dimension detail */}
      {selectedDim && (() => {
        const dim = DIMENSIONS.find(d => d.name === selectedDim);
        if (!dim) return null;
        return (
          <div className="border-2 px-4 py-3 flex items-start gap-3" style={{ borderColor: `${dim.color}50`, backgroundColor: `${dim.color}08` }}>
            <div className="w-10 h-10 flex items-center justify-center border shrink-0" style={{ borderColor: `${dim.color}40`, backgroundColor: `${dim.color}15` }}>
              <PersonalityDimIcon name={dim.name} size={24} color={dim.color} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="text-[13px] font-bold" style={{ color: dim.color }}>{dim.name}</p>
                {scores[dim.name] > 0 && <span className="text-[8px] font-mono px-1.5 py-0.5 border" style={{ borderColor: `${dim.color}30`, color: dim.color }}>ACTIVE</span>}
              </div>
              <p className="text-[10px] text-foreground-muted mt-1">{dim.description}</p>
              <div className="flex flex-wrap gap-1 mt-1.5">
                {dim.facets.map(f => (
                  <span key={f} className="text-[8px] font-mono px-1.5 py-0.5 border"
                    style={{ borderColor: bodyLower.includes(f.toLowerCase()) ? `${dim.color}40` : undefined, color: bodyLower.includes(f.toLowerCase()) ? dim.color : undefined }}>
                    {f}
                  </span>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// VISUAL IDENTITY PREVIEWS — Color 60/30/10, Typography, Layout, Photography
// ═══════════════════════════════════════════════════════════════════════════════

function extractHexColors(text: string): string[] {
  const matches = text.match(/#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})/g) ?? [];
  return [...new Set(matches)];
}

// ── Color Editor — visual color picker for palette editing ───────────────────

function parseColorLines(body: string): { hex: string; name: string; description: string; raw: string }[] {
  const results: { hex: string; name: string; description: string; raw: string }[] = [];
  for (const line of body.split("\n")) {
    const hexMatch = line.match(/#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})/);
    if (!hexMatch) continue;
    const hex = hexMatch[0];
    // Extract name: text between hex and the first — or : or end
    const afterHex = line.slice(line.indexOf(hex) + hex.length).trim();
    const parts = afterHex.split(/\s*[—\-–:]\s*/);
    const name = parts[0]?.trim().replace(/^[,.\s]+/, "") ?? "";
    const description = parts.slice(1).join(" — ").trim();
    results.push({ hex, name, description, raw: line });
  }
  return results;
}

function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToHex(h: number, s: number, l: number): string {
  const s1 = s / 100, l1 = l / 100;
  const c = (1 - Math.abs(2 * l1 - 1)) * s1;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l1 - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function ColorEditor({ body, onChange }: { body: string; onChange: (body: string) => void }) {
  const colors = parseColorLines(body);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [hexInput, setHexInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const active = activeIdx !== null ? colors[activeIdx] : null;
  const [h, s, l] = active ? hexToHsl(active.hex) : [0, 50, 50];

  // Draw hue/saturation canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || activeIdx === null) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width, ht = canvas.height;
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < ht; y++) {
        const hue = (x / w) * 360;
        const sat = 100 - (y / ht) * 100;
        ctx.fillStyle = `hsl(${hue}, ${sat}%, ${l}%)`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, [activeIdx, l]);

  function updateColor(idx: number, newHex: string, newName?: string) {
    const c = colors[idx];
    if (!c) return;
    let newLine = c.raw.replace(c.hex, newHex);
    if (newName !== undefined && c.name) {
      newLine = newLine.replace(c.name, newName);
    }
    const lines = body.split("\n");
    const lineIdx = lines.findIndex(l => l === c.raw);
    if (lineIdx !== -1) { lines[lineIdx] = newLine; onChange(lines.join("\n")); }
  }

  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (activeIdx === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const hue = Math.round((x / rect.width) * 360);
    const sat = Math.round(100 - (y / rect.height) * 100);
    const newHex = hslToHex(hue, sat, l);
    setHexInput(newHex);
    updateColor(activeIdx, newHex);
  }

  if (colors.length === 0) return null;

  return (
    <div className="space-y-3 p-3">
      {/* Color swatches — click to edit */}
      <div className="flex gap-2">
        {colors.map((c, i) => (
          <button
            key={i}
            onClick={() => { setActiveIdx(activeIdx === i ? null : i); setHexInput(c.hex); setNameInput(c.name); }}
            className={cn(
              "flex-1 border transition-all",
              activeIdx === i ? "border-primary" : "border-border-subtle hover:border-foreground-dim",
            )}
          >
            <div className="h-14" style={{ backgroundColor: c.hex }} />
            <div className="px-2 py-1.5 bg-surface text-left">
              <p className="text-[10px] font-mono text-foreground">{c.hex}</p>
              <p className="text-[8px] font-mono text-foreground-dim truncate">{c.name || `Color ${i + 1}`}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Active color editor */}
      {activeIdx !== null && active && (
        <div className="border border-primary/30 bg-surface p-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-mono text-primary uppercase tracking-wider">Editing: {active.name || `Color ${activeIdx + 1}`}</p>
            <button onClick={() => setActiveIdx(null)} className="text-foreground-dim hover:text-foreground">
              <IconX size={10} />
            </button>
          </div>

          {/* Hue/Saturation picker */}
          <div className="space-y-2">
            <canvas
              ref={canvasRef}
              width={280}
              height={120}
              onClick={handleCanvasClick}
              className="w-full h-[120px] cursor-crosshair border border-border"
            />

            {/* Lightness slider */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <p className="text-[9px] font-mono text-foreground-dim">Lightness</p>
                <p className="text-[9px] font-mono text-foreground-muted">{l}%</p>
              </div>
              <input
                type="range" min="0" max="100" value={l}
                onChange={e => {
                  const newL = parseInt(e.target.value);
                  const newHex = hslToHex(h, s, newL);
                  setHexInput(newHex);
                  updateColor(activeIdx, newHex);
                }}
                className="w-full h-1.5 appearance-none bg-border cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:border-0"
              />
            </div>
          </div>

          {/* Hex input + name input */}
          <div className="flex gap-2">
            <div className="flex-1 space-y-1">
              <p className="text-[9px] font-mono text-foreground-dim">Hex</p>
              <div className="flex gap-1.5">
                <div className="w-8 h-8 border border-border shrink-0" style={{ backgroundColor: hexInput || active.hex }} />
                <input
                  value={hexInput}
                  onChange={e => {
                    setHexInput(e.target.value);
                    if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                      updateColor(activeIdx, e.target.value);
                    }
                  }}
                  placeholder="#000000"
                  className="flex-1 bg-background border border-border px-2 py-1 text-[11px] font-mono text-foreground focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="flex-1 space-y-1">
              <p className="text-[9px] font-mono text-foreground-dim">Name</p>
              <input
                value={nameInput}
                onChange={e => setNameInput(e.target.value)}
                onBlur={() => { if (nameInput !== active.name) updateColor(activeIdx, hexInput || active.hex, nameInput); }}
                placeholder="Color name"
                className="w-full bg-background border border-border px-2 py-1.5 text-[11px] font-mono text-foreground focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          {/* Quick presets row */}
          <div className="space-y-1">
            <p className="text-[9px] font-mono text-foreground-dim">Quick picks</p>
            <div className="flex gap-1">
              {["#0D0D0F","#141416","#1C1C1F","#F0F0F2","#A1A1AA","#00C8FF","#22C55E","#F59E0B","#EF4444","#8B5CF6","#EC4899","#F97316","#06B6D4","#10B981"].map(hex => (
                <button
                  key={hex}
                  onClick={() => { setHexInput(hex); updateColor(activeIdx, hex); }}
                  className={cn("w-5 h-5 border", hexInput === hex ? "border-primary" : "border-border-subtle hover:border-foreground-dim")}
                  style={{ backgroundColor: hex }}
                  title={hex}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── 60/30/10 Color Rule ──────────────────────────────────────────────────────

function ColorRulePreview({ body }: { body: string }) {
  const colors = extractHexColors(body);
  if (colors.length < 2) return null;

  const primary = colors[0];
  const secondary = colors[1];
  const accent = colors[2] ?? "#00C8FF";

  return (
    <div className="space-y-3">
      {/* 60/30/10 proportional bar */}
      <div>
        <p className="text-[9px] font-mono text-foreground-dim mb-1.5">60 / 30 / 10 COLOR RULE</p>
        <div className="flex h-10 border border-border overflow-hidden">
          <div className="flex items-center justify-center" style={{ width: "60%", backgroundColor: primary }}>
            <span className="text-[8px] font-mono font-bold mix-blend-difference text-white">60%</span>
          </div>
          <div className="flex items-center justify-center" style={{ width: "30%", backgroundColor: secondary }}>
            <span className="text-[8px] font-mono font-bold mix-blend-difference text-white">30%</span>
          </div>
          <div className="flex items-center justify-center" style={{ width: "10%", backgroundColor: accent }}>
            <span className="text-[7px] font-mono font-bold mix-blend-difference text-white">10</span>
          </div>
        </div>
      </div>

      {/* Swatches with labels */}
      <div className="flex gap-2">
        {[
          { hex: primary, label: "Primary (60%)", role: "Backgrounds, large surfaces" },
          { hex: secondary, label: "Secondary (30%)", role: "Cards, sections, supporting" },
          { hex: accent, label: "Accent (10%)", role: "CTAs, highlights, active states" },
        ].map((c, i) => (
          <div key={i} className="flex-1 border border-border-subtle">
            <div className="h-12" style={{ backgroundColor: c.hex }} />
            <div className="px-2 py-1.5 bg-surface">
              <p className="text-[9px] font-mono text-foreground">{c.hex}</p>
              <p className="text-[8px] font-mono text-foreground-dim">{c.label}</p>
              <p className="text-[7px] font-mono text-foreground-dim/50">{c.role}</p>
            </div>
          </div>
        ))}
        {colors.slice(3).map((hex, i) => (
          <div key={`extra-${i}`} className="border border-border-subtle" style={{ width: 48 }}>
            <div className="h-12" style={{ backgroundColor: hex }} />
            <div className="px-1 py-1 bg-surface">
              <p className="text-[8px] font-mono text-foreground-dim">{hex}</p>
            </div>
          </div>
        ))}
      </div>

      {/* UI mockup showing colors in context */}
      <div>
        <p className="text-[9px] font-mono text-foreground-dim mb-1.5">PREVIEW — UI CONTEXT</p>
        <div className="border border-border h-32 overflow-hidden" style={{ backgroundColor: primary }}>
          {/* Nav bar */}
          <div className="h-6 flex items-center px-3 gap-2" style={{ backgroundColor: secondary }}>
            <div className="w-8 h-2" style={{ backgroundColor: accent }} />
            <div className="flex-1" />
            <div className="w-4 h-2" style={{ backgroundColor: `${accent}60` }} />
            <div className="w-4 h-2" style={{ backgroundColor: `${accent}60` }} />
          </div>
          {/* Content */}
          <div className="flex gap-2 p-3">
            {/* Sidebar */}
            <div className="w-16 space-y-1.5" style={{ backgroundColor: secondary, padding: 4 }}>
              {[1,2,3,4].map(n => <div key={n} className="h-1.5 rounded-sm" style={{ backgroundColor: `${primary}80`, width: `${60+n*8}%` }} />)}
            </div>
            {/* Main */}
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24" style={{ backgroundColor: `${secondary}` }} />
              <div className="h-1.5 w-full" style={{ backgroundColor: `${secondary}40` }} />
              <div className="h-1.5 w-3/4" style={{ backgroundColor: `${secondary}40` }} />
              <div className="flex gap-1.5 mt-1">
                <div className="h-4 w-14 flex items-center justify-center" style={{ backgroundColor: accent }}>
                  <div className="h-1 w-8" style={{ backgroundColor: primary }} />
                </div>
                <div className="h-4 w-14 border" style={{ borderColor: `${secondary}60` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Typography Preview ───────────────────────────────────────────────────────

function TypographyPreview({ body }: { body: string }) {
  const lower = body.toLowerCase();

  // Detect font categories
  const isGeo = lower.includes("geometric") || lower.includes("inter") || lower.includes("helvetica") || lower.includes("futura");
  const isHumanist = lower.includes("humanist") || lower.includes("gill") || lower.includes("frutiger") || lower.includes("open sans");
  const isSerif = lower.includes("serif") || lower.includes("georgia") || lower.includes("playfair") || lower.includes("merriweather");
  const isMono = lower.includes("mono") || lower.includes("code") || lower.includes("plex mono") || lower.includes("jetbrains");
  const isSlab = lower.includes("slab") || lower.includes("roboto slab") || lower.includes("rockwell");

  const headingFont = isSerif ? "Georgia, serif" : isGeo ? "system-ui, sans-serif" : isSlab ? "'Rockwell', serif" : "system-ui, sans-serif";
  const bodyFont = isMono ? "'IBM Plex Mono', monospace" : isHumanist ? "'Segoe UI', sans-serif" : "system-ui, sans-serif";

  return (
    <div className="space-y-3">
      <p className="text-[9px] font-mono text-foreground-dim">TYPOGRAPHY PREVIEW</p>
      <div className="border border-border bg-surface-raised p-4 space-y-3">
        {/* Heading sample */}
        <div>
          <p className="text-[8px] font-mono text-foreground-dim/50 mb-1">HEADING</p>
          <p className="text-[22px] text-foreground leading-tight" style={{ fontFamily: headingFont }}>Build something modular</p>
          <p className="text-[16px] text-foreground-muted leading-snug mt-1" style={{ fontFamily: headingFont }}>The future of virtual departments</p>
        </div>
        <div className="h-px bg-border" />
        {/* Body sample */}
        <div>
          <p className="text-[8px] font-mono text-foreground-dim/50 mb-1">BODY</p>
          <p className="text-[13px] text-foreground-muted leading-relaxed" style={{ fontFamily: bodyFont }}>
            Every organisation has departments. We made them deployable. Modular AI agents replace manual coordination, giving your team back the hours they lose to process overhead.
          </p>
        </div>
        <div className="h-px bg-border" />
        {/* Scale */}
        <div>
          <p className="text-[8px] font-mono text-foreground-dim/50 mb-1">SCALE</p>
          <div className="space-y-1">
            {[
              { label: "H1", size: 24, weight: 700 },
              { label: "H2", size: 18, weight: 600 },
              { label: "H3", size: 14, weight: 600 },
              { label: "Body", size: 13, weight: 400 },
              { label: "Small", size: 11, weight: 400 },
              { label: "Label", size: 10, weight: 500 },
            ].map(t => (
              <div key={t.label} className="flex items-baseline gap-3">
                <span className="text-[8px] font-mono text-foreground-dim w-8 shrink-0">{t.label}</span>
                <span className="text-foreground-muted" style={{ fontSize: t.size, fontWeight: t.weight, fontFamily: t.label.startsWith("H") ? headingFont : bodyFont }}>
                  The quick brown fox
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Layout Preview ───────────────────────────────────────────────────────────

function LayoutPreview({ body }: { body: string }) {
  const lower = body.toLowerCase();
  const [activeLayout, setActiveLayout] = useState(0);

  const layouts: { name: string; desc: string; match: boolean; render: () => React.ReactNode }[] = [
    {
      name: "Spacious", desc: "Generous whitespace, clear hierarchy", match: lower.includes("minimal") || lower.includes("whitespace") || lower.includes("spacious") || lower.includes("breathe"),
      render: () => (
        <div className="space-y-3 pt-3 px-6">
          <div className="h-2.5 w-36 bg-foreground-dim/15" />
          <div className="h-1 w-full bg-foreground-dim/5" />
          <div className="h-1 w-5/6 bg-foreground-dim/5" />
          <div className="h-1 w-2/3 bg-foreground-dim/5" />
          <div className="flex gap-2 pt-3"><div className="h-5 w-20 bg-primary/20" /><div className="h-5 w-20 border border-border-subtle" /></div>
        </div>
      ),
    },
    {
      name: "Grid", desc: "Modular cards, structured", match: lower.includes("grid") || lower.includes("column") || lower.includes("modular") || lower.includes("card"),
      render: () => (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-2">
          {[1,2,3,4,5,6].map(n => <div key={n} className="border border-border-subtle bg-background p-1.5 space-y-1"><div className="h-5 bg-foreground-dim/5" /><div className="h-1 w-3/4 bg-foreground-dim/10" /><div className="h-1 w-1/2 bg-foreground-dim/5" /></div>)}
        </div>
      ),
    },
    {
      name: "Split", desc: "Two columns, content + sidebar", match: lower.includes("split") || lower.includes("sidebar") || lower.includes("two column") || lower.includes("asymmetric"),
      render: () => (
        <div className="flex gap-2 p-2 h-full">
          <div className="flex-1 space-y-1.5 pt-1"><div className="h-2 w-24 bg-foreground-dim/15" /><div className="h-1 w-full bg-foreground-dim/5" /><div className="h-1 w-5/6 bg-foreground-dim/5" /><div className="h-1 w-4/6 bg-foreground-dim/5" /><div className="h-4 w-16 bg-primary/15 mt-2" /></div>
          <div className="w-24 border-l border-border-subtle pl-2 space-y-1.5"><div className="h-1.5 w-full bg-foreground-dim/10" /><div className="h-1.5 w-3/4 bg-foreground-dim/5" /><div className="h-1.5 w-full bg-foreground-dim/10" /><div className="h-1.5 w-2/3 bg-foreground-dim/5" /></div>
        </div>
      ),
    },
    {
      name: "Dense", desc: "Compact rows, data-rich", match: lower.includes("dense") || lower.includes("compact") || lower.includes("table") || lower.includes("packed"),
      render: () => (
        <div className="space-y-0 p-1">
          {[1,2,3,4,5,6,7,8].map(n => <div key={n} className="flex items-center gap-1.5 py-1 border-b border-border-subtle/30 px-2"><div className="w-1.5 h-1.5 bg-primary/30 shrink-0" /><div className="h-1 bg-foreground-dim/10" style={{width:`${35+n*7}%`}} /><div className="h-1 w-6 bg-foreground-dim/5 ml-auto" /></div>)}
        </div>
      ),
    },
    {
      name: "Hero", desc: "Full-width top section, stacked", match: lower.includes("hero") || lower.includes("full-width") || lower.includes("landing") || lower.includes("centered"),
      render: () => (
        <div className="space-y-0">
          <div className="h-14 bg-foreground-dim/5 flex items-center justify-center"><div className="space-y-1 text-center"><div className="h-2 w-28 bg-foreground-dim/15 mx-auto" /><div className="h-1 w-40 bg-foreground-dim/5 mx-auto" /></div></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-2">{[1,2,3].map(n => <div key={n} className="border border-border-subtle p-1.5 space-y-1"><div className="h-1.5 w-full bg-foreground-dim/10" /><div className="h-1 w-3/4 bg-foreground-dim/5" /></div>)}</div>
        </div>
      ),
    },
  ];

  // Auto-select best match
  const bestMatch = layouts.findIndex(l => l.match);
  const active = activeLayout >= 0 ? activeLayout : (bestMatch >= 0 ? bestMatch : 0);

  return (
    <div className="space-y-3">
      <p className="text-[9px] font-mono text-foreground-dim">LAYOUT OPTIONS</p>

      {/* Tabs */}
      <div className="flex gap-1">
        {layouts.map((l, i) => (
          <button key={l.name} onClick={() => setActiveLayout(i)}
            className={cn("text-[9px] font-mono px-2.5 py-1 border transition-colors",
              i === active ? "border-primary text-primary bg-primary/5" :
              l.match ? "border-border text-foreground-muted hover:border-foreground-dim" :
              "border-border-subtle text-foreground-dim/40 hover:text-foreground-dim",
            )}>
            {l.name} {l.match && i !== active ? "·" : ""}
          </button>
        ))}
      </div>

      {/* Preview */}
      <div className="border border-border bg-surface-raised overflow-hidden" style={{ height: 150 }}>
        <div className="h-5 border-b border-border-subtle flex items-center px-3 gap-2">
          <div className="w-6 h-1.5 bg-foreground-dim/20" />
          <div className="flex-1" />
          <div className="w-3 h-1.5 bg-foreground-dim/10" />
          <div className="w-3 h-1.5 bg-foreground-dim/10" />
        </div>
        {layouts[active].render()}
      </div>

      <p className="text-[8px] font-mono text-foreground-dim/50">{layouts[active].desc} {layouts[active].match ? "— matches your layout direction" : ""}</p>
    </div>
  );
}

// ── Photography Style Preview ────────────────────────────────────────────────

function PhotographyPreview({ body, brief, outputs }: { body: string; brief?: BriefData; outputs?: Record<string, string> }) {
  const lower = body.toLowerCase();
  const [genImages, setGenImages] = useState<{ url: string; label: string }[]>([]);
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [showGallery, setShowGallery] = useState(false);

  const moods: { label: string; match: boolean; desc: string; visual: string }[] = [
    { label: "Natural light", match: lower.includes("natural") || lower.includes("soft light") || lower.includes("daylight"), desc: "Soft, ambient, no harsh shadows", visual: "bg-gradient-to-br from-[#F5F0E8] to-[#E8E0D0]" },
    { label: "Studio/clean", match: lower.includes("studio") || lower.includes("clean") || lower.includes("minimal") || lower.includes("white"), desc: "Controlled, crisp, product-forward", visual: "bg-gradient-to-b from-[#F8F8F8] to-[#E0E0E0]" },
    { label: "Documentary", match: lower.includes("documentary") || lower.includes("candid") || lower.includes("authentic") || lower.includes("real"), desc: "Unposed, real moments, raw", visual: "bg-gradient-to-br from-[#4A4A4A] to-[#2A2A2A]" },
    { label: "Dark/moody", match: lower.includes("dark") || lower.includes("moody") || lower.includes("dramatic") || lower.includes("contrast"), desc: "High contrast, shadows, atmosphere", visual: "bg-gradient-to-b from-[#1A1A2E] to-[#0A0A0F]" },
    { label: "Warm tones", match: lower.includes("warm") || lower.includes("golden") || lower.includes("earth") || lower.includes("amber"), desc: "Golden hour, earth tones, inviting", visual: "bg-gradient-to-br from-[#D4A574] to-[#8B6B4A]" },
    { label: "Cool/tech", match: lower.includes("cool") || lower.includes("tech") || lower.includes("blue") || lower.includes("modern"), desc: "Blue tint, sleek, futuristic", visual: "bg-gradient-to-br from-[#1A2744] to-[#0D1B2A]" },
  ];

  const activeMoods = moods.filter(m => m.match);
  if (activeMoods.length === 0) activeMoods.push(moods[0]);

  const subjects: { label: string; match: boolean }[] = [
    { label: "People at work", match: lower.includes("people") || lower.includes("team") || lower.includes("workplace") || lower.includes("educator") || lower.includes("classroom") },
    { label: "Product/UI", match: lower.includes("product") || lower.includes("interface") || lower.includes("screen") },
    { label: "Abstract/texture", match: lower.includes("abstract") || lower.includes("texture") || lower.includes("pattern") },
    { label: "Architecture", match: lower.includes("architecture") || lower.includes("space") || lower.includes("building") },
    { label: "Hands/detail", match: lower.includes("hands") || lower.includes("detail") || lower.includes("close-up") || lower.includes("material") },
  ];
  const activeSubjects = subjects.filter(s => s.match).map(s => s.label);

  // Build brand context from brief + other step outputs
  function buildBrandContext() {
    const colors = outputs?.visual ? extractHexColors(outputs.visual) : [];
    const colorLines = outputs?.visual ? parseColorLines(outputs.visual) : [];

    // Extract archetype from personality
    let archetype = "";
    if (outputs?.personality) {
      const arch = findSelectedArchetype(outputs.personality);
      if (arch) archetype = arch.name;
    }

    // Extract personality traits
    let personality = "";
    if (outputs?.personality) {
      const traits = outputs.personality.split("\n")
        .filter(l => /^\d+\.\s/.test(l.trim()))
        .map(l => l.replace(/^\d+\.\s*/, "").split(/[:\-—]/)[0].trim())
        .slice(0, 5)
        .join(", ");
      if (traits) personality = traits;
    }

    return {
      brandName: brief?.brand_name ?? "",
      sector: brief?.sector ?? "",
      audience: brief?.target_audience ?? "",
      personality,
      archetype,
      colors: colors.slice(0, 5),
      colorNames: colorLines.slice(0, 5).map(c => c.name).filter(Boolean),
      mood: activeMoods.map(m => m.label).join(", "),
    };
  }

  async function generatePhoto() {
    setGenLoading(true); setGenError(null); setShowGallery(true);
    const moodDesc = activeMoods.map(m => m.label).join(", ");
    const subjectDesc = activeSubjects.length > 0 ? activeSubjects.join(", ") : "modern workspace";
    const prompt = `${subjectDesc}. Mood: ${moodDesc}. ${body.split("\n").filter(l => l.trim()).slice(0, 4).join(". ")}`;
    const brandContext = buildBrandContext();

    try {
      const r = await fetch("/api/studio/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, style: moodDesc, brandContext }),
      });
      const d = await r.json();
      if (d.images) setGenImages(d.images);
      else if (d.url) setGenImages([{ url: d.url, label: "Brand photo" }]);
      else setGenError(d.error ?? "Failed to generate");
    } catch (e) { setGenError(e instanceof Error ? e.message : "Failed"); }
    finally { setGenLoading(false); }
  }

  return (
    <div className="space-y-3">
      <p className="text-[9px] font-mono text-foreground-dim">PHOTOGRAPHY DIRECTION</p>

      {/* Mood swatches */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
        {moods.map(m => (
          <div key={m.label} className={cn("border overflow-hidden", m.match ? "border-primary/40" : "border-border-subtle opacity-30")}>
            <div className={cn("h-14", m.visual)} />
            <div className="px-2 py-1.5 bg-surface">
              <p className={cn("text-[9px] font-mono", m.match ? "text-foreground font-medium" : "text-foreground-dim")}>{m.label}</p>
              <p className="text-[7px] font-mono text-foreground-dim/50">{m.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Subjects */}
      <div>
        <p className="text-[8px] font-mono text-foreground-dim/50 mb-1">SUBJECTS</p>
        <div className="flex flex-wrap gap-1">
          {subjects.map(s => (
            <span key={s.label} className={cn("text-[9px] font-mono px-2 py-0.5 border", s.match ? "border-primary/30 text-primary bg-primary/5" : "border-border text-foreground-dim/40")}>{s.match ? "✓ " : ""}{s.label}</span>
          ))}
        </div>
      </div>

      {/* Generate button */}
      <div>
        <button onClick={generatePhoto} disabled={genLoading}
          className={cn("w-full flex items-center justify-center gap-2 py-2.5 border transition-colors",
            genLoading ? "border-border text-foreground-dim" : "border-primary/30 text-primary hover:bg-primary/5")}>
          {genLoading ? <><IconLoader size={10} className="animate-spin" /> Generating 3 brand photos...</> : <><IconSparkles size={10} /> {genImages.length > 0 ? "Regenerate 3 photos" : "Generate 3 brand photos"}</>}
        </button>
        {genError && <p className="text-[9px] font-mono text-error mt-1.5">{genError}</p>}
      </div>

      {/* Gallery */}
      {showGallery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-background/80" onClick={() => setShowGallery(false)} />
          <div className="relative w-full max-w-3xl max-h-[85vh] border border-border bg-surface flex flex-col mx-4">
            <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
              <div>
                <h2 className="text-[14px] text-foreground font-medium">Brand Photography</h2>
                <p className="text-[10px] font-mono text-foreground-dim mt-0.5">
                  {brief?.brand_name ?? "Brand"} · {activeMoods.map(m => m.label).join(" + ")} · {activeSubjects.join(", ") || "General"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={generatePhoto} disabled={genLoading}
                  className={cn("flex items-center gap-1 px-3 py-1.5 border text-[10px] font-mono transition-colors",
                    genLoading ? "border-border text-foreground-dim" : "border-primary/30 text-primary hover:bg-primary/5")}>
                  {genLoading ? <><IconLoader size={8} className="animate-spin" /> Generating...</> : <><IconRefresh size={8} /> Regenerate</>}
                </button>
                <button onClick={() => setShowGallery(false)} className="p-1.5 text-foreground-dim hover:text-foreground transition-colors">
                  <IconX size={14} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {genLoading && genImages.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[1,2,3].map(n => (
                    <div key={n} className="border border-border bg-surface-raised aspect-square flex items-center justify-center">
                      <div className="text-center">
                        <IconLoader size={14} className="animate-spin text-foreground-dim/30 mx-auto mb-1" />
                        <p className="text-[8px] font-mono text-foreground-dim/30">{["Color & Form","Texture","Atmosphere"][n-1]}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {genImages.map((img, i) => (
                    <div key={i} className="border border-border overflow-hidden group">
                      <div className="aspect-square relative">
                        <img src={img.url} alt={img.label} className="w-full h-full object-cover" />
                        <div className="absolute bottom-0 left-0 right-0 bg-background/70 px-2 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-[9px] font-mono text-foreground">{img.label}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-5 py-2.5 border-t border-border-subtle bg-surface-raised shrink-0 flex items-center justify-between">
              <p className="text-[8px] font-mono text-foreground-dim">{genImages.length} photos · DALL-E 3 · brand colors + personality integrated</p>
              <button onClick={() => setShowGallery(false)} className="text-[10px] font-mono text-foreground-dim hover:text-foreground transition-colors">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════

function ContentLines({ body, editing, onChange, onRegen }: { body: string; editing: boolean; onChange?: (b: string) => void; onRegen?: (lineIdx: number) => void }) {
  const ls = body.split("\n");
  let ctx: "use" | "avoid" | null = null;

  function set(i: number, v: string) { if (!onChange) return; const u = [...ls]; u[i] = v; onChange(u.join("\n")); }
  function rm(i: number) { onChange?.(ls.filter((_, j) => j !== i).join("\n")); }
  function add() { onChange?.([...ls, "- "].join("\n")); }

  function swatch(text: string) {
    const m = text.match(/#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})/);
    return m ? <span className="inline-block w-3 h-3 border border-border align-middle mx-1" style={{ backgroundColor: m[0] }} /> : null;
  }

  // Group lines into: sub-headers, numbered rows, bullet rows, quotes, plain
  type Row = { type: "header"; idx: number; text: string; ctx: "use"|"avoid"|null }
    | { type: "numbered"; idx: number; num: string; name: string; desc: string }
    | { type: "bullet"; idx: number; text: string; name: string; desc: string; ctx: "use"|"avoid"|null }
    | { type: "quote"; idx: number; text: string }
    | { type: "plain"; idx: number; text: string };

  const rows: Row[] = [];
  let curCtx: "use"|"avoid"|null = null;

  ls.forEach((line, i) => {
    const t = line.trim();
    if (!t || t === "{" || t === "}" || /^"(kids_used|tool_calls|step_complete|next_step)"/.test(t) || /^```/.test(t)) return;

    // Sub-header
    if (/^[A-Z]/.test(t) && t.length < 60 && !t.includes(":") && !t.includes(".")) {
      const lo = t.toLowerCase();
      if (lo.includes("use") || lo.includes("always") || lo.includes("do ")) curCtx = "use";
      else if (lo.includes("avoid") || lo.includes("never") || lo.includes("don't") || lo.includes("don\u2019t")) curCtx = "avoid";
      else curCtx = null;
      rows.push({ type: "header", idx: i, text: t, ctx: curCtx });
      return;
    }

    // Numbered
    const nm = t.match(/^(\d+)\.\s*(.*)/);
    if (nm) {
      const kv = nm[2].match(/^([^:—–]+)[:\u2014\u2013–]\s*(.+)/);
      rows.push({ type: "numbered", idx: i, num: nm[1], name: kv ? kv[1].trim() : nm[2], desc: kv ? kv[2].trim() : "" });
      return;
    }

    // Bullet
    if (/^[-•]\s/.test(t)) {
      const text = t.replace(/^[-•]\s/, "");
      const kv = text.match(/^([^:—–]+)[:\u2014\u2013–]\s*(.+)/);
      rows.push({ type: "bullet", idx: i, text, name: kv ? kv[1].trim() : text, desc: kv ? kv[2].trim() : "", ctx: curCtx });
      return;
    }

    // Quoted
    if (/^[>"]/.test(t)) {
      rows.push({ type: "quote", idx: i, text: t.replace(/^>\s*/, "").replace(/^["']|["']$/g, "") });
      return;
    }

    // Plain
    rows.push({ type: "plain", idx: i, text: t });
  });

  // Check if content has numbered items with key:value (table-worthy)
  const numberedWithKV = rows.filter(r => r.type === "numbered" && (r as {desc:string}).desc);
  const useTable = numberedWithKV.length >= 2;

  // Group consecutive use/avoid bullets for 2-column table rendering
  type Group = { type: "use-avoid"; useHeader: Row; avoidHeader: Row | null; useRows: Row[]; avoidRows: Row[] }
    | { type: "row"; row: Row; ri: number };

  const groups: Group[] = [];
  let i2 = 0;
  while (i2 < rows.length) {
    const r = rows[i2];
    // Detect a use/avoid header pair
    if (r.type === "header" && (r as {ctx:"use"|"avoid"|null}).ctx) {
      const h1 = r as { idx:number; text:string; ctx:"use"|"avoid"|null };
      const group: Group = { type: "use-avoid", useHeader: r, avoidHeader: null, useRows: [], avoidRows: [] };
      let cur = h1.ctx;
      i2++;
      while (i2 < rows.length) {
        const nr = rows[i2];
        if (nr.type === "header") {
          const nh = nr as { ctx:"use"|"avoid"|null };
          if (nh.ctx === "use" || nh.ctx === "avoid") { cur = nh.ctx; if (nh.ctx === "avoid") group.avoidHeader = nr; i2++; continue; }
          break;
        }
        if (nr.type === "bullet") {
          if (cur === "use") group.useRows.push(nr);
          else group.avoidRows.push(nr);
          i2++;
          continue;
        }
        break;
      }
      groups.push(group);
      continue;
    }
    groups.push({ type: "row", row: r, ri: i2 });
    i2++;
  }

  return (
    <div className="space-y-0">
      {groups.map((g, gi) => {
        // ── Use/Avoid 2-column table ──
        if (g.type === "use-avoid") {
          const ua = g as { useHeader: Row; avoidHeader: Row|null; useRows: Row[]; avoidRows: Row[] };
          const maxLen = Math.max(ua.useRows.length, ua.avoidRows.length);
          return (
            <div key={`ua-${gi}`}>
              {gi > 0 && <div className="h-px bg-border my-2" />}
              <div className="grid grid-cols-2 border border-border-subtle">
                {/* Use header */}
                <div className="px-3 py-1.5 border-b border-border-subtle bg-success/[0.03]">
                  {editing
                    ? <input value={(ua.useHeader as {text:string}).text} onChange={e => set((ua.useHeader as {idx:number}).idx, e.target.value)} className={cn(S.editField, "text-[9px] font-mono text-success uppercase tracking-[0.08em]")} />
                    : <p className="text-[9px] font-mono text-success uppercase tracking-[0.08em] flex items-center gap-1"><IconCheck size={7} /> {(ua.useHeader as {text:string}).text}</p>}
                </div>
                {/* Avoid header */}
                <div className="px-3 py-1.5 border-b border-l border-border-subtle bg-error/[0.03]">
                  {ua.avoidHeader
                    ? (editing
                      ? <input value={(ua.avoidHeader as {text:string}).text} onChange={e => set((ua.avoidHeader as {idx:number}).idx, e.target.value)} className={cn(S.editField, "text-[9px] font-mono text-error uppercase tracking-[0.08em]")} />
                      : <p className="text-[9px] font-mono text-error uppercase tracking-[0.08em] flex items-center gap-1"><IconX size={7} /> {(ua.avoidHeader as {text:string}).text}</p>)
                    : <p className="text-[9px] font-mono text-error uppercase tracking-[0.08em] flex items-center gap-1"><IconX size={7} /> Avoid</p>}
                </div>
                {/* Rows */}
                {Array.from({ length: maxLen }).map((_, ri) => {
                  const useB = ua.useRows[ri] as { idx:number; text:string } | undefined;
                  const avoidB = ua.avoidRows[ri] as { idx:number; text:string } | undefined;
                  return (
                    <div key={ri} className="contents">
                      <div className="group px-3 py-1 border-b border-border-subtle/50 bg-success/[0.02] flex items-center gap-1.5">
                        {useB ? (<>
                          <span className="text-success text-[7px] shrink-0">+</span>
                          {editing
                            ? <div className="flex-1 flex items-center gap-1"><input value={useB.text} onChange={e => set(useB.idx, `- ${e.target.value}`)} className={cn(S.editField, "flex-1 text-[11px] text-foreground-muted")} /><button onClick={() => rm(useB.idx)} className="text-foreground-dim/20 hover:text-error"><IconX size={6} /></button></div>
                            : <><span className="flex-1 text-[11px] text-foreground-muted">{useB.text}</span><button onClick={() => rm(useB.idx)} className="opacity-0 group-hover:opacity-100 text-foreground-dim/30 hover:text-error transition-opacity"><IconX size={6} /></button></>}
                        </>) : <span className="text-[11px] text-foreground-dim/30">—</span>}
                      </div>
                      <div className="group px-3 py-1 border-b border-l border-border-subtle/50 bg-error/[0.02] flex items-center gap-1.5">
                        {avoidB ? (<>
                          <span className="text-error text-[7px] shrink-0">&times;</span>
                          {editing
                            ? <div className="flex-1 flex items-center gap-1"><input value={avoidB.text} onChange={e => set(avoidB.idx, `- ${e.target.value}`)} className={cn(S.editField, "flex-1 text-[11px] text-foreground-muted")} /><button onClick={() => rm(avoidB.idx)} className="text-foreground-dim/20 hover:text-error"><IconX size={6} /></button></div>
                            : <><span className="flex-1 text-[11px] text-foreground-muted">{avoidB.text}</span><button onClick={() => rm(avoidB.idx)} className="opacity-0 group-hover:opacity-100 text-foreground-dim/30 hover:text-error transition-opacity"><IconX size={6} /></button></>}
                        </>) : <span className="text-[11px] text-foreground-dim/30">—</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }

        // ── Regular rows ──
        const { row, ri } = g as { row: Row; ri: number };

        // ── Sub-header ──
        if (row.type === "header") {
          const h = row as { idx:number; text:string; ctx:"use"|"avoid"|null };
          const color = h.ctx === "use" ? "text-success" : h.ctx === "avoid" ? "text-error" : "text-primary";
          const icon = h.ctx === "use" ? <IconCheck size={7} /> : h.ctx === "avoid" ? <IconX size={7} /> : null;
          return (
            <div key={h.idx}>
              {ri > 0 && <div className="h-px bg-border my-2" />}
              <div className="px-3 py-1.5">
                {editing
                  ? <input value={h.text} onChange={e => set(h.idx, e.target.value)} className={cn(S.editField, `text-[9px] font-mono ${color} uppercase tracking-[0.08em]`)} />
                  : <p className={cn("text-[9px] font-mono uppercase tracking-[0.08em] flex items-center gap-1", color)}>{icon} {h.text}</p>}
              </div>
            </div>
          );
        }

        // ── Numbered — render as table row ──
        if (row.type === "numbered") {
          const n = row as { idx:number; num:string; name:string; desc:string };
          if (useTable) {
            return (
              <div key={n.idx} className="group grid grid-cols-[24px_1fr_1.5fr_auto] border-b border-border-subtle bg-surface-raised">
                {/* # */}
                <div className="px-1 py-2 flex items-start justify-center">
                  <span className="text-[10px] font-mono text-primary">{n.num}.</span>
                </div>
                {/* Name */}
                <div className="px-2 py-2 border-l border-border-subtle">
                  {editing
                    ? <input value={n.name} onChange={e => set(n.idx, `${n.num}. ${e.target.value}${n.desc ? `: ${n.desc}` : ""}`)} className={cn(S.editField, "text-[12px] text-foreground font-medium")} />
                    : <p className="text-[12px] text-foreground font-medium">{n.name}{swatch(n.name)}</p>}
                </div>
                {/* Description */}
                <div className="px-2 py-2 border-l border-border-subtle">
                  {editing
                    ? <input value={n.desc} onChange={e => set(n.idx, `${n.num}. ${n.name}: ${e.target.value}`)} className={cn(S.editField, "flex-1 text-[12px] text-foreground-muted")} />
                    : <p className="text-[12px] text-foreground-muted">{n.desc}{swatch(n.desc)}</p>}
                </div>
                {/* Actions — visible on hover */}
                <div className="flex items-center gap-0.5 px-1 border-l border-border-subtle opacity-0 group-hover:opacity-100 transition-opacity">
                  {onRegen && <button onClick={() => onRegen(n.idx)} title="Regenerate" className="p-1 text-foreground-dim/40 hover:text-primary"><IconRefresh size={8} /></button>}
                  <button onClick={() => rm(n.idx)} title="Delete" className="p-1 text-foreground-dim/40 hover:text-error"><IconX size={8} /></button>
                </div>
              </div>
            );
          }
          // Non-table numbered
          return (
            <div key={n.idx} className="group flex gap-2.5 px-3 py-2 border-b border-border-subtle bg-surface-raised">
              <span className="text-[10px] font-mono text-primary shrink-0 w-4 text-right mt-0.5">{n.num}.</span>
              {editing
                ? <div className="flex-1 flex items-center gap-1">
                    <input value={`${n.name}${n.desc ? `: ${n.desc}` : ""}`} onChange={e => set(n.idx, `${n.num}. ${e.target.value}`)} className={cn(S.editField, "flex-1 text-[12px] text-foreground")} />
                    <button onClick={() => rm(n.idx)} className="text-foreground-dim/20 hover:text-error shrink-0"><IconX size={7} /></button>
                  </div>
                : <>
                    <div className="flex-1">
                      <span className="text-[12px] text-foreground font-medium">{n.name}</span>
                      {n.desc && <><span className="text-[12px] text-foreground-muted"> — {n.desc}</span>{swatch(n.desc)}</>}
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {onRegen && <button onClick={() => onRegen(n.idx)} title="Regenerate" className="p-1 text-foreground-dim/40 hover:text-primary"><IconRefresh size={8} /></button>}
                      <button onClick={() => rm(n.idx)} title="Delete" className="p-1 text-foreground-dim/40 hover:text-error"><IconX size={8} /></button>
                    </div>
                  </>}
            </div>
          );
        }

        // ── Bullet — colored by context ──
        if (row.type === "bullet") {
          const b = row as { idx:number; text:string; name:string; desc:string; ctx:"use"|"avoid"|null };
          const bColor = b.ctx === "use" ? "text-success" : b.ctx === "avoid" ? "text-error" : "text-primary";
          const bSym = b.ctx === "use" ? "+" : b.ctx === "avoid" ? "\u00d7" : "\u25c6";
          const rowBg = b.ctx === "use" ? "bg-success/[0.03]" : b.ctx === "avoid" ? "bg-error/[0.03]" : "bg-surface-raised";
          return (
            <div key={b.idx} className={cn("group flex gap-2 px-3 py-1.5 border-b border-border-subtle/50", rowBg)}>
              <span className={cn("mt-1 shrink-0 text-[7px]", bColor)}>{bSym}</span>
              {editing
                ? <div className="flex-1 flex items-center gap-1">
                    <input value={b.text} onChange={e => set(b.idx, `- ${e.target.value}`)} className={cn(S.editField, "flex-1 text-[12px] text-foreground-muted")} />
                    <button onClick={() => rm(b.idx)} className="text-foreground-dim/20 hover:text-error shrink-0"><IconX size={7} /></button>
                  </div>
                : <>
                    {b.desc
                      ? <p className="flex-1 text-[12px]"><span className="text-foreground font-medium">{b.name}</span>{swatch(b.desc)}<span className="text-foreground-muted"> — {b.desc}</span></p>
                      : <p className="flex-1 text-[12px] text-foreground-muted">{b.text}{swatch(b.text)}</p>}
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {onRegen && <button onClick={() => onRegen(b.idx)} title="Regenerate" className="p-1 text-foreground-dim/40 hover:text-primary"><IconRefresh size={8} /></button>}
                      <button onClick={() => rm(b.idx)} title="Delete" className="p-1 text-foreground-dim/40 hover:text-error"><IconX size={8} /></button>
                    </div>
                  </>}
            </div>
          );
        }

        // ── Quote ──
        if (row.type === "quote") {
          const q = row as { idx:number; text:string };
          return (
            <div key={q.idx} className="border-l-2 border-primary/40 pl-3 py-2 my-1 bg-primary/[0.03]">
              {editing
                ? <input value={q.text} onChange={e => set(q.idx, `> ${e.target.value}`)} className={cn(S.editField, "text-[13px] text-foreground font-medium")} />
                : <p className="text-[13px] text-foreground font-medium">{q.text}</p>}
            </div>
          );
        }

        // ── Plain ──
        const p = row as { idx:number; text:string };
        return (
          <div key={p.idx} className="px-3 py-1">
            {editing
              ? <input value={p.text} onChange={e => set(p.idx, e.target.value)} className={cn(S.editField, "text-[12px] text-foreground-muted")} />
              : <p className="text-[12px] text-foreground-muted leading-relaxed">{p.text}</p>}
          </div>
        );
      })}
      {editing && <button onClick={add} className="flex items-center gap-1 text-[9px] font-mono text-foreground-dim hover:text-primary mt-2 px-3"><IconPlus size={7} /> Add</button>}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// TIMELINE OUTPUT — vertical connected flow with status dots
// ═══════════════════════════════════════════════════════════════════════════════

function TimelineOutput({ content, stepId, onEdit, onRegen, secStats, onApprove, onReject, regenKey, savedAssets, brief, outputs }: {
  content: string; stepId: string; onEdit: (c: string) => void;
  onRegen: (sid: string, i: number, t: string) => void;
  secStats: Record<string, "draft" | "approved" | "rejected">;
  onApprove: (sid: string, i: number, t: string, b: string) => void;
  onReject: (sid: string, i: number, title?: string) => void;
  regenKey: string | null;
  savedAssets?: Array<{step_id:string;label:string;status:string;approved_at:string|null;knowledge_entry_id:string|null}>;
  brief?: BriefData;
  outputs?: Record<string, string>;
}) {
  const secs = parseSections(content);
  const titled = secs.filter(s => s.title);

  // Use title-based keys instead of index-based to avoid conflicts on regen
  function secKey(sec: { title: string }) { return `${stepId}:${sec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`; }

  const approved = titled.filter(s => secStats[secKey(s)] === "approved").length;
  const [closedKeys, setClosedKeys] = useState<Set<string>>(new Set());
  const [editKey, setEditKey] = useState<string | null>(null);
  const [editVals, setEditVals] = useState<Record<string, string>>({});
  const [versions, setVersions] = useState<Record<string, string[]>>({});

  // Track versions by title key
  const prevBodies = useRef<Record<string, string>>({});
  useEffect(() => {
    secs.forEach(s => {
      if (!s.title) return;
      const k = secKey(s);
      if (prevBodies.current[k] && prevBodies.current[k] !== s.body && prevBodies.current[k].trim()) {
        setVersions(v => ({ ...v, [k]: [prevBodies.current[k], ...(v[k] ?? [])].slice(0, 5) }));
      }
      prevBodies.current[k] = s.body;
    });
  }, [content]);

  function editSec(i: number, b: string) {
    const u = secs.map((s, j) => j === i ? { ...s, body: b } : s);
    onEdit(u.map(s => s.title ? `## ${s.title}\n${s.body}` : s.body).join("\n\n"));
    setEditKey(null);
  }

  function restoreVersion(key: string, verIdx: number, secIdx: number) {
    const ver = versions[key]?.[verIdx];
    if (ver) editSec(secIdx, ver);
  }

  return (
    <div className="space-y-0">
      {/* Progress header */}
      <div className="flex items-center gap-3 mb-5">
        <span className={S.hint}>Progress</span>
        <span className="text-[12px] font-mono text-foreground">{approved}/{titled.length}</span>
        <div className="flex-1 h-0.5 bg-border"><div className="h-full bg-success transition-all duration-500" style={{ width: titled.length ? `${(approved / titled.length) * 100}%` : "0%" }} /></div>
        {approved === titled.length && titled.length > 0 && <span className="text-[9px] font-mono text-success flex items-center gap-1"><IconCheck size={9} /> All approved</span>}
      </div>

      {/* Timeline */}
      {secs.map((sec, i) => {
        if (!sec.title) return sec.body.trim() ? <div key={i} className="ml-8 mb-3"><ContentLines body={sec.body} editing={false} /></div> : null;

        const key = secKey(sec);
        const st = secStats[key] ?? "draft";
        const isOpen = !closedKeys.has(key);
        const isEditing = editKey === key;
        const isLast = i === secs.length - 1;
        const isRegen = regenKey === key;
        const meta = secMeta(sec.title);
        const Icon = meta.icon;
        const vers = versions[key] ?? [];

        // Status styling
        const dotColor = st === "approved" ? "bg-success border-success/50" : st === "rejected" ? "bg-error/20 border-error/50" : isOpen ? "bg-primary/20 border-primary" : "bg-background border-border";
        const dotIcon = st === "approved" ? <IconCheck size={8} className="text-background" /> : st === "rejected" ? <IconX size={8} className="text-error" /> : null;
        const lineColor = st === "approved" ? "bg-success/30" : "bg-border";

        return (
          <div key={i} className="flex gap-0">
            {/* Timeline spine */}
            <div className="flex flex-col items-center w-8 shrink-0">
              {/* Dot */}
              <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 z-10", dotColor)}>
                {dotIcon}
              </div>
              {/* Line */}
              {!isLast && <div className={cn("w-0.5 flex-1 min-h-[20px]", lineColor)} />}
            </div>

            {/* Content */}
            <div className={cn("flex-1 pb-5 -mt-0.5", isLast && "pb-0")}>
              {/* Header row with inline actions */}
              <div className="flex items-center gap-2">
                {/* Toggle */}
                <button
                  onClick={() => setClosedKeys(prev => { const n = new Set(prev); if (isOpen) n.add(key); else n.delete(key); return n; })}
                  className="flex items-center gap-2 flex-1 group"
                >
                  <div className="w-5 h-5 flex items-center justify-center shrink-0">
                    <Icon size={11} className={cn(st === "approved" ? "text-success" : "text-foreground-dim", "group-hover:text-foreground transition-colors")} />
                  </div>
                  <span className={cn(
                    "text-[11px] font-mono uppercase tracking-[0.06em] flex-1 text-left",
                    st === "approved" ? "text-success" : isOpen ? "text-foreground" : "text-foreground-muted",
                    "group-hover:text-foreground transition-colors",
                  )}>
                    {sec.title}
                  </span>
                  {st === "approved" && (() => {
                    const asset = savedAssets?.find(a => a.step_id.includes(sec.title.toLowerCase().replace(/[^a-z0-9]+/g,"-")) && a.status === "approved");
                    return asset ? (
                      <span className="flex items-center gap-1 text-[8px] font-mono text-success border border-success/20 px-1.5 py-0.5">
                        <IconBookOpen size={7}/> In knowledge graph
                      </span>
                    ) : <span className="text-[8px] font-mono text-success">approved</span>;
                  })()}
                  {st === "rejected" && <span className="text-[8px] font-mono text-error/50">rejected</span>}
                  <IconChevronRight size={10} className={cn("text-foreground-dim transition-transform", isOpen && "rotate-90")} />
                </button>

                {/* Section actions — always visible in header */}
                {(() => {
                  const lo = sec.title.toLowerCase();
                  const isVisual = lo.includes("color") || lo.includes("typography") || lo.includes("archetype") || lo.includes("personality") || lo.includes("photo") || lo.includes("layout") || lo.includes("icon");
                  return (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {st !== "approved" && (
                        <button onClick={() => onApprove(stepId, i, sec.title, sec.body)} className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono font-medium text-background bg-success hover:bg-success/90 transition-colors">
                          <IconCheck size={10} strokeWidth={2} /> Approve
                        </button>
                      )}
                      {!isVisual && (
                        <button onClick={() => { setEditKey(key); setEditVals(p => ({ ...p, [key]: sec.body })); if (!isOpen) setClosedKeys(prev => { const n = new Set(prev); n.delete(key); return n; }); }} className="flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono text-primary border border-primary/30 hover:bg-primary/5 transition-colors">
                          <IconEdit size={9} /> Edit
                        </button>
                      )}
                      <button onClick={() => onRegen(stepId, i, sec.title)} disabled={isRegen} className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-foreground-dim hover:text-primary border border-border transition-colors">
                        {isRegen ? <IconLoader size={9} className="animate-spin" /> : <IconRefresh size={9} />} Redo
                      </button>
                    </div>
                  );
                })()}
              </div>

              {/* Expanded content */}
              {isOpen && (
                <div className="mt-2.5 ml-7 space-y-3">
                  {/* Content or editor */}
                  <div className={cn("border border-border-subtle overflow-hidden", st === "approved" && "border-success/20")}>
                    {isEditing ? (
                      <div className="space-y-2">
                        {/* Archetype picker in edit mode */}
                        {sec.title.toLowerCase().includes("archetype") && (
                          <div className="mb-2">
                            <ArchetypeWheel
                              selectedName={editVals[key] ?? sec.body}
                              editing={true}
                              onSelect={(name) => {
                                const currentBody = editVals[key] ?? sec.body;
                                setEditVals(p => ({ ...p, [key]: rebuildArchetypeBody(name, currentBody) }));
                              }}
                            />
                          </div>
                        )}
                        {/* Personality chart in edit mode */}
                        {sec.title.toLowerCase().includes("personality trait") && (
                          <div className="mb-2">
                            <PersonalityChart body={editVals[key] ?? sec.body} editing={true} />
                          </div>
                        )}
                        {/* Color picker in edit mode */}
                        {sec.title.toLowerCase().includes("color") && (
                          <div className="mb-2">
                            <ColorEditor body={editVals[key] ?? sec.body} onChange={v => setEditVals(p => ({ ...p, [key]: v }))} />
                          </div>
                        )}
                        <ContentLines body={editVals[key] ?? sec.body} editing={true} onChange={v => setEditVals(p => ({ ...p, [key]: v }))} />
                        <div className="flex gap-2 pt-1">
                          <button onClick={() => editSec(i, editVals[key] ?? sec.body)} className={S.btnPrimary}><IconSave size={8} /> Save</button>
                          <button onClick={() => setEditKey(null)} className={S.btnGhost}>Cancel</button>
                        </div>
                      </div>
                    ) : (
                      <>
                      {/* Archetype chart — also clickable in view mode to re-select */}
                      {sec.title.toLowerCase().includes("archetype") && (
                        <div className="mb-3">
                          <ArchetypeWheel
                            selectedName={sec.body}
                            editing={true}
                            onSelect={(name) => {
                              editSec(i, rebuildArchetypeBody(name, sec.body));
                            }}
                          />
                        </div>
                      )}
                      {/* Personality dimensions chart — always interactive */}
                      {sec.title.toLowerCase().includes("personality trait") && <div className="mb-3"><PersonalityChart body={sec.body} editing={true} /></div>}
                      {/* Visual identity — always interactive */}
                      {sec.title.toLowerCase().includes("color") && (
                        <div className="mb-3">
                          <ColorEditor body={sec.body} onChange={v => editSec(i, v)} />
                        </div>
                      )}
                      {sec.title.toLowerCase().includes("typography") && <div className="mb-3"><TypographyPreview body={sec.body} /></div>}
                      {sec.title.toLowerCase().includes("layout") && <div className="mb-3"><LayoutPreview body={sec.body} /></div>}
                      {sec.title.toLowerCase().includes("photo") && <div className="mb-3"><PhotographyPreview body={sec.body} brief={brief} outputs={outputs} /></div>}
                      <ContentLines body={sec.body} editing={false} onChange={v => editSec(i, v)} onRegen={async (lineIdx) => {
                        const ls = sec.body.split("\n");
                        const line = ls[lineIdx]?.trim();
                        if (!line) return;
                        // Detect line format to preserve it
                        const isNumbered = /^\d+\.\s/.test(line);
                        const isBullet = /^[-•]\s/.test(line);
                        const prefix = isNumbered ? line.match(/^(\d+\.)\s/)?.[1] + " " : isBullet ? "- " : "";
                        const content = line.replace(/^\d+\.\s|^[-•]\s/, "");
                        const hasKV = content.includes(": ");
                        try {
                          const r = await fetch("/api/studio/improve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
                            text: `Write ONE alternative for this item. Same format: "${hasKV ? "Name: description" : "single line"}". Different content, same length. No bold, no markdown.\n\nOriginal: ${content}\n\nReturn ONLY the replacement text, nothing else.`,
                            field: sec.title
                          }) });
                          if (r.ok) {
                            const d = await r.json();
                            if (d.improved) {
                              const cleaned = d.improved.trim().replace(/^\d+\.\s|^[-•]\s/, "");
                              const u = [...ls]; u[lineIdx] = prefix + cleaned; editSec(i, u.join("\n"));
                            }
                          }
                        } catch {}
                      }} />
                      </>
                    )}
                  </div>

                  {/* Version history */}
                  {vers.length > 0 && !isEditing && (
                    <details className="ml-0">
                      <summary className="text-[9px] font-mono text-foreground-dim cursor-pointer hover:text-foreground-muted">{vers.length} previous version{vers.length > 1 ? "s" : ""}</summary>
                      <div className="mt-1 space-y-1 pl-4 border-l border-border-subtle">
                        {vers.map((v, vi) => (
                          <button key={vi} onClick={() => restoreVersion(key, vi, i)} className="w-full text-left py-1 hover:bg-surface-raised transition-colors">
                            <span className="text-[9px] font-mono text-foreground-dim">v{vers.length - vi}</span>
                            <span className="text-[11px] text-foreground-muted ml-2">{v.split("\n").filter(l => l.trim())[0]?.slice(0, 60)}...</span>
                          </button>
                        ))}
                      </div>
                    </details>
                  )}

                  {/* Reject option for rejected sections */}
                  {!isEditing && st === "rejected" && (
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-mono text-error">Rejected — use Redo or Edit above</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export function BrandIdentityStudio({ domainSlug, embedded = false, initialStep }: { domainSlug: string; embedded?: boolean; initialStep?: string }) {
  const { data: session } = useSession();
  const wsId = (session?.user as Record<string, unknown> | undefined)?.workspace_id as string | undefined;
  const STORAGE_KEY = useMemo(() => wsId ? `${STORAGE_KEY_PREFIX}:${wsId}:${domainSlug}` : null, [wsId, domainSlug]);
  const [hydrated, setHydrated] = useState(false);
  const [brief, setBrief] = useState<BriefData>({...DEFAULT_BRIEF});
  const [briefDone, setBriefDone] = useState(false);
  const [outputs, setOutputs] = useState<Record<string,string>>({});
  const [statuses, setStatuses] = useState<Record<string,StepStatus>>({});
  const [secStats, setSecStats] = useState<Record<string,"draft"|"approved"|"rejected">>({});
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [activeStep, setActiveStep] = useState<string|null>(initialStep ?? null);
  const [regenKey, setRegenKey] = useState<string|null>(null);
  const [savedAssets, setSavedAssets] = useState<Array<{step_id:string;label:string;status:string;content:string;approved_at:string|null;knowledge_entry_id:string|null}>>([]);
  const abortRefs = useRef<Record<string,AbortController>>({});
  const dbSyncedRef = useRef(false);

  // ── Connect to shared knowledge graph ─────────────────────────────────
  const kg = useKnowledgeGraph();

  // Sync initialStep from parent
  useEffect(() => {
    if (initialStep) setActiveStep(initialStep);
  }, [initialStep]);

  // Step 1: Load localStorage (outputs, statuses, section states + brief as initial fallback)
  useEffect(() => {
    const s = loadStored(domainSlug, wsId);
    if (s) {
      // Load brief from localStorage as initial value (DB will overwrite when ready)
      if (s.brief) setBrief(s.brief);
      if (s.outputs) setOutputs(s.outputs);
      if (s.statuses && s.outputs) {
        // Sanitize: reset status to idle if output is missing (prevents blank state)
        const cleanStatuses: Record<string, StepStatus> = {};
        for (const [k, v] of Object.entries(s.statuses)) {
          cleanStatuses[k] = (v === "draft" || v === "error") && !s.outputs[k] ? "idle" : v as StepStatus;
        }
        setStatuses(cleanStatuses);
      } else if (s.statuses) {
        setStatuses(s.statuses);
      }
      if (s.sectionStatuses) setSecStats(s.sectionStatuses);
      // Don't set briefDone from localStorage here — wait for DB check
    }
    setHydrated(true);
  }, []);

  // Step 2: Sync brief FROM the shared knowledge graph (DB is source of truth)
  // This runs whenever the KG refreshes (including after chat changes)
  // DB values always win over localStorage values
  useEffect(() => {
    if (kg.loading) return;
    const b = kg.brief;
    if (b) {
      const hasData = b.brand_name || b.sector || b.description || b.target_audience;
      if (hasData) {
        setBrief(p => ({
          ...p,
          brand_name: b.brand_name || p.brand_name,
          sector: b.sector || p.sector,
          stage: b.stage || p.stage,
          description: b.description || p.description,
          target_audience: b.target_audience || p.target_audience,
          audience_pain_points: b.audience_pain_points || p.audience_pain_points,
          differentiator: b.differentiator || p.differentiator,
          values: b.values ? b.values.split(",").map((v: string) => v.trim()).filter(Boolean) : p.values,
          tone_guidelines: b.tone_guidelines ? b.tone_guidelines.split(",").map((v: string) => v.trim()).filter(Boolean) : p.tone_guidelines,
        }));
        // DB has meaningful data — mark brief as done
        if (b.brand_name && b.sector) setBriefDone(true);
      }
    } else {
      // DB has no brief — check localStorage for briefDone
      const s = loadStored(domainSlug, wsId);
      if (s?.briefDone) setBriefDone(true);
    }
    dbSyncedRef.current = true;
  }, [kg.brief, kg.loading]);

  // Step 3: Persist to localStorage (brief saved as hydration cache, DB is still source of truth)
  useEffect(() => {
    if (hydrated && STORAGE_KEY) localStorage.setItem(STORAGE_KEY, JSON.stringify({ brief, outputs, statuses, sectionStatuses: secStats, briefDone }));
  }, [brief, outputs, statuses, secStats, briefDone, hydrated]);

  // Step 4: Assets from shared knowledge graph
  const loadAssets = useCallback(() => {
    // Map from KG asset format to studio format
    setSavedAssets(kg.assets.map(a => ({
      step_id: a.step_id,
      label: a.label,
      status: a.status,
      content: a.content,
      approved_at: a.approved_at ?? null,
      knowledge_entry_id: null,
    })));
  }, [kg.assets]);

  useEffect(() => { loadAssets(); }, [loadAssets]);

  // Validate brief — require minimum meaningful content, not just non-empty
  const MIN_LEN = 10;
  const briefErrors: string[] = [];
  if (brief.brand_name.trim().length < 2) briefErrors.push("Brand name is too short");
  if (brief.sector.trim().length < 3) briefErrors.push("Sector needs more detail");
  if (brief.description.trim().length < MIN_LEN) briefErrors.push("Description needs at least a sentence");
  if (brief.target_audience.trim().length < MIN_LEN) briefErrors.push("Target audience needs more detail");
  const ok = briefErrors.length === 0;
  const upd = useCallback(<K extends keyof BriefData>(k:K, v:BriefData[K]) => setBrief(p=>({...p,[k]:v})), []);

  // Direct LLM call for studio generation — bypasses Foundation supervisor
  async function studioGenerate(prompt: string, signal?: AbortSignal): Promise<string> {
    try {
      const res = await fetch("/api/studio/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
        signal,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        throw new Error(err.error ?? `Server error (${res.status})`);
      }
      const data = await res.json();
      return data.text ?? "";
    } catch (err) {
      if (err instanceof Error) throw err;
      throw new Error("Connection failed. Check that the dev server is running.");
    }
  }

  const generate = useCallback(async (step: Step) => {
    if (statuses[step.id] === "generating") return;
    abortRefs.current[step.id]?.abort();
    const ab = new AbortController(); abortRefs.current[step.id] = ab;
    setStatuses(s=>({...s,[step.id]:"generating"})); setErrors(e=>({...e,[step.id]:""})); setActiveStep(step.id);
    try {
      const result = await studioGenerate(step.prompt(brief, outputs), ab.signal);
      if (!result) throw new Error("No response");

      // Detect agent refusal or low-quality response
      const cleaned = clean(result);
      const hasGaps = /blocking.*gap|missing.*brand|brief.*empty|no.*brief.*data/i.test(result);
      const isRefusal = /CONFIDENCE:\s*0\.[0-3]/i.test(result)
        || /SCOPE CHECK/i.test(result)
        || /REQUEST FOR CLARIFICATION/i.test(result)
        || /not a real brand/i.test(result)
        || /input.*incomplete/i.test(result)
        || hasGaps;

      // Only treat as refusal if truly empty or explicitly refused
      // Short but valid responses (e.g. "Correction saved") should not be refused
      if (isRefusal || (cleaned.length < 30 && !cleaned.includes("saved"))) {
        throw new Error(hasGaps
          ? "The domain brief is missing required data. Fill in the brand profile (name, sector, audience, values) in the form above, then regenerate."
          : "The AI needs better input to generate quality content. Please add more detail to your brand name, description, audience, and differentiator.");
      }

      setOutputs(o=>({...o,[step.id]:cleaned})); setStatuses(s=>({...s,[step.id]:"draft"}));
      // Auto-scroll to generated content after a brief delay
      setTimeout(() => {
        const el = document.querySelector("[data-studio-output]");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 200);
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return;
      const msg = e instanceof Error ? e.message : "Generation failed. Check connection.";
      setErrors(er => ({ ...er, [step.id]: msg }));
      setStatuses(s => ({ ...s, [step.id]: "error" }));
    }
  }, [brief, outputs, statuses]);

  // Title-based key for section statuses
  function secStatKey(sid: string, title: string) { return `${sid}:${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`; }

  const approveSec = useCallback(async (sid:string,_i:number,title:string,body:string) => {
    const key = secStatKey(sid, title);
    // Find the step's prompt for provenance
    const step = STEPS.find(s => s.id === sid);
    const prompt = step ? step.prompt(brief, outputs) : "";
    // Detect linked concepts from the step
    const linkedConcepts: string[] = [];
    if (sid === "voice") linkedConcepts.push("brand-voice", "verbal-identity", "brand-messaging");
    else if (sid === "personality") linkedConcepts.push("brand-persona", "brand-archetype", "brand-purpose");
    else if (sid === "visual") linkedConcepts.push("visual-identity", "color-system", "typography-system");
    else if (sid === "messaging") linkedConcepts.push("brand-messaging", "audience-profile", "brand-positioning");
    else if (sid === "guidelines") linkedConcepts.push("brand-guidelines", "brand-identity");

    try {
      await fetch("/api/studio/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department_id: "branding",
          domain_id: domainSlug,
          step_id: `${sid}--${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
          label: title,
          content: body,
          status: "approved",
          source_prompt: prompt.slice(0, 2000),
          brief_snapshot: { brand_name: brief.brand_name, sector: brief.sector, stage: brief.stage, values: brief.values, tone_guidelines: brief.tone_guidelines },
          linked_concepts: linkedConcepts,
        }),
      });
      setSecStats(s => ({ ...s, [key]: "approved" }));
      // Refresh shared knowledge graph so all tabs see the new asset
      await kg.refresh();
    } catch {}
  }, [brief, outputs, kg]);

  const rejectSec = useCallback((sid:string,_i:number,title?:string) => {
    if (!title) return;
    setSecStats(s=>({...s,[secStatKey(sid, title)]:"rejected"}));
  }, []);

  const regenSec = useCallback(async (sid:string,i:number,title:string) => {
    const key = secStatKey(sid, title);
    setRegenKey(key);
    const secs = parseSections(outputs[sid]??"");
    const prev = secs.find((_,j)=>j===i)?.body ?? "";
    const prevLines = prev.split("\n").filter(l => /^\d+\.\s/.test(l.trim()) || /^[-•]\s/.test(l.trim()));
    const itemCount = prevLines.length || 3;

    // Special prompt for Brand Archetype — must score all 12
    const isArchetype = title.toLowerCase().includes("archetype");

    const prompt = isArchetype
      ? `Score ALL 12 of Jung's brand archetypes for this brand. Fresh perspective, different reasoning than before.\n\n` +
        `Brand context:\n${briefCtx(brief)}\n` +
        (outputs.voice ? `Voice: ${outputs.voice.slice(0,150)}\n` : "") +
        `\nSCORE ALL 12 archetypes as percentage (0-100). Use EXACT names only:\n` +
        `Innocent, Explorer, Sage, Hero, Magician, Ruler, Creator, Caregiver, Everyman, Jester, Lover, Rebel\n\n` +
        `Format — one per line, highest first:\n` +
        `1. Name: XX% — one sentence reason\n` +
        `2. Name: XX% — reason\n...(all 12)\n\n` +
        `No ## header. No JSON. No bold. List ALL 12. Different scores and reasoning than before.\n\n` +
        `Previous (change scores and reasoning):\n${prev.slice(0,500)}\n\nWrite ONLY the 12 lines.`
      : `Generate a COMPLETELY DIFFERENT "${title}" section. Fresh angle, different language.\n\n` +
        `Brand context:\n${briefCtx(brief)}\n\n` +
        `STRICT FORMAT — match this exactly:\n` +
        `- Use "1. Name: description" for numbered items (${itemCount} items)\n` +
        `- Use "- item" for bullet lists\n` +
        `- No ## header. No JSON. No bold (**). No markdown.\n` +
        `- Max 1 line per item. Ultra-concise.\n` +
        `- Match the structure of the previous version but with completely different content.\n\n` +
        `Previous (match format, change content entirely):\n${prev.slice(0,400)}\n\n` +
        `Write ONLY the replacement content.`;

    try {
      const result = await studioGenerate(prompt);
      if (result) {
        const cleaned = clean(result);
        const rebuilt = secs.map((s,j) => j===i ? {title:s.title,body:cleaned} : s).map(s=>s.title?`## ${s.title}\n${s.body}`:s.body).join("\n\n");
        setOutputs(o=>({...o,[sid]:rebuilt})); setSecStats(s=>({...s,[key]:"draft"}));
      }
    } catch (e) { console.error("Regen failed:", e); } finally { setRegenKey(null); }
  }, [brief, outputs, domainSlug]);

  // Loading — wait for both hydration and DB sync before showing brief form
  if (!hydrated || (kg.loading && !dbSyncedRef.current)) return <div className="h-full flex items-center justify-center"><IconLoader size={16} className="animate-spin text-foreground-dim"/></div>;

  // ── BRIEF FORM ──────────────────────────────────────────────────────────────
  if (!briefDone) return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5 sm:space-y-6">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className={S.label}>Brand Identity Studio</p>
            <button onClick={() => { if(confirm("Clear all studio data? This cannot be undone.")){STORAGE_KEY && localStorage.removeItem(STORAGE_KEY); setBrief({...DEFAULT_BRIEF}); setBriefDone(false); setOutputs({}); setStatuses({}); setSecStats({}); setErrors({}); setActiveStep(null);} }} className="text-[10px] font-mono text-error border border-error/40 hover:bg-error/10 px-3 py-1 transition-colors">Clear all data</button>
          </div>
          <h1 className="text-[18px] text-foreground font-medium">Tell us about your brand</h1>
          <p className="text-[13px] text-foreground-muted">Pick from options or type your own. This feeds every generation.</p>
        </div>

        <div className="space-y-5">
          <div className="space-y-1"><p className={S.label}>Brand name</p><input value={brief.brand_name} onChange={e=>upd("brand_name",e.target.value)} placeholder="e.g. Vepartment" className={S.input}/></div>
          <Dropdown label="Sector" hint="Pick or type" options={SECTORS} value={brief.sector} onChange={v=>upd("sector",v)} placeholder="e.g. AI / Machine Learning"/>
          <Dropdown label="Stage" hint="Company lifecycle" options={STAGES} value={brief.stage} onChange={v=>upd("stage",v)} placeholder="e.g. Seed"/>
          <BriefField fieldKey="description" label="What you do" hint="Write rough — use Help for guidance, Improve to polish" placeholder="We build... / We help..." value={brief.description} onChange={v=>upd("description",v)} rows={3} domainSlug={domainSlug} />
          <BriefField fieldKey="target_audience" label="Target audience" hint="Who specifically? Upload a doc or provide a URL" placeholder="e.g. CTOs at mid-size SaaS companies" value={brief.target_audience} onChange={v=>upd("target_audience",v)} rows={2} domainSlug={domainSlug} />
          <BriefField fieldKey="audience_pain_points" label="Pain points" hint="What problems do they face?" placeholder="e.g. Managing 10+ tools, no unified ops view" value={brief.audience_pain_points} onChange={v=>upd("audience_pain_points",v)} rows={2} domainSlug={domainSlug} />
          <BriefField fieldKey="differentiator" label="Key differentiator" hint="One thing that makes you different" placeholder="e.g. Only platform treating departments as AI modules" value={brief.differentiator} onChange={v=>upd("differentiator",v)} rows={2} domainSlug={domainSlug} />
          <ChipPicker label="Core values" hint="Pick 3-6" presets={VALUES} value={brief.values} onChange={v=>upd("values",v)} max={6}/>
          <ChipPicker label="Brand tone" hint="How should it sound? Pick 3-5" presets={TONES} value={brief.tone_guidelines} onChange={v=>upd("tone_guidelines",v)} max={5}/>
          <ChipPicker label="Do's — always" hint="Rules the brand follows" presets={DOS} value={brief.dos} onChange={v=>upd("dos",v)}/>
          <ChipPicker label="Don'ts — never" hint="Lines the brand never crosses" presets={DONTS} value={brief.donts} onChange={v=>upd("donts",v)}/>
        </div>

        {/* Validation errors */}
        {briefErrors.length > 0 && (
          <div className="border border-warning/30 bg-warning/5 px-4 py-2.5 space-y-1">
            <p className="text-[10px] font-mono text-warning uppercase tracking-wider">Complete these before starting</p>
            {briefErrors.map((e, i) => (
              <p key={i} className="text-[11px] text-foreground-muted flex items-center gap-2">
                <IconAlertCircle size={9} className="text-warning shrink-0" /> {e}
              </p>
            ))}
          </div>
        )}

        <button onClick={async ()=>{
          if (!ok) return;
          // Save brief to DB through shared knowledge graph
          await kg.updateBrief({
            brand_name: brief.brand_name,
            sector: brief.sector,
            stage: brief.stage,
            description: brief.description,
            target_audience: brief.target_audience,
            audience_pain_points: brief.audience_pain_points,
            differentiator: brief.differentiator,
            values: brief.values.join(", "),
            tone_guidelines: brief.tone_guidelines.join(", "),
            status: "active",
          });
          setBriefDone(true);
        }} disabled={!ok}
          className={cn("w-full flex items-center justify-center gap-2 py-3 border text-[13px] font-medium transition-colors", ok?"border-primary text-primary hover:bg-primary/5":"border-border text-foreground-dim cursor-not-allowed opacity-50")}>
          <IconPlay size={14}/> Start Building Brand Identity
        </button>
      </div>
    </div>
  );

  // ── STUDIO VIEW ─────────────────────────────────────────────────────────────
  const totalApproved = Object.values(secStats).filter(s=>s==="approved").length;
  const totalSecs = Object.keys(secStats).length || 1;

  return (
    <div className={cn("flex h-full overflow-hidden", embedded ? "flex-col" : "flex-col md:flex-row")}>
      {/* Mobile step selector — non-embedded only */}
      {!embedded && (
        <div className="md:hidden shrink-0 border-b border-border bg-surface px-3 py-2 flex items-center gap-3 overflow-x-auto scrollbar-none">
          <button onClick={()=>setBriefDone(false)} className={cn("text-[9px] font-mono uppercase tracking-wider px-2 py-1 shrink-0 whitespace-nowrap transition-colors", !briefDone ? "bg-foreground text-background" : "text-foreground-dim")}>Brief</button>
          {STEPS.map(step => {
            const st = statuses[step.id] ?? "idle";
            return (
              <button key={step.id} onClick={()=>{setBriefDone(true);setActiveStep(step.id);}} className={cn("text-[9px] font-mono uppercase tracking-wider px-2 py-1 shrink-0 whitespace-nowrap transition-colors", activeStep===step.id ? "bg-foreground text-background" : st==="draft" ? "text-success" : "text-foreground-dim")}>{step.label.split(" ").slice(0,2).join(" ")}</button>
            );
          })}
        </div>
      )}
      {/* Sidebar — hidden in embedded mode and on mobile */}
      {!embedded && <aside className="w-52 shrink-0 border-r border-border hidden md:flex flex-col bg-surface">
        <div className="shrink-0 px-3 py-3 border-b border-border space-y-0.5">
          <div className="flex items-center justify-between">
            <p className={S.label}>Brand Identity</p>
            <button onClick={() => { if(confirm("Reset all studio data?")){STORAGE_KEY && localStorage.removeItem(STORAGE_KEY); setBrief({...DEFAULT_BRIEF}); setBriefDone(false); setOutputs({}); setStatuses({}); setSecStats({}); setErrors({}); setActiveStep(null);} }} className="text-[10px] font-mono text-error border border-error/40 hover:bg-error/10 px-2.5 py-0.5 transition-colors">Reset</button>
          </div>
          <p className="text-[13px] text-foreground font-medium truncate">{brief.brand_name}</p>
          <p className="text-[10px] font-mono text-foreground-dim">{brief.sector}</p>
        </div>
        <div className="px-3 py-2 border-b border-border">
          <div className="flex items-center justify-between mb-1"><span className={S.hint}>Approved</span><span className="text-[11px] font-mono text-foreground">{totalApproved}</span></div>
          <div className="w-full h-0.5 bg-border"><div className="h-full bg-success transition-all" style={{width:`${totalSecs?(totalApproved/totalSecs)*100:0}%`}}/></div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <button onClick={()=>setBriefDone(false)} className="w-full flex items-center gap-2 px-3 py-2.5 border-b border-border-subtle text-left hover:bg-surface-raised/50 transition-colors">
            <IconCheck size={11} className="text-success shrink-0"/><span className="text-[12px] text-foreground-muted flex-1">Brief & Rules</span><span className="text-[10px] font-mono text-primary border border-primary/30 px-2 py-0.5">Edit</span>
          </button>
          {STEPS.map(step => {
            const st = statuses[step.id] ?? "idle";
            const act = activeStep === step.id;
            return (
              <button key={step.id} onClick={()=>setActiveStep(step.id)} className={cn("w-full flex items-start gap-2 px-3 py-2.5 border-b border-border-subtle text-left transition-colors", act?"bg-surface-raised text-foreground":"text-foreground-muted hover:text-foreground hover:bg-surface-raised/50")}>
                <div className={cn("w-4 h-4 flex items-center justify-center border shrink-0 mt-0.5", st==="draft"?"border-success/30 text-success":st==="generating"?"border-primary/50":st==="error"||st==="rejected"?"border-error/50 text-error":"border-border text-foreground-dim")}>
                  {st==="draft"?<IconEye size={9}/>:st==="generating"?<IconLoader size={9} className="animate-spin"/>:st==="error"?<IconAlertCircle size={9}/>:<span className="text-[8px] font-mono">{STEPS.indexOf(step)+1}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[12px] leading-snug block">{step.label}</span>
                  {st==="draft" && <span className="text-[8px] font-mono text-success">Needs review</span>}
                </div>
              </button>
            );
          })}
        </div>
        {/* Saved assets panel */}
        {savedAssets.filter(a => a.status === "approved").length > 0 && (
          <div className="shrink-0 border-t border-border">
            <details className="group">
              <summary className="flex items-center justify-between px-3 py-2 cursor-pointer list-none">
                <div className="flex items-center gap-1.5">
                  <IconBookOpen size={10} className="text-success" />
                  <span className="text-[10px] font-mono text-foreground-muted group-open:text-foreground transition-colors">
                    {savedAssets.filter(a => a.status === "approved").length} saved
                  </span>
                </div>
                <IconChevronRight size={9} className="text-foreground-dim group-open:rotate-90 transition-transform" />
              </summary>
              <div className="border-t border-border-subtle max-h-40 overflow-y-auto">
                {savedAssets.filter(a => a.status === "approved").map((a, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5 border-b border-border-subtle/50 last:border-b-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
                    <span className="text-[10px] text-foreground-muted truncate flex-1">{a.label}</span>
                    {a.knowledge_entry_id && <span className="text-[7px] font-mono text-success">KE</span>}
                  </div>
                ))}
                <a href="/dashboard/branding/assets" className="flex items-center justify-center gap-1 px-3 py-1.5 text-[9px] font-mono text-primary hover:bg-primary/5 transition-colors border-t border-border-subtle">
                  View all assets <IconChevronRight size={8} />
                </a>
              </div>
            </details>
          </div>
        )}

        <div className="shrink-0 p-3 border-t border-border">
          <button onClick={()=>{if(!ok)return;STEPS.forEach(s=>{if(!["draft","approved","generating"].includes(statuses[s.id]??"")) generate(s);});}} disabled={!ok||Object.values(statuses).some(s=>s==="generating")}
            className={cn("w-full py-2 border text-[11px] font-mono transition-colors", (!ok||Object.values(statuses).some(s=>s==="generating"))?"border-border text-foreground-dim cursor-not-allowed":"border-primary text-primary hover:bg-primary/5")}>
            {ok ? "Generate remaining" : "Complete profile first"}
          </button>
        </div>
      </aside>}

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {(() => {
          // Auto-select first step if none active
          const currentStep = activeStep || STEPS[0]?.id;
          if (!activeStep && STEPS.length > 0) {
            setTimeout(() => setActiveStep(STEPS[0].id), 0);
            return null;
          }
          const step = STEPS.find(s=>s.id===activeStep)!;
          if (!step) return null;
          const st = statuses[step.id] ?? "idle";
          const output = outputs[step.id];
          const err = errors[step.id];
          return (
            <div className="px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-5 max-w-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className={cn(S.label, "mb-1")}>Step {STEPS.indexOf(step)+1} of {STEPS.length}</p>
                  <h2 className="text-[16px] text-foreground font-medium">{step.label}</h2>
                  <p className="text-[12px] text-foreground-muted mt-1">{step.description}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!output
                    ? <>
                        <button onClick={()=>generate(step)} disabled={st==="generating" || !ok} className={cn(S.btnPrimary, "whitespace-nowrap", (st==="generating"||!ok)&&"opacity-50 cursor-not-allowed")}>
                          {st==="generating"?<><IconLoader size={11} className="animate-spin"/> Generating...</>:<><IconSparkles size={11}/> Generate with AI</>}
                        </button>
                        <button onClick={()=>{
                          const skel = SKELETONS[step.id] ?? [];
                          const manual = skel.map(s => `## ${s.title}\n${s.rows.join("\n")}`).join("\n\n");
                          setOutputs(o=>({...o,[step.id]:manual}));
                          setStatuses(s=>({...s,[step.id]:"draft"}));
                        }} className={cn(S.btnGhost, "whitespace-nowrap")}>
                          <IconEdit size={11}/> Write manually
                        </button>
                      </>
                    : <button onClick={()=>generate(step)} disabled={st==="generating" || !ok} className={cn(S.btnGhost, "whitespace-nowrap", (st==="generating"||!ok)&&"opacity-50 cursor-not-allowed")}>
                        {st==="generating"?<><IconLoader size={11} className="animate-spin"/> Regenerating...</>:<><IconRefresh size={11}/> Regenerate all</>}
                      </button>
                  }
                </div>
              </div>

              {/* Brief incomplete warning */}
              {!ok && (
                <div className="border border-warning/40 bg-warning/5 px-4 py-3 flex items-start gap-3">
                  <IconAlertCircle size={14} className="text-warning shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-mono text-warning uppercase tracking-wider mb-1">Brand profile incomplete</p>
                    <p className="text-body-sm text-foreground-muted">Fill in your brand profile before generating. Go to the sidebar and complete these fields:</p>
                    <ul className="mt-1.5 space-y-0.5">
                      {briefErrors.map((e, i) => (
                        <li key={i} className="text-[11px] text-foreground-muted flex items-center gap-1.5">
                          <span className="w-1 h-1 bg-warning shrink-0" /> {e}
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => { setBriefDone(false); }}
                      className="mt-2 text-[10px] font-mono text-primary border border-primary/40 px-3 py-1 hover:bg-primary/5 transition-colors"
                    >
                      Edit brand profile
                    </button>
                  </div>
                </div>
              )}

              <div className="border border-border-subtle bg-surface-raised px-4 py-2.5">
                <p className={cn(S.hint, "mb-1.5")}>Using</p>
                <div className="flex flex-wrap gap-1.5">
                  {/* Brief data */}
                  {[brief.brand_name,brief.sector,brief.stage].filter(Boolean).map((v,i) => <span key={i} className={cn(S.chip,"border-primary/30 text-primary/80")}>{v}</span>)}
                  {brief.values.slice(0,3).map((v,i) => <span key={`v${i}`} className={cn(S.chip,"border-border text-foreground-dim")}>{v}</span>)}
                  {brief.tone_guidelines.slice(0,3).map((v,i) => <span key={`t${i}`} className={cn(S.chip,"border-border text-foreground-dim")}>{v}</span>)}
                  {/* Saved assets from previous steps */}
                  {step.id!=="voice" && savedAssets.filter(a => a.status === "approved" && a.step_id.startsWith("voice--")).map((a,i) => (
                    <span key={`sa-v-${i}`} className={cn(S.chip,"border-success/30 text-success bg-success/[0.03]")}>
                      <IconBookOpen size={7} className="inline mr-1"/> {a.label}
                    </span>
                  ))}
                  {["visual","messaging","guidelines"].includes(step.id) && savedAssets.filter(a => a.status === "approved" && a.step_id.startsWith("personality--")).map((a,i) => (
                    <span key={`sa-p-${i}`} className={cn(S.chip,"border-success/30 text-success bg-success/[0.03]")}>
                      <IconBookOpen size={7} className="inline mr-1"/> {a.label}
                    </span>
                  ))}
                  {["messaging","guidelines"].includes(step.id) && savedAssets.filter(a => a.status === "approved" && a.step_id.startsWith("visual--")).map((a,i) => (
                    <span key={`sa-vi-${i}`} className={cn(S.chip,"border-success/30 text-success bg-success/[0.03]")}>
                      <IconBookOpen size={7} className="inline mr-1"/> {a.label}
                    </span>
                  ))}
                  {/* Fallback for local outputs not yet saved */}
                  {step.id!=="voice" && outputs.voice && !savedAssets.some(a => a.step_id.startsWith("voice--") && a.status === "approved") && <span className={cn(S.chip,"border-primary/30 text-primary/60")}>Voice (draft)</span>}
                  {["visual","messaging","guidelines"].includes(step.id) && outputs.personality && !savedAssets.some(a => a.step_id.startsWith("personality--") && a.status === "approved") && <span className={cn(S.chip,"border-primary/30 text-primary/60")}>Personality (draft)</span>}
                </div>
              </div>

              {err && <div className="border border-error/40 bg-error/5 px-4 py-2.5 flex items-center gap-2"><IconAlertCircle size={12} className="text-error"/><p className="text-[12px] text-foreground">{err}</p></div>}

              {/* Status hint for draft — with scroll indicator */}
              {st === "draft" && output && (
                <div className="border border-success/30 bg-success/[0.05] px-4 py-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <IconEye size={12} className="text-success shrink-0" />
                    <p className="text-[12px] text-foreground">Review each section below — <span className="text-success font-medium">Approve</span>, <span className="text-primary font-medium">Edit</span>, or <span className="text-foreground-muted font-medium">Redo</span></p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-foreground-dim animate-pulse">
                    <svg width="10" height="10" viewBox="0 0 10 10" className="shrink-0"><path d="M5 2 L5 8 M2 5 L5 8 L8 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="butt" strokeLinejoin="miter"/></svg>
                    Scroll down to see all generated sections
                  </div>
                </div>
              )}
              {/* Generating state — skeleton with spinner overlay */}
              {st==="generating" && !output && (
                <div className="relative">
                  <SkeletonTimeline stepId={step.id} />
                  <div className="absolute inset-0 flex items-center justify-center bg-background/60">
                    <div className="flex flex-col items-center gap-2 px-4 py-3 border border-border bg-surface">
                      <IconLoader size={14} className="animate-spin text-primary" />
                      <p className="text-[11px] font-mono text-foreground-muted">Generating {step.label}...</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Idle or stale status — show skeleton placeholder */}
              {!output && st !== "generating" && <SkeletonTimeline stepId={step.id} />}

              {/* Generated content */}
              {output && <div data-studio-output><TimelineOutput content={output} stepId={step.id} onEdit={c=>{setOutputs(o=>({...o,[step.id]:c}));setStatuses(s=>({...s,[step.id]:"draft"}));}} onRegen={regenSec} secStats={secStats} onApprove={approveSec} onReject={rejectSec} regenKey={regenKey} savedAssets={savedAssets} brief={brief} outputs={outputs}/></div>}

              <div className="flex items-center justify-between pt-2">
                <button onClick={()=>{const i=STEPS.findIndex(s=>s.id===activeStep);if(i>0)setActiveStep(STEPS[i-1].id);else setActiveStep(null);}} className="text-[12px] text-foreground-dim hover:text-foreground transition-colors">
                  ← {activeStep===STEPS[0].id?"Overview":"Previous"}
                </button>
                {activeStep!==STEPS[STEPS.length-1].id && <button onClick={()=>{const i=STEPS.findIndex(s=>s.id===activeStep);if(i<STEPS.length-1)setActiveStep(STEPS[i+1].id);}} className="flex items-center gap-1 text-[12px] text-primary hover:text-primary/80 transition-colors">Next <IconChevronRight size={12}/></button>}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
