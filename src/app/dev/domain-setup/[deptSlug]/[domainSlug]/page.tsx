"use client";

import { useState, useEffect, useRef, useCallback, type ComponentType } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  IconArrowRight, IconArrowDown, IconLoader, IconSave, IconChevronDown, IconCheck, IconUpload, IconLink, IconX,
  // Values
  IconCrosshair, IconEye, IconCompass, IconLightbulb, IconShield,
  IconStar, IconTarget, IconHeart, IconZap, IconUsers,
  IconCheckCircle, IconSearch, IconActivity, IconHandshake, IconRocket,
  IconFingerprint, IconGlobe, IconWrench, IconGauge, IconAward,
  IconScale, IconBookOpen, IconLock, IconSun,
  IconBrain, IconCpu, IconPackage, IconTrendingUp,
  // Tone
  IconCode, IconMessageSquare, IconCrown, IconBriefcase,
  IconMic, IconMinus, IconMegaphone,
  IconBot, IconThumbsUp, IconSparkles, IconMoon,
  IconPencil, IconCircle, IconLayers, IconTerminal,
  IconFocus, IconSlash, IconHash,
  type IconProps,
} from "@/components/icons";
import { IconOriConfident } from "@/components/icons/vepartment";
import { DomainStoryEngine } from "@/components/domain/setup/DomainStoryEngine";
import { BRAND_IDENTITY_STORY } from "@/components/domain/setup/stories/brand-identity";
import { KeywordInput } from "@/components/builder/keyword-input";
import { BriefField } from "@/components/studio/BriefField";
import { OriBriefConsultant } from "@/components/domain/setup/OriBriefConsultant";

// ── Types ───────────────────────────────────────────────────────────────

interface BriefForm {
  brand_name: string;
  sector: string;
  stage: string;
  description: string;
  target_audience: string;
  audience_pain_points: string;
  differentiator: string;
  values: string;
  tone_guidelines: string;
  has_level: string;
}

const EMPTY: BriefForm = {
  brand_name: "", sector: "", stage: "", description: "",
  target_audience: "", audience_pain_points: "", differentiator: "",
  values: "", tone_guidelines: "", has_level: "3",
};

// ── Transition variants ─────────────────────────────────────────────────

const slideUp = {
  enter: { opacity: 0, y: 60 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -40 },
};

const ease = [0.16, 1, 0.3, 1] as const;

// ── Main page ───────────────────────────────────────────────────────────

export default function DomainSetupPage() {
  const params = useParams<{ deptSlug: string; domainSlug: string }>();
  const [storyDone, setStoryDone] = useState(false);
  const [brief, setBrief] = useState<BriefForm>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(-1); // -1 = import screen
  const [direction, setDirection] = useState(1);
  const [oriOpen, setOriOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const story = BRAND_IDENTITY_STORY;
  const isImport = step === -1;
  const isLast = step === STEPS.length - 1;
  const isDone = step >= STEPS.length;
  const current = STEPS[step];

  // Fetch existing brief
  useEffect(() => {
    async function fetchBrief() {
      try {
        const res = await fetch(`/api/dev/brief/${params.deptSlug}`);
        if (res.ok) {
          const data = await res.json();
          if (data.exists && data.brief) {
            const b = data.brief;
            setBrief({
              brand_name: b.brand_name ?? "",
              sector: b.sector ?? "",
              stage: b.stage ?? "",
              description: b.description ?? "",
              target_audience: b.target_audience ?? "",
              audience_pain_points: b.audience_pain_points ?? "",
              differentiator: b.differentiator ?? "",
              values: b.values ?? "",
              tone_guidelines: b.tone_guidelines ?? "",
              has_level: b.has_level ?? "3",
            });
          }
        }
      } catch { /* */ }
      finally { setLoading(false); }
    }
    fetchBrief();
  }, [params.deptSlug]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await fetch(`/api/dev/brief/${params.deptSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...brief, status: "draft" }),
      });
    } catch { /* */ }
    finally { setSaving(false); }
  }, [brief, params.deptSlug]);

  const go = useCallback((dir: number) => {
    const next = step + dir;
    if (next < -1) return;
    setDirection(dir);
    if (next > STEPS.length) return;
    setStep(next);
    if (next % 3 === 0 && next > 0) handleSave();
  }, [step, handleSave]);

  // Import from URL
  const handleImportUrl = useCallback(async () => {
    if (!importUrl.trim() || importing) return;
    setImporting(true);
    try {
      const res = await fetch("/api/dev/extract-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: importUrl.trim() }),
      });
      if (res.ok) {
        const { extracted } = await res.json();
        if (extracted) {
          setBrief(b => ({
            ...b,
            ...Object.fromEntries(
              Object.entries(extracted).filter(([, v]) => typeof v === "string" && (v as string).trim())
            ),
          }));
          setStep(0); setDirection(1);
        }
      }
    } catch { /* */ }
    finally { setImporting(false); }
  }, [importUrl, importing]);

  // Import from uploaded file
  const handleImportFile = useCallback(async (file: File) => {
    setImporting(true);
    try {
      // Read file as text
      const text = await file.text();
      const res = await fetch("/api/dev/extract-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 10000) }),
      });
      if (res.ok) {
        const { extracted } = await res.json();
        if (extracted) {
          setBrief(b => ({
            ...b,
            ...Object.fromEntries(
              Object.entries(extracted).filter(([, v]) => typeof v === "string" && (v as string).trim())
            ),
          }));
          setStep(0); setDirection(1);
        }
      }
    } catch { /* */ }
    finally { setImporting(false); }
  }, []);

  const set = (key: keyof BriefForm) => (v: string) => setBrief(b => ({ ...b, [key]: v }));

  // Keyboard navigation
  useEffect(() => {
    if (isDone || isImport || !storyDone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey && current?.type !== "textarea" && current?.type !== "chips") {
        e.preventDefault();
        go(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, isDone, isImport, storyDone, current]);

  if (!storyDone) {
    return <DomainStoryEngine story={story} onComplete={() => setStoryDone(true)} />;
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <IconLoader size={16} className="animate-spin text-foreground-dim" />
      </div>
    );
  }

  // ── Done screen — Ori inspects the brand card ───────────────
  if (isDone) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <OriCardInspector brief={brief} saving={saving} onLaunch={async () => { await handleSave(); window.location.href = `/dev/domain-v2/${params.deptSlug}/${params.domainSlug}`; }} onReview={() => { setStep(0); setDirection(-1); }} />
      </div>
    );
  }

  // ── Import screen ───────────────────────────────────────────
  if (isImport) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <motion.div
          className="w-full max-w-lg px-8"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          {/* Ori intro */}
          <div className="flex items-start gap-3 mb-10">
            <IconOriConfident size={28} strokeWidth={0.8} className="text-primary shrink-0 mt-1" />
            <div>
              <p className="text-[22px] text-foreground font-medium leading-snug">
                Let&apos;s build your brand brief.
              </p>
              <p className="text-[13px] text-foreground-muted mt-1">
                Start from scratch, or import from a website or document.
              </p>
            </div>
          </div>

          {/* Import options */}
          <div className="space-y-3 mb-8">
            {/* URL import */}
            <div className="border border-border bg-surface">
              <button
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-surface-raised transition-colors"
              >
                <IconLink size={18} className="text-primary shrink-0" />
                <div className="flex-1">
                  <p className="text-[13px] text-foreground font-medium">Import from website</p>
                  <p className="text-[10px] font-mono text-foreground-dim">Paste your website URL — we&apos;ll extract everything</p>
                </div>
              </button>
              {showUrlInput && (
                <div className="px-4 pb-3 flex gap-2">
                  <input
                    autoFocus
                    value={importUrl}
                    onChange={e => setImportUrl(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") handleImportUrl(); }}
                    placeholder="https://yourcompany.com"
                    className="flex-1 bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 outline-none focus:border-primary/50 transition-colors"
                  />
                  <button
                    onClick={handleImportUrl}
                    disabled={importing || !importUrl.trim()}
                    className="px-3 py-2 bg-primary text-primary-foreground text-[11px] font-mono hover:opacity-90 transition-opacity disabled:opacity-40"
                  >
                    {importing ? <IconLoader size={12} className="animate-spin" /> : "Extract"}
                  </button>
                </div>
              )}
            </div>

            {/* File upload */}
            <button
              onClick={() => fileRef.current?.click()}
              disabled={importing}
              className="w-full flex items-center gap-3 px-4 py-3 border border-border bg-surface text-left hover:bg-surface-raised transition-colors disabled:opacity-50"
            >
              <IconUpload size={18} className="text-primary shrink-0" />
              <div className="flex-1">
                <p className="text-[13px] text-foreground font-medium">
                  {importing ? "Extracting..." : "Upload a document"}
                </p>
                <p className="text-[10px] font-mono text-foreground-dim">PDF, TXT, MD — we&apos;ll extract brand info</p>
              </div>
              {importing && <IconLoader size={14} className="animate-spin text-primary" />}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.txt,.md,.doc,.docx"
              className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleImportFile(f); e.target.value = ""; }}
            />
          </div>

          {/* Skip to manual */}
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-border-subtle" />
            <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-border-subtle" />
          </div>

          <button
            onClick={() => { setStep(0); setDirection(1); }}
            className="w-full mt-4 flex items-center justify-center gap-2 px-4 py-3 border border-border text-[13px] text-foreground-muted hover:text-foreground hover:border-foreground-dim transition-colors"
          >
            Start from scratch <IconArrowRight size={14} />
          </button>
        </motion.div>
      </div>
    );
  }

  // ── Step screen ─────────────────────────────────────────────
  const filled = STEPS.filter(s => brief[s.key].trim()).length;
  const progress = (filled / STEPS.length) * 100;

  return (
    <div className="fixed inset-0 bg-background text-foreground flex flex-col">
      {/* Progress bar */}
      <div className="h-0.5 bg-border-subtle">
        <motion.div
          className="h-full bg-primary"
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">
            {step + 1} / {STEPS.length}
          </span>
          <span className="text-[9px] font-mono text-foreground-dim/40">
            {current.label}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-1 px-2.5 py-1 text-[9px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors"
          >
            {saving ? <IconLoader size={9} className="animate-spin" /> : <IconSave size={9} />}
            Save
          </button>
          {/* Step dots */}
          <div className="flex gap-1">
            {STEPS.map((s, i) => (
              <button
                key={s.key}
                onClick={() => { setDirection(i > step ? 1 : -1); setStep(i); }}
                className={cn(
                  "w-1.5 h-1.5 transition-colors",
                  i === step ? "bg-primary" : brief[s.key].trim() ? "bg-foreground-dim" : "bg-border"
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Ori panel */}
      <OriBriefConsultant
        brief={brief}
        onApply={(field, value) => setBrief(b => ({ ...b, [field]: value }))}
        open={oriOpen}
        onClose={() => setOriOpen(false)}
      />

      {/* Floating Ori button */}
      {!oriOpen && (
        <motion.button
          onClick={() => setOriOpen(true)}
          className="fixed bottom-6 right-6 z-30 flex items-center gap-2 px-4 py-3 bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay: 1, type: "spring", stiffness: 200 }}
          whileHover={{ scale: 1.03 }}
        >
          <IconOriConfident size={20} strokeWidth={0.8} />
          <span className="text-[12px] font-medium">Need help? Ask Ori</span>
        </motion.button>
      )}

      {/* Step content */}
      <div className={cn("flex-1 flex items-center justify-center px-8 transition-all", oriOpen && "mr-[380px]")}>
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            variants={slideUp}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.4, ease }}
            className="w-full max-w-xl"
          >
            {/* Ori question */}
            <div className="flex items-start gap-3 mb-8">
              <IconOriConfident size={24} strokeWidth={0.8} className="text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-[20px] text-foreground font-medium leading-snug">
                  {current.question}
                </p>
                <p className="text-[11px] text-foreground-dim mt-1 font-mono uppercase tracking-wider">
                  {current.label}
                </p>
              </div>
            </div>

            {/* Input area */}
            <div className="mb-8">
              {(current.type === "text" || current.type === "textarea") && (
                <BriefField
                  fieldKey={current.key}
                  label=""
                  hint=""
                  placeholder={current.placeholder ?? ""}
                  value={brief[current.key]}
                  onChange={set(current.key)}
                  rows={current.type === "text" ? 1 : 4}
                  domainSlug={params.domainSlug}
                  allowUpload={true}
                  allowUrl={true}
                />
              )}
              {current.type === "dropdown" && current.options && (
                <DropdownField
                  value={brief[current.key]}
                  onChange={set(current.key)}
                  options={current.options}
                  placeholder={current.placeholder ?? "Select..."}
                />
              )}
              {current.type === "chips" && current.presets && (
                <ChipSelect
                  value={brief[current.key]}
                  onChange={set(current.key)}
                  presets={current.presets}
                  customLabel={current.customLabel}
                  customPlaceholder={current.customPlaceholder}
                />
              )}
              {current.type === "has" && (
                <HASLevelSelector
                  value={brief.has_level}
                  onChange={set("has_level")}
                />
              )}
            </div>

            {/* Validation + Navigation */}
            <StepNav step={step} current={current} value={brief[current.key]} isLast={isLast} onBack={() => go(-1)} onNext={() => go(1)} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Dropdown (Typeform-style) ───────────────────────────────────────────

const SECTOR_OPTIONS = [
  "AI / Machine Learning", "SaaS / Cloud", "Fintech", "Healthtech / Biotech",
  "E-commerce / Retail", "Edtech", "Cybersecurity", "Dev Tools / Infrastructure",
  "MarTech / AdTech", "Logistics / Supply Chain", "Proptech / Real Estate",
  "Clean Energy / Climate", "Media / Entertainment", "Gaming", "Food & Beverage",
  "Travel & Hospitality", "HR / Workforce", "Legal Tech", "Insurance Tech",
  "Govtech", "Hardware / IoT", "Web3 / Blockchain", "Social / Community",
  "Consulting / Services", "Manufacturing", "Agriculture / AgTech",
  "Telecom", "Automotive / Mobility", "Aerospace / Defense", "Nonprofit / NGO",
  "Fashion / Apparel", "Beauty / Cosmetics", "Luxury / Premium", "Sports / Fitness",
  "Music / Audio", "Film / Video", "Art / Design", "Architecture / Construction",
  "Pharma / Life Sciences", "Wellness / Mental Health", "Pet / Animal Care",
  "Education / Academia", "Publishing / Media", "Events / Conferences",
  "Recruitment / Staffing", "Security / Surveillance", "Space / Deeptech",
];

const STAGE_OPTIONS = [
  "Idea", "Pre-seed", "Seed", "Series A", "Series B", "Series C+",
  "Growth", "Pre-IPO", "Public", "Bootstrapped", "Enterprise", "Acquisition",
];

function DropdownField({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder: string;
}) {
  const [showCustom, setShowCustom] = useState(false);
  const [customVal, setCustomVal] = useState("");
  const isCustomValue = value && !options.includes(value);

  return (
    <div>
      {/* Current custom value badge */}
      {isCustomValue && !showCustom && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2 border border-primary/40 bg-primary/5">
          <span className="text-[12px] font-mono text-primary flex-1">{value}</span>
          <button onClick={() => { onChange(""); }} className="text-[8px] font-mono text-primary/40 hover:text-primary">Change</button>
        </div>
      )}

      {/* Options grid */}
      {!showCustom && (
        <>
          <div className="grid grid-cols-2 gap-1.5 max-h-[220px] overflow-y-auto [scrollbar-width:thin] [scrollbar-color:hsl(var(--foreground-dim))_hsl(var(--surface))] [&::-webkit-scrollbar]:w-[3px] [&::-webkit-scrollbar-track]:bg-surface [&::-webkit-scrollbar-thumb]:bg-foreground-dim [&::-webkit-scrollbar-thumb]:!rounded-[0px]">
            {options.map(opt => (
              <button
                key={opt}
                onClick={() => onChange(opt)}
                className={cn(
                  "text-left px-3 py-2 text-[11px] font-mono border transition-colors",
                  opt === value
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border text-foreground-muted hover:border-foreground-dim hover:text-foreground"
                )}
              >
                {opt}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowCustom(true)}
            className="w-full mt-2 px-3 py-2 border border-dashed border-border text-[11px] font-mono text-foreground-dim hover:text-foreground-muted hover:border-foreground-dim transition-colors text-center"
          >
            Not listed? Type your own
          </button>
        </>
      )}

      {/* Custom input mode */}
      {showCustom && (
        <div>
          <input
            autoFocus
            value={customVal}
            onChange={e => setCustomVal(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && customVal.trim()) { onChange(customVal.trim()); setShowCustom(false); setCustomVal(""); } }}
            placeholder={placeholder}
            className="w-full bg-transparent border-b-2 border-primary px-0 py-3 text-[18px] text-foreground placeholder:text-foreground-dim/30 outline-none mb-3"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={() => { if (customVal.trim()) { onChange(customVal.trim()); setShowCustom(false); setCustomVal(""); } }}
              disabled={!customVal.trim()}
              className="px-4 py-2 bg-primary text-primary-foreground text-[11px] font-mono hover:opacity-90 transition-opacity disabled:opacity-30"
            >
              Use this
            </button>
            <button
              onClick={() => { setShowCustom(false); setCustomVal(""); }}
              className="px-4 py-2 border border-border text-[11px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors"
            >
              Back to list
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Chip select (Typeform-style) ────────────────────────────────────────

type ChipPreset = { label: string; icon: ComponentType<IconProps> };

const VALUE_PRESETS: ChipPreset[] = [
  { label: "Precision", icon: IconCrosshair }, { label: "Transparency", icon: IconEye },
  { label: "Autonomy", icon: IconCompass }, { label: "Innovation", icon: IconLightbulb },
  { label: "Integrity", icon: IconShield }, { label: "Excellence", icon: IconStar },
  { label: "Simplicity", icon: IconMinus }, { label: "Trust", icon: IconHandshake },
  { label: "Boldness", icon: IconZap }, { label: "Empathy", icon: IconHeart },
  { label: "Reliability", icon: IconCheckCircle }, { label: "Curiosity", icon: IconSearch },
  { label: "Resilience", icon: IconActivity }, { label: "Collaboration", icon: IconUsers },
  { label: "Impact", icon: IconTarget }, { label: "Authenticity", icon: IconFingerprint },
  { label: "Sustainability", icon: IconGlobe }, { label: "Craftsmanship", icon: IconWrench },
  { label: "Speed", icon: IconGauge }, { label: "Quality", icon: IconAward },
  { label: "Accountability", icon: IconScale }, { label: "Knowledge", icon: IconBookOpen },
  { label: "Security", icon: IconLock }, { label: "Optimism", icon: IconSun },
  { label: "Intelligence", icon: IconBrain }, { label: "Efficiency", icon: IconCpu },
  { label: "Growth", icon: IconTrendingUp }, { label: "Ownership", icon: IconPackage },
  { label: "Focus", icon: IconFocus }, { label: "Ambition", icon: IconRocket },
];

const TONE_PRESETS: ChipPreset[] = [
  { label: "Technical", icon: IconCode }, { label: "Direct", icon: IconArrowRight },
  { label: "Confident", icon: IconCrown }, { label: "Warm", icon: IconHeart },
  { label: "Professional", icon: IconBriefcase }, { label: "Conversational", icon: IconMessageSquare },
  { label: "Authoritative", icon: IconShield }, { label: "Playful", icon: IconSparkles },
  { label: "Minimal", icon: IconMinus }, { label: "Bold", icon: IconMegaphone },
  { label: "Human", icon: IconUsers }, { label: "Friendly", icon: IconThumbsUp },
  { label: "Witty", icon: IconLightbulb }, { label: "Calm", icon: IconMoon },
  { label: "Energetic", icon: IconZap }, { label: "Sophisticated", icon: IconLayers },
  { label: "Approachable", icon: IconHandshake }, { label: "Sharp", icon: IconSlash },
  { label: "Clear", icon: IconCircle }, { label: "Structural", icon: IconHash },
  { label: "Analytical", icon: IconActivity }, { label: "Inspirational", icon: IconStar },
  { label: "Precise", icon: IconCrosshair }, { label: "Concise", icon: IconTerminal },
  { label: "Empowering", icon: IconRocket }, { label: "Thoughtful", icon: IconBrain },
  { label: "Narrative", icon: IconPencil }, { label: "Commanding", icon: IconMic },
  { label: "Understated", icon: IconFocus }, { label: "Futuristic", icon: IconBot },
];

function ChipSelect({ value, onChange, presets, customLabel, customPlaceholder }: {
  value: string; onChange: (v: string) => void; presets: ChipPreset[];
  customLabel?: string; customPlaceholder?: string;
}) {
  const selected = value.split(",").map(s => s.trim()).filter(Boolean);
  const presetLabels = presets.map(p => p.label);
  const customKeywords = selected.filter(s => !presetLabels.includes(s));

  function toggle(chip: string) {
    const next = selected.includes(chip)
      ? selected.filter(s => s !== chip)
      : [...selected, chip];
    onChange(next.join(", "));
  }

  function setCustom(keywords: string[]) {
    const fromPresets = selected.filter(s => presetLabels.includes(s));
    onChange([...fromPresets, ...keywords].join(", "));
  }

  return (
    <div className="space-y-4">
      {selected.length > 0 && (
        <p className="text-[10px] font-mono text-primary">{selected.length} selected</p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {presets.map(({ label: chip, icon: Icon }) => {
          const active = selected.includes(chip);
          return (
            <button
              key={chip}
              onClick={() => toggle(chip)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-mono border transition-all",
                active
                  ? "border-primary/50 bg-primary/10 text-primary scale-[1.02]"
                  : "border-border text-foreground-dim hover:border-foreground-dim hover:text-foreground-muted"
              )}
            >
              <Icon size={12} strokeWidth={1.5} />
              {chip}
            </button>
          );
        })}
      </div>
      <div className="border-t border-border-subtle pt-3">
        <p className="text-[10px] font-mono text-foreground-dim mb-2">{customLabel ?? "Add your own"}</p>
        <KeywordInput
          value={customKeywords}
          onChange={setCustom}
          placeholder={customPlaceholder ?? "Type + Enter"}
        />
      </div>
    </div>
  );
}

// ── Step definitions (must be after presets) ─────────────────────────────

interface Step {
  key: keyof BriefForm;
  label: string;
  question: string;
  type: "text" | "textarea" | "dropdown" | "chips" | "has";
  placeholder?: string;
  options?: string[];
  presets?: ChipPreset[];
  customLabel?: string;
  customPlaceholder?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  hint?: string;
}

const STEPS: Step[] = [
  { key: "brand_name", label: "Brand Name", type: "text", question: "What's your brand called?", placeholder: "e.g. Vepartment", required: true, minLength: 2, maxLength: 50, hint: "2-50 characters" },
  { key: "sector", label: "Sector", type: "dropdown", question: "What industry are you in?", placeholder: "Select or type your sector", options: SECTOR_OPTIONS, required: true, hint: "Pick one or type your own" },
  { key: "stage", label: "Stage", type: "dropdown", question: "Where are you in the journey?", placeholder: "Select your stage", options: STAGE_OPTIONS, required: true, hint: "Select your company stage" },
  { key: "description", label: "What You Do", type: "textarea", question: "Describe what you build in 1-3 sentences.", placeholder: "We build...", required: true, minLength: 20, maxLength: 500, hint: "20-500 characters" },
  { key: "target_audience", label: "Target Audience", type: "textarea", question: "Who are you building for?", placeholder: "Founders and operators at...", required: true, minLength: 10, maxLength: 400, hint: "10-400 characters — be specific" },
  { key: "audience_pain_points", label: "Pain Points", type: "textarea", question: "What problems do they face?", placeholder: "Managing disconnected tools, manual processes...", minLength: 10, maxLength: 400, hint: "10-400 characters" },
  { key: "differentiator", label: "Differentiator", type: "textarea", question: "What makes you different from everything else?", placeholder: "Only platform that...", required: true, minLength: 10, maxLength: 400, hint: "10-400 characters — the 'only we' statement" },
  { key: "values", label: "Core Values", type: "chips", question: "Pick 3-6 values that define your brand.", presets: VALUE_PRESETS, customLabel: "Add custom values", customPlaceholder: "e.g. Builder Mindset + Enter", required: true, hint: "Select at least 3" },
  { key: "tone_guidelines", label: "Brand Tone", type: "chips", question: "How should your brand sound?", presets: TONE_PRESETS, customLabel: "Add custom tones", customPlaceholder: "e.g. Nerdy but warm + Enter", required: true, hint: "Select at least 2" },
  { key: "has_level", label: "Automation Level", type: "has", question: "How much should AI do on its own?", required: true, hint: "You can change this anytime" },
];

// ── Done screen — Ori morphing face ─────────────────────────────────────

// Each expression = positions for brows, eyes, mouth — lines morph between them
interface FaceState {
  // Left brow: x1,y1 → x2,y2
  lb: [number, number, number, number];
  // Right brow
  rb: [number, number, number, number];
  // Left eye: x, y, w, h
  le: [number, number, number, number];
  // Right eye
  re: [number, number, number, number];
  // Mouth: x1,y1 → x2,y2
  m1: [number, number, number, number];
  // Second mouth line (for smile) — same as m1 if single line
  m2: [number, number, number, number];
}

const FACES: { state: FaceState; duration: number }[] = [
  // Curious — asymmetric brows, offset eyes, small mouth
  { duration: 1800, state: {
    lb: [9, 9.5, 11, 10],  rb: [13, 10.5, 15, 10.5],
    le: [9.5, 10.5, 1.5, 1.5], re: [13, 11, 1.5, 1.5],
    m1: [11, 13.5, 13, 13.5], m2: [11, 15.5, 13, 15.5],
  }},
  // Thinking — one raised brow, angled mouth
  { duration: 2000, state: {
    lb: [9, 10.5, 11, 10.5],  rb: [13, 10, 15, 9.5],
    le: [9.5, 11, 1.5, 1.5], re: [13, 10.5, 1.5, 1.5],
    m1: [10.5, 14.5, 13.5, 14], m2: [10.5, 14.5, 13.5, 14],
  }},
  // Excited — raised brows, bright eyes, soft smile
  { duration: 1500, state: {
    lb: [9, 10, 11, 9.5],  rb: [13, 9.5, 15, 10],
    le: [9.5, 10.5, 1.5, 1.5], re: [13, 10.5, 1.5, 1.5],
    m1: [10, 14, 12, 14.8], m2: [12, 14.8, 14, 14],
  }},
  // Welcoming — soft brows, calm eyes, gentle smile
  { duration: 0, state: {
    lb: [9, 10, 11, 9.8],  rb: [13, 9.8, 15, 10],
    le: [9.5, 10.5, 1.5, 1.5], re: [13, 10.5, 1.5, 1.5],
    m1: [10.5, 14, 12, 14.5], m2: [12, 14.5, 13.5, 14],
  }},
];

function OriMorphFace({ size = 80, faceIdx }: { size?: number; faceIdx: number }) {
  const s = size / 24; // scale factor (SVG viewBox is 24x24)
  const f = FACES[Math.min(faceIdx, FACES.length - 1)].state;
  const t = "all 1.4s cubic-bezier(0.4, 0, 0.1, 1)";

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={0.75} className="text-primary">
      {/* Diamond body */}
      <rect x="6.5" y="6.5" width="11" height="11" transform="rotate(45 12 12)" />

      {/* Left brow */}
      <line x1={f.lb[0]} y1={f.lb[1]} x2={f.lb[2]} y2={f.lb[3]} style={{ transition: t }} />
      {/* Right brow */}
      <line x1={f.rb[0]} y1={f.rb[1]} x2={f.rb[2]} y2={f.rb[3]} style={{ transition: t }} />

      {/* Left eye */}
      <rect x={f.le[0]} y={f.le[1]} width={f.le[2]} height={f.le[3]} fill="currentColor" stroke="none" style={{ transition: t }} />
      {/* Right eye */}
      <rect x={f.re[0]} y={f.re[1]} width={f.re[2]} height={f.re[3]} fill="currentColor" stroke="none" style={{ transition: t }} />

      {/* Mouth */}
      <line x1={f.m1[0]} y1={f.m1[1]} x2={f.m1[2]} y2={f.m1[3]} style={{ transition: t }} />
      <line x1={f.m2[0]} y1={f.m2[1]} x2={f.m2[2]} y2={f.m2[3]} style={{ transition: t }} />
    </svg>
  );
}

// Timeline: card(0) → ori(0.3s) → curious(+1.8s) → thinking(+2s) → text(+0.5s overlap) → excited(+1.5s) → button → welcoming → review
// Cumulative: 0 | 0.3 | 2.1 | 4.1 | 4.6(text) | 5.6 | 5.8(btn) | 6.3(review)

const FACE_CUMULATIVE = [0, 1800, 3800, 5300]; // ms when each face starts

function OriCardInspector({ brief, saving, onLaunch, onReview }: {
  brief: BriefForm; saving: boolean; onLaunch: () => void; onReview: () => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const brandName = brief.brand_name || "Your Brand";
  const startRef = useRef(performance.now());

  useEffect(() => {
    let raf: number;
    const tick = () => {
      const ms = performance.now() - startRef.current;
      setElapsed(ms);
      if (ms < 7000) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Derive face index from elapsed time
  let faceIdx = 0;
  for (let i = FACE_CUMULATIVE.length - 1; i >= 0; i--) {
    if (elapsed >= FACE_CUMULATIVE[i]) { faceIdx = i; break; }
  }

  // Derive element visibility from elapsed time (smooth — tied to timeline)
  const showCard = elapsed > 0;
  const showOri = elapsed > 300;
  const showText = elapsed > 4100;
  const showButton = elapsed > 5400;
  const showReview = elapsed > 5900;

  return (
    <motion.div className="flex flex-col items-center">
      {/* Card */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: showCard ? 1 : 0, y: showCard ? 0 : 15 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="w-36 border border-border bg-surface p-2.5 mb-6">
          <div className="flex items-center gap-1.5 mb-1.5 pb-1 border-b border-border-subtle">
            <div className="w-1.5 h-1.5 rotate-45 bg-primary" />
            <span className="text-[6px] font-mono text-primary uppercase tracking-widest">Brand ID</span>
          </div>
          <p className="text-[11px] text-foreground font-medium">{brandName}</p>
          <p className="text-[7px] font-mono text-foreground-dim">{brief.sector || "—"} · {brief.stage || "—"}</p>
          {brief.values && (
            <div className="flex flex-wrap gap-0.5 mt-1.5">
              {brief.values.split(",").slice(0, 3).map(v => (
                <span key={v} className="text-[5px] font-mono px-1 py-px border border-primary/20 text-primary/60">{v.trim()}</span>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Ori — morphing face, floating */}
      <motion.div
        className="mb-8"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: showOri ? 1 : 0, scale: showOri ? 1 : 0.8 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          <OriMorphFace size={80} faceIdx={faceIdx} />
        </motion.div>
      </motion.div>

      {/* Text */}
      <motion.p
        className="text-[13px] text-foreground-muted mb-6"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: showText ? 1 : 0, y: showText ? 0 : 16 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        Brief saved. Let&apos;s create your brand identity.
      </motion.p>

      {/* Button */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: showButton ? 1 : 0, y: showButton ? 0 : 16 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <button
          onClick={onLaunch}
          className="flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground text-[14px] font-medium hover:opacity-90 transition-opacity"
        >
          {saving ? <IconLoader size={14} className="animate-spin" /> : null}
          Start Building <IconArrowRight size={16} />
        </button>
      </motion.div>

      {/* Review */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: showReview ? 1 : 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <button
          onClick={onReview}
          className="mt-3 text-[11px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors"
        >
          Review brief
        </button>
      </motion.div>
    </motion.div>
  );
}

// ── Step validation + navigation ────────────────────────────────────────

function validateStep(step: Step, value: string): string | null {
  const v = value.trim();
  const chipCount = v ? v.split(",").map(s => s.trim()).filter(Boolean).length : 0;

  if (step.required && !v) return `${step.label} is required`;
  if (!v) return null; // optional and empty — ok

  if (step.type === "chips") {
    if (step.key === "values" && chipCount < 3) return "Select at least 3 values";
    if (step.key === "tone_guidelines" && chipCount < 2) return "Select at least 2 tones";
    if (chipCount > 8) return "Maximum 8 selections";
    return null;
  }

  if (step.minLength && v.length < step.minLength) return `At least ${step.minLength} characters`;
  if (step.maxLength && v.length > step.maxLength) return `Maximum ${step.maxLength} characters`;
  return null;
}

// ── HAS Level Selector ──────────────────────────────────────────────────

const HAS_LEVELS = [
  {
    level: "1", name: "Insight", icon: IconEye,
    desc: "AI observes and reports. You make all decisions.",
    example: "Ori shows brand health scores but never changes anything.",
  },
  {
    level: "2", name: "Suggest", icon: IconLightbulb,
    desc: "AI suggests actions. You decide whether to act.",
    example: "Ori drafts a tagline and asks you to approve or edit.",
  },
  {
    level: "3", name: "Assist", icon: IconHandshake,
    desc: "AI and you work together. Shared execution.",
    example: "Ori generates brand voice, you refine it, Ori applies it.",
  },
  {
    level: "4", name: "Execute", icon: IconRocket,
    desc: "AI acts with your oversight. You review after.",
    example: "Ori auto-updates messaging when positioning changes.",
  },
  {
    level: "5", name: "Autonomous", icon: IconBot,
    desc: "AI self-operates. Minimal intervention needed.",
    example: "Ori monitors, generates, and publishes brand content.",
  },
];

function HASLevelSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      {HAS_LEVELS.map((h, i) => {
        const active = value === h.level;
        const Icon = h.icon;
        return (
          <motion.button
            key={h.level}
            onClick={() => onChange(h.level)}
            className={cn(
              "w-full flex items-start gap-4 p-4 border text-left transition-colors",
              active
                ? "border-primary/50 bg-primary/5"
                : "border-border hover:border-foreground-dim"
            )}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.div
              className={cn("shrink-0 mt-0.5", active ? "text-primary" : "text-foreground-dim")}
              animate={active ? { scale: [1, 1.3, 1], rotate: [0, -10, 10, 0] } : { scale: 1, rotate: 0 }}
              transition={active ? { duration: 0.5, ease: [0.16, 1, 0.3, 1] } : { duration: 0.3 }}
            >
              <Icon size={24} strokeWidth={1.5} />
            </motion.div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className={cn("text-[13px] font-medium", active ? "text-primary" : "text-foreground")}>
                  {h.name}
                </span>
                <span className="text-[9px] font-mono text-foreground-dim">HAS {h.level}</span>
                {h.level === "3" && (
                  <span className="text-[8px] font-mono px-1.5 py-0.5 border border-primary/30 text-primary">Recommended</span>
                )}
              </div>
              <p className="text-[11px] text-foreground-muted leading-relaxed">{h.desc}</p>
              <p className="text-[10px] font-mono text-foreground-dim/60 mt-1">{h.example}</p>
            </div>
            {active && (
              <motion.div
                className="shrink-0 mt-1"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 15 }}
              >
                <IconCheck size={14} className="text-primary" />
              </motion.div>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

function StepNav({ step, current, value, isLast, onBack, onNext }: {
  step: number; current: Step; value: string; isLast: boolean;
  onBack: () => void; onNext: () => void;
}) {
  const v = value.trim();
  const error = validateStep(current, value);
  const canSkip = !current.required && !v;
  const canProceed = !error || canSkip;

  // Character counter for text/textarea
  const showCounter = (current.type === "text" || current.type === "textarea") && v.length > 0;
  const nearMax = current.maxLength && v.length > current.maxLength * 0.85;

  return (
    <div>
      {/* Validation feedback */}
      <div className="flex items-center justify-between mb-3 min-h-[18px]">
        <div>
          {error && v.length > 0 && (
            <span className="text-[10px] font-mono text-error">{error}</span>
          )}
          {!error && v.length > 0 && (
            <span className="text-[10px] font-mono text-success flex items-center gap-1">
              <IconCheck size={9} /> Looks good
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {showCounter && (
            <span className={cn("text-[9px] font-mono", nearMax ? "text-warning" : "text-foreground-dim/40")}>
              {v.length}{current.maxLength ? `/${current.maxLength}` : ""}
            </span>
          )}
          {current.hint && !error && v.length === 0 && (
            <span className="text-[9px] font-mono text-foreground-dim/30">{current.hint}</span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          disabled={step === 0}
          className="text-[11px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors disabled:opacity-20"
        >
          Back
        </button>
        <div className="flex items-center gap-3">
          {canSkip && (
            <button onClick={onNext} className="text-[10px] font-mono text-foreground-dim/40 hover:text-foreground-dim transition-colors">
              Skip
            </button>
          )}
          {current.type === "text" && canProceed && (
            <span className="text-[9px] font-mono text-foreground-dim/40">Enter ↵</span>
          )}
          <button
            onClick={onNext}
            disabled={!canProceed}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 text-[12px] font-mono transition-all",
              canProceed
                ? "bg-primary text-primary-foreground hover:opacity-90"
                : "bg-border text-foreground-dim cursor-not-allowed"
            )}
          >
            {isLast ? "Finish" : "Next"}
            <IconArrowDown size={12} className="-rotate-90" />
          </button>
        </div>
      </div>
    </div>
  );
}
