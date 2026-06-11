"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  IconLoader, IconZap, IconCheckCircle, IconSend,
  IconTarget, IconLayers, IconMessageSquare,
} from "@/components/icons";
import { ChatMessageRenderer } from "@/components/chat/ChatMessageRenderer";
import { ChatCommandInput, type CommandAgent } from "@/components/chat/ChatCommandInput";
import type { KnowledgeGraphState } from "@/lib/knowledge-graph-store";
import type { StructuredResponse } from "@/lib/agents/shared/structured-types";
import { CONCEPT_NODES } from "@/lib/builder/keyword-graph";
import {
  PlanPreview, ApprovalGate, DataInputCard, TaskCompleteCard,
  PathSelect, ExecSummary,
  type PlanStep,
} from "./RunwayCards";

// ── Activity shapes (same as DomainChatSidePanel) ────────────────────────────

interface AgentActivity {
  type: string;
  ts: number;
  label: string;
  detail?: string;
  status: "running" | "done";
  changeData?: { tool: string; input: unknown };
}

const STEP_COLORS: Record<string, string> = {
  gate: "#2A2A2E", context: "#A1A1AA", think: "#00C8FF",
  execute: "#F59E0B", validate: "#00E676", error: "#EF4444",
  retry: "#F59E0B", done: "#00E676",
};

function StepShape({ type, running }: { type: string; running?: boolean }) {
  const color = STEP_COLORS[type] ?? "#71717A";
  const s = 8;
  const cls = cn("shrink-0", running && "animate-pulse");
  switch (type) {
    case "gate": case "validate":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls}><polygon points="4,0 8,8 0,8" fill={color} /></svg>;
    case "context": case "retry":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls}><circle cx="4" cy="4" r="3.5" fill={color} /></svg>;
    case "think":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls} style={running ? { animation: "spin 4s linear infinite" } : undefined}><rect x="0.5" y="0.5" width="7" height="7" fill={color} /></svg>;
    case "execute":
      return <svg width={s} height={s} viewBox="0 0 8 8" className={cls}><polygon points="4,0 8,4 4,8 0,4" fill={color} /></svg>;
    default:
      return <div className={cn("w-1.5 h-1.5 shrink-0")} style={{ backgroundColor: color, borderRadius: 9999 }} />;
  }
}

const WRITE_TOOLS = new Set([
  "update_brief", "write_knowledge", "store_knowledge", "store_asset",
  "manage_agent", "manage_connection", "write_domain_expertise",
  "queue_approval", "store_metric",
]);

function eventToActivity(evt: { type: string; ts: number; data?: Record<string, unknown> }): AgentActivity | null {
  switch (evt.type) {
    case "SCOPE_CHECKED": return { type: "gate", ts: evt.ts, label: "Checking scope", status: "done" };
    case "PROMPT_ASSEMBLED": return { type: "context", ts: evt.ts, label: "Loading knowledge", status: "done" };
    case "LLM_CALLED": return { type: "think", ts: evt.ts, label: "Planning execution", detail: (evt.data?.model as string)?.replace("claude-", "").replace(/-20\d+$/, "") ?? "", status: "running" };
    case "LLM_RESPONDED": return { type: "think", ts: evt.ts, label: "Plan ready", status: "done" };
    case "TOOL_CALLED": { const t = ((evt.data?.tool as string) ?? "tool").replace(/_/g, " "); const w = WRITE_TOOLS.has((evt.data?.tool as string) ?? ""); return { type: w ? "validate" : "execute", ts: evt.ts, label: w ? `Writing: ${t}` : t, status: "running", changeData: w ? { tool: (evt.data?.tool as string) ?? "", input: evt.data?.input } : undefined }; }
    case "TOOL_RESULT": return { type: "execute", ts: evt.ts, label: `${((evt.data?.tool as string) ?? "tool").replace(/_/g, " ")} ✓`, status: "done" };
    case "EVALUATION": return { type: "validate", ts: evt.ts, label: "Validating output", status: "done" };
    case "ERROR": return { type: "error", ts: evt.ts, label: "Error", detail: (evt.data?.error as string) ?? (evt.data?.message as string), status: "done" };
    default: return null;
  }
}

function extractTokens(evt: { type: string; data?: Record<string, unknown> }): { input: number; output: number } | null {
  if (evt.type !== "LLM_RESPONDED") return null;
  const tokens = evt.data?.tokens as { input_tokens?: number; output_tokens?: number } | undefined;
  if (!tokens) return null;
  return { input: tokens.input_tokens ?? 0, output: tokens.output_tokens ?? 0 };
}

// ── Types ────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: number;
  structured?: StructuredResponse | null;
  needsApiKey?: boolean;
  streaming?: boolean;
  activities?: AgentActivity[];
  tokens?: { input: number; output: number };
  startTs?: number;
  processingMs?: number;
}

// ── Props ────────────────────────────────────────────────────────────────────

interface RunwayChatProps {
  domainSlug: string;
  domainName: string;
  domainColor: string;
  domainCode: string;
  deptSlug: string;
  knowledgeGraph: KnowledgeGraphState;
  approvedConcepts: Array<{ id: string; label: string }>;
  suggestedPrompts: string[];
  /** Ref to programmatically send a message from sidebar */
  sendRef?: React.MutableRefObject<((text: string) => void) | null>;
  /** Controlled conversation ID (from history panel) */
  conversationId?: string | null;
  /** Called when conversation changes (new or loaded) */
  onConversationChange?: (id: string | null) => void;
}

// ── Component ────────────────────────────────────────────────────────────────

export function RunwayChat({
  domainSlug, domainName, domainColor, domainCode, deptSlug,
  knowledgeGraph, approvedConcepts, suggestedPrompts, sendRef,
  conversationId, onConversationChange,
}: RunwayChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [activeConvId, setActiveConvIdInternal] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync controlled conversation ID
  const setActiveConvId = useCallback((id: string | null) => {
    setActiveConvIdInternal(id);
    onConversationChange?.(id);
  }, [onConversationChange]);

  // Load messages when conversation changes from parent (history panel)
  useEffect(() => {
    if (conversationId === undefined) return;
    if (conversationId === activeConvId) return;
    setActiveConvIdInternal(conversationId);
    if (conversationId) {
      // Load messages for selected conversation
      fetch(`/api/chat/${domainSlug}?conversation_id=${conversationId}`)
        .then(r => r.ok ? r.json() : { messages: [] })
        .then(data => {
          setMessages((data.messages ?? []).map((m: { id: string; role: string; content: string; created_at: string }) => ({
            id: m.id, role: m.role as "user" | "assistant", content: m.content, ts: new Date(m.created_at).getTime(),
          })));
          setCardStates({});
        })
        .catch(() => {});
    } else {
      setMessages([]);
      setCardStates({});
    }
  }, [conversationId, domainSlug]); // eslint-disable-line react-hooks/exhaustive-deps

  const { keywordValues, keywordStatuses, keywordTitles } = knowledgeGraph;

  // Track card interaction states (keyed by message ID)
  const [cardStates, setCardStates] = useState<Record<string, {
    planLocked?: boolean;
    approvalResolved?: "approved" | "rejected";
    dataResolved?: boolean;
    taskResolved?: boolean;
    pathSelected?: string;
  }>>({});

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // ── Build runway system prompt ─────────────────────────────────────────────
  const runwaySystemPrompt = useMemo(() => {
    const conceptList = approvedConcepts.map(c => c.label).join(", ");
    return [
      `You are in RUNWAY MODE for the ${domainName} domain.`,
      `Your role: help the user execute tasks based on approved Studio knowledge.`,
      "",
      `Approved knowledge available: ${conceptList || "None yet"}`,
      "",
      "INSTRUCTIONS:",
      "1. When the user describes what they want, check if it relates to this domain's approved knowledge",
      "2. If it fits: propose an execution plan using the plan card format below",
      "3. If it doesn't fit: explain which domain it belongs to",
      "4. After the user approves the plan: execute it and produce real artifacts",
      "5. If you need user input mid-execution, use the input card format",
      "6. When done, show an execution summary card",
      "",
      "INTERACTIVE CARD FORMATS — use these fenced blocks in your responses:",
      "",
      "To propose a plan (user can edit/approve steps before you execute):",
      "```runway-plan",
      JSON.stringify({
        title: "Plan title",
        objective: "What this achieves",
        steps: [
          { order: 1, action: "What to do", tool: "agent/tool", success_criteria: "How to verify" },
        ],
        sources: ["concept-name-1"],
      }, null, 2),
      "```",
      "",
      "To ask for approval mid-execution:",
      "```runway-approval",
      JSON.stringify({ question: "Should I proceed with X?", context: "Details", step_number: 2 }),
      "```",
      "",
      "To request data from the user:",
      "```runway-input",
      JSON.stringify({
        title: "I need some information",
        fields: [{ id: "field1", label: "Field Label", type: "text", required: true }],
      }),
      "```",
      "",
      "To ask user to do something manually:",
      "```runway-task",
      JSON.stringify({ task: "Review the document", instructions: "Check for accuracy" }),
      "```",
      "",
      "To let user choose a direction:",
      "```runway-path",
      JSON.stringify({
        question: "Which approach?",
        paths: [
          { id: "a", label: "Option A", description: "Description" },
          { id: "b", label: "Option B", description: "Description" },
        ],
      }),
      "```",
      "",
      "After execution, show summary:",
      "```runway-summary",
      JSON.stringify({
        title: "What was done",
        steps_completed: 3, steps_total: 3,
        confidence: 85,
        outputs: [{ type: "document", title: "Output name", preview: "First line..." }],
        sources: ["brand-voice"],
        duration_ms: 5000,
      }),
      "```",
      "",
      "IMPORTANT: Always start with a plan card. Always end with a summary card.",
      "You produce REAL output — not summaries. Create actual content, templates, guides.",
    ].join("\n");
  }, [domainName, approvedConcepts]);

  // ── NDJSON streaming send ──────────────────────────────────────────────────

  const send = useCallback(async (text: string, command?: { type: "keyword" | "agent"; id: string }) => {
    if (!text.trim() || sending) return;

    let apiMessage = text;
    if (command?.type === "keyword") apiMessage = `Show me the current value and status of "${command.id}". Original: ${text}`;
    else if (command?.type === "agent") apiMessage = `@${command.id}: ${text}`;

    // Prepend runway context to the first message
    const isFirst = messages.length === 0;
    const fullMessage = isFirst
      ? `[RUNWAY CONTEXT]\n${runwaySystemPrompt}\n\n[USER REQUEST]\n${apiMessage}`
      : apiMessage;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text, ts: Date.now() };
    const placeholderId = `a-${Date.now()}`;
    const startTime = Date.now();
    setMessages(prev => [...prev, userMsg, {
      id: placeholderId, role: "assistant", content: "", ts: Date.now(),
      streaming: true, activities: [], tokens: { input: 0, output: 0 }, startTs: startTime,
    }]);
    setSending(true);

    try {
      const res = await fetch(`/api/chat/${domainSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: fullMessage, conversation_id: activeConvId }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        if (errData.error === "NO_API_KEY" || errData.error === "TRIAL_EXHAUSTED") {
          setMessages(prev => prev.map(m => m.id === placeholderId
            ? { ...m, content: errData.message || "", needsApiKey: true, streaming: false } : m));
          return;
        }
        throw new Error(errData.message || `HTTP ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No stream");

      const dec = new TextDecoder();
      let buf = "";
      let finalResponse = "";
      let newConvId: string | null = null;
      let structured: StructuredResponse | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const evt = JSON.parse(line);
            if (evt.type === "CONVERSATION_ID") {
              newConvId = String(evt.data?.conversation_id ?? "");
              finalResponse = String(evt.data?.response ?? "");
              structured = evt.data?.structured ?? null;
            }
            if (evt.type === "ERROR") finalResponse = String(evt.data?.message ?? "Agent error");

            const activity = eventToActivity(evt);
            const tokenUpdate = extractTokens(evt);
            if (activity || tokenUpdate) {
              setMessages(prev => prev.map(m => {
                if (m.id !== placeholderId) return m;
                const acts = [...(m.activities ?? [])];
                if (activity && (activity.status === "running" || activity.type === "done")) {
                  for (const a of acts) { if (a.status === "running") a.status = "done"; }
                }
                if (activity && activity.type !== "done") acts.push(activity);
                const tokens = { ...(m.tokens ?? { input: 0, output: 0 }) };
                if (tokenUpdate) { tokens.input += tokenUpdate.input; tokens.output += tokenUpdate.output; }
                return { ...m, activities: acts, tokens };
              }));
            }
          } catch { /* skip */ }
        }
      }

      const processingMs = Date.now() - startTime;
      setMessages(prev => prev.map(m =>
        m.id === placeholderId ? { ...m, content: finalResponse || "Done.", structured, streaming: false, processingMs } : m
      ));
      if (newConvId && !activeConvId) setActiveConvId(newConvId);
    } catch (e) {
      setMessages(prev => prev.map(m =>
        m.id === placeholderId ? { ...m, content: `Error: ${e instanceof Error ? e.message : "Request failed"}`, streaming: false } : m
      ));
    } finally {
      setSending(false);
    }
  }, [sending, domainSlug, activeConvId, messages.length, runwaySystemPrompt]);

  // Expose send to parent
  useEffect(() => {
    if (sendRef) sendRef.current = send;
  }, [send, sendRef]);

  // ── Command autocomplete ───────────────────────────────────────────────────

  type KwStatus = "approved" | "missing" | "changed" | "default" | undefined;
  const commandKeywords = useMemo(() => {
    const seen = new Set<string>();
    const result: { title: string; value?: string; status?: KwStatus }[] = [];
    for (const node of CONCEPT_NODES) {
      if (node.domains.length > 0 && !node.domains.includes(domainCode)) continue;
      const label = node.label.toLowerCase();
      if (!seen.has(label)) {
        seen.add(label);
        result.push({ title: label, value: keywordValues.find(v => v.field === label)?.value, status: keywordStatuses[label] as KwStatus });
      }
    }
    for (const t of keywordTitles) { if (!seen.has(t)) { seen.add(t); result.push({ title: t }); } }
    return result;
  }, [domainCode, keywordTitles, keywordValues, keywordStatuses]);

  const commandAgents: CommandAgent[] = useMemo(() => [
    { id: "planner", name: "planner", description: "Plan execution", layer: "strategy" },
    { id: "writer", name: "writer", description: "Create content", layer: "execution" },
    { id: "compliance-checker", name: "compliance-checker", description: "Check guidelines", layer: "monitoring" },
  ], []);

  // ── Render ─────────────────────────────────────────────────────────────────

  const isEmpty = messages.length === 0;

  return (
    <div className="flex-1 flex flex-col bg-background-deep overflow-hidden">
      {/* ── Messages area ── */}
      <div className="flex-1 overflow-y-auto">
        {isEmpty ? (
          /* ── Empty state: scope + suggestions ── */
          <div className="max-w-[600px] mx-auto px-6 pt-16 pb-8">
            {/* Domain header */}
            <div className="text-center mb-8">
              <div className="w-10 h-10 mx-auto mb-3 grid place-items-center border-2" style={{ borderColor: domainColor }}>
                <IconTarget size={18} strokeWidth={1.5} style={{ color: domainColor }} />
              </div>
              <h2 className="text-[16px] font-medium text-foreground mb-1">Runway — {domainName}</h2>
              <p className="text-[12px] text-foreground-muted">
                Execute tasks based on your approved knowledge. Tell me what you want to build.
              </p>
            </div>

            {/* Approved knowledge chips */}
            {approvedConcepts.length > 0 && (
              <div className="mb-8">
                <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-widest mb-2 text-center">
                  Available Knowledge
                </div>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {approvedConcepts.map((c) => (
                    <span key={c.id} className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-foreground-muted border border-border-subtle">
                      <IconCheckCircle size={9} strokeWidth={1.5} className="text-success" />
                      {c.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Suggested prompts */}
            {suggestedPrompts.length > 0 && (
              <div className="space-y-2">
                <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-widest mb-2 text-center">
                  Suggested Tasks
                </div>
                {suggestedPrompts.slice(0, 4).map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => send(prompt)}
                    className="w-full text-left px-4 py-3 border border-border-subtle hover:border-border hover:bg-surface transition-colors group"
                  >
                    <div className="flex items-start gap-3">
                      <IconZap size={12} strokeWidth={1.5} className="text-foreground-dim group-hover:text-primary mt-0.5 shrink-0" />
                      <span className="text-[12px] text-foreground-muted group-hover:text-foreground">
                        {prompt}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {approvedConcepts.length === 0 && (
              <div className="text-center mt-8 px-4 py-6 border border-border-subtle">
                <IconLayers size={20} strokeWidth={1.5} className="text-foreground-dim mx-auto mb-2" />
                <p className="text-[12px] text-foreground-muted mb-1">No approved knowledge yet</p>
                <p className="text-[11px] text-foreground-dim">
                  Go to Studio, generate concepts, and approve them. Then come back here to execute.
                </p>
              </div>
            )}
          </div>
        ) : (
          /* ── Chat messages ── */
          <div className="max-w-[700px] mx-auto px-6 py-6 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={cn("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[85%]",
                  msg.role === "user"
                    ? "px-4 py-2.5 border border-border bg-surface text-[13px] text-foreground"
                    : "w-full",
                )}>
                  {msg.role === "user" ? (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  ) : (
                    <div>
                      {/* Activity pipeline */}
                      {msg.activities && msg.activities.length > 0 && (
                        <div className="flex items-center gap-1.5 mb-3 flex-wrap">
                          {msg.activities.map((act, i) => (
                            <div key={i} className="flex items-center gap-1" title={act.detail ?? act.label}>
                              <StepShape type={act.type} running={act.status === "running"} />
                              {act.status === "running" && (
                                <span className="text-[9px] font-mono text-foreground-dim">{act.label}</span>
                              )}
                            </div>
                          ))}
                          {msg.streaming && (
                            <span className="text-[9px] font-mono text-foreground-dim animate-pulse ml-1">...</span>
                          )}
                        </div>
                      )}

                      {/* Message content with card detection */}
                      {msg.streaming && !msg.content ? (
                        <div className="flex items-center gap-2">
                          <IconLoader size={12} strokeWidth={1.5} className="text-foreground-dim animate-spin" />
                          <span className="text-[11px] text-foreground-dim">Executing...</span>
                        </div>
                      ) : msg.needsApiKey ? (
                        <div className="px-4 py-3 border border-warning/30 bg-warning/5 text-[12px] text-warning">
                          {msg.content || "API key required. Add it in Settings."}
                        </div>
                      ) : (
                        <RunwayMessageContent
                          msgId={msg.id}
                          content={msg.content}
                          structured={msg.structured}
                          domainColor={domainColor}
                          cardState={cardStates[msg.id]}
                          onCardAction={(update) => {
                            setCardStates(prev => ({ ...prev, [msg.id]: { ...prev[msg.id], ...update } }));
                          }}
                          onSendReply={send}
                        />
                      )}

                      {/* Token footer */}
                      {!msg.streaming && msg.tokens && (msg.tokens.input > 0 || msg.tokens.output > 0) && (
                        <div className="flex items-center gap-3 mt-2 text-[9px] font-mono text-foreground-dim/40">
                          <span>{msg.tokens.input + msg.tokens.output} tokens</span>
                          {msg.processingMs && <span>{(msg.processingMs / 1000).toFixed(1)}s</span>}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* ── Input bar ── */}
      <div className="shrink-0 border-t border-border bg-background px-4 py-3">
        <div className="max-w-[700px] mx-auto">
          <ChatCommandInput
            onSend={send}
            sending={sending}
            placeholder={isEmpty ? "What do you want to execute?" : "Continue the conversation..."}
            keywords={commandKeywords}
            agents={commandAgents}
            domainColor={domainColor}
          />
        </div>
      </div>
    </div>
  );
}

// ── Card-aware message renderer ──────────────────────────────────────────────
// Detects JSON blocks in the agent response that match card schemas:
//   ```runway-plan { ... }```     → PlanPreview
//   ```runway-approval { ... }``` → ApprovalGate
//   ```runway-input { ... }```    → DataInputCard
//   ```runway-task { ... }```     → TaskCompleteCard
//   ```runway-path { ... }```     → PathSelect
//   ```runway-summary { ... }```  → ExecSummary
// Falls back to ChatMessageRenderer for everything else.

interface RunwayMessageContentProps {
  msgId: string;
  content: string;
  structured?: StructuredResponse | null;
  domainColor: string;
  cardState?: {
    planLocked?: boolean;
    approvalResolved?: "approved" | "rejected";
    dataResolved?: boolean;
    taskResolved?: boolean;
    pathSelected?: string;
  };
  onCardAction: (update: Record<string, unknown>) => void;
  onSendReply: (text: string) => void;
}

const CARD_REGEX = /```runway-(plan|approval|input|task|path|summary)\s*\n([\s\S]*?)```/g;

function RunwayMessageContent({
  msgId, content, structured, domainColor,
  cardState, onCardAction, onSendReply,
}: RunwayMessageContentProps) {
  // Split content into text segments and card blocks
  const segments: Array<{ type: "text" | "card"; content: string; cardType?: string; cardData?: Record<string, unknown> }> = [];
  let lastIdx = 0;

  const matches = [...content.matchAll(CARD_REGEX)];

  if (matches.length === 0) {
    // No cards — render as normal
    return (
      <ChatMessageRenderer
        content={content}
        role="assistant"
        structured={structured ?? undefined}
      />
    );
  }

  for (const match of matches) {
    const matchIdx = match.index ?? 0;
    // Text before the card
    if (matchIdx > lastIdx) {
      segments.push({ type: "text", content: content.slice(lastIdx, matchIdx) });
    }
    // Parse the card JSON
    try {
      const cardData = JSON.parse(match[2]);
      segments.push({ type: "card", content: match[0], cardType: match[1], cardData });
    } catch {
      segments.push({ type: "text", content: match[0] });
    }
    lastIdx = matchIdx + match[0].length;
  }
  // Remaining text after last card
  if (lastIdx < content.length) {
    segments.push({ type: "text", content: content.slice(lastIdx) });
  }

  return (
    <div>
      {segments.map((seg, i) => {
        if (seg.type === "text" && seg.content.trim()) {
          return (
            <ChatMessageRenderer
              key={i}
              content={seg.content}
              role="assistant"
            />
          );
        }
        if (seg.type === "card" && seg.cardData) {
          const d = seg.cardData;
          switch (seg.cardType) {
            case "plan":
              return (
                <PlanPreview
                  key={i}
                  title={(d.title as string) ?? "Execution Plan"}
                  objective={(d.objective as string) ?? ""}
                  steps={((d.steps as Array<Record<string, unknown>>) ?? []).map((s, si) => ({
                    id: `step-${si}`,
                    order: (s.order as number) ?? si + 1,
                    action: (s.action as string) ?? "",
                    tool: (s.tool as string) ?? (s.tool_or_agent as string) ?? "",
                    success_criteria: (s.success_criteria as string) ?? "",
                    enabled: true,
                  }))}
                  sources={(d.sources as string[]) ?? []}
                  domainColor={domainColor}
                  locked={cardState?.planLocked ?? false}
                  onApprove={(steps) => {
                    onCardAction({ planLocked: true });
                    const stepList = steps.map(s => `${s.order}. ${s.action}`).join("\n");
                    onSendReply(`Approved. Execute these steps:\n${stepList}`);
                  }}
                  onReject={() => {
                    onSendReply("I'd like to revise this plan. Here's what I want to change:");
                  }}
                />
              );
            case "approval":
              return (
                <ApprovalGate
                  key={i}
                  question={(d.question as string) ?? "Continue?"}
                  context={d.context as string}
                  stepNumber={d.step_number as number}
                  domainColor={domainColor}
                  resolved={cardState?.approvalResolved}
                  onApprove={() => {
                    onCardAction({ approvalResolved: "approved" });
                    onSendReply("Approved — continue.");
                  }}
                  onReject={() => {
                    onCardAction({ approvalResolved: "rejected" });
                    onSendReply("Rejected — let me explain what I want instead:");
                  }}
                />
              );
            case "input":
              return (
                <DataInputCard
                  key={i}
                  title={(d.title as string) ?? "Input needed"}
                  description={d.description as string}
                  fields={((d.fields as Array<Record<string, unknown>>) ?? []).map((f, fi) => ({
                    id: (f.id as string) ?? `field-${fi}`,
                    label: (f.label as string) ?? "",
                    type: (f.type as "text" | "textarea" | "select") ?? "text",
                    placeholder: f.placeholder as string,
                    options: f.options as string[],
                    required: (f.required as boolean) ?? false,
                  }))}
                  domainColor={domainColor}
                  resolved={cardState?.dataResolved ?? false}
                  onSubmit={(data) => {
                    onCardAction({ dataResolved: true });
                    const filled = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join("\n");
                    onSendReply(`Here's the data:\n${filled}`);
                  }}
                  onSkip={() => {
                    onCardAction({ dataResolved: true });
                    onSendReply("Skip this input — use defaults.");
                  }}
                />
              );
            case "task":
              return (
                <TaskCompleteCard
                  key={i}
                  task={(d.task as string) ?? "Complete this task"}
                  instructions={d.instructions as string}
                  domainColor={domainColor}
                  resolved={cardState?.taskResolved ?? false}
                  onDone={() => {
                    onCardAction({ taskResolved: true });
                    onSendReply("Done — task completed. Continue.");
                  }}
                />
              );
            case "path":
              return (
                <PathSelect
                  key={i}
                  question={(d.question as string) ?? "Which direction?"}
                  paths={((d.paths as Array<Record<string, unknown>>) ?? []).map((p, pi) => ({
                    id: (p.id as string) ?? `path-${pi}`,
                    label: (p.label as string) ?? "",
                    description: (p.description as string) ?? "",
                  }))}
                  domainColor={domainColor}
                  selected={cardState?.pathSelected}
                  onSelect={(pathId) => {
                    onCardAction({ pathSelected: pathId });
                    const pathLabel = ((d.paths as Array<Record<string, unknown>>) ?? []).find(p => p.id === pathId)?.label;
                    onSendReply(`I choose: "${pathLabel ?? pathId}"`);
                  }}
                />
              );
            case "summary":
              return (
                <ExecSummary
                  key={i}
                  title={(d.title as string) ?? "Execution Complete"}
                  stepsCompleted={(d.steps_completed as number) ?? 0}
                  stepsTotal={(d.steps_total as number) ?? 0}
                  confidence={(d.confidence as number) ?? 75}
                  outputs={((d.outputs as Array<Record<string, unknown>>) ?? []).map(o => ({
                    type: (o.type as "document" | "template" | "config" | "asset") ?? "document",
                    title: (o.title as string) ?? "",
                    preview: o.preview as string,
                  }))}
                  sources={(d.sources as string[]) ?? []}
                  durationMs={(d.duration_ms as number) ?? 0}
                  domainColor={domainColor}
                />
              );
            default:
              return null;
          }
        }
        return null;
      })}
    </div>
  );
}
