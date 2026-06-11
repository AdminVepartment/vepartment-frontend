"use client";

import { useState, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  IconSparkles, IconLoader, IconUpload, IconLink, IconInfo, IconX, IconCheck,
} from "@/components/icons";

// ── Styles (Vepartment OS) ──────────────────────────────────────────────────

const S = {
  label:    "text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em]",
  hint:     "text-[9px] font-mono text-foreground-dim/60",
  input:    "w-full bg-background border border-border px-3 py-2 text-[13px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors",
  textarea: "w-full bg-background border border-border px-3 py-2 text-[13px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors resize-none",
  chip:     "text-[10px] font-mono px-2.5 py-1 border transition-colors",
  toolBtn:  "flex items-center gap-1 px-2 py-0.5 border border-border text-[9px] font-mono text-foreground-dim hover:text-foreground-muted hover:border-foreground-dim transition-colors",
} as const;

// ── Help content per field type ─────────────────────────────────────────────

const FIELD_HELP: Record<string, { title: string; guide: string; example: string }> = {
  brand_name: {
    title: "Brand Name",
    guide: "Your official brand name as it appears publicly. This is used across all generated content.",
    example: "e.g. Vepartment, Stripe, Notion",
  },
  sector: {
    title: "Sector / Industry",
    guide: "The industry or market you operate in. Be specific rather than broad. This helps AI understand your competitive landscape and tailor language to your audience.",
    example: "e.g. 'Enterprise SaaS / AI Infrastructure' rather than just 'Technology'",
  },
  stage: {
    title: "Company Stage",
    guide: "Where you are in the business lifecycle. This affects tone, ambition level, and what kind of content makes sense.",
    example: "Pre-seed, Seed, Series A, Growth, Enterprise",
  },
  description: {
    title: "What You Do",
    guide: "A clear description of your product or service. Don't worry about polish — write what comes naturally and use the Improve button to refine it. Focus on: what you build, who it's for, and what problem it solves.",
    example: "e.g. 'We build an AI operating system that lets companies run entire departments — marketing, sales, branding — as modular AI-powered units.'",
  },
  target_audience: {
    title: "Target Audience",
    guide: "Who are you building for? Be specific about role, company size, and context. The more specific you are, the better AI can tailor messaging and content to resonate with them.",
    example: "e.g. 'Founders and ops leaders at startups (10-200 people) who need to run lean but want enterprise-grade operations.'",
  },
  audience_pain_points: {
    title: "Audience Pain Points",
    guide: "What problems does your audience face that you solve? List the frustrations, inefficiencies, or gaps they experience. This drives messaging and positioning.",
    example: "e.g. 'Managing 10+ disconnected SaaS tools, no unified view of operations, manual processes that should be automated.'",
  },
  differentiator: {
    title: "Key Differentiator",
    guide: "The one thing that makes you different from alternatives. This isn't a feature list — it's your unique angle. What can customers get from you that they can't get elsewhere?",
    example: "e.g. 'Only platform that treats entire departments as AI-native modules instead of adding AI to existing tools.'",
  },
  values: {
    title: "Core Values",
    guide: "3-6 principles that guide how your brand behaves. These show up in every piece of content AI generates — they shape the personality and decision-making of your brand.",
    example: "e.g. Precision, Transparency, Builder Mindset, Calm Authority",
  },
  tone_guidelines: {
    title: "Brand Tone",
    guide: "3-5 words describing how your brand sounds. This directly affects how AI writes content — the vocabulary, sentence structure, and energy level.",
    example: "e.g. Technical but human, Confident not arrogant, Direct and clear",
  },
  mission: {
    title: "Mission",
    guide: "Why does your company exist? What are you trying to change in the world? Keep it one sentence if possible.",
    example: "e.g. 'Make enterprise-grade operations accessible to every team, regardless of size.'",
  },
  vision: {
    title: "Vision",
    guide: "What does the world look like when you succeed? This is your long-term north star.",
    example: "e.g. 'Every company runs on intelligent, modular departments that learn and improve autonomously.'",
  },
};

// ── BriefField Component ────────────────────────────────────────────────────

export interface BriefFieldProps {
  /** Field key for help lookup and API calls */
  fieldKey: string;
  /** Display label */
  label: string;
  /** Short hint below label */
  hint: string;
  /** Placeholder text */
  placeholder: string;
  /** Current value */
  value: string;
  /** onChange callback */
  onChange: (value: string) => void;
  /** Number of textarea rows (default 2) */
  rows?: number;
  /** Domain slug for upload context */
  domainSlug?: string;
  /** Show upload button */
  allowUpload?: boolean;
  /** Show URL input */
  allowUrl?: boolean;
}

export function BriefField({
  fieldKey,
  label,
  hint,
  placeholder,
  value,
  onChange,
  rows = 2,
  domainSlug,
  allowUpload = true,
  allowUrl = true,
}: BriefFieldProps) {
  const [improving, setImproving] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [urlLoading, setUrlLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const help = FIELD_HELP[fieldKey];

  // ── Improve ───────────────────────────────────────────────────────
  const handleImprove = useCallback(async () => {
    if (!value.trim() || value.length < 10 || improving) return;
    setImproving(true);
    try {
      const r = await fetch("/api/studio/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: value,
          field: label,
        }),
      });
      if (r.ok) {
        const d = await r.json();
        if (d.improved) onChange(d.improved);
      }
    } catch { /* silent */ } finally {
      setImproving(false);
    }
  }, [value, label, improving, onChange]);

  // ── Extract field-specific info from raw text via LLM ──────────────
  const extractFieldFromText = useCallback(async (rawText: string): Promise<string | null> => {
    try {
      const r = await fetch("/api/studio/improve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: `From this document content, extract ONLY the information relevant to "${label}" (${help?.guide || hint}).

Document:
${rawText.slice(0, 4000)}

Rules:
- Return ONLY the extracted info for "${label}", nothing else
- If the document contains visual descriptions (colors, mood, typography), translate them into relevant text for this field
- 2-4 concise sentences max
- If nothing relevant is found, return "NOT_FOUND"`,
          field: label,
        }),
      });
      if (r.ok) {
        const d = await r.json();
        if (d.improved && !d.improved.includes("NOT_FOUND")) return d.improved;
      }
    } catch { /* silent */ }
    return null;
  }, [label, hint, help]);

  // ── Upload doc ────────────────────────────────────────────────────
  const handleUpload = useCallback(async (file: File) => {
    setUploadLoading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      if (domainSlug) formData.append("domain_slug", domainSlug);

      const r = await fetch("/api/studio/upload", {
        method: "POST",
        body: formData,
      });

      if (!r.ok) {
        const err = await r.json().catch(() => ({ error: "Upload failed" }));
        setUploadError(err.error || `Upload failed (${r.status})`);
        return;
      }

      const d = await r.json();
      if (!d.text) {
        setUploadError(d.message || "Could not extract text from file.");
        return;
      }

      // Extract field-specific info from the raw text
      const extracted = await extractFieldFromText(d.text);
      if (extracted) {
        onChange(extracted);
      } else {
        setUploadError("No relevant content found for this field.");
      }
    } catch {
      setUploadError("Upload failed. Check your connection.");
    } finally {
      setUploadLoading(false);
    }
  }, [domainSlug, onChange, extractFieldFromText]);

  // ── URL fetch ─────────────────────────────────────────────────────
  const handleUrlFetch = useCallback(async () => {
    if (!urlValue.trim() || urlLoading) return;
    setUrlLoading(true);
    try {
      // Use extract-url to fetch the page and get structured brief
      const r = await fetch("/api/studio/extract-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlValue.trim() }),
      });
      if (r.ok) {
        const d = await r.json();
        // The API returns the same keys as our brief fields
        const extracted = d.extracted?.[fieldKey];
        if (extracted) {
          onChange(extracted);
          setShowUrl(false);
          setUrlValue("");
        }
      }
    } catch { /* silent */ } finally {
      setUrlLoading(false);
    }
  }, [urlValue, urlLoading, fieldKey, onChange]);

  return (
    <div className="space-y-1.5">
      {/* Header row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <p className={S.label}>{label}</p>
          <p className={S.hint}>{hint}</p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Help button */}
          {help && (
            <button
              onClick={() => setShowHelp(!showHelp)}
              className={cn(S.toolBtn, showHelp && "border-primary/40 text-primary")}
            >
              {showHelp ? <IconX size={8} /> : <IconInfo size={8} />}
              {showHelp ? "Close" : "Help"}
            </button>
          )}

          {/* Upload button */}
          {allowUpload && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) handleUpload(f);
                  e.target.value = "";
                }}
              />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={uploadLoading}
                className={S.toolBtn}
              >
                {uploadLoading ? <IconLoader size={8} className="animate-spin" /> : <IconUpload size={8} />}
                {uploadLoading ? "..." : "Upload"}
              </button>
            </>
          )}

          {/* URL button */}
          {allowUrl && (
            <button
              onClick={() => setShowUrl(!showUrl)}
              className={cn(S.toolBtn, showUrl && "border-primary/40 text-primary")}
            >
              {showUrl ? <IconX size={8} /> : <IconLink size={8} />}
              {showUrl ? "Close" : "URL"}
            </button>
          )}

          {/* Improve button */}
          {value.trim().length > 10 && (
            <button
              onClick={handleImprove}
              disabled={improving}
              className={cn(
                S.toolBtn,
                improving
                  ? "border-border text-foreground-dim"
                  : "border-primary/30 text-primary hover:bg-primary/5",
              )}
            >
              {improving ? <IconLoader size={8} className="animate-spin" /> : <IconSparkles size={8} />}
              {improving ? "..." : "Improve"}
            </button>
          )}
        </div>
      </div>

      {/* Upload error */}
      {uploadError && (
        <div className="flex items-center gap-1.5 border border-error/30 bg-error/5 px-3 py-1.5">
          <span className="text-[11px] text-error">{uploadError}</span>
          <button onClick={() => setUploadError(null)} className="ml-auto text-error/60 hover:text-error">
            <IconX size={10} />
          </button>
        </div>
      )}

      {/* Help panel */}
      {showHelp && help && (
        <div className="border border-border bg-surface px-3 py-2.5 space-y-1.5">
          <p className="text-[10px] font-mono text-primary uppercase tracking-[0.08em]">{help.title}</p>
          <p className="text-[12px] text-foreground-muted leading-relaxed">{help.guide}</p>
          <p className="text-[11px] text-foreground-dim font-mono">{help.example}</p>
        </div>
      )}

      {/* URL input panel */}
      {showUrl && (() => {
        const urlValid = /^https?:\/\/.+\..+/.test(urlValue.trim());
        const urlInvalid = urlValue.trim().length > 0 && !urlValid;
        return (
        <div className="space-y-1">
          <div className="flex gap-1.5">
            <input
              type="url"
              value={urlValue}
              onChange={e => setUrlValue(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && urlValid) handleUrlFetch(); }}
              placeholder="https://yoursite.com/about"
              className={cn(S.input, "flex-1", urlInvalid && "border-error focus:border-error")}
            />
            <button
              onClick={handleUrlFetch}
              disabled={urlLoading || !urlValid}
              className={cn(
                "px-3 py-2 border text-[11px] font-mono transition-colors shrink-0",
                urlLoading || !urlValid
                  ? "border-border text-foreground-dim"
                  : "border-primary text-primary hover:bg-primary/5",
              )}
            >
              {urlLoading ? <IconLoader size={10} className="animate-spin" /> : <IconCheck size={10} />}
            </button>
          </div>
          {urlInvalid && (
            <p className="text-[9px] text-error font-mono">Enter a valid URL starting with https:// or http://</p>
          )}
        </div>
        );
      })()}

      {/* Textarea */}
      <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className={S.textarea}
      />
    </div>
  );
}
