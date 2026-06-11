"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import {
  IconCheck, IconLoader, IconAlertCircle, IconArrowUpRight,
  IconLightbulb, IconSend,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useDashboard } from "@/app/dashboard/dashboard-context";

// ── Brief fields config ──────────────────────────────────────────────────────

interface FieldConfig {
  key: string;
  label: string;
  placeholder: string;
  hint: string;
  rows: number;
  section: string;
}

const SECTIONS = [
  { id: "identity", label: "Identity", description: "Who you are" },
  { id: "audience", label: "Audience", description: "Who you serve" },
  { id: "positioning", label: "Positioning", description: "Where you stand" },
  { id: "purpose", label: "Purpose", description: "Why you exist" },
  { id: "governance", label: "Governance", description: "Rules & constraints" },
];

const FIELDS: FieldConfig[] = [
  // Identity
  { key: "brand_name", label: "Brand Name", placeholder: "e.g. Vepartment", hint: "The name your audience knows you by.", rows: 1, section: "identity" },
  { key: "sector", label: "Sector / Industry", placeholder: "e.g. Enterprise SaaS, AI Infrastructure", hint: "The market category you operate in.", rows: 1, section: "identity" },
  { key: "stage", label: "Stage", placeholder: "e.g. Seed, Series A, Growth", hint: "Where you are in your company lifecycle.", rows: 1, section: "identity" },
  { key: "description", label: "What You Do", placeholder: "Describe what your company does in 2-3 sentences…", hint: "Clear, factual description. Not a tagline — what you actually build/sell/provide.", rows: 3, section: "identity" },
  // Audience
  { key: "target_audience", label: "Target Audience", placeholder: "Who is your primary customer? Be specific — role, company size, industry…", hint: "The more specific, the sharper everything downstream becomes.", rows: 3, section: "audience" },
  { key: "audience_pain_points", label: "Pain Points", placeholder: "What problems does your audience face that you solve?", hint: "List the top 3-5 pain points. These drive messaging and positioning.", rows: 3, section: "audience" },
  // Positioning
  { key: "differentiator", label: "Key Differentiator", placeholder: "What makes you different from every alternative (including doing nothing)?", hint: "One thing. The reason someone picks you over the rest.", rows: 2, section: "positioning" },
  { key: "competitors", label: "Competitors & Alternatives", placeholder: "Who else solves this problem? Include indirect alternatives…", hint: "Knowing who you're not helps define who you are.", rows: 2, section: "positioning" },
  // Purpose
  { key: "mission", label: "Mission", placeholder: "What are you here to do? (present tense, active voice)", hint: "A mission is what you do every day. Keep it under 20 words.", rows: 2, section: "purpose" },
  { key: "vision", label: "Vision", placeholder: "What does the world look like when you succeed?", hint: "A vision is the future state you're building toward.", rows: 2, section: "purpose" },
  { key: "values", label: "Core Values", placeholder: "3-5 values that guide decisions. Not aspirational — actual.", hint: "Values that actually affect hiring, product, and strategy decisions.", rows: 2, section: "purpose" },
  // Governance
  { key: "policies", label: "Brand Policies", placeholder: "Any non-negotiable rules? e.g. 'Never use competitor names in content'…", hint: "Hard rules every agent must follow when generating content.", rows: 3, section: "governance" },
  { key: "constraints", label: "Constraints", placeholder: "Legal, regulatory, or strategic constraints to respect…", hint: "Things we cannot do — compliance, legal restrictions, brand boundaries.", rows: 2, section: "governance" },
  { key: "tone_guidelines", label: "Tone Guidelines", placeholder: "How should the brand sound? e.g. 'Confident but not arrogant. Technical but accessible.'", hint: "Describes the voice personality. Feeds into every content generation.", rows: 3, section: "governance" },
];

type BriefData = Record<string, string>;

// ── AI Suggestion helper ─────────────────────────────────────────────────────

function SuggestButton({ field, brief, onSuggestion }: {
  field: FieldConfig;
  brief: BriefData;
  onSuggestion: (value: string) => void;
}) {
  const [loading, setLoading] = useState(false);

  async function suggest() {
    if (loading) return;
    setLoading(true);
    try {
      const context = Object.entries(brief)
        .filter(([, v]) => v.trim())
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n");

      const res = await fetch("/api/studio/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `Based on this brand context:\n${context}\n\nSuggest a strong ${field.label.toLowerCase()} for this brand. Be specific, concise, and actionable. Only return the suggestion text, no explanation.`,
          field: field.label,
        }),
      });

      if (!res.ok) throw new Error("Suggestion failed");
      const data = await res.json();
      const text = data.improved || data.text || "";
      if (text) onSuggestion(text);
    } catch {
      // silent fail
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={suggest}
      disabled={loading}
      className={cn(
        "flex items-center gap-1 px-2 py-0.5 text-[9px] font-mono uppercase tracking-wider border transition-colors",
        loading
          ? "border-border text-foreground-dim cursor-wait"
          : "border-primary/30 text-primary hover:bg-primary/5",
      )}
    >
      {loading ? <IconLoader size={8} className="animate-spin" /> : <IconLightbulb size={8} />}
      {loading ? "Thinking…" : "Suggest"}
    </button>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function DepartmentBriefPage() {
  const params = useParams<{ deptSlug: string }>();
  const router = useRouter();
  const { departments } = useDashboard();

  const dept = departments.find(d => d.slug === params.deptSlug);

  const [brief, setBrief] = useState<BriefData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("identity");

  // Load brief from API
  useEffect(() => {
    if (!params.deptSlug) return;
    setLoading(true);
    fetch(`/api/departments/${params.deptSlug}/brief`)
      .then(r => r.json())
      .then(data => {
        if (data.brief) {
          const b: BriefData = {};
          for (const f of FIELDS) {
            b[f.key] = (data.brief as Record<string, string>)[f.key] ?? "";
          }
          setBrief(b);
        }
      })
      .catch(() => setError("Failed to load brief"))
      .finally(() => setLoading(false));
  }, [params.deptSlug]);

  const update = useCallback((key: string, value: string) => {
    setBrief(prev => ({ ...prev, [key]: value }));
    setSaved(false);
  }, []);

  // Auto-save on blur
  const save = useCallback(async (status?: "draft" | "complete") => {
    if (!params.deptSlug) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/departments/${params.deptSlug}/brief`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...brief, status: status ?? "draft" }),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError("Failed to save");
    } finally {
      setSaving(false);
    }
  }, [brief, params.deptSlug]);

  // Completeness score
  const filled = FIELDS.filter(f => (brief[f.key] ?? "").trim().length > 0).length;
  const total = FIELDS.length;
  const pct = Math.round((filled / total) * 100);

  const sectionFields = FIELDS.filter(f => f.section === activeSection);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: dept?.name ?? params.deptSlug, href: `/dashboard/${params.deptSlug}` },
          { label: "Brief" },
        ]} />

        <div className="flex-1 flex overflow-hidden">
          {/* Left: section nav */}
          <div className="w-52 shrink-0 border-r border-border overflow-y-auto py-4 px-3 space-y-1">
            <p className="text-os-title-sm text-foreground-dim uppercase tracking-widest px-2 mb-3">Sections</p>
            {SECTIONS.map(s => {
              const sFields = FIELDS.filter(f => f.section === s.id);
              const sFilled = sFields.filter(f => (brief[f.key] ?? "").trim()).length;
              const done = sFilled === sFields.length && sFields.length > 0;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveSection(s.id)}
                  className={cn(
                    "w-full text-left px-3 py-2 flex items-center justify-between transition-colors",
                    activeSection === s.id
                      ? "bg-surface-raised text-foreground border-l-2 border-primary"
                      : "text-foreground-muted hover:text-foreground hover:bg-surface",
                  )}
                >
                  <div>
                    <p className="text-body-sm">{s.label}</p>
                    <p className="text-[9px] font-mono text-foreground-dim">{s.description}</p>
                  </div>
                  {done && <IconCheck size={10} className="text-success shrink-0" />}
                </button>
              );
            })}

            {/* Progress */}
            <div className="mt-6 px-2 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-label-sm text-foreground-dim">{filled}/{total}</span>
                <span className="text-data-sm text-foreground">{pct}%</span>
              </div>
              <div className="h-1 bg-border">
                <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 px-2 space-y-2">
              <button
                onClick={() => save("draft")}
                disabled={saving}
                className={cn(
                  "w-full flex items-center justify-center gap-1.5 py-2 border text-body-sm transition-colors",
                  saving ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5",
                )}
              >
                {saving ? <IconLoader size={10} className="animate-spin" /> : saved ? <IconCheck size={10} /> : <IconSend size={10} />}
                {saving ? "Saving…" : saved ? "Saved" : "Save Draft"}
              </button>
              {pct === 100 && (
                <button
                  onClick={() => { save("complete"); router.push(`/dashboard/${params.deptSlug}`); }}
                  className="w-full flex items-center justify-center gap-1.5 py-2 bg-primary text-primary-foreground text-body-sm hover:bg-primary/90 transition-colors"
                >
                  <IconArrowUpRight size={10} />
                  Complete & Continue
                </button>
              )}
            </div>
          </div>

          {/* Right: fields */}
          <div className="flex-1 overflow-y-auto py-6 px-8">
            {loading ? (
              <div className="flex items-center justify-center h-40">
                <IconLoader size={16} className="animate-spin text-foreground-dim" />
              </div>
            ) : (
              <div className="max-w-2xl space-y-6">
                {/* Section header */}
                <div>
                  <h2 className="text-module-lg text-foreground">
                    {SECTIONS.find(s => s.id === activeSection)?.label}
                  </h2>
                  <p className="text-body-sm text-foreground-muted mt-1">
                    {SECTIONS.find(s => s.id === activeSection)?.description}
                  </p>
                </div>

                {/* Fields */}
                {sectionFields.map(f => (
                  <div key={f.key} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-os-title-sm text-foreground-muted uppercase tracking-widest">
                        {f.label}
                      </label>
                      <SuggestButton
                        field={f}
                        brief={brief}
                        onSuggestion={(v) => update(f.key, v)}
                      />
                    </div>
                    <p className="text-[10px] font-mono text-foreground-dim">{f.hint}</p>
                    {f.rows === 1 ? (
                      <input
                        value={brief[f.key] ?? ""}
                        onChange={e => update(f.key, e.target.value)}
                        onBlur={() => save()}
                        placeholder={f.placeholder}
                        className="w-full bg-background border border-border px-4 py-2.5 text-body-md text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-foreground-muted transition-colors"
                      />
                    ) : (
                      <textarea
                        value={brief[f.key] ?? ""}
                        onChange={e => update(f.key, e.target.value)}
                        onBlur={() => save()}
                        placeholder={f.placeholder}
                        rows={f.rows}
                        className="w-full bg-background border border-border px-4 py-2.5 text-body-md text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-foreground-muted transition-colors resize-none"
                      />
                    )}
                  </div>
                ))}

                {error && (
                  <div className="flex items-center gap-2 text-error text-body-sm">
                    <IconAlertCircle size={12} />
                    {error}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
