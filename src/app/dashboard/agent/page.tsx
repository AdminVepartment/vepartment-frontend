"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  IconPlus, IconSend, IconX,
  IconLoader, IconHistory, IconTrash, IconEdit,
} from "@/components/icons";
import { OriMascot } from "@/components/voa/OriMascot";
import { OriMessageRenderer } from "@/components/ori/OriMessageRenderer";
import { OriCharacterSetup } from "@/components/ori/OriCharacterSetup";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useDashboard } from "../dashboard-context";
import { useOri } from "@/lib/ori-store";
import type { OriActivity, OriChatMessage } from "@/lib/ori-store";
import { ORI_CHARACTERS } from "@/lib/ori/characters";

// ── Activity shape SVGs ─────────────────────────────────────────────────────

const ACTIVITY_VISUALS: Record<string, { color: string; font: string }> = {
  gate:     { color: "text-[#8C90A0]", font: "font-mono text-[10px] uppercase tracking-[0.12em] font-semibold" },
  context:  { color: "text-[#7B9EB8]", font: "font-sans text-[12px] italic" },
  think:    { color: "text-primary",   font: "font-sans text-[13px] font-semibold" },
  execute:  { color: "text-[#B89560]", font: "font-mono text-[11px]" },
  validate: { color: "text-[#5FA89A]", font: "font-mono text-[10px] uppercase tracking-[0.1em]" },
  error:    { color: "text-error",     font: "font-sans text-[12px] font-semibold" },
  done:     { color: "text-success",   font: "font-mono text-[10px] tracking-[0.08em]" },
};

function ActivityShapeSvg({ type, running }: { type: string; running?: boolean }) {
  const s = 10;
  switch (type) {
    case "gate":
    case "validate":
      return (
        <svg width={s} height={s} viewBox="0 0 10 10" className={cn(ACTIVITY_VISUALS[type]?.color, running ? "animate-bounce" : "")} style={running ? { animationDuration: "2s" } : undefined}>
          <polygon points="5,1 9,9 1,9" fill="currentColor" />
        </svg>
      );
    case "context":
      return (
        <svg width={s} height={s} viewBox="0 0 10 10" className={cn(ACTIVITY_VISUALS[type]?.color, running ? "animate-dot-pulse" : "")}>
          <circle cx="5" cy="5" r="4" fill="currentColor" />
        </svg>
      );
    case "think":
      return (
        <svg width={s} height={s} viewBox="0 0 10 10" className={cn(ACTIVITY_VISUALS[type]?.color, running ? "animate-spin" : "")} style={running ? { animationDuration: "4s" } : undefined}>
          <rect x="1" y="1" width="8" height="8" fill="currentColor" />
        </svg>
      );
    case "execute":
      return (
        <svg width={s} height={s} viewBox="0 0 10 10" className={cn(ACTIVITY_VISUALS[type]?.color, running ? "animate-dot-pulse" : "")}>
          <polygon points="5,0 10,5 5,10 0,5" fill="currentColor" />
        </svg>
      );
    default:
      return <div className={cn("w-2 h-2 rounded-full bg-current", ACTIVITY_VISUALS[type]?.color)} />;
  }
}

// ── Activity strip — shows completed + running activities ───────────────────

function ActivityStrip({ activities, streaming }: { activities: OriActivity[]; streaming?: boolean }) {
  if (!activities.length && !streaming) return null;

  const completed = activities.filter((a) => a.status === "done");
  const withResults = activities.filter((a) => a.resultSummary);

  // Communication tools — show as internal dialogue
  const COMM_TOOLS = new Set(["query_supervisor", "relay_instruction", "get_supervisor_reports", "escalation_queue"]);

  return (
    <div className="px-4 pt-3 pb-1">
      {/* Pipeline header during streaming */}
      {streaming && activities.some((a) => a.status === "running") && (
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-1.5 h-1.5 bg-primary animate-dot-pulse" />
          <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-[0.1em]">Ori Pipeline</span>
        </div>
      )}

      {/* Live steps during streaming */}
      {streaming && activities.filter((a) => a.status === "running" || a.ts > Date.now() - 10000).slice(-4).map((act, i) => {
        const vis = ACTIVITY_VISUALS[act.type] ?? ACTIVITY_VISUALS.done;
        const isRunning = act.status === "running";
        return (
          <div key={`${act.ts}-${i}`} className="animate-activity-in mb-1" style={{ animationDelay: `${i * 0.15}s` }}>
            <div className="flex items-center gap-2.5">
              <ActivityShapeSvg type={act.type} running={isRunning} />
              <span className={cn(vis.font, vis.color)}>{act.label}</span>
            </div>
            {/* Show result summary inline as it arrives */}
            {act.resultSummary && (
              <div className="ml-[22px] mt-0.5 mb-1">
                <p className={cn(
                  "text-[10px] leading-relaxed",
                  act.toolName && COMM_TOOLS.has(act.toolName)
                    ? "text-primary/70 font-mono" // internal comms get accent color
                    : "text-foreground-dim/60",
                )}>
                  {act.toolName && COMM_TOOLS.has(act.toolName) ? "↳ " : "→ "}
                  {act.resultSummary}
                </p>
              </div>
            )}
          </div>
        );
      })}

      {/* Completed — show tool results as internal dialogue */}
      {!streaming && activities.length > 0 && (
        <div className="space-y-0">
          {/* Compact shapes + ops count header */}
          <div className="flex items-center gap-2 mb-1">
            <div className="flex gap-[4px]">
              {completed.slice(0, 8).map((act, i) => (
                <ActivityShapeSvg key={i} type={act.type} />
              ))}
            </div>
            <span className="text-[7px] font-mono text-foreground-dim/25">
              {completed.length} op{completed.length !== 1 ? "s" : ""}
              {completed.filter((a) => a.toolName).length > 0 &&
                ` · ${[...new Set(completed.filter((a) => a.toolName).map((a) => a.toolName!.replace(/_/g, " ")))].join(", ")}`
              }
            </span>
          </div>

          {/* Internal dialogue — tool results with summaries */}
          {withResults.length > 0 && (
            <div className="border-l border-border-subtle/50 ml-1 pl-2.5 space-y-0.5 pb-1">
              {withResults.slice(0, 6).map((act, i) => {
                const isComm = act.toolName && COMM_TOOLS.has(act.toolName);
                return (
                  <div key={`r-${act.ts}-${i}`} className="flex items-start gap-1.5">
                    <span className={cn(
                      "text-[8px] font-mono shrink-0 mt-[1px]",
                      isComm ? "text-primary/50" : "text-foreground-dim/30",
                    )}>
                      {isComm ? "◆" : "›"}
                    </span>
                    <p className={cn(
                      "text-[9px] leading-relaxed",
                      isComm ? "text-primary/60 font-mono" : "text-foreground-dim/40",
                    )}>
                      {act.resultSummary}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function formatTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const SUGGESTIONS = [
  { label: "How are you doing?", desc: "Brace yourself" },
  { label: "What's the workspace status?", desc: "Ori's honest opinion" },
  { label: "Analyze my brand strategy", desc: "Prepare for feedback" },
  { label: "What should I do next?", desc: "Unsolicited advice" },
  { label: "Tell me about HAS² framework", desc: "Ori's favorite topic" },
  { label: "What's wrong with my setup?", desc: "Ori lives for this" },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

// ── Expression mapping — Ori's stubborn reactions ───────────────────────────

function getOriExpression(content: string): "default" | "confident" | "focused" | "calm" | "thinking" | "determined" | "watching" | "excited" | "curious" | "kiss" | "wink" | "laugh" | "love" | "sleepy" {
  const lc = content.toLowerCase();
  if (lc.includes("fine") || lc.includes("again") || lc.includes("overworked") || lc.includes("patience")) return "kiss";
  if (lc.includes("error") || lc.includes("issue") || lc.includes("failed") || lc.includes("problem")) return "sleepy";
  if (lc.includes("done") || lc.includes("success") || lc.includes("complete") || lc.includes("✅")) return "determined";
  if (lc.includes("great") || lc.includes("perfect") || lc.includes("excellent") || lc.includes("amazing")) return "curious";
  if (lc.includes("deploy") || lc.includes("analyze") || lc.includes("audit") || lc.includes("complex")) return "wink";
  if (lc.includes("status") || lc.includes("check") || lc.includes("how") || lc.includes("show")) return "watching";
  if (lc.includes("🙄") || lc.includes("😤") || lc.includes("shocked") || lc.includes("somehow")) return "laugh";
  if (lc.includes("recommend") || lc.includes("here's what") || lc.includes("suggestion") || lc.includes("should")) return "love";
  if (lc.includes("duct tape") || lc.includes("underappreciated") || lc.includes("💅") || lc.includes("🫠")) return "excited";
  return "confident";
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function OriPage() {
  const dashData = useDashboard();
  const {
    expression,
    isProcessing,
    messages,
    sendMessage,
    sessions,
    loadingSessions,
    loadHistory,
    loadSession,
    startNewSession,
    sessionId,
    character,
    characterLoaded,
    saveCharacter,
  } = useOri();

  const charDef = ORI_CHARACTERS[character];
  const [setupSaving, setSetupSaving] = useState(false);

  const [showMobileHistory, setShowMobileHistory] = useState(false);

  // Real metrics from dashboard context
  const deptCount = dashData.departments.length;
  const agentCount = dashData.agents.length;
  const activeAgents = dashData.agents.filter(a => a.status === "active").length;

  // User initials
  const userInitials = dashData.user.fullName
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  const [input, setInput] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scroll = useCallback(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), []);
  useEffect(() => { scroll(); }, [messages, scroll]);
  useEffect(() => { inputRef.current?.focus(); }, []);

  async function send(text?: string) {
    const trimmed = (text ?? input).trim();
    if (!trimmed || isProcessing) return;
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "44px";
    await sendMessage(trimmed);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  function handleTextareaInput(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = "44px";
    el.style.height = Math.min(el.scrollHeight, 160) + "px";
  }

  useEffect(() => { loadHistory(); }, [loadHistory]);

  function handleLoadSession(sid: string) { loadSession(sid); }
  function handleNewSession() { startNewSession(); }

  async function handleDeleteSession(sid: string) {
    try {
      await fetch(`/api/ori/conversations/${sid}`, { method: "DELETE" });
      loadHistory();
    } catch { /* silent */ }
  }

  async function handleRenameSession(sid: string, newTitle: string) {
    if (!newTitle.trim()) { setRenamingId(null); return; }
    try {
      await fetch(`/api/ori/conversations/${sid}/rename`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      loadHistory();
    } catch { /* silent */ }
    setRenamingId(null);
  }

  function formatSessionDate(dateStr: string) {
    const d = new Date(dateStr);
    const mins = Math.floor((Date.now() - d.getTime()) / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  }

  const hasMessages = messages.length > 0;

  // ── Character setup screen (first time) ───────────────────────────
  if (characterLoaded === false) {
    return (
      <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Ori Agent" }]} />
          <div className="flex-1 overflow-y-auto">
            <OriCharacterSetup
              saving={setupSaving}
              onSelect={async (c) => {
                setSetupSaving(true);
                await saveCharacter(c);
                setSetupSaving(false);
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Loading character preference ──────────────────────────────────
  if (characterLoaded === null) {
    return (
      <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Ori Agent" }]} />
          <div className="flex-1 flex items-center justify-center">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-primary animate-dot-pulse" />
              <span className="text-[10px] font-mono text-foreground-dim">Loading Ori...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">

      {/* ── Left sidebar ───────────────────────────────────────────────── */}
      <DashboardSidebar />

      {/* ── Main chat area ─────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Ori Agent" }]} />

        <div className="flex-1 flex overflow-hidden">
          {/* ── Chat column ─────────────────────────────────────────── */}
          <div className="flex-1 flex flex-col overflow-hidden bg-background">

            {/* Context bar */}
            <div className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-border bg-surface flex items-center gap-3">
              <button onClick={() => setShowMobileHistory(true)} className="lg:hidden w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-all shrink-0">
                <IconHistory size={12} />
              </button>
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className={cn("w-1.5 h-1.5 shrink-0", charDef.dotColor)} />
                <p className="text-[11px] font-mono text-foreground-muted truncate">
                  {charDef.name} {sessionId ? `· ${sessions.find(s => s.id === sessionId)?.title?.slice(0, 30) || sessionId.slice(-6)}` : "· New conversation"}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[8px] font-mono text-foreground-dim/30 hidden sm:inline">{sessions.length} sessions</span>
                <button onClick={startNewSession} className="text-[8px] font-mono text-foreground-dim hover:text-primary border border-border px-2.5 py-1 hover:border-primary/30 transition-all">NEW</button>
              </div>
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto scroll-smooth">
              <div className="max-w-[720px] mx-auto px-3 sm:px-5 py-4">

                {/* ── Empty state ──────────────────────────────────── */}
                {!hasMessages && (
                  <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5">
                    <OriMascot
                      size={80}
                      expression={expression as "default" | "confident" | "focused" | "calm" | "thinking" | "determined" | "watching" | "excited" | "curious" | "kiss" | "wink" | "laugh" | "love" | "sleepy"}
                      thinking={isProcessing}
                    />
                    <div className="text-center max-w-md">
                      <p className="text-os-title-sm text-foreground-dim mb-2">OPERATIONS AGENT</p>
                      <h1 className="text-module-md font-medium text-foreground mb-1.5">
                        {getGreeting()}
                      </h1>
                      <p className="text-body-sm text-foreground-muted leading-relaxed">
                        I&apos;m Ori. Your COO. Yes, I run this place. No, I don&apos;t get enough credit. Ask me anything — I&apos;ll complain about it and then do it perfectly.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 px-4 py-2 border border-border bg-surface">
                      <div className="flex items-center gap-1.5">
                        <div className="w-1.5 h-1.5 bg-success" />
                        <span className="text-[9px] font-mono text-foreground-dim">{deptCount} DEPT{deptCount !== 1 ? "S" : ""}</span>
                      </div>
                      <div className="w-px h-3 bg-border" />
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-mono text-foreground-dim">{activeAgents}/{agentCount} AGENTS</span>
                      </div>
                      <div className="w-px h-3 bg-border" />
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-mono text-foreground-dim">{sessions.length} CONV</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 w-full max-w-lg">
                      {SUGGESTIONS.map((s) => (
                        <button
                          key={s.label}
                          onClick={() => send(s.label)}
                          className="px-3 py-3 bg-surface border border-border hover:border-primary/30 hover:bg-primary/[0.02] transition-all duration-200 text-left group"
                        >
                          <span className="text-[11px] text-foreground-muted group-hover:text-foreground transition-colors">{s.label}</span>
                          <p className="text-[8px] font-mono text-foreground-dim/40 mt-1">{s.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Conversation ────────────────────────────────────── */}
                {hasMessages && (
                  <div className="space-y-6">
                    {(messages as OriChatMessage[]).map((msg) => {
                      const oriExpression = msg.role === "assistant" ? getOriExpression(msg.content) : "confident";

                      return (
                        <div key={msg.id} className={cn(
                          "flex gap-4",
                          msg.role === "user" ? "flex-row-reverse animate-msg-in-right" : "animate-msg-in",
                        )}>
                          {/* Avatar */}
                          {msg.role === "assistant" ? (
                            <div className="shrink-0 mt-1">
                              <OriMascot size={36} expression={msg.streaming ? (expression as "default" | "confident" | "focused" | "calm" | "thinking" | "determined" | "watching" | "excited" | "curious" | "kiss" | "wink" | "laugh" | "love" | "sleepy") : oriExpression} thinking={msg.streaming} />
                            </div>
                          ) : (
                            <div className="w-8 h-8 flex items-center justify-center border border-primary/20 shrink-0 mt-1">
                              <span className="text-[7px] font-mono text-primary font-bold">{userInitials}</span>
                            </div>
                          )}

                          {/* Bubble */}
                          <div className={cn(
                            "max-w-[88%] sm:max-w-[82%] text-body-sm leading-relaxed transition-all duration-200",
                            msg.role === "assistant"
                              ? "border border-border bg-surface text-foreground"
                              : "border border-primary/15 bg-primary/[0.03] text-foreground",
                          )}>
                            {/* Activity strip — real tool activities from stream */}
                            {msg.role === "assistant" && (
                              <ActivityStrip activities={msg.activities ?? []} streaming={msg.streaming} />
                            )}

                            {/* Content */}
                            {(!msg.streaming || msg.content) && (
                              <div className="px-4 py-3">
                                {msg.role === "assistant" ? (
                                  <OriMessageRenderer content={msg.content} />
                                ) : (
                                  <p className="text-[13px] leading-relaxed">{msg.content}</p>
                                )}
                              </div>
                            )}

                            {/* Footer */}
                            {(!msg.streaming || msg.content) && (
                              <div className="px-4 py-1.5 border-t border-border-subtle/50">
                                <div className="flex items-center gap-2">
                                  <p className="text-[7px] font-mono text-foreground-dim/30 tabular-nums">
                                    {formatTime(msg.timestamp)}
                                  </p>
                                  {msg.processingMs && (
                                    <p className="text-[7px] font-mono text-foreground-dim/20 tabular-nums">
                                      {(msg.processingMs / 1000).toFixed(1)}s
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    <div ref={endRef} />
                  </div>
                )}
              </div>
            </div>

            {/* ── Input area ─────────────────────────────────────────── */}
            <div className="shrink-0 border-t border-border bg-surface px-4 sm:px-5 py-3">
              <div className="max-w-[720px] mx-auto">
                <div className="flex items-end gap-2">
                  <textarea
                    ref={inputRef}
                    value={input}
                    onChange={handleTextareaInput}
                    onKeyDown={handleKeyDown}
                    disabled={isProcessing}
                    rows={1}
                    className="flex-1 bg-transparent border border-border focus:border-primary/30 px-3 py-2 text-body-sm text-foreground placeholder:text-foreground-dim/40 focus:outline-none disabled:opacity-50 resize-none min-w-0 transition-all"
                    style={{ height: 36, maxHeight: 120 }}
                    placeholder="Message Ori..."
                  />
                  <button
                    onClick={() => send()}
                    disabled={isProcessing || !input.trim()}
                    className={cn(
                      "w-8 h-9 flex items-center justify-center shrink-0 border transition-all",
                      input.trim() && !isProcessing
                        ? "text-primary border-primary/30 hover:bg-primary/5"
                        : "text-foreground-dim/30 border-border"
                    )}
                  >
                    <IconSend size={13} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── Mobile history slide-over ───────────────────────── */}
          {showMobileHistory && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div className="absolute inset-0 bg-background/90" onClick={() => setShowMobileHistory(false)} />
              <aside className="absolute left-0 top-0 bottom-0 w-[260px] flex flex-col bg-surface border-r border-border">
                <div className="px-4 py-3 border-b border-border shrink-0 flex items-center justify-between">
                  <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-[0.12em]">Ori Sessions</p>
                  <div className="flex items-center gap-1">
                    <button onClick={() => { startNewSession(); setShowMobileHistory(false); }} className="w-6 h-6 flex items-center justify-center text-foreground-dim hover:text-primary transition-colors">
                      <IconPlus size={11} />
                    </button>
                    <button onClick={() => setShowMobileHistory(false)} className="w-6 h-6 flex items-center justify-center text-foreground-dim hover:text-foreground transition-colors">
                      <IconX size={12} />
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                  {sessions.length === 0 ? (
                    <div className="px-4 py-8 text-center">
                      <p className="text-[10px] font-mono text-foreground-dim">No sessions yet</p>
                      <p className="text-[8px] text-foreground-dim/40 mt-1">Send a message to start</p>
                    </div>
                  ) : sessions.map(s => (
                    <button key={s.id} onClick={() => { loadSession(s.id); setShowMobileHistory(false); }}
                      className={cn(
                        "w-full text-left px-4 py-3 border-b border-border-subtle transition-colors",
                        s.id === sessionId ? "bg-surface-raised text-foreground border-l-2 border-l-primary" : "text-foreground-muted hover:bg-surface-raised/50",
                      )}>
                      <p className="text-body-sm truncate">{s.title || "Ori conversation"}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[8px] font-mono text-foreground-dim">{s.message_count} msg</span>
                        <span className="text-[8px] text-foreground-dim/30">·</span>
                        <span className="text-[8px] text-foreground-dim/30">{formatSessionDate(s.updated_at)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </aside>
            </div>
          )}

          {/* ── Right sidebar — chat history (desktop) ─────────── */}
          <aside className="w-56 shrink-0 border-l border-border bg-surface flex-col hidden lg:flex overflow-hidden">
            <div className="px-3 py-2.5 border-b border-border shrink-0 flex items-center justify-between">
              <p className="text-os-title-sm text-foreground-dim">HISTORY</p>
              <button
                onClick={handleNewSession}
                className="text-foreground-dim hover:text-primary transition-colors"
              >
                <IconPlus size={12} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loadingSessions ? (
                <div className="p-4 flex items-center justify-center gap-2">
                  <IconLoader size={12} className="animate-spin text-foreground-dim" />
                  <span className="text-label-sm font-mono text-foreground-dim">Loading...</span>
                </div>
              ) : sessions.length === 0 ? (
                <div className="p-6 text-center">
                  <IconHistory size={16} className="text-foreground-dim mx-auto mb-2" />
                  <p className="text-body-sm text-foreground-dim">No conversations yet</p>
                </div>
              ) : (
                <div className="py-1">
                  {sessions.map((s) => {
                    const isActive = s.id === sessionId;
                    const isRenaming = renamingId === s.id;

                    return (
                      <div
                        key={s.id}
                        className={cn(
                          "group relative px-3 py-2.5 cursor-pointer transition-colors",
                          isActive ? "bg-surface-raised" : "hover:bg-surface-raised/50"
                        )}
                      >
                        {isRenaming ? (
                          <input
                            autoFocus
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            onBlur={() => handleRenameSession(s.id, renameValue)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleRenameSession(s.id, renameValue);
                              if (e.key === "Escape") setRenamingId(null);
                            }}
                            className="w-full h-6 bg-background border border-primary/50 px-2 text-body-sm text-foreground focus:outline-none"
                          />
                        ) : (
                          <button
                            onClick={() => handleLoadSession(s.id)}
                            className="w-full text-left"
                          >
                            <div className="flex items-center gap-2">
                              <div className={cn("w-1.5 h-1.5 shrink-0", s.id === sessionId ? "bg-success" : "bg-foreground-dim")} />
                              <p className={cn("text-body-sm truncate flex-1", isActive ? "text-foreground font-medium" : "text-foreground-muted")}>
                                {s.title || "New conversation"}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 mt-1 pl-3.5">
                              <span className="text-[9px] font-mono text-foreground-dim">{s.message_count} msg</span>
                              <span className="text-[9px] text-foreground-dim">·</span>
                              <span className="text-[9px] text-foreground-dim">{formatSessionDate(s.updated_at)}</span>
                            </div>
                          </button>
                        )}

                        {/* Hover actions */}
                        {!isRenaming && (
                          <div className="absolute right-2 top-2 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity bg-surface-raised border border-border-subtle">
                            <button
                              onClick={(e) => { e.stopPropagation(); setRenamingId(s.id); setRenameValue(s.title || ""); }}
                              className="w-6 h-6 flex items-center justify-center text-foreground-dim hover:text-foreground transition-colors"
                              title="Rename"
                            >
                              <IconEdit size={10} />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDeleteSession(s.id); }}
                              className="w-6 h-6 flex items-center justify-center text-foreground-dim hover:text-error transition-colors"
                              title="Delete"
                            >
                              <IconTrash size={10} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
