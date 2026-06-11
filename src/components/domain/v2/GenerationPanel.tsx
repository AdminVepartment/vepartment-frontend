"use client";

import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { IconCheck, IconLoader, IconSend, IconAlertCircle, IconRefresh } from "@/components/icons";
import { STEP_COLORS, type OrchestratorState, type NarrationMessage } from "@/lib/domain-v2/orchestrator";

// ── Generation Panel ────────────────────────────────────────────────────────
// Right-side panel that shows orchestrator progress, narration, and
// lets the user steer generation. Replaces the disconnected chat panel.

// ── Activity shapes from V1 chat ────────────────────────────────────────────

interface AgentActivity {
  type: string;
  ts: number;
  label: string;
  status: "running" | "done";
}

const ACTIVITY_COLORS: Record<string, string> = {
  gate: "#2A2A2E", context: "#A1A1AA", think: "#00C8FF",
  execute: "#F59E0B", validate: "#00E676", error: "#EF4444",
  retry: "#F59E0B", done: "#00E676",
};

const WRITE_TOOLS = new Set(["update_brief", "write_knowledge", "store_knowledge", "store_asset", "manage_agent", "write_domain_expertise", "queue_approval"]);

function eventToActivity(evt: { type: string; ts: number; data?: Record<string, unknown> }): AgentActivity | null {
  switch (evt.type) {
    case "SCOPE_CHECKED": return { type: "gate", ts: evt.ts, label: "Scanning", status: "done" };
    case "PROMPT_ASSEMBLED": return { type: "context", ts: evt.ts, label: "Pulling context", status: "done" };
    case "LLM_CALLED": return { type: "think", ts: evt.ts, label: "Reasoning", status: "running" };
    case "LLM_RESPONDED": return { type: "think", ts: evt.ts, label: "Insight captured", status: "done" };
    case "TOOL_CALLED": { const t = ((evt.data?.tool as string) ?? "tool").replace(/_/g, " "); const w = WRITE_TOOLS.has((evt.data?.tool as string) ?? ""); return { type: w ? "validate" : "execute", ts: evt.ts, label: w ? `Writing: ${t}` : t, status: "running" }; }
    case "TOOL_RESULT": return { type: "execute", ts: evt.ts, label: `${((evt.data?.tool as string) ?? "tool").replace(/_/g, " ")} done`, status: "done" };
    case "EVALUATION": return { type: "validate", ts: evt.ts, label: "Verifying output", status: "done" };
    case "COMPLETE": return { type: "done", ts: evt.ts, label: "Done", status: "done" };
    case "ERROR": return { type: "error", ts: evt.ts, label: (evt.data?.message as string) ?? "Error", status: "done" };
    default: return null;
  }
}

function ActivityShape({ type, running }: { type: string; running?: boolean }) {
  const color = ACTIVITY_COLORS[type] ?? "#71717A";
  const s = 8;
  const cls = cn("shrink-0", running && "animate-pulse");
  switch (type) {
    case "gate": case "validate":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls}><polygon points="4,0 8,8 0,8" fill={color} /></svg>;
    case "context":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls}><circle cx="4" cy="4" r="3.5" fill={color} /></svg>;
    case "think":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls}><rect x="0.5" y="0.5" width="7" height="7" fill={color} /></svg>;
    case "execute":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls}><polygon points="4,0 8,4 4,8 0,4" fill={color} /></svg>;
    default:
      return <div className={cn("w-1.5 h-1.5 shrink-0")} style={{ backgroundColor: color, borderRadius: 9999 }} />;
  }
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: number;
  activities?: AgentActivity[];
  streaming?: boolean;
  startTs?: number;
  tokens?: { input: number; output: number };
}

interface GenerationPanelProps {
  state: OrchestratorState;
  onRetry?: (conceptId: string) => void;
  onGenerateNext?: () => void;
  currentConcept?: { id: string; label: string; status: string } | null;
  nextPending?: { id: string; label: string } | null;
  isGenerating?: boolean;
  domainColor: string;
  domainSlug?: string;
}

export function GenerationPanel({
  state,
  onGenerateNext,
  currentConcept,
  nextPending,
  isGenerating: isGen,
  domainColor,
  domainSlug,
}: GenerationPanelProps) {
  const waitingForInput = false; // Removed: approval-gated flow replaces input waiting
  const waitingStepPrompt: string | null = null;
  const waitingStepSuggestions: string[] = [];
  const [input, setInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new narration
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.narration.length, state.steps]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput("");

    // Removed: old input-waiting flow. Chat now goes directly to domain API.

    // Otherwise, send to domain chat API
    if (!domainSlug) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text, ts: Date.now() };
    const placeholderId = `a-${Date.now()}`;
    const startTime = Date.now();
    setChatMessages(prev => [...prev, userMsg, {
      id: placeholderId, role: "assistant", content: "", ts: Date.now(),
      streaming: true, activities: [], startTs: startTime, tokens: { input: 0, output: 0 },
    }]);
    setChatLoading(true);

    try {
      const res = await fetch(`/api/chat/${domainSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversation_id: conversationId }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        setChatMessages(prev => prev.map(m => m.id === placeholderId
          ? { ...m, content: err.message || err.error || "Something went wrong.", streaming: false } : m));
        setChatLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) { setChatLoading(false); return; }

      const decoder = new TextDecoder();
      let finalResponse = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const evt = JSON.parse(line);
            if (evt.type === "CONVERSATION_ID") {
              setConversationId(evt.data?.conversation_id ?? null);
              finalResponse = evt.data?.response ?? "";
            }
            if (evt.type === "ERROR") finalResponse = evt.data?.message ?? "Agent error";

            // Capture live activities
            const activity = eventToActivity(evt);
            const tokenData = evt.type === "LLM_RESPONDED" && evt.data?.tokens
              ? { input: (evt.data.tokens as Record<string, number>).input_tokens ?? 0, output: (evt.data.tokens as Record<string, number>).output_tokens ?? 0 }
              : null;

            if (activity || tokenData) {
              setChatMessages(prev => prev.map(m => {
                if (m.id !== placeholderId) return m;
                const acts = [...(m.activities ?? [])];
                if (activity) {
                  if (activity.status === "running") for (const a of acts) { if (a.status === "running") a.status = "done"; }
                  if (activity.type !== "done") acts.push(activity);
                }
                const tokens = { ...(m.tokens ?? { input: 0, output: 0 }) };
                if (tokenData) { tokens.input += tokenData.input; tokens.output += tokenData.output; }
                return { ...m, activities: acts, tokens };
              }));
            }
          } catch { /* skip */ }
        }
      }

      setChatMessages(prev => prev.map(m =>
        m.id === placeholderId ? { ...m, content: finalResponse || "Done.", streaming: false } : m
      ));
    } catch {
      setChatMessages(prev => prev.map(m =>
        m.id === placeholderId ? { ...m, content: "Connection failed.", streaming: false } : m
      ));
    }
    setChatLoading(false);
  };

  // Build a feed of events from narration + concept completions
  let seq = 0;
  const feed: Array<{
    id: string;
    type: "narration" | "concept-done" | "concept-error" | "concept-generating" | "step-done";
    text: string;
    color?: string;
    ts: number;
    seq: number;
    stepId?: string;
  }> = [];

  // Add narration messages
  for (const n of state.narration) {
    feed.push({
      id: n.id,
      type: "narration",
      text: n.text,
      color: n.stepId ? STEP_COLORS[n.stepId] : undefined,
      ts: n.ts,
      seq: seq++,
      stepId: n.stepId,
    });
  }

  // Add concept completions from state
  for (const step of state.steps) {
    const stepColor = STEP_COLORS[step.id] ?? "#D4D4D8";
    for (const concept of step.concepts) {
      if (concept.status === "complete" && concept.generatedAt) {
        feed.push({
          id: `done-${concept.id}`,
          type: "concept-done",
          text: `${concept.label} — ${concept.sections.length} visual sections generated`,
          color: stepColor,
          ts: concept.generatedAt,
          seq: seq++,
        });
      }
      if (concept.status === "error") {
        feed.push({
          id: `err-${concept.id}`,
          type: "concept-error",
          text: `${concept.label} — ${concept.error ?? "failed"}`,
          color: "#EF4444",
          ts: concept.generatedAt ?? Date.now(),
          seq: seq++,
        });
      }
      if (concept.status === "generating") {
        feed.push({
          id: `gen-${concept.id}`,
          type: "concept-generating",
          text: `Generating ${concept.label}...`,
          color: stepColor,
          ts: Date.now(),
          seq: seq++,
        });
      }
    }
    if (step.status === "complete") {
      const lastConcept = step.concepts.filter(c => c.generatedAt).sort((a, b) => (b.generatedAt ?? 0) - (a.generatedAt ?? 0))[0];
      feed.push({
        id: `step-${step.id}`,
        type: "step-done",
        text: `${step.label} complete — ${step.concepts.length} concepts`,
        color: stepColor,
        ts: lastConcept?.generatedAt ? lastConcept.generatedAt + 1 : Date.now(),
        seq: seq++,
      });
    }
  }

  // Sort by timestamp, then sequence counter as tiebreaker
  feed.sort((a, b) => a.ts - b.ts || a.seq - b.seq);

  // Deduplicate
  const seen = new Set<string>();
  const uniqueFeed = feed.filter(f => {
    if (seen.has(f.id)) return false;
    seen.add(f.id);
    return true;
  });

  const isGenerating = state.started && !state.complete && !waitingForInput;
  const currentStep = state.steps[state.currentStepIndex];

  return (
    <aside className="w-[340px] shrink-0 border-l border-border flex flex-col bg-background hidden lg:flex">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 shrink-0" style={{
            backgroundColor: state.complete ? "#22C55E" : isGenerating ? domainColor : waitingForInput ? "#F59E0B" : "#71717A",
            animation: isGenerating ? "pulse 2s ease-in-out infinite" : undefined,
          }} />
          <span className="text-[12px] font-mono font-medium text-foreground">
            {state.complete
              ? "Generation Complete"
              : isGenerating
              ? `Building ${currentStep?.label ?? "..."}`
              : waitingForInput
              ? "Your Input Needed"
              : "Ready"}
          </span>
        </div>
      </div>

      {/* Feed */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {!state.started && (
          <div className="text-center py-8">
            <p className="text-[12px] text-foreground-muted">Generation will start from your brief.</p>
          </div>
        )}

        {uniqueFeed.map(item => (
          <div key={item.id} className="flex items-start gap-3">
            {/* Icon */}
            <div className="mt-1 shrink-0">
              {item.type === "concept-done" && (
                <div className="w-4 h-4 grid place-items-center" style={{ backgroundColor: item.color }}>
                  <IconCheck size={8} strokeWidth={3} className="text-background" />
                </div>
              )}
              {item.type === "concept-generating" && (
                <div className="w-4 h-4 grid place-items-center border" style={{ borderColor: item.color }}>
                  <IconLoader size={8} strokeWidth={1.5} className="animate-spin" style={{ color: item.color }} />
                </div>
              )}
              {item.type === "concept-error" && (
                <div className="w-4 h-4 grid place-items-center">
                  <IconAlertCircle size={10} strokeWidth={1.5} className="text-error" />
                </div>
              )}
              {item.type === "step-done" && (
                <div className="w-4 h-4 grid place-items-center" style={{ backgroundColor: item.color }}>
                  <IconCheck size={8} strokeWidth={3} className="text-background" />
                </div>
              )}
              {item.type === "narration" && (
                <div className="w-4 h-4 grid place-items-center">
                  <div className="w-1.5 h-1.5" style={{ backgroundColor: item.color ?? "#71717A" }} />
                </div>
              )}
            </div>

            {/* Text */}
            <p className={cn(
              "text-[11px] leading-relaxed",
              item.type === "concept-done" ? "text-foreground-muted" :
              item.type === "step-done" ? "text-foreground font-medium" :
              item.type === "concept-error" ? "text-error font-mono" :
              item.type === "concept-generating" ? "text-foreground-muted" :
              "text-foreground-dim",
            )}>
              {item.text}
            </p>
          </div>
        ))}

        {/* Waiting for input prompt */}
        {waitingForInput && waitingStepPrompt && (
          <div className="mt-4 border border-warning/30 bg-warning/5 px-4 py-3">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-2 h-2 bg-warning animate-pulse" />
              <span className="text-[9px] font-mono text-warning uppercase tracking-wider font-medium">Input needed</span>
            </div>
            <p className="text-[12px] text-foreground leading-relaxed">{waitingStepPrompt}</p>
            {waitingStepSuggestions && waitingStepSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {waitingStepSuggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => { /* removed: old input flow */ }}
                    className="text-[10px] font-mono px-2.5 py-1 border border-warning/30 text-warning hover:bg-warning/10 transition-colors text-left"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Complete */}
        {state.complete && (
          <div className="mt-4 border border-success/30 bg-success/5 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-success" />
              <span className="text-[11px] font-mono text-success font-medium">All sections generated</span>
            </div>
            <p className="text-[10px] text-foreground-dim mt-1.5">
              {state.steps.reduce((s, st) => s + st.concepts.length, 0)} concepts across {state.steps.length} steps. Scroll the canvas to review.
            </p>
          </div>
        )}

        {/* Chat messages */}
        {chatMessages.map(msg => (
          <div key={msg.id} className={cn("mt-3 border", msg.role === "user" ? "border-primary/20 bg-primary/5" : "border-border bg-surface")}>
            <div className="px-4 py-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">
                  {msg.role === "user" ? "You" : "Agent"}
                </span>
                {msg.tokens && (msg.tokens.input > 0 || msg.tokens.output > 0) && (
                  <span className="text-[8px] font-mono text-foreground-dim/40">
                    {msg.tokens.input + msg.tokens.output} tok
                  </span>
                )}
              </div>

              {/* Live activities during streaming */}
              {msg.streaming && msg.activities && msg.activities.length > 0 && (
                <div className="mb-2 space-y-1">
                  {msg.activities.slice(-4).map((act, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <ActivityShape type={act.type} running={act.status === "running"} />
                      <span className={cn("text-[9px] font-mono", act.status === "running" ? "text-foreground-muted" : "text-foreground-dim/50")}>
                        {act.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {msg.content ? (
                <p className="text-[11px] text-foreground leading-relaxed whitespace-pre-wrap">{msg.content}</p>
              ) : msg.streaming ? (
                <div className="flex items-center gap-2">
                  <IconLoader size={10} className="animate-spin text-foreground-dim" />
                  <span className="text-[10px] font-mono text-foreground-dim">Processing...</span>
                </div>
              ) : null}
            </div>

            {/* Completed activities summary */}
            {!msg.streaming && msg.activities && msg.activities.length > 0 && (
              <div className="px-4 py-1.5 border-t border-border-subtle flex items-center gap-1.5 overflow-x-auto">
                {msg.activities.map((act, i) => (
                  <ActivityShape key={i} type={act.type} />
                ))}
                <span className="text-[8px] font-mono text-foreground-dim/40 ml-1">{msg.activities.length} steps</span>
              </div>
            )}
          </div>
        ))}

        <div ref={bottomRef} />
      </div>

      {/* Input — always visible */}
      <div className="px-4 py-3 border-t border-border shrink-0">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
            placeholder={waitingForInput ? "Type your direction..." : "Ask the domain agent..."}
            className="flex-1 bg-surface border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || chatLoading}
            className="w-9 h-9 border border-border grid place-items-center text-foreground-dim hover:text-foreground hover:bg-surface disabled:opacity-30 transition-colors shrink-0"
          >
            {chatLoading ? <IconLoader size={12} className="animate-spin" /> : <IconSend size={12} strokeWidth={1.5} />}
          </button>
        </div>
        {waitingForInput && (
          <p className="text-[9px] font-mono text-warning mt-1.5">Step paused — type your direction to continue</p>
        )}
      </div>
    </aside>
  );
}
