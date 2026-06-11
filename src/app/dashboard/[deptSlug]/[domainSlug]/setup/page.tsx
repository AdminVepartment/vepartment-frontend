"use client";

import { useState, useEffect, useRef, useCallback, type ComponentType } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  IconArrowRight, IconArrowDown, IconLoader, IconSave, IconChevronDown, IconCheck, IconUpload, IconLink, IconX, IconKey, IconPlane,
  IconPalette,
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
import { OriMascot } from "@/components/voa/OriMascot";
import { DomainStoryEngine } from "@/components/domain/setup/DomainStoryEngine";
import { BRAND_IDENTITY_STORY } from "@/components/domain/setup/stories/brand-identity";
import { KeywordInput } from "@/components/builder/keyword-input";
import { BriefField } from "@/components/studio/BriefField";
import { OriBriefConsultant } from "@/components/domain/setup/OriBriefConsultant";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useDashboard } from "@/app/dashboard/dashboard-context";
import { getPresetV2 } from "@/lib/domain-v2/preset-registry";
import { buildStepsFromTemplate, splitBriefData, type BriefStep } from "@/lib/domain-v2/brief-engine";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";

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
  [key: string]: string; // dynamic fields from domain-specific briefTemplates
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

// ── API endpoints (authenticated) ───────────────────────────────────────

const API = {
  brief: (deptSlug: string) => `/api/departments/${deptSlug}/brief`,
  extractUrl: "/api/studio/extract-url",
  extractBrief: "/api/studio/extract-brief",
  oriConsult: "/api/ori/consult",
} as const;

// ── Main page ───────────────────────────────────────────────────────────

export default function DomainSetupPage() {
  const params = useParams<{ deptSlug: string; domainSlug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnToV2 = searchParams.get("return") === "v2";
  const { departments, domains } = useDashboard();
  const dept = departments.find(d => d.slug === params.deptSlug);

  // ── Resolve V2 preset for dynamic brief template ─────────────────────
  const domainForSetup = domains.find(d => d.slug === params.domainSlug);
  const presetCode = (() => {
    if (!domainForSetup) return null;
    const match = DOMAIN_PRESETS.find(p =>
      p.code.toLowerCase() === domainForSetup.slug ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === domainForSetup.slug ||
      domainForSetup.name.toLowerCase().includes(p.name.toLowerCase())
    );
    return match?.code ?? null;
  })();
  const v2Preset = presetCode ? getPresetV2(presetCode) : null;

  // Use template steps when V2 preset has fields, otherwise fallback to hardcoded
  const templateSteps = v2Preset ? buildStepsFromTemplate(v2Preset.briefTemplate) as Step[] : [];
  const STEPS: Step[] = templateSteps.length > 0 ? templateSteps : DEFAULT_STEPS;

  const [storyDone, setStoryDone] = useState(false);
  const [brief, setBrief] = useState<BriefForm>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [oriOpen, setOriOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importUrl, setImportUrl] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [showImportModal, setShowImportModal] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  // API key / trial state
  const [apiKeyStatus, setApiKeyStatus] = useState<"checking" | "set" | "trial" | "missing">("checking");
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [savingKey, setSavingKey] = useState(false);
  const [keyMsg, setKeyMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/settings/api-keys")
      .then(r => r.json())
      .then(d => {
        const keys = d.keys || {};
        if (["anthropic", "openai", "google"].some(p => keys[p]?.set)) setApiKeyStatus("set");
        else if (d.trial_active) setApiKeyStatus("trial");
        else setApiKeyStatus("missing");
      })
      .catch(() => setApiKeyStatus("missing"));
  }, []);

  async function handleActivateTrial() {
    setSavingKey(true);
    try {
      const r = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "trial", action: "activate_trial" }),
      });
      if (r.ok) { setApiKeyStatus("trial"); setKeyMsg("Trial activated"); }
    } catch { /* */ }
    finally { setSavingKey(false); }
  }

  async function handleSaveApiKey() {
    if (!apiKeyInput.trim() || savingKey) return;
    setSavingKey(true);
    setKeyMsg(null);
    const key = apiKeyInput.trim();
    let provider = "anthropic";
    if (key.startsWith("sk-ant")) provider = "anthropic";
    else if (key.startsWith("sk-")) provider = "openai";
    else if (key.startsWith("AIza")) provider = "google";
    try {
      const r = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, key }),
      });
      if (r.ok) { setApiKeyStatus("set"); setKeyMsg("API key saved"); setApiKeyInput(""); setShowApiKeyInput(false); }
      else setKeyMsg("Failed to save");
    } catch { setKeyMsg("Network error"); }
    finally { setSavingKey(false); }
  }

  const story = BRAND_IDENTITY_STORY;
  const isLast = step === STEPS.length - 1;
  const isDone = step >= STEPS.length;
  const current = STEPS[step];

  // Fetch existing brief — skip story if brief already has data
  useEffect(() => {
    async function fetchBrief() {
      try {
        const res = await fetch(`${API.brief(params.deptSlug)}?_t=${Date.now()}`);
        if (res.ok) {
          const data = await res.json();
          if (data.exists && data.brief) {
            const b = data.brief;
            // If brief is already active, redirect to domain — no need to re-setup
            if (b.status === "active" && b.brand_name) {
              router.replace(returnToV2
                ? `/dashboard/domain-v2?dept=${params.deptSlug}&domain=${params.domainSlug}`
                : `/dashboard/${params.deptSlug}/${params.domainSlug}`);
              return;
            }
            // Merge base fields + custom_fields into flat brief object
            const loaded: Record<string, string> = {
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
            };
            // Merge custom_fields from domain-specific brief templates
            if (b.custom_fields && typeof b.custom_fields === "object") {
              for (const [k, v] of Object.entries(b.custom_fields as Record<string, string>)) {
                if (typeof v === "string") loaded[k] = v;
              }
            }
            setBrief(loaded as BriefForm);
            // Skip story + import modal if brief already has data
            if (b.brand_name) {
              setStoryDone(true);
              setShowImportModal(false);
            }
          } else if (data.prefill) {
            // Pre-fill brand_name from signup company or workspace name
            setBrief(b => ({ ...b, brand_name: data.prefill.brand_name || "" }));
          }
        }
      } catch { /* */ }
      finally { setLoading(false); }
    }
    fetchBrief();
  }, [params.deptSlug, params.domainSlug, router]);

  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSave = useCallback(async (status: "draft" | "active" = "draft"): Promise<boolean> => {
    setSaving(true);
    setSaveError(null);
    try {
      // Split base schema fields from custom (domain-specific) fields
      const { base, custom } = splitBriefData(brief as unknown as Record<string, string>);
      const payload = Object.keys(custom).length > 0
        ? { ...base, custom_fields: custom, status }
        : { ...brief, status };

      const res = await fetch(API.brief(params.deptSlug), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Save failed" }));
        setSaveError(err.error === "Unauthorized" ? "Session expired — please sign in again" : err.error || "Save failed");
        return false;
      }
      return true;
    } catch {
      setSaveError("Network error — could not save");
      return false;
    } finally {
      setSaving(false);
    }
  }, [brief, params.deptSlug]);

  const go = useCallback((dir: number) => {
    const next = step + dir;
    if (next < 0) return;
    setDirection(dir);
    if (next > STEPS.length) return;
    setStep(next);
    if (next % 3 === 0 && next > 0) handleSave();
  }, [step, handleSave]);

  // Map extracted fields to brief form (handles tone → tone_guidelines rename)
  const applyExtracted = useCallback((extracted: Record<string, unknown>) => {
    const mapped: Record<string, string> = {};
    const validKeys = new Set(Object.keys(EMPTY));
    for (const [k, v] of Object.entries(extracted)) {
      if (typeof v !== "string" || !v.trim()) continue;
      // Legacy fallback: some older extractions may still use "tone"
      const key = k === "tone" ? "tone_guidelines" : k;
      if (validKeys.has(key)) mapped[key] = v;
    }
    setBrief(b => ({ ...b, ...mapped }));
  }, []);

  // Import from URL
  const urlValid = /^https?:\/\/.+\..+/.test(importUrl.trim()) || /^[a-zA-Z0-9][\w.-]+\.[a-z]{2,}/.test(importUrl.trim());
  const handleImportUrl = useCallback(async () => {
    if (!importUrl.trim() || importing || !urlValid) return;
    setImporting(true);
    try {
      let finalUrl = importUrl.trim();
      if (!/^https?:\/\//i.test(finalUrl)) finalUrl = `https://${finalUrl}`;
      const res = await fetch(API.extractUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: finalUrl }),
      });
      if (res.ok) {
        const { extracted } = await res.json();
        if (extracted) {
          applyExtracted(extracted);
          setShowImportModal(false);
          setImportError(null);
        }
      } else {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        setImportError(err.error ?? `Error ${res.status}`);
      }
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Request failed");
    }
    finally { setImporting(false); }
  }, [importUrl, importing, urlValid, applyExtracted]);

  // Import from uploaded file
  const handleImportFile = useCallback(async (file: File) => {
    setImporting(true);
    setImportError(null);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      const binaryTypes = ["pdf", "doc", "docx", "png", "jpg", "jpeg", "webp", "svg"];
      let text: string;

      if (binaryTypes.includes(ext)) {
        // Binary files: upload to server for extraction
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes = await fetch("/api/studio/upload", { method: "POST", body: formData });
        if (!uploadRes.ok) {
          const err = await uploadRes.json().catch(() => ({ error: "Upload failed" }));
          throw new Error(err.error || `Upload failed (${uploadRes.status})`);
        }
        const uploadData = await uploadRes.json();
        if (!uploadData.text) throw new Error(uploadData.message || "Could not extract text from file.");
        text = uploadData.text;
      } else {
        text = await file.text();
      }

      if (!text.trim()) throw new Error("File appears to be empty.");

      // Send extracted text to brief extraction API
      const res = await fetch(API.extractBrief, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 10000) }),
      });
      if (res.ok) {
        const { extracted } = await res.json();
        if (extracted) {
          applyExtracted(extracted);
          setShowImportModal(false);
        } else {
          setImportError("Could not extract brief fields from this file.");
        }
      } else {
        const err = await res.json().catch(() => ({ error: "Extraction failed" }));
        setImportError(err.error || "Failed to extract brief from file.");
      }
    } catch (e) {
      setImportError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setImporting(false);
    }
  }, [applyExtracted]);

  const set = (key: string) => (v: string) => setBrief(b => ({ ...b, [key]: v }));

  // Keyboard navigation
  useEffect(() => {
    if (isDone || showImportModal || !storyDone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey && current?.type !== "textarea" && current?.type !== "chips") {
        e.preventDefault();
        go(1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, isDone, showImportModal, storyDone, current]);

  // Story + loading handled as overlays inside the main render below

  if (loading) {
    return (
      <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
        <DashboardSidebar defaultCollapsed />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <DashboardHeader breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: dept?.name ?? params.deptSlug, href: `/dashboard/${params.deptSlug}` },
            { label: "Setup" },
          ]} />
          <div className="flex-1 flex items-center justify-center">
            <IconLoader size={16} className="animate-spin text-foreground-dim" />
          </div>
        </div>
      </div>
    );
  }

  // ── Done screen ───────────────────────────────────────────────────────
  if (isDone) {
    return (
      <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
        <DashboardSidebar defaultCollapsed />
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <DashboardHeader breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: dept?.name ?? params.deptSlug, href: `/dashboard/${params.deptSlug}` },
            { label: "Setup" },
          ]} />
          <div className="flex-1 flex flex-col overflow-y-auto">
            <BoardingPass
              brief={brief}
              saving={saving}
              onLaunch={async () => {
                const ok = await handleSave("active");
                if (ok) router.replace(returnToV2
                  ? `/dashboard/domain-v2?dept=${params.deptSlug}&domain=${params.domainSlug}`
                  : `/dashboard/${params.deptSlug}/${params.domainSlug}?setup=done`);
              }}
              onReview={() => { setStep(0); setDirection(-1); }}
            />
            {saveError && (
              <p className="text-[11px] font-mono text-error px-4 py-2 border border-error/30 bg-error/5 max-w-sm text-center">
                {saveError}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // (Import modal rendered inside step screen below)

  // ── Step screen ─────────────────────────────────────────────────────────
  const filled = STEPS.filter(s => (brief[s.key] ?? "").trim()).length;
  const progress = (filled / STEPS.length) * 100;

  return (
    <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
      <DashboardSidebar defaultCollapsed />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Progress bar */}
        <div className="h-0.5 bg-border-subtle shrink-0">
          <motion.div
            className="h-full bg-primary"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>

        {/* Save error banner */}
        {saveError && (
          <div className="shrink-0 px-6 py-2 bg-error/5 border-b border-error/30">
            <p className="text-[10px] font-mono text-error">{saveError}</p>
          </div>
        )}

        {/* ── AI Connection banner ──────────────────────────────────── */}
        {apiKeyStatus === "missing" && !showApiKeyInput && (
          <div className="shrink-0 border-b border-primary/20 bg-primary/[0.03] px-6 py-3">
            <div className="flex items-center justify-between gap-4 max-w-xl mx-auto">
              <div className="flex items-center gap-2.5 min-w-0">
                <IconKey size={12} className="text-primary shrink-0" />
                <span className="text-[11px] text-foreground">AI agents need a connection to work</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleActivateTrial}
                  disabled={savingKey}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-[10px] font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {savingKey ? <IconLoader size={9} className="animate-spin" /> : <IconSparkles size={9} />}
                  Free trial · 50 msgs
                </button>
                <button
                  onClick={() => setShowApiKeyInput(true)}
                  className="px-3 py-1.5 border border-border text-[10px] font-mono text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
                >
                  Own API key
                </button>
              </div>
            </div>
          </div>
        )}
        {apiKeyStatus === "missing" && showApiKeyInput && (
          <div className="shrink-0 border-b border-warning/30 bg-warning/5 px-6 py-3">
            <div className="max-w-xl mx-auto space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconKey size={12} className="text-warning" />
                  <span className="text-[11px] text-foreground font-medium">Enter your API key</span>
                  <span className="text-[9px] text-foreground-dim">· Unlimited usage</span>
                </div>
                <button onClick={() => setShowApiKeyInput(false)} className="text-foreground-dim hover:text-foreground transition-colors">
                  <IconX size={10} />
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={e => setApiKeyInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && apiKeyInput.trim()) handleSaveApiKey(); }}
                  placeholder="sk-ant-... or sk-proj-... or AIza..."
                  autoFocus
                  className="flex-1 bg-background border border-border px-2.5 py-1.5 text-[11px] font-mono text-foreground placeholder:text-foreground-dim/30 focus:outline-none focus:border-primary/50 transition-colors"
                />
                <button
                  onClick={handleSaveApiKey}
                  disabled={savingKey || !apiKeyInput.trim()}
                  className={cn("px-4 py-1.5 text-[10px] font-mono font-medium transition-colors shrink-0 border",
                    savingKey || !apiKeyInput.trim() ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}
                >
                  {savingKey ? <IconLoader size={10} className="animate-spin" /> : "Connect"}
                </button>
              </div>
              {keyMsg && <p className={cn("text-[9px] font-mono", keyMsg === "API key saved" ? "text-success" : "text-error")}>{keyMsg}</p>}
              <p className="text-[8px] text-foreground-dim/50">Encrypted at rest. Auto-detected from key prefix.</p>
            </div>
          </div>
        )}
        {apiKeyStatus === "trial" && (
          <div className="shrink-0 border-b border-primary/15 bg-primary/5 px-6 py-2">
            <div className="flex items-center justify-between max-w-xl mx-auto">
              <div className="flex items-center gap-2">
                <IconSparkles size={10} className="text-primary" />
                <span className="text-[10px] text-foreground-muted">Free trial active — 50 messages included</span>
              </div>
              <button onClick={() => { setShowApiKeyInput(true); setApiKeyStatus("missing"); }} className="text-[9px] font-mono text-primary hover:text-primary/80 transition-colors">
                Upgrade to own key
              </button>
            </div>
          </div>
        )}
        {apiKeyStatus === "set" && (
          <div className="shrink-0 border-b border-success/15 bg-success/5 px-6 py-2">
            <div className="flex items-center gap-2 max-w-xl mx-auto">
              <IconCheck size={10} className="text-success" />
              <span className="text-[10px] text-foreground-muted">AI connected — unlimited usage</span>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 shrink-0">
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
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-1 px-2.5 py-1 text-[9px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors"
            >
              <IconUpload size={9} />
              Import
            </button>
            <div className="w-px h-3 bg-border" />
            <button
              onClick={() => handleSave()}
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
                    i === step ? "bg-primary" : (brief[s.key] ?? "").trim() ? "bg-foreground-dim" : "bg-border"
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
          apiEndpoint={API.oriConsult}
          currentField={current?.key}
          onFieldFilled={(field) => {
            // Advance to next unfilled step when Ori fills the current field
            const fieldStep = STEPS.findIndex(s => s.key === field);
            if (fieldStep === step) {
              // Find next empty step after the filled one
              const next = STEPS.findIndex((s, i) => i > fieldStep && !(brief[s.key] ?? "").trim());
              if (next >= 0) {
                setDirection(1);
                setStep(next);
              } else if (fieldStep < STEPS.length - 1) {
                setDirection(1);
                setStep(fieldStep + 1);
              }
            }
          }}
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
            <OriMascot size={20} expression="confident" className="text-primary-foreground" />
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
                <OriMascot size={24} expression="confident" listening className="text-primary shrink-0 mt-0.5" />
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
                    value={brief[current.key] ?? ""}
                    onChange={set(current.key)}
                    rows={current.type === "text" ? 1 : 4}
                    domainSlug={params.domainSlug}
                    allowUpload={true}
                    allowUrl={true}
                  />
                )}
                {current.type === "dropdown" && current.options && (
                  <DropdownField
                    value={brief[current.key] ?? ""}
                    onChange={set(current.key)}
                    options={current.options}
                    placeholder={current.placeholder ?? "Select..."}
                  />
                )}
                {current.type === "chips" && current.presets && (
                  <ChipSelect
                    value={brief[current.key] ?? ""}
                    onChange={set(current.key)}
                    presets={current.presets}
                    customLabel={current.customLabel}
                    customPlaceholder={current.customPlaceholder}
                  />
                )}
                {/* HAS level hardcoded to 3 (Co-Create) */}
              </div>

              {/* Validation + Navigation */}
              <StepNav step={step} current={current} value={brief[current.key] ?? ""} isLast={isLast} onBack={() => go(-1)} onNext={() => go(1)} />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── Story intro popup (before import modal) ──────────────────── */}
        <AnimatePresence>
          {!storyDone && (
            <StoryIntroModal onComplete={() => setStoryDone(true)} />
          )}
        </AnimatePresence>

        {/* ── Import modal overlay (after story, on first visit) ────────── */}
        <AnimatePresence>
          {storyDone && showImportModal && (
            <>
              <motion.div
                className="fixed inset-0 z-[90] bg-background/85"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
              <div className="fixed inset-0 z-[100] flex items-center justify-center">
                <motion.div
                  className="relative w-full max-w-[480px] mx-4 border border-border bg-surface"
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.96 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="h-0.5 bg-primary" />

                  <button
                    onClick={() => setShowImportModal(false)}
                    className="absolute top-4 right-4 text-foreground-dim hover:text-foreground transition-colors z-10"
                  >
                    <IconX size={11} />
                  </button>

                  {/* Ori */}
                  <div className="flex flex-col items-center pt-8 pb-2">
                    <OriMascot size={80} expression="confident" className="text-primary" />
                  </div>

                  {/* Text */}
                  <div className="px-8 pb-4 text-center">
                    <span className="text-[8px] font-mono text-primary uppercase tracking-[0.14em] mb-3 block">
                      Brand Brief
                    </span>
                    <h2 className="text-[15px] font-medium text-foreground mb-2">
                      Let&apos;s build your brief.
                    </h2>
                    <p className="text-[11px] text-foreground-dim leading-[1.6] max-w-[340px] mx-auto">
                      Import from a website, upload a doc, or start typing.
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="px-8 pb-6 space-y-2">
                    <div className="border border-border">
                      <button
                        onClick={() => setShowUrlInput(!showUrlInput)}
                        className="w-full flex items-center gap-3 px-3.5 py-2.5 text-left hover:bg-surface-raised transition-colors"
                      >
                        <IconLink size={14} className="text-primary shrink-0" />
                        <span className="text-[11px] text-foreground">Import from website</span>
                      </button>
                      {showUrlInput && (
                        <div className="px-3.5 pb-2.5 space-y-1.5">
                          <div className="flex gap-2">
                            <input
                              autoFocus
                              value={importUrl}
                              onChange={e => setImportUrl(e.target.value)}
                              onKeyDown={e => { if (e.key === "Enter" && urlValid) handleImportUrl(); }}
                              placeholder="https://yourcompany.com"
                              className={cn(
                                "flex-1 bg-background border px-2.5 py-1.5 text-[11px] text-foreground placeholder:text-foreground-dim/40 outline-none transition-colors",
                                importUrl.trim() && !urlValid ? "border-error focus:border-error" : "border-border focus:border-primary/50"
                              )}
                            />
                            <button
                              onClick={handleImportUrl}
                              disabled={importing || !urlValid}
                              className="px-3 py-1.5 bg-primary text-primary-foreground text-[10px] font-mono hover:opacity-90 transition-opacity disabled:opacity-40"
                            >
                              {importing ? <IconLoader size={10} className="animate-spin" /> : "Extract"}
                            </button>
                          </div>
                          {importUrl.trim() && !urlValid && (
                            <p className="text-[9px] font-mono text-error">Enter a valid URL (e.g. stripe.com)</p>
                          )}
                          {importError && (
                            <p className="text-[9px] font-mono text-error">{importError}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <input
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImportFile(f);
                        e.target.value = "";
                      }}
                    />
                    <button
                      onClick={() => fileRef.current?.click()}
                      disabled={importing}
                      className="w-full flex items-center gap-3 px-3.5 py-2.5 border border-border text-left hover:bg-surface-raised transition-colors disabled:opacity-50"
                    >
                      <IconUpload size={14} className="text-primary shrink-0" />
                      <span className="text-[11px] text-foreground">
                        {importing ? "Extracting..." : "Upload a document"}
                      </span>
                      {importing && <IconLoader size={10} className="animate-spin text-primary ml-auto" />}
                    </button>
                    {importError && (
                      <p className="text-[9px] font-mono text-error px-3.5">{importError}</p>
                    )}

                    <div className="flex items-center gap-3 py-1">
                      <div className="flex-1 h-px bg-border-subtle" />
                      <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">or</span>
                      <div className="flex-1 h-px bg-border-subtle" />
                    </div>

                    <button
                      onClick={() => setShowImportModal(false)}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary text-primary-foreground text-[11px] font-medium hover:opacity-90 transition-opacity"
                    >
                      Start from scratch
                      <IconArrowRight size={11} />
                    </button>
                  </div>
                </motion.div>
              </div>
            </>
          )}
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

// ── Story intro popup ───────────────────────────────────────────────────

const STORY_STEPS = [
  {
    tag: "Ori",
    title: "This is Brand Identity.",
    body: "The core of who you are — name, audience, values, voice. Everything else builds on this.",
  },
  {
    tag: "Why it matters",
    title: "One brief. Every agent.",
    body: "What you enter here feeds every generation, every strategy, every decision across the platform.",
  },
  {
    tag: "How it works",
    title: "Answer 10 questions.",
    body: "Step through each one. Ori can help if you get stuck. Import from a URL to skip ahead.",
  },
];

function StoryIntroModal({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const current = STORY_STEPS[step];
  const isLast = step === STORY_STEPS.length - 1;

  return (
    <>
      <motion.div
        className="fixed inset-0 z-[90] bg-background/85"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      />
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        <motion.div
          className="relative w-full max-w-[480px] mx-4 border border-border bg-surface"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="h-0.5 bg-primary" />

          <button
            onClick={onComplete}
            className="absolute top-4 right-4 text-foreground-dim hover:text-foreground transition-colors z-10"
          >
            <IconX size={11} />
          </button>

          {/* Ori */}
          <div className="flex flex-col items-center pt-8 pb-2">
            <OriMascot size={80} expression="confident" className="text-primary" />
          </div>

          {/* Text — slides in */}
          <div className="px-8 pb-2 text-center overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="text-[8px] font-mono text-primary uppercase tracking-[0.14em] mb-3 block">
                  {current.tag} · {step + 1}/{STORY_STEPS.length}
                </span>
                <h2 className="text-[15px] font-medium text-foreground mb-2">
                  {current.title}
                </h2>
                <p className="text-[11px] text-foreground-dim leading-[1.6] max-w-[340px] mx-auto">
                  {current.body}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-8 py-5 mt-2">
            <div className="flex items-center gap-1.5">
              {STORY_STEPS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setStep(i)}
                  className={cn(
                    "w-1.5 h-1.5 transition-colors",
                    i === step ? "bg-primary" : "bg-border hover:bg-foreground-dim"
                  )}
                />
              ))}
            </div>

            {isLast ? (
              <button
                onClick={onComplete}
                className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground text-[10px] font-medium hover:opacity-90 transition-opacity"
              >
                Let&apos;s go
                <IconArrowRight size={10} />
              </button>
            ) : (
              <button
                onClick={() => setStep(step + 1)}
                className="flex items-center gap-2 px-5 py-2 border border-border text-[10px] font-mono text-foreground-muted hover:text-foreground hover:border-foreground-dim transition-colors"
              >
                Next
                <IconArrowRight size={9} />
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </>
  );
}

// ── Dropdown (Typeform-style) ───────────────────────────────────────────

function DropdownField({ value, onChange, options, placeholder }: {
  value: string; onChange: (v: string) => void; options: string[]; placeholder: string;
}) {
  const [showCustom, setShowCustom] = useState(false);
  const [customVal, setCustomVal] = useState("");
  const isCustomValue = value && !options.includes(value);

  return (
    <div>
      {isCustomValue && !showCustom && (
        <div className="flex items-center gap-2 mb-3 px-3 py-2 border border-primary/40 bg-primary/5">
          <span className="text-[12px] font-mono text-primary flex-1">{value}</span>
          <button onClick={() => { onChange(""); }} className="text-[8px] font-mono text-primary/40 hover:text-primary">Change</button>
        </div>
      )}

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

// ── Step definitions ────────────────────────────────────────────────────

interface Step {
  key: string;
  label: string;
  question: string;
  type: "text" | "textarea" | "dropdown" | "chips";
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

const DEFAULT_STEPS: Step[] = [
  { key: "brand_name", label: "Brand Name", type: "text", question: "What's your brand called?", placeholder: "e.g. Vepartment", required: true, minLength: 2, maxLength: 50, hint: "2-50 characters" },
  { key: "sector", label: "Sector", type: "dropdown", question: "What industry are you in?", placeholder: "Select or type your sector", options: SECTOR_OPTIONS, required: true, hint: "Pick one or type your own" },
  { key: "stage", label: "Stage", type: "dropdown", question: "Where are you in the journey?", placeholder: "Select your stage", options: STAGE_OPTIONS, required: true, hint: "Select your company stage" },
  { key: "description", label: "What You Do", type: "textarea", question: "Describe what you build in 1-3 sentences.", placeholder: "We build...", required: true, minLength: 20, maxLength: 500, hint: "20-500 characters" },
  { key: "target_audience", label: "Target Audience", type: "textarea", question: "Who are you building for?", placeholder: "Founders and operators at...", required: true, minLength: 10, maxLength: 400, hint: "10-400 characters — be specific" },
  { key: "audience_pain_points", label: "Pain Points", type: "textarea", question: "What problems do they face?", placeholder: "Managing disconnected tools, manual processes...", minLength: 10, maxLength: 400, hint: "10-400 characters" },
  { key: "differentiator", label: "Differentiator", type: "textarea", question: "What makes you different from everything else?", placeholder: "Only platform that...", required: true, minLength: 10, maxLength: 400, hint: "10-400 characters — the 'only we' statement" },
  { key: "values", label: "Core Values", type: "chips", question: "Pick 3-6 values that define your brand.", presets: VALUE_PRESETS, customLabel: "Add custom values", customPlaceholder: "e.g. Builder Mindset + Enter", required: true, hint: "Select at least 3" },
  { key: "tone_guidelines", label: "Brand Tone", type: "chips", question: "How should your brand sound?", presets: TONE_PRESETS, customLabel: "Add custom tones", customPlaceholder: "e.g. Nerdy but warm + Enter", required: true, hint: "Select at least 2" },
];

// ── Done screen — Boarding Pass ──────────────────────────────────────────

const SEGMENTS: ReadonlyArray<{ id: string; name: string; out: string; done?: boolean }> = [
  { id: "01", name: "Brand Foundation", out: "Voice · Persona · Purpose" },
  { id: "02", name: "Positioning & Messaging", out: "Strategy · Taglines · Storytelling" },
  { id: "03", name: "Audience Strategy", out: "Profiles · Insights · Jobs to Be Done" },
  { id: "04", name: "Visual Direction", out: "Colors · Typography · Photography" },
  { id: "05", name: "Content Framework", out: "Pillars · Formats · Editorial Standards" },
  { id: "06", name: "Brand Book", out: "Complete brand guidelines document", done: true },
];

const BARCODE_WIDTHS = [3,2,1,2,4,1,2,1,3,2,1,4,2,1,2,3,1,2,1,3,2,4,1,2,1,2,3,1,2,1,4,2,1,3,2,1,2,4,1,2];

const spectrumGradient = "linear-gradient(90deg,#00C8FF,#0284C7,#0D9488,#059669,#00E676,#B45309,#E11D48,#A21CAF)";

function Barcode() {
  return (
    <div className="flex items-stretch h-[38px] overflow-hidden opacity-85 mt-6">
      {BARCODE_WIDTHS.map((w, i) => (
        i % 2 === 0
          ? <b key={i} className="block h-full bg-foreground-muted" style={{ width: `${w}px` }} />
          : <span key={i} className="block h-full" style={{ width: `${w}px` }} />
      ))}
    </div>
  );
}

function BoardingPass({ brief, saving, onLaunch, onReview }: {
  brief: BriefForm; saving: boolean; onLaunch: () => void; onReview: () => void;
}) {
  const brandName = brief.brand_name || "Your Brand";
  const passId = `BP-0x${Math.random().toString(16).slice(2, 6).toUpperCase()}`;

  return (
    <div className="flex-1 flex py-12 px-8">
      <div className="m-auto w-full max-w-[860px]">
        {/* Eyebrow */}
        <motion.div
          className="flex items-center justify-center gap-3 mb-[18px]"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="w-[5px] h-[5px] rotate-45 bg-foreground-dim" />
          <span className="font-mono text-[10px] uppercase tracking-[0.34em] text-foreground-muted">
            Flight Plan
          </span>
          <div className="w-[5px] h-[5px] rotate-45 bg-foreground-dim" />
        </motion.div>

        {/* Pass card */}
        <motion.div
          className="flex border border-border bg-surface"
          initial={{ opacity: 0, y: 10, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* ── Main panel ──────────────────────────────────────────── */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Header bar */}
            <motion.div
              className="flex items-center gap-2.5 h-[44px] px-[22px] border-b border-border"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.15 }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/vepartment-white.png" alt="" className="w-4 h-4 opacity-90 dark:block hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/vepartment-black.png" alt="" className="w-4 h-4 opacity-90 dark:hidden block" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-muted">
                Brand OS
              </span>
              <span className="ml-auto text-[10px] font-mono tracking-[0.08em] text-foreground-dim whitespace-nowrap">
                BOARDING PASS · {passId}
              </span>
            </motion.div>

            {/* Body */}
            <div className="p-[26px] pb-6">
              {/* Route strip: Brief → Brand */}
              <div className="flex items-center gap-5">
                {/* FROM */}
                <motion.div
                  className="shrink-0 pb-2.5"
                  initial={{ opacity: 0, x: -18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-foreground-dim">From</div>
                  <div className="text-[30px] font-medium text-foreground tracking-tight mt-[7px]">Brief</div>
                  <div className="font-mono text-[10px] text-foreground-muted mt-[7px]">Discovery intake</div>
                </motion.div>

                {/* Path with plane */}
                <div className="flex-1 relative h-[52px]">
                  <motion.div
                    className="absolute left-0 right-0 top-1/2 border-t border-dashed border-border"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.7, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: "left center" }}
                  />
                  <motion.div
                    className="absolute left-[-1px] top-1/2 -mt-[2.5px] w-[5px] h-[5px] rotate-45 bg-foreground-dim"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.95 }}
                  />
                  <motion.div
                    className="absolute right-[-1px] top-1/2 -mt-[2.5px] w-[5px] h-[5px] rotate-45 bg-foreground-muted"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.95 }}
                  />
                  {/* Plane */}
                  <motion.div
                    className="absolute top-1/2 -mt-4 z-[2]"
                    initial={{ left: "2%", opacity: 0, scale: 0.45 }}
                    animate={{ left: "calc(100% - 36px)", opacity: 1, scale: 1 }}
                    transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <IconPlane size={32} className="text-foreground rotate-45" style={{ filter: "drop-shadow(0 5px 7px rgba(0,0,0,0.4))" }} />
                  </motion.div>
                </div>

                {/* TO */}
                <motion.div
                  className="shrink-0 pb-2.5 text-right"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-foreground-dim">To</div>
                  <div className="text-[30px] font-medium text-foreground tracking-tight mt-[7px]">Brand</div>
                  <div className="font-mono text-[10px] text-foreground-muted mt-[7px]">Identity system</div>
                </motion.div>
              </div>

              {/* Itinerary header */}
              <motion.div
                className="flex items-center gap-3 mt-7 mb-1"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.6 }}
              >
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-muted">Itinerary</span>
                <span className="flex-1 h-px bg-border-subtle" />
                <span className="font-mono text-[10px] text-foreground-dim whitespace-nowrap">06 segments</span>
              </motion.div>

              {/* Segments grid */}
              <div className="grid grid-cols-2 gap-x-9">
                {SEGMENTS.map((seg, i) => (
                  <motion.div
                    key={seg.id}
                    className="py-[13px] border-t border-border-subtle"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.7 + i * 0.07 }}
                  >
                    <div className="flex items-baseline gap-2.5">
                      {seg.done ? (
                        <span className="relative w-[14px] shrink-0">
                          <span
                            className="block w-[9px] h-[9px] rotate-45"
                            style={{ background: spectrumGradient }}
                          />
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] text-foreground-dim w-[14px] shrink-0">{seg.id}</span>
                      )}
                      <span className={cn("text-[13px] font-medium", seg.done ? "text-foreground" : "text-foreground-muted")}>
                        {seg.name}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-foreground-dim mt-[5px] pl-6">{seg.out}</div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Perforation divider ─────────────────────────────────── */}
          <div className="relative w-px shrink-0 self-stretch"
            style={{ background: "repeating-linear-gradient(to bottom, hsl(var(--border)) 0 5px, transparent 5px 10px)" }}
          >
            <div className="absolute left-[-7px] top-[-8px] w-[14px] h-[14px] rounded-full bg-background border border-border" />
            <div className="absolute left-[-7px] bottom-[-8px] w-[14px] h-[14px] rounded-full bg-background border border-border" />
          </div>

          {/* ── Stub (tear-off) ─────────────────────────────────────── */}
          <motion.div
            className="w-[224px] shrink-0 flex flex-col"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex-1 p-[22px] pb-0">
              <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-foreground-dim">Destination</div>
              <div className="text-[17px] font-medium text-foreground mt-[9px] tracking-tight">
                Complete Brand Identity
              </div>
              <motion.div
                className="h-[2px] mt-[14px] opacity-80"
                style={{ background: spectrumGradient }}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: 0.95, ease: [0.16, 1, 0.3, 1] }}
                layout
              />

              {/* Meta */}
              <div className="flex flex-col gap-[9px] mt-[22px]">
                <div className="flex justify-between items-baseline font-mono text-[10px] whitespace-nowrap">
                  <span className="text-foreground-dim tracking-[0.06em]">PASSENGER</span>
                  <span className="text-foreground-muted">{brandName}</span>
                </div>
                <div className="flex justify-between items-baseline font-mono text-[10px] whitespace-nowrap">
                  <span className="text-foreground-dim tracking-[0.06em]">STATUS</span>
                  <span className="text-foreground-muted">CLEARED</span>
                </div>
              </div>

              <Barcode />
              <div className="font-mono text-[9px] tracking-[0.3em] text-foreground-dim text-center mt-2">
                {passId.slice(3)} · BRAND
              </div>
            </div>

            {/* Stub footer */}
            <div className="p-[18px] px-[22px] pb-[22px] border-t border-dashed border-border">
              <button
                onClick={onLaunch}
                className="flex items-center justify-center gap-[9px] w-full h-[42px] bg-foreground text-background text-[13px] font-medium hover:opacity-90 transition-opacity"
              >
                {saving ? <IconLoader size={15} className="animate-spin" /> : null}
                Start Building
                <IconArrowRight size={15} />
              </button>
              <button
                onClick={onReview}
                className="block w-full mt-3 font-mono text-[11px] text-foreground-dim hover:text-foreground-muted transition-colors text-center bg-transparent border-none cursor-pointer"
              >
                Review brief
              </button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

// ── Step validation + navigation ────────────────────────────────────────

function validateStep(step: Step, value: string): string | null {
  const v = value.trim();
  const chipCount = v ? v.split(",").map(s => s.trim()).filter(Boolean).length : 0;

  if (step.required && !v) return `${step.label} is required`;
  if (!v) return null;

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
    <div className="space-y-3">
      <p className="text-[11px] text-foreground-muted leading-relaxed">
        Choose how much control AI has over your domain. Lower levels give you more control, higher levels let AI work more independently. You can change this anytime in Settings.
      </p>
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

  const showCounter = (current.type === "text" || current.type === "textarea") && v.length > 0;
  const nearMax = current.maxLength && v.length > current.maxLength * 0.85;

  return (
    <div>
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
