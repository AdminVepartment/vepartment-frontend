"use client";

import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { IconCheck, IconRotateCcw } from "@/components/icons";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";

// ── Storage ────────────────────────────────────────────────────────────────────

const STORAGE_KEY_BASE = "vepartment:brand-profile";

// ── Field types ────────────────────────────────────────────────────────────────

interface BrandProfile {
  // Identity
  brand_name:         string;
  brand_sector:       string;
  brand_sub_sector:   string;
  company_stage:      string;
  founded_year:       string;
  company_size:       string;
  website:            string;
  country:            string;

  // Market
  primary_market:     string;
  target_geography:   string;
  revenue_model:      string;
  target_audience:    string;

  // Purpose
  brand_mission:      string;
  brand_vision:       string;
  core_values:        string[];

  // Position
  brand_description:  string;
  key_differentiator: string;
  primary_competitors: string;

  // Character
  primary_archetype:  string;
  brand_tone:         string[];
  brand_personality:  string;
  brand_tagline:      string;
}

const DEFAULT_PROFILE: BrandProfile = {
  brand_name:          "",
  brand_sector:        "",
  brand_sub_sector:    "",
  company_stage:       "",
  founded_year:        "",
  company_size:        "",
  website:             "",
  country:             "",
  primary_market:      "",
  target_geography:    "",
  revenue_model:       "",
  target_audience:     "",
  brand_mission:       "",
  brand_vision:        "",
  core_values:         [],
  brand_description:   "",
  key_differentiator:  "",
  primary_competitors: "",
  primary_archetype:   "",
  brand_tone:          [],
  brand_personality:   "",
  brand_tagline:       "",
};

// ── Option lists ───────────────────────────────────────────────────────────────

const SECTORS = [
  "Technology & Software", "Artificial Intelligence", "Fintech & Finance",
  "Healthcare & Biotech", "Fashion & Luxury", "Retail & E-commerce",
  "Food & Beverage", "Media & Entertainment", "Education & EdTech",
  "Real Estate & PropTech", "Professional Services", "Manufacturing & Industry",
  "Energy & Sustainability", "Travel & Hospitality", "Non-profit & Social Impact",
  "Other",
];

const STAGES = ["Pre-launch", "Startup", "Growth", "Scale-up", "Enterprise", "Legacy"];

const SIZES = ["1–10", "11–50", "51–200", "201–1,000", "1,000–10,000", "10,000+"];

const MARKETS = ["B2B", "B2C", "B2B2C", "D2C", "Marketplace", "Platform", "Government / Public sector"];

const GEOGRAPHIES = ["Local", "Regional", "National", "Multi-country", "Global"];

const REVENUE_MODELS = [
  "Subscription (SaaS)", "Transactional", "Licensing", "Advertising",
  "Professional Services", "Marketplace / Commission", "Freemium", "Mixed",
];

const ARCHETYPES = [
  "Hero", "Sage", "Creator", "Ruler", "Caregiver", "Explorer",
  "Rebel", "Magician", "Innocent", "Jester", "Lover", "Everyman",
];

const TONE_OPTIONS = [
  "Formal", "Informal / Conversational", "Bold & Direct",
  "Warm & Human", "Analytical & Precise", "Inspirational",
  "Authoritative", "Playful", "Serious", "Empathetic",
  "Innovative", "Trustworthy",
];

const VALUE_SUGGESTIONS = [
  "Integrity", "Innovation", "Excellence", "Transparency", "Empathy",
  "Courage", "Simplicity", "Sustainability", "Community", "Accountability",
  "Creativity", "Trust", "Impact", "Freedom", "Collaboration",
];

// ── Field components ───────────────────────────────────────────────────────────

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label className="block text-[9px] font-mono text-foreground-dim tracking-widest uppercase mb-1.5">
      {children}
      {required && <span className="text-error ml-1">*</span>}
    </label>
  );
}

function TextInput({
  value, onChange, placeholder, mono,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  mono?: boolean;
}) {
  return (
    <input
      type="text"
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className={cn(
        "w-full bg-background border border-border px-3 py-2 text-[11px] text-foreground",
        "placeholder:text-foreground-dim outline-none focus:border-primary/60 transition-colors",
        mono ? "font-mono" : "font-sans",
      )}
    />
  );
}

function TextArea({
  value, onChange, placeholder, rows = 3,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full bg-background border border-border px-3 py-2 text-[11px] font-sans text-foreground placeholder:text-foreground-dim outline-none focus:border-primary/60 transition-colors resize-none leading-relaxed"
    />
  );
}

function SelectInput({
  value, onChange, options, placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      className="w-full bg-background border border-border px-3 py-2 text-[11px] font-mono text-foreground outline-none focus:border-primary/60 transition-colors appearance-none cursor-pointer"
    >
      <option value="">{placeholder ?? "Select…"}</option>
      {options.map(o => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

function MultiSelect({
  value, onChange, options,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  options: string[];
}) {
  function toggle(opt: string) {
    onChange(value.includes(opt) ? value.filter(v => v !== opt) : [...value, opt]);
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(opt => {
        const active = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() => toggle(opt)}
            className={cn(
              "text-[9px] font-mono px-2 py-1 border transition-colors leading-none",
              active
                ? "border-primary/50 text-primary bg-primary/8"
                : "border-border text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted",
            )}
          >
            {active && <span className="mr-1">✓</span>}
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function TagInput({
  value, onChange, suggestions,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  suggestions: string[];
}) {
  const [input, setInput] = useState("");

  function addTag(tag: string) {
    const clean = tag.trim();
    if (!clean || value.includes(clean) || value.length >= 7) return;
    onChange([...value, clean]);
    setInput("");
  }

  function removeTag(tag: string) {
    onChange(value.filter(v => v !== tag));
  }

  return (
    <div className="space-y-2">
      {/* Active tags */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map(tag => (
            <span
              key={tag}
              className="flex items-center gap-1 text-[9px] font-mono px-2 py-1 border border-primary/40 text-primary/80 bg-primary/5"
            >
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="text-primary/40 hover:text-error transition-colors ml-0.5 leading-none"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Text input */}
      {value.length < 7 && (
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(input); } }}
            placeholder="Type a value and press Enter…"
            className="flex-1 bg-background border border-border px-3 py-1.5 text-[10px] font-mono text-foreground placeholder:text-foreground-dim outline-none focus:border-primary/60 transition-colors"
          />
        </div>
      )}

      {/* Suggestions */}
      <div className="flex flex-wrap gap-1">
        {suggestions.filter(s => !value.includes(s)).map(s => (
          <button
            key={s}
            type="button"
            onClick={() => addTag(s)}
            className="text-[8px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted transition-colors leading-none"
          >
            + {s}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Section wrapper ────────────────────────────────────────────────────────────

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="border border-border mb-3">
      <div className="px-5 py-3 border-b border-border bg-surface">
        <h2 className="text-[9px] font-mono text-foreground tracking-widest uppercase">{title}</h2>
        {subtitle && <p className="text-[9px] font-mono text-foreground-dim mt-0.5">{subtitle}</p>}
      </div>
      <div className="px-5 py-4 bg-background space-y-4">
        {children}
      </div>
    </div>
  );
}

function FormRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-4">{children}</div>;
}

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <FieldLabel required={required}>{label}</FieldLabel>
      {children}
    </div>
  );
}

// ── Completion meter ───────────────────────────────────────────────────────────

function completionScore(p: BrandProfile): number {
  const fields = [
    p.brand_name, p.brand_sector, p.company_stage, p.primary_market,
    p.target_geography, p.brand_mission, p.brand_vision,
    p.brand_description, p.primary_archetype, p.brand_tagline,
  ];
  const arrayFields = [p.core_values, p.brand_tone];
  const filled = fields.filter(Boolean).length + arrayFields.filter(a => a.length > 0).length;
  return Math.round((filled / (fields.length + arrayFields.length)) * 100);
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function BrandProfilePage() {
  const { data: session } = useSession();
  const wsId = (session?.user as Record<string, unknown> | undefined)?.workspace_id as string | undefined;
  const STORAGE_KEY = useMemo(() => wsId ? `${STORAGE_KEY_BASE}-${wsId}` : STORAGE_KEY_BASE, [wsId]);

  const [profile, setProfile]   = useState<BrandProfile>(DEFAULT_PROFILE);
  const [saved, setSaved]       = useState(false);
  const [dirty, setDirty]       = useState(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setProfile(JSON.parse(raw));
    } catch {}
  }, [STORAGE_KEY]);

  function update(field: keyof BrandProfile, value: string | string[]) {
    setProfile(prev => ({ ...prev, [field]: value }));
    setDirty(true);
    setSaved(false);
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    setSaved(true);
    setDirty(false);
    setTimeout(() => setSaved(false), 2500);
  }

  function reset() {
    setProfile(DEFAULT_PROFILE);
    localStorage.removeItem(STORAGE_KEY);
    setDirty(false);
  }

  const score = completionScore(profile);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
      <DashboardHeader breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Builder", href: "/dashboard/builder" },
        { label: "Brand Profile" },
      ]} />

      {/* ── Page header ── */}
      <div className="border-b border-border px-6 py-4 shrink-0 bg-surface">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-os-title-lg text-foreground tracking-widest mb-1">BRAND PROFILE</h1>
            <p className="text-[10px] font-mono text-foreground-dim">
              Define the fundamental brand attributes — used across domain deployments and concept review
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={reset}
              className="text-[9px] font-mono px-3 py-1.5 border border-border text-foreground-dim hover:text-foreground-muted hover:border-foreground-dim transition-colors flex items-center gap-1.5"
            >
              <IconRotateCcw size={9} /> Reset
            </button>
            <button
              onClick={save}
              disabled={!dirty}
              className={cn(
                "text-[9px] font-mono px-4 py-1.5 border transition-colors flex items-center gap-1.5",
                saved
                  ? "border-success/60 text-success bg-success/10"
                  : dirty
                  ? "border-primary/60 text-primary hover:bg-primary/10"
                  : "border-border text-foreground-dim cursor-not-allowed",
              )}
            >
              {saved ? <><IconCheck size={9} /> Saved</> : "Save profile"}
            </button>
          </div>
        </div>

        {/* Completion bar */}
        <div className="flex items-center gap-3">
          <span className="text-[8px] font-mono text-foreground-dim tracking-wider">COMPLETION</span>
          <div className="flex-1 h-0.5 bg-border">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{ width: `${score}%` }}
            />
          </div>
          <span className="text-[10px] font-mono text-foreground-muted w-8 text-right">{score}%</span>
        </div>

        {/* Brand name preview */}
        {profile.brand_name && (
          <div className="mt-3 flex items-center gap-3">
            <span className="text-[18px] font-mono text-foreground">{profile.brand_name}</span>
            {profile.brand_sector && (
              <span className="text-[9px] font-mono px-2 py-1 border border-border text-foreground-dim">
                {profile.brand_sector}
              </span>
            )}
            {profile.company_stage && (
              <span className="text-[9px] font-mono px-2 py-1 border border-border-subtle text-foreground-dim">
                {profile.company_stage}
              </span>
            )}
            {profile.primary_market && (
              <span className="text-[9px] font-mono px-2 py-1 border border-primary/30 text-primary/70">
                {profile.primary_market}
              </span>
            )}
          </div>
        )}
      </div>

      {/* ── Form body ── */}
      <div className="flex-1 overflow-y-auto px-6 py-5">

        {/* ── 1. Identity ── */}
        <Section
          title="01 — Brand Identity"
          subtitle="The fundamental facts about who the brand is"
        >
          <FormRow>
            <FormField label="Brand Name" required>
              <TextInput
                value={profile.brand_name}
                onChange={v => update("brand_name", v)}
                placeholder="e.g. Acme Corp"
              />
            </FormField>
            <FormField label="Tagline / Slogan">
              <TextInput
                value={profile.brand_tagline}
                onChange={v => update("brand_tagline", v)}
                placeholder="e.g. Built for what's next"
              />
            </FormField>
          </FormRow>

          <FormRow>
            <FormField label="Sector / Industry" required>
              <SelectInput
                value={profile.brand_sector}
                onChange={v => update("brand_sector", v)}
                options={SECTORS}
                placeholder="Select sector…"
              />
            </FormField>
            <FormField label="Sub-sector / Niche">
              <TextInput
                value={profile.brand_sub_sector}
                onChange={v => update("brand_sub_sector", v)}
                placeholder="e.g. Enterprise HR Software"
              />
            </FormField>
          </FormRow>

          <FormRow>
            <FormField label="Company Stage" required>
              <SelectInput
                value={profile.company_stage}
                onChange={v => update("company_stage", v)}
                options={STAGES}
                placeholder="Select stage…"
              />
            </FormField>
            <FormField label="Company Size">
              <SelectInput
                value={profile.company_size}
                onChange={v => update("company_size", v)}
                options={SIZES}
                placeholder="Select size…"
              />
            </FormField>
          </FormRow>

          <FormRow>
            <FormField label="Founded Year">
              <TextInput
                value={profile.founded_year}
                onChange={v => update("founded_year", v)}
                placeholder="e.g. 2021"
                mono
              />
            </FormField>
            <FormField label="Headquarters / Country">
              <TextInput
                value={profile.country}
                onChange={v => update("country", v)}
                placeholder="e.g. Milan, Italy"
              />
            </FormField>
          </FormRow>

          <FormField label="Website">
            <TextInput
              value={profile.website}
              onChange={v => update("website", v)}
              placeholder="e.g. https://acme.com"
              mono
            />
          </FormField>
        </Section>

        {/* ── 2. Market ── */}
        <Section
          title="02 — Market Position"
          subtitle="Who you serve and how you go to market"
        >
          <FormRow>
            <FormField label="Primary Market" required>
              <SelectInput
                value={profile.primary_market}
                onChange={v => update("primary_market", v)}
                options={MARKETS}
                placeholder="Select market…"
              />
            </FormField>
            <FormField label="Target Geography" required>
              <SelectInput
                value={profile.target_geography}
                onChange={v => update("target_geography", v)}
                options={GEOGRAPHIES}
                placeholder="Select geography…"
              />
            </FormField>
          </FormRow>

          <FormField label="Revenue Model">
            <SelectInput
              value={profile.revenue_model}
              onChange={v => update("revenue_model", v)}
              options={REVENUE_MODELS}
              placeholder="Select model…"
            />
          </FormField>

          <FormField label="Target Audience Description">
            <TextArea
              value={profile.target_audience}
              onChange={v => update("target_audience", v)}
              placeholder="Describe your ideal customer — who they are, their role, their key frustrations, and what they're trying to achieve…"
              rows={3}
            />
          </FormField>
        </Section>

        {/* ── 3. Purpose ── */}
        <Section
          title="03 — Brand Purpose"
          subtitle="Why the brand exists — the foundation of all brand decisions"
        >
          <FormField label="Brand Mission" required>
            <TextArea
              value={profile.brand_mission}
              onChange={v => update("brand_mission", v)}
              placeholder="What we do and for whom — the practical reason the brand exists. Keep it to one sentence."
              rows={2}
            />
          </FormField>

          <FormField label="Brand Vision" required>
            <TextArea
              value={profile.brand_vision}
              onChange={v => update("brand_vision", v)}
              placeholder="Where we're going — the ambitious future state we're working toward. Keep it to one sentence."
              rows={2}
            />
          </FormField>

          <FormField label="Core Values">
            <TagInput
              value={profile.core_values}
              onChange={v => update("core_values", v)}
              suggestions={VALUE_SUGGESTIONS}
            />
            <p className="text-[8px] font-mono text-foreground-dim mt-1.5">Up to 7 values. Type and press Enter, or click a suggestion.</p>
          </FormField>
        </Section>

        {/* ── 4. Position ── */}
        <Section
          title="04 — Brand Position"
          subtitle="Where you sit in the market relative to alternatives"
        >
          <FormField label="Brand Description" required>
            <TextArea
              value={profile.brand_description}
              onChange={v => update("brand_description", v)}
              placeholder="2–3 sentence elevator pitch. What the brand does, who it's for, and why it's different."
              rows={3}
            />
          </FormField>

          <FormField label="Key Differentiator">
            <TextArea
              value={profile.key_differentiator}
              onChange={v => update("key_differentiator", v)}
              placeholder="What makes this brand uniquely better or different? What can you own that competitors can't easily copy?"
              rows={2}
            />
          </FormField>

          <FormField label="Primary Competitors">
            <TextInput
              value={profile.primary_competitors}
              onChange={v => update("primary_competitors", v)}
              placeholder="e.g. Competitor A, Competitor B, Competitor C"
            />
          </FormField>
        </Section>

        {/* ── 5. Character ── */}
        <Section
          title="05 — Brand Character"
          subtitle="The personality and voice the brand expresses"
        >
          <FormField label="Primary Archetype" required>
            <SelectInput
              value={profile.primary_archetype}
              onChange={v => update("primary_archetype", v)}
              options={ARCHETYPES}
              placeholder="Select archetype…"
            />
          </FormField>

          <FormField label="Brand Tone">
            <MultiSelect
              value={profile.brand_tone}
              onChange={v => update("brand_tone", v)}
              options={TONE_OPTIONS}
            />
            <p className="text-[8px] font-mono text-foreground-dim mt-1.5">Select all that apply — these define how the brand communicates.</p>
          </FormField>

          <FormField label="Brand Personality Description">
            <TextArea
              value={profile.brand_personality}
              onChange={v => update("brand_personality", v)}
              placeholder="If the brand were a person, how would you describe them? Their attitude, manner, and presence."
              rows={3}
            />
          </FormField>
        </Section>

        {/* Bottom save */}
        <div className="flex justify-end pt-2 pb-6">
          <button
            onClick={save}
            disabled={!dirty}
            className={cn(
              "text-[9px] font-mono px-6 py-2 border transition-colors flex items-center gap-2",
              saved
                ? "border-success/60 text-success bg-success/10"
                : dirty
                ? "border-primary/60 text-primary hover:bg-primary/10"
                : "border-border text-foreground-dim cursor-not-allowed",
            )}
          >
            {saved ? <><IconCheck size={10} /> Profile saved</> : "Save brand profile"}
          </button>
        </div>
      </div>
      </div>
    </div>
  );
}
