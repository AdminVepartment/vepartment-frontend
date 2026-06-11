"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { IconSend, IconLoader, IconX, IconCheck } from "@/components/icons";
import { IconOriConfident, IconOriCurious, IconOriThinking } from "@/components/icons/vepartment";
import { OriMascot } from "@/components/voa/OriMascot";
import { OriMessageRenderer } from "@/components/ori/OriMessageRenderer";

// ── Types ───────────────────────────────────────────────────────────────

interface BriefData {
  brand_name: string;
  sector: string;
  stage: string;
  description: string;
  target_audience: string;
  audience_pain_points: string;
  differentiator: string;
  values: string;
  tone_guidelines: string;
}

interface Message {
  role: "ori" | "user";
  content: string;
  suggestions?: { field: keyof BriefData; label: string; value: string }[];
}

interface OriBriefConsultantProps {
  brief: BriefData;
  onApply: (field: keyof BriefData, value: string) => void;
  open: boolean;
  onClose: () => void;
  apiEndpoint?: string;
  /** Current step field key — Ori focuses on this field first */
  currentField?: string;
  /** Called when Ori fills a field — parent can advance step */
  onFieldFilled?: (field: keyof BriefData) => void;
}

// ── Field metadata ──────────────────────────────────────────────────────

const FIELDS: { key: keyof BriefData; label: string; question: string }[] = [
  { key: "brand_name", label: "Brand Name", question: "What's your brand called?" },
  { key: "sector", label: "Sector", question: "What industry are you in?" },
  { key: "stage", label: "Stage", question: "What stage is your company at?" },
  { key: "description", label: "What You Do", question: "What does your company do? Describe your product in plain language." },
  { key: "target_audience", label: "Target Audience", question: "Who are you building for? Be specific — role, company size, context." },
  { key: "audience_pain_points", label: "Pain Points", question: "What's the biggest frustration your customers deal with?" },
  { key: "differentiator", label: "Differentiator", question: "What can people get from you that they can't get anywhere else?" },
  { key: "values", label: "Core Values", question: "What 3-5 principles guide how your brand behaves?" },
  { key: "tone_guidelines", label: "Brand Tone", question: "If your brand were a person, how would they talk?" },
];

const FIELD_LABELS: Record<string, string> = Object.fromEntries(FIELDS.map(f => [f.key, f.label]));

// ── Suggestion card with approve/dismiss ────────────────────────────────
function SuggestionCard({ suggestion, onApply, onFieldFilled }: {
  suggestion: { field: keyof BriefData; label: string; value: string };
  onApply: (field: keyof BriefData, value: string) => void;
  onFieldFilled?: (field: keyof BriefData) => void;
}) {
  const [applied, setApplied] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className={cn(
      "border p-3 transition-all",
      applied
        ? "border-success/40 bg-success/5"
        : "border-primary/30 bg-surface hover:border-primary/50"
    )}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">{suggestion.label}</span>
        {applied && <span className="text-[9px] font-mono text-success">Applied</span>}
      </div>
      <p className="text-[12px] text-foreground leading-relaxed mb-3">{suggestion.value}</p>
      {!applied && (
        <div className="flex items-center gap-2">
          <button
            onClick={() => { onApply(suggestion.field, suggestion.value); setApplied(true); onFieldFilled?.(suggestion.field); }}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-[10px] font-mono hover:opacity-90 transition-opacity"
          >
            <IconCheck size={10} />
            Use this
          </button>
          <button
            onClick={() => setDismissed(true)}
            className="flex items-center gap-1 px-3 py-1.5 border border-border text-[10px] font-mono text-foreground-dim hover:text-foreground-muted transition-colors"
          >
            <IconX size={9} />
            Skip
          </button>
        </div>
      )}
    </div>
  );
}

const MAX_MESSAGES = 50;

export function OriBriefConsultant({ brief, onApply, open, onClose, apiEndpoint = "/api/ori/consult", currentField, onFieldFilled }: OriBriefConsultantProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const userMsgCount = messages.filter(m => m.role === "user").length;
  const limitReached = userMsgCount >= MAX_MESSAGES;

  // Build greeting based on current step
  useEffect(() => {
    if (open && messages.length === 0) {
      const currentFieldMeta = FIELDS.find(f => f.key === currentField);
      const empty = FIELDS.filter(f => !brief[f.key].trim());

      let greeting: string;
      if (empty.length === 0) {
        greeting = "Your brief is complete. Want me to review any field? I can push you on your differentiator, sharpen your tone, or challenge your audience definition.";
      } else if (currentFieldMeta && !brief[currentFieldMeta.key].trim()) {
        greeting = `Let's work on **${currentFieldMeta.label}**. ${currentFieldMeta.question}\n\nJust tell me about your company in your own words — I'll shape it into the right format.`;
      } else if (currentFieldMeta) {
        const nextEmpty = FIELDS.find(f => !brief[f.key].trim());
        greeting = `**${currentFieldMeta.label}** looks good. ${nextEmpty ? `Let's work on **${nextEmpty.label}** next — ${nextEmpty.question}` : "Your brief is looking complete!"}`;
      } else {
        greeting = "Tell me about your company — **what are you building, and who is it for?** I'll fill in your brief step by step.";
      }

      setMessages([{ role: "ori", content: greeting }]);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  const send = useCallback(async (text: string) => {
    if (!text.trim() || streaming || limitReached) return;
    setMessages(prev => [...prev, { role: "user", content: text.trim() }]);
    setInput("");
    setStreaming(true);

    const emptyFields = FIELDS
      .filter(f => !brief[f.key].trim())
      .map(f => f.label)
      .join(", ");

    try {
      const res = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text.trim(), brief, emptyFields, currentField }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Connection failed" }));
        setMessages(prev => [...prev, {
          role: "ori",
          content: err.error === "No ANTHROPIC_API_KEY"
            ? "I need an Anthropic API key to help. Add `ANTHROPIC_API_KEY` to your `.env.local`."
            : "Having trouble connecting. Try again in a moment.",
        }]);
        setStreaming(false);
        return;
      }

      const data = await res.json();
      const suggestions = (data.suggestions ?? [])
        .filter((s: { field: string; value: string }) => s.field && s.value && FIELD_LABELS[s.field])
        .map((s: { field: string; value: string }) => ({
          field: s.field as keyof BriefData,
          label: FIELD_LABELS[s.field],
          value: s.value,
        }));

      setMessages(prev => [...prev, {
        role: "ori",
        content: data.message ?? "Here are some suggestions.",
        suggestions: suggestions.length > 0 ? suggestions : undefined,
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: "ori",
        content: "Connection issue. Check your network and try again.",
      }]);
    } finally {
      setStreaming(false);
    }
  }, [streaming, brief]);

  if (!open) return null;

  return (
    <div className="fixed right-0 top-0 bottom-0 w-[380px] z-30 border-l border-border bg-background flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-subtle">
        <div className="flex items-center gap-2">
          <OriMascot size={24} expression="curious" listening className="text-primary" />
          <div>
            <p className="text-[11px] font-medium text-foreground">Ori — Brief Consultant</p>
            <p className="text-[9px] font-mono text-foreground-dim">Tell me about your company</p>
          </div>
        </div>
        <button onClick={onClose} className="text-foreground-dim hover:text-foreground transition-colors p-1">
          <IconX size={14} />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start")}>
            {m.role === "ori" && (
              <div className="shrink-0 mt-0.5">
                <OriMascot size={20} expression="confident" className="text-foreground-dim" />
              </div>
            )}
            <div className={cn(
              "max-w-[85%]",
              m.role === "user"
                ? "bg-surface-raised border border-border px-3 py-2"
                : "bg-transparent"
            )}>
              <div className="text-[12px] text-foreground-muted leading-relaxed">
                <OriMessageRenderer content={m.content} />
              </div>

              {/* Suggestion cards */}
              {m.suggestions && m.suggestions.length > 0 && (
                <div className="mt-3 space-y-2">
                  {m.suggestions.map((s, j) => (
                    <SuggestionCard key={j} suggestion={s} onApply={onApply} onFieldFilled={onFieldFilled} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {streaming && (
          <div className="flex items-center gap-2 text-foreground-dim">
            <OriMascot size={20} expression="thinking" thinking />
            <span className="text-[10px] font-mono animate-pulse">Thinking...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="border-t border-border-subtle px-4 py-3">
        {limitReached ? (
          <div className="text-center py-2">
            <span className="text-[10px] font-mono text-foreground-dim">Message limit reached ({MAX_MESSAGES}/{MAX_MESSAGES}). Review your brief above.</span>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
                placeholder="Tell Ori about your company..."
                disabled={streaming}
                className="flex-1 bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim/40 focus:outline-none focus:border-primary/50 transition-colors disabled:opacity-50"
              />
              <button
                onClick={() => send(input)}
                disabled={streaming || !input.trim()}
                className="p-2 border border-border text-foreground-dim hover:text-primary hover:border-primary/50 transition-colors disabled:opacity-30"
              >
                {streaming ? <IconLoader size={14} className="animate-spin" /> : <IconSend size={14} />}
              </button>
            </div>
            <div className="mt-1.5 text-right">
              <span className="text-[9px] font-mono text-foreground-dim">{userMsgCount}/{MAX_MESSAGES}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

