"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { OriMascot } from "@/components/voa/OriMascot";
import { ORI_CHARACTERS, type OriCharacter } from "@/lib/ori/characters";

const CHARACTER_ORDER: OriCharacter[] = ["grandma", "cold", "encouraging", "chaotic", "neutral"];

const CHARACTER_PREVIEW: Record<OriCharacter, string> = {
  grandma: "\"Fine, I'll check your workspace. AGAIN. It's not like I have other things to do. 🙄\"",
  cold: "Departments: 3. Agents: 12/15 active. Gaps: 2 critical. Action: complete Brand Identity brief.",
  encouraging: "You've got 3 departments running — that's real momentum! Let me show you what's next. ✨",
  chaotic: "Three departments, one shared concept, zero alignment. That's not a workspace — that's three companies pretending to be one. ⚡",
  neutral: "Workspace has 3 departments, 12 agents, 2 gaps requiring attention. Recommended next step: complete the Brand Identity brief.",
};

const MASCOT_EXPRESSIONS: Record<OriCharacter, "kiss" | "confident" | "calm" | "excited" | "default"> = {
  grandma: "kiss",
  cold: "confident",
  encouraging: "calm",
  chaotic: "excited",
  neutral: "default",
};

interface Props {
  onSelect: (character: OriCharacter) => void;
  saving?: boolean;
}

export function OriCharacterSetup({ onSelect, saving }: Props) {
  const [hover, setHover] = useState<OriCharacter | null>(null);
  const [selected, setSelected] = useState<OriCharacter | null>(null);

  const active = selected ?? hover;

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      {/* Header */}
      <div className="text-center mb-8 max-w-md">
        <p className="text-os-title-sm text-foreground-dim mb-3">OPERATIONS AGENT</p>
        <h1 className="text-module-lg font-medium text-foreground mb-2">Meet Ori</h1>
        <p className="text-body-sm text-foreground-muted leading-relaxed">
          Your COO agent. Same intelligence, different voice. Pick the personality that fits how you work.
        </p>
      </div>

      {/* Mascot — reacts to hover */}
      <div className="mb-6">
        <OriMascot
          size={72}
          expression={active ? MASCOT_EXPRESSIONS[active] : "default"}
        />
      </div>

      {/* Preview text */}
      <div className="h-16 flex items-center justify-center max-w-lg mb-8">
        {active ? (
          <p className={cn(
            "text-[12px] leading-relaxed text-center transition-all duration-200",
            ORI_CHARACTERS[active].color,
          )}>
            {CHARACTER_PREVIEW[active]}
          </p>
        ) : (
          <p className="text-[11px] text-foreground-dim/40 italic">Hover to preview</p>
        )}
      </div>

      {/* Character cards */}
      <div className="grid grid-cols-5 gap-2 w-full max-w-2xl mb-8">
        {CHARACTER_ORDER.map((c) => {
          const def = ORI_CHARACTERS[c];
          const isSelected = selected === c;
          const isHovered = hover === c;

          return (
            <button
              key={c}
              onClick={() => setSelected(c)}
              onMouseEnter={() => setHover(c)}
              onMouseLeave={() => setHover(null)}
              className={cn(
                "flex flex-col items-center px-3 py-4 border transition-all duration-200",
                isSelected
                  ? `${def.borderColor} ${def.bgColor} border-2`
                  : isHovered
                    ? `border-border-subtle ${def.bgColor}`
                    : "border-border hover:border-border-subtle",
              )}
            >
              {/* Color dot */}
              <div className={cn("w-3 h-3 mb-2.5", def.dotColor)} />

              {/* Name */}
              <p className={cn(
                "text-[11px] font-mono font-semibold uppercase tracking-[0.08em] mb-1",
                isSelected ? def.color : "text-foreground-muted",
              )}>
                {def.name}
              </p>

              {/* Label */}
              <p className="text-[9px] text-foreground-dim text-center leading-tight">
                {def.label}
              </p>

              {/* Description */}
              <p className="text-[8px] text-foreground-dim/40 text-center mt-1.5 leading-tight">
                {def.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Confirm button */}
      <button
        onClick={() => selected && onSelect(selected)}
        disabled={!selected || saving}
        className={cn(
          "px-6 py-2.5 text-[11px] font-mono uppercase tracking-[0.1em] font-semibold border transition-all",
          selected
            ? `${ORI_CHARACTERS[selected].color} ${ORI_CHARACTERS[selected].borderColor} ${ORI_CHARACTERS[selected].bgColor} hover:opacity-90`
            : "text-foreground-dim/30 border-border cursor-not-allowed",
        )}
      >
        {saving ? "Saving..." : selected ? `Continue with ${ORI_CHARACTERS[selected].name}` : "Select a character"}
      </button>

      {/* Hint */}
      <p className="text-[8px] text-foreground-dim/30 mt-3">You can change this later in settings</p>
    </div>
  );
}
