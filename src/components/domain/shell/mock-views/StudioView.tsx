"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconLock } from "@/components/icons";

// ── Types ─────────────────────────────────────────────────────────────────

type ConceptState = "done" | "progress" | "empty" | "alert" | "locked";

const STUDIO_CONCEPTS = [
  { group: "DEFINE", items: [
    { id: "brand-identity",   label: "Brand Identity",      state: "done" as ConceptState },
    { id: "color-system",     label: "Color System",        state: "done" as ConceptState },
    { id: "typography",       label: "Typography",          state: "progress" as ConceptState },
    { id: "logo",             label: "Logo System",         state: "empty" as ConceptState },
    { id: "editorial",        label: "Editorial Standards", state: "alert" as ConceptState },
  ]},
  { group: "STRATEGIZE", items: [
    { id: "brand-voice",      label: "Brand Voice",    state: "done" as ConceptState },
    { id: "positioning",      label: "Positioning",    state: "progress" as ConceptState },
    { id: "persona",          label: "Persona",        state: "empty" as ConceptState },
    { id: "messaging",        label: "Messaging",      state: "locked" as ConceptState },
  ]},
  { group: "PRODUCE", items: [
    { id: "social",           label: "Social Content", state: "locked" as ConceptState },
    { id: "campaigns",        label: "Campaigns",      state: "locked" as ConceptState },
  ]},
];

// ── Main ──────────────────────────────────────────────────────────────────

export function StudioView() {
  const [active, setActive] = useState("brand-voice");

  return (
    <div className="flex-1 flex min-h-0">
      {/* Concept sidebar */}
      <aside className="w-[248px] border-r border-border overflow-y-auto pt-1 shrink-0">
        {STUDIO_CONCEPTS.map(group => (
          <div key={group.group} className="mb-2">
            <div className="flex items-center justify-between px-3.5 pt-4 pb-2">
              <span className="text-os-title-sm text-foreground-dim">{group.group}</span>
              <span className="text-[11px] font-mono text-foreground-dim">
                {group.items.filter(i => i.state === "done").length}/{group.items.length}
              </span>
            </div>
            {group.items.map(item => (
              <ConceptItem
                key={item.id}
                label={item.label}
                state={item.state}
                active={active === item.id}
                onClick={() => item.state !== "locked" && setActive(item.id)}
              />
            ))}
          </div>
        ))}
      </aside>

      {/* Renderer */}
      <div className="flex-1 overflow-y-auto">
        {(active === "brand-voice" || active === "positioning" || active === "persona") && (
          <StrategyRenderer concept={active} />
        )}
        {(active === "brand-identity" || active === "color-system" || active === "typography" || active === "logo" || active === "editorial") && (
          <SetupRenderer concept={active} />
        )}
      </div>
    </div>
  );
}

// ── Sidebar items ─────────────────────────────────────────────────────────

function ConceptItem({ label, state, active, onClick }: { label: string; state: ConceptState; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-2.5 px-3.5 py-1.5 text-[12px] transition-colors",
        active ? "text-foreground bg-surface border-l-2 border-foreground" : "border-l-2 border-transparent",
        state === "locked" ? "text-foreground-dim cursor-not-allowed" : active ? "" : "text-foreground-muted hover:text-foreground cursor-pointer",
      )}
    >
      <span className="w-2.5 grid place-items-center">
        <ConceptGlyph state={state} />
      </span>
      <span className="text-left">{label}</span>
    </button>
  );
}

function ConceptGlyph({ state }: { state: ConceptState }) {
  if (state === "done") return <span className="w-2 h-2 bg-success" style={{ borderRadius: 9999 }} />;
  if (state === "progress") return <span className="w-2 h-2 border border-foreground-muted" style={{ borderRadius: 9999, background: "linear-gradient(90deg, hsl(var(--foreground-muted)) 50%, transparent 50%)" }} />;
  if (state === "alert") return <span className="w-0 h-0 border-l-[5px] border-r-[5px] border-b-[8px] border-l-transparent border-r-transparent border-b-warning" />;
  if (state === "locked") return <IconLock size={10} strokeWidth={1.5} className="text-foreground-dim" />;
  return <span className="w-2 h-2 border border-foreground-dim" style={{ borderRadius: 9999 }} />;
}

// ── Strategy renderer ─────────────────────────────────────────────────────

function StrategyRenderer({ concept }: { concept: string }) {
  const configs: Record<string, { label: string; sections: { title: string; body: string | null; state: "approved" | "review" | "empty" }[] }> = {
    "brand-voice": {
      label: "Brand Voice",
      sections: [
        { title: "Essence",            body: "Engineered, precise, structural. The system speaks like infrastructure, not marketing.", state: "approved" },
        { title: "Traits",             body: "Direct · sparing · third-person systemic · confident without ornamentation.",            state: "approved" },
        { title: "Tone of voice",      body: "Short sentences. Declarative. Function before form. Jargon only when it is load-bearing. Never exclamatory.", state: "approved" },
        { title: "Vocabulary — do",    body: "deploy · configure · approve · signal · blocked · escalate · cycle · domain · concept", state: "review" },
        { title: "Vocabulary — don't", body: "magical · effortless · amazing · revolutionary · game-changing · seamless · AI-powered", state: "review" },
        { title: "Rules",              body: null, state: "empty" },
      ],
    },
    "positioning": {
      label: "Positioning",
      sections: [
        { title: "Essence",        body: "The operating layer between intent and execution.", state: "approved" },
        { title: "Category",       body: "AI-native operations infrastructure.",              state: "approved" },
        { title: "Differentiator", body: "Universal department architecture. Knowledge compounds across domains — the longer the system runs, the smarter every future agent becomes.", state: "review" },
        { title: "Proof points",   body: null, state: "empty" },
      ],
    },
    "persona": {
      label: "Persona",
      sections: [
        { title: "Primary",   body: null, state: "empty" },
        { title: "Secondary", body: null, state: "empty" },
      ],
    },
  };

  const config = configs[concept] ?? configs["brand-voice"];
  const group = STUDIO_CONCEPTS.find(g => g.items.some(i => i.id === concept))?.group ?? "STRATEGIZE";

  return (
    <div className="px-12 py-10 max-w-[820px]">
      <div className="text-os-title-sm text-foreground-dim mb-2.5">
        {group} / {config.label.toUpperCase()}
      </div>
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-[22px] font-medium text-foreground tracking-tight">{config.label}</h2>
        <div className="flex gap-1.5">
          <button className="h-7 px-2.5 border border-transparent text-[11px] font-medium text-foreground-muted hover:text-foreground transition-colors">Regenerate</button>
          <button className="h-7 px-2.5 bg-primary text-primary-foreground border border-primary text-[11px] font-medium">Approve all</button>
        </div>
      </div>
      <p className="text-[13px] text-foreground-muted mb-8 max-w-[560px]">
        Review each section. Approve to lock to the knowledge graph.
      </p>

      <div className="flex flex-col">
        {config.sections.map((s, i) => {
          const tones = { approved: "#22C55E", review: "#F59E0B", empty: "hsl(var(--foreground-dim))" };
          return (
            <div key={i} className="border-t border-border-subtle py-5">
              <div className={cn("flex items-center gap-3", !s.body && "mb-0", s.body && "mb-2.5")}>
                <span className="w-[5px] h-[5px] shrink-0" style={{ background: tones[s.state] }} />
                <span className="text-[14px] font-medium text-foreground flex-1">{s.title}</span>
                <span className="text-os-title-sm text-foreground-dim">{s.state.toUpperCase()}</span>
              </div>
              {s.body && (
                <p className="text-[13px] text-foreground-muted leading-relaxed pl-[17px]">{s.body}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Setup renderer ────────────────────────────────────────────────────────

function SetupRenderer({ concept }: { concept: string }) {
  const group = STUDIO_CONCEPTS.find(g => g.items.some(i => i.id === concept))?.group ?? "DEFINE";
  const item = STUDIO_CONCEPTS.flatMap(g => g.items).find(i => i.id === concept);
  const label = item?.label ?? concept;

  if (concept === "color-system") {
    const swatches = [
      { name: "bg",      hex: "#0D0D0F" },
      { name: "surface", hex: "#141416" },
      { name: "fg",      hex: "#F0F0F2" },
      { name: "primary", hex: "#00C8FF" },
      { name: "accent",  hex: "#00E676" },
    ];
    return (
      <div className="px-12 py-10 max-w-[820px]">
        <div className="text-os-title-sm text-foreground-dim mb-2.5">{group} / {label.toUpperCase()}</div>
        <h2 className="text-[22px] font-medium text-foreground tracking-tight mb-8">{label}</h2>
        <div className="grid grid-cols-5 gap-px bg-border border border-border">
          {swatches.map(s => (
            <div key={s.name} className="bg-background">
              <div className="h-24" style={{ background: s.hex }} />
              <div className="px-3 py-2.5">
                <div className="text-os-title-sm text-foreground">{s.name}</div>
                <div className="text-[11px] font-mono text-foreground-dim mt-1">{s.hex}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="px-12 py-10 max-w-[680px]">
      <div className="text-os-title-sm text-foreground-dim mb-2.5">{group} / {label.toUpperCase()}</div>
      <h2 className="text-[22px] font-medium text-foreground tracking-tight mb-2">{label}</h2>
      <p className="text-[13px] text-foreground-muted mb-8 max-w-[520px]">Foundational facts. Define once, edit rarely.</p>

      <div className="flex flex-col gap-5">
        <FormField label="Brand name" value="Acme" />
        <FormField label="Sector" value="Operations infrastructure" />
        <FormField label="Founded" value="2024-03-11" mono />
        <FormField label="One-line description" value="An AI-native operating system for modular virtual departments." />
        <FormField label="Mission" value="Replace fragmented operational software with structured, self-improving departments." />

        <div className="flex gap-2 pt-4 mt-2 border-t border-border-subtle">
          <button className="h-7 px-2.5 bg-primary text-primary-foreground border border-primary text-[11px] font-medium">Save</button>
          <button className="h-7 px-2.5 border border-transparent text-[11px] font-medium text-foreground-muted hover:text-foreground transition-colors">Cancel</button>
        </div>
      </div>
    </div>
  );
}

function FormField({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <label className="block">
      <div className="text-os-title-sm text-foreground-muted mb-1.5">{label}</div>
      <input
        defaultValue={value}
        className={cn(
          "w-full bg-background border border-border text-foreground px-2.5 py-2 outline-none focus:border-foreground-muted transition-colors",
          mono ? "text-[12px] font-mono" : "text-[13px]",
        )}
      />
    </label>
  );
}
