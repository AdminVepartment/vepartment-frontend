"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { IconCheck, IconLoader } from "@/components/icons";
import type { ConceptNode } from "@/lib/builder/keyword-graph";

// ── DEFINE Phase Renderer ────────────────────────────────────────────────────
// Forms, pickers, text inputs — user owns the data, sets it once.

interface SetupRendererProps {
  concept: ConceptNode;
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
  onSave: () => Promise<void>;
  saved: boolean;
}

// Map concept keywords to form fields
function getFields(concept: ConceptNode): Array<{ key: string; label: string; type: "text" | "textarea" | "color" | "select"; options?: string[] }> {
  const id = concept.id;

  // Custom field configs for known concepts
  const FIELD_MAP: Record<string, Array<{ key: string; label: string; type: "text" | "textarea" | "color" | "select"; options?: string[] }>> = {
    "brand-identity": [
      { key: "brand_name", label: "Brand Name", type: "text" },
      { key: "tagline", label: "Tagline", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
      { key: "sector", label: "Sector", type: "select", options: ["Technology", "Finance", "Healthcare", "Education", "E-commerce", "SaaS", "Agency", "Media", "Manufacturing", "Non-profit"] },
      { key: "stage", label: "Stage", type: "select", options: ["Pre-seed", "Seed", "Series A", "Series B", "Growth", "Enterprise"] },
    ],
    "color-system": [
      { key: "primary", label: "Primary Color", type: "color" },
      { key: "secondary", label: "Secondary Color", type: "color" },
      { key: "accent", label: "Accent Color", type: "color" },
      { key: "background", label: "Background", type: "color" },
      { key: "foreground", label: "Foreground / Text", type: "color" },
    ],
    "typography-system": [
      { key: "heading_font", label: "Heading Font", type: "select", options: ["IBM Plex Sans", "Inter", "Manrope", "Space Grotesk", "DM Sans", "Outfit", "Sora", "Plus Jakarta Sans"] },
      { key: "body_font", label: "Body Font", type: "select", options: ["IBM Plex Sans", "Inter", "Manrope", "DM Sans", "Source Sans 3", "Nunito Sans", "Lato", "Open Sans"] },
      { key: "mono_font", label: "Mono Font", type: "select", options: ["IBM Plex Mono", "JetBrains Mono", "Fira Code", "Source Code Pro", "Roboto Mono"] },
      { key: "scale", label: "Type Scale", type: "select", options: ["Minor Third (1.2)", "Major Third (1.25)", "Perfect Fourth (1.333)", "Augmented Fourth (1.414)"] },
    ],
    "brand-guidelines": [
      { key: "dos", label: "Do's (one per line)", type: "textarea" },
      { key: "donts", label: "Don'ts (one per line)", type: "textarea" },
      { key: "policies", label: "Brand Policies", type: "textarea" },
      { key: "constraints", label: "Hard Constraints", type: "textarea" },
    ],
    "audience-profile": [
      { key: "target_audience", label: "Target Audience", type: "textarea" },
      { key: "pain_points", label: "Audience Pain Points", type: "textarea" },
      { key: "demographics", label: "Demographics", type: "text" },
      { key: "psychographics", label: "Psychographics", type: "textarea" },
    ],
    "editorial-standards": [
      { key: "writing_style", label: "Writing Style", type: "select", options: ["Formal", "Professional", "Conversational", "Technical", "Creative"] },
      { key: "grammar_rules", label: "Grammar Rules (one per line)", type: "textarea" },
      { key: "formatting_rules", label: "Formatting Rules (one per line)", type: "textarea" },
    ],
  };

  if (FIELD_MAP[id]) return FIELD_MAP[id];

  // Fallback: generate fields from keywords
  return concept.keywords.slice(0, 5).map(kw => ({
    key: kw.replace(/-/g, "_"),
    label: kw.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()),
    type: "textarea" as const,
  }));
}

export function SetupRenderer({ concept, value, onChange, onSave, saved }: SetupRendererProps) {
  const fields = getFields(concept);
  const [saving, setSaving] = useState(false);

  const hasContent = Object.values(value).some(v => v.trim().length > 0);
  const allFilled = fields.every(f => (value[f.key] ?? "").trim().length > 0);

  async function handleSave() {
    setSaving(true);
    try { await onSave(); } finally { setSaving(false); }
  }

  return (
    <div className="space-y-4">
      {/* Fields */}
      <div className="space-y-3">
        {fields.map(field => (
          <div key={field.key}>
            <label className="text-os-title-sm text-foreground-dim block mb-1.5">{field.label}</label>

            {field.type === "text" && (
              <input
                type="text"
                value={value[field.key] ?? ""}
                onChange={e => onChange({ ...value, [field.key]: e.target.value })}
                className="w-full bg-background border border-border px-3 py-2 text-body-sm text-foreground focus:border-primary focus:outline-none transition-colors"
                placeholder={`Enter ${field.label.toLowerCase()}...`}
              />
            )}

            {field.type === "textarea" && (
              <textarea
                value={value[field.key] ?? ""}
                onChange={e => onChange({ ...value, [field.key]: e.target.value })}
                rows={3}
                className="w-full bg-background border border-border px-3 py-2 text-body-sm text-foreground focus:border-primary focus:outline-none transition-colors resize-y"
                placeholder={`Enter ${field.label.toLowerCase()}...`}
              />
            )}

            {field.type === "color" && (
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={value[field.key] || "#000000"}
                  onChange={e => onChange({ ...value, [field.key]: e.target.value })}
                  className="w-10 h-8 border border-border bg-background cursor-pointer"
                />
                <input
                  type="text"
                  value={value[field.key] ?? ""}
                  onChange={e => onChange({ ...value, [field.key]: e.target.value })}
                  placeholder="#000000"
                  className="flex-1 bg-background border border-border px-3 py-1.5 text-data-sm font-mono text-foreground focus:border-primary focus:outline-none"
                />
                {value[field.key] && (
                  <div className="w-8 h-8 border border-border" style={{ backgroundColor: value[field.key] }} />
                )}
              </div>
            )}

            {field.type === "select" && field.options && (
              <select
                value={value[field.key] ?? ""}
                onChange={e => onChange({ ...value, [field.key]: e.target.value })}
                className="w-full bg-background border border-border px-3 py-2 text-body-sm text-foreground focus:border-primary focus:outline-none"
              >
                <option value="">Select {field.label.toLowerCase()}...</option>
                {field.options.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            )}
          </div>
        ))}
      </div>

      {/* Save button */}
      <button
        onClick={handleSave}
        disabled={saving || !hasContent}
        className={cn(
          "flex items-center gap-2 px-5 py-2.5 border text-body-sm transition-colors",
          saved
            ? "border-success/40 text-success"
            : hasContent
            ? "border-primary text-primary hover:bg-primary/5"
            : "border-border text-foreground-dim cursor-not-allowed opacity-50",
        )}
      >
        {saving ? <IconLoader size={12} className="animate-spin" /> : saved ? <IconCheck size={12} /> : null}
        {saved ? "Saved" : allFilled ? "Save to knowledge graph" : "Save progress"}
      </button>
    </div>
  );
}
