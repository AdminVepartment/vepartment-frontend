"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  IconLoader, IconPlus, IconTrash,
  IconChevronLeft, IconChevronRight, IconMessageSquare,
  IconTarget, IconLayers, IconCheckCircle, IconZap,
} from "@/components/icons";
import { ChatMessageRenderer } from "@/components/chat/ChatMessageRenderer";
import { ChatCommandInput, type CommandAgent } from "@/components/chat/ChatCommandInput";
import type { KnowledgeGraphState } from "@/lib/knowledge-graph-store";
import type { StructuredResponse } from "@/lib/agents/shared/structured-types";
import { CONCEPT_NODES } from "@/lib/builder/keyword-graph";
import type { DomainTab } from "./DomainTabBar";
import type { ComponentType, CSSProperties } from "react";
import {
  PlanPreview, ApprovalGate, DataInputCard, TaskCompleteCard,
  PathSelect, ExecSummary,
  type PlanStep,
} from "@/components/domain/v2/runway/RunwayCards";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

// ── Activity system — geometric shapes per step ──────────────────────────────

interface AgentActivity {
  type: string;
  ts: number;
  label: string;
  detail?: string;
  status: "running" | "done";
  changeData?: { tool: string; input: unknown };
}

const WRITE_TOOLS = new Set([
  "update_brief", "write_knowledge", "store_knowledge", "store_asset",
  "manage_agent", "manage_connection", "write_domain_expertise",
  "queue_approval", "store_metric",
]);

// Colors from new design — CSS token palette
const STEP_COLORS: Record<string, string> = {
  gate:     "#2A2A2E",  // border — structural check, quiet
  context:  "#A1A1AA",  // foreground-muted — pulling context
  think:    "#00C8FF",  // primary cyan — reasoning, the key signal
  execute:  "#F59E0B",  // warning amber — tool execution
  validate: "#00E676",  // accent green — validation passed
  error:    "#EF4444",  // error red
  retry:    "#F59E0B",  // warning amber — retry
  done:     "#00E676",  // accent green — complete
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

function eventToActivity(evt: { type: string; ts: number; data?: Record<string, unknown> }): AgentActivity | null {
  switch (evt.type) {
    case "SCOPE_CHECKED": return { type: "gate", ts: evt.ts, label: "Scanning perimeter", status: "done" };
    case "SCOPE_REDIRECT": return { type: "gate", ts: evt.ts, label: "Rerouting signal", detail: evt.data?.reason as string, status: "done" };
    case "PROMPT_ASSEMBLED": return { type: "context", ts: evt.ts, label: "Pulling threads", status: "done" };
    case "LLM_CALLED": return { type: "think", ts: evt.ts, label: "Reasoning", detail: (evt.data?.model as string)?.replace("claude-", "").replace(/-20\d+$/, "") ?? "", status: "running" };
    case "LLM_RESPONDED": return { type: "think", ts: evt.ts, label: "Insight captured", status: "done" };
    case "TOOL_CALLED": { const toolRaw = (evt.data?.tool as string) ?? "tool"; const t = toolRaw.replace(/_/g, " "); const w = WRITE_TOOLS.has(toolRaw); return { type: w ? "validate" : "execute", ts: evt.ts, label: w ? `Writing: ${t}` : t, status: "running", changeData: w ? { tool: toolRaw, input: evt.data?.input } : undefined }; }
    case "TOOL_RESULT": { const t = ((evt.data?.tool as string) ?? "tool").replace(/_/g, " "); return { type: "execute", ts: evt.ts, label: `${t} ✓`, status: "done" }; }
    case "GATE_CHECKED": return { type: "validate", ts: evt.ts, label: "Running diagnostics", status: "done" };
    case "EVALUATION": return { type: "validate", ts: evt.ts, label: "Verifying output", status: "done" };
    case "RETRY": return { type: "retry", ts: evt.ts, label: "Recalibrating", status: "running" };
    case "COMPLETE": return { type: "done", ts: evt.ts, label: "Locked in", status: "done" };
    case "ERROR": return { type: "error", ts: evt.ts, label: "Signal lost", detail: (evt.data?.error as string) ?? (evt.data?.message as string), status: "done" };
    default: return null;
  }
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

// Live elapsed timer
function LiveTimer({ startTs, running }: { startTs: number; running: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!running) return;
    const tick = () => setElapsed(Date.now() - startTs);
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [startTs, running]);
  if (!running && elapsed === 0) return null;
  const secs = elapsed / 1000;
  return (
    <span className="text-[9px] font-mono tabular-nums text-foreground-dim/50">
      {secs < 60 ? `${secs.toFixed(1)}s` : `${Math.floor(secs / 60)}m ${Math.floor(secs % 60)}s`}
    </span>
  );
}

function extractTokens(evt: { type: string; data?: Record<string, unknown> }): { input: number; output: number } | null {
  if (evt.type !== "LLM_RESPONDED") return null;
  const tokens = evt.data?.tokens as { input_tokens?: number; output_tokens?: number } | undefined;
  if (!tokens) return null;
  return { input: tokens.input_tokens ?? 0, output: tokens.output_tokens ?? 0 };
}

interface ChatConversation {
  id: string;
  title: string;
  message_count: number;
  updated_at: string;
}

type PanelTab = "chat" | "history";

// ── Component ────────────────────────────────────────────────────────────────

// ── Studio context builder ──────────────────────────────────────────────────

const STUDIO_STEP_LABELS: Record<string, string> = {
  voice: "Brand Voice — tone, vocabulary, writing style",
  personality: "Brand Persona — archetype, character, values",
  purpose: "Brand Purpose — mission, vision, founding story",
  positioning: "Brand Positioning — differentiation, category, territory",
  messaging: "Brand Messaging — value prop, tagline, proof points",
  storytelling: "Brand Storytelling — narrative arc, origin story",
  audience: "Audience Profile — personas, segments, demographics",
  insight: "Audience Insight — motivations, tensions, unmet needs",
  jtbd: "Jobs to Be Done — functional, emotional, social jobs",
  empathy: "Audience Empathy — thinks, feels, says, does",
  color: "Color System — palette, usage rules, accessibility",
  typography: "Typography — typefaces, scale, hierarchy",
  photography: "Photography Style — art direction, subjects, mood",
  iconography: "Iconography — icon style, stroke, grid, library",
  pillars: "Content Pillars — core themes, editorial territories",
  formats: "Content Formats — templates, briefs, recurring types",
  editorial: "Editorial Standards — grammar, tone, inclusive language",
  book: "Brand Book — compiled guidelines document",
  guidelines: "Brand Guidelines — usage rules, compliance, governance",
};

function buildStudioContext(
  brief: Record<string, unknown> | null,
  studioStep?: string,
): string {
  const brandName = brief?.brand_name ?? "Unknown";
  const sector = brief?.sector ?? "";
  const stage = brief?.stage ?? "";
  const audience = brief?.target_audience ?? "";
  const values = brief?.values ?? "";
  const tone = brief?.tone_guidelines ?? "";

  const stepLabel = studioStep ? (STUDIO_STEP_LABELS[studioStep] ?? studioStep) : "none selected";

  return `[STUDIO MODE — Brand Identity Specialist]

You are a Brand Identity Specialist working inside the Studio tab. You help ONLY with brand identity work.

SCOPE — what you do:
• Refine brand voice, tone, and personality
• Advise on visual identity (colors, typography, iconography)
• Improve positioning and messaging
• Analyze audience and suggest insights
• Review content against brand guidelines
• Update brief fields when asked

CURRENT BRAND CONTEXT:
• Brand: ${brandName} | Sector: ${sector} | Stage: ${stage}
• Audience: ${audience || "not defined yet"}
• Values: ${values || "not set"} | Tone: ${tone || "not set"}
• Active step: ${stepLabel}

TOOLS TO USE:
• ReadBrief / UpdateBrief — read or modify brief fields
• ReadKnowledge / WriteKnowledge — query or store brand knowledge
• StoreAsset — save approved content to the knowledge graph
• CheckBrandCompliance — validate against brand guidelines
• ExtractFromImage — analyze brand reference images

DO NOT:
• Execute tasks, deploy domains, or manage agents
• Access monitoring, growth, or innovation layer tools
• Discuss topics outside brand identity
• Generate full brand sections (the Studio generates — you refine and advise)

RESPONSE STYLE:
• Concise, direct brand guidance — not essays
• Reference specific brief fields when relevant
• Suggest concrete improvements to the current step
• When asked to change a brief field, use the UpdateBrief tool`;
}

interface DomainChatSidePanelProps {
  domainSlug: string;
  domainName: string;
  domainColor: string;
  domainCode: string;
  deptSlug: string;
  knowledgeGraph: KnowledgeGraphState;
  DomainIcon?: AnyIcon;
  activeSection: DomainTab;
  /** Current active step in the Studio (voice, personality, visual, etc.) */
  studioStep?: string;
  /** Orchestrator prompt to show as a system message in chat */
  systemPrompt?: string | null;
  /** Called when user sends any message — used for orchestrator steering */
  onUserMessage?: (message: string) => void;
  /** Ref to programmatically send a message from outside (e.g. canvas suggestion click) */
  sendRef?: React.MutableRefObject<((text: string) => void) | null>;
  /** Layout mode: "panel" = 400px sidebar (default), "canvas" = flex-1 full width */
  layout?: "panel" | "canvas";
  /** Controlled conversation ID (from external history panel) */
  conversationId?: string | null;
  /** Called when conversation changes */
  onConversationChange?: (id: string | null) => void;
  /** Approved concepts for Runway empty state */
  approvedConcepts?: Array<{ id: string; label: string }>;
  /** Suggested prompts for Runway empty state */
  suggestedPrompts?: string[];
}

export function DomainChatSidePanel({
  domainSlug, domainName, domainColor, domainCode, deptSlug,
  knowledgeGraph, DomainIcon, activeSection,
  studioStep, systemPrompt, onUserMessage, sendRef,
  layout = "panel",
  conversationId: controlledConvId,
  onConversationChange,
  approvedConcepts,
  suggestedPrompts,
}: DomainChatSidePanelProps) {
  const isCanvas = layout === "canvas";
  const [minimized, setMinimized] = useState(false);

  // Auto-minimize on small screens after mount (avoids hydration mismatch)
  // Only for panel mode — canvas is always full width
  useEffect(() => {
    if (!isCanvas && window.innerWidth < 1024) setMinimized(true);
  }, [isCanvas]);
  const [panelTab, setPanelTab] = useState<PanelTab>("chat");
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { brandName, keywordValues, keywordStatuses, keywordTitles } = knowledgeGraph;

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  // ── API calls ──────────────────────────────────────────────────────────────

  const loadConversations = useCallback(async () => {
    setLoadingConvs(true);
    try {
      const res = await fetch(`/api/chat/${domainSlug}`);
      if (res.ok) setConversations(await res.json());
    } catch { /* */ }
    finally { setLoadingConvs(false); }
  }, [domainSlug]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // Sync controlled conversation ID from parent (e.g. RunwayHistory)
  useEffect(() => {
    if (controlledConvId === undefined) return;
    if (controlledConvId === activeConvId) return;
    setActiveConvId(controlledConvId);
    if (controlledConvId) {
      loadMessages(controlledConvId);
    } else {
      setMessages([]);
    }
  }, [controlledConvId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMessages = useCallback(async (convId: string) => {
    setLoadingMsgs(true);
    setMessages([]);
    try {
      const res = await fetch(`/api/chat/${domainSlug}?conversation_id=${convId}`);
      if (res.ok) {
        const data = await res.json();
        setMessages((data.messages ?? []).map((m: { id: string; role: string; content: string; created_at: string }) => ({
          id: m.id, role: m.role as "user" | "assistant", content: m.content, ts: new Date(m.created_at).getTime(),
        })));
      }
    } catch { /* */ }
    finally { setLoadingMsgs(false); }
  }, [domainSlug]);

  // Track card interaction states for runway cards (keyed by message ID)
  const [cardStates, setCardStates] = useState<Record<string, {
    planLocked?: boolean;
    approvalResolved?: "approved" | "rejected";
    dataResolved?: boolean;
    taskResolved?: boolean;
    pathSelected?: string;
  }>>({});

  function selectConversation(id: string) {
    setActiveConvId(id);
    loadMessages(id);
    setCardStates({});
    setPanelTab("chat");
    onConversationChange?.(id);
  }

  function newConversation() {
    setActiveConvId(null);
    setMessages([]);
    setCardStates({});
    setPanelTab("chat");
    onConversationChange?.(null);
  }

  async function deleteConversation(convId: string) {
    try {
      const res = await fetch(`/api/chat/${domainSlug}?conversation_id=${convId}`, { method: "DELETE" });
      if (res.ok) {
        setConversations(prev => prev.filter(c => c.id !== convId));
        if (activeConvId === convId) { setActiveConvId(null); setMessages([]); }
      }
    } catch { /* */ }
  }

  // ── Send with NDJSON streaming ─────────────────────────────────────────────

  const send = useCallback(async (text: string, command?: { type: "keyword" | "agent"; id: string }) => {
    if (!text.trim() || sending) return;

    // Notify orchestrator of user message (for steering)
    onUserMessage?.(text.trim());

    let apiMessage = text;
    if (command?.type === "keyword") apiMessage = `Show me the current value and status of "${command.id}". Original: ${text}`;
    else if (command?.type === "agent") apiMessage = `@${command.id}: ${text}`;

    // Pass system context separately so the classifier only sees the user message
    const systemContext = isCanvas && systemPrompt
      ? systemPrompt
      : activeSection === "studio"
        ? buildStudioContext(knowledgeGraph.brief as Record<string, unknown> | null, studioStep)
        : undefined;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: "user", content: text, ts: Date.now() };
    const placeholderId = `a-${Date.now()}`;
    const startTime = Date.now();
    setMessages(prev => [...prev, userMsg, { id: placeholderId, role: "assistant", content: "", ts: Date.now(), streaming: true, activities: [], tokens: { input: 0, output: 0 }, startTs: startTime }]);
    setSending(true);
    if (minimized) setMinimized(false);

    try {
      const res = await fetch(`/api/chat/${domainSlug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: apiMessage,
          conversation_id: activeConvId,
          command: command ?? null,
          system_context: systemContext ?? null,
        }),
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

            // Capture activity steps + tokens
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

      if (newConvId && !activeConvId) {
        setActiveConvId(newConvId);
        onConversationChange?.(newConvId);
        loadConversations();
      }
    } catch (e) {
      setMessages(prev => prev.map(m =>
        m.id === placeholderId ? { ...m, content: `Error: ${e instanceof Error ? e.message : "Request failed"}`, streaming: false } : m
      ));
    } finally {
      setSending(false);
    }
  }, [sending, domainSlug, activeConvId, loadConversations, minimized, onUserMessage, isCanvas, systemPrompt, messages.length, onConversationChange, activeSection, studioStep, knowledgeGraph.brief]);

  // ── Autocomplete ───────────────────────────────────────────────────────────

  type KwStatus = "approved" | "missing" | "changed" | "default" | undefined;
  const commandKeywords = useMemo(() => {
    const seen = new Set<string>();
    const result: { title: string; value?: string; status?: KwStatus }[] = [];
    for (const node of CONCEPT_NODES) {
      if (node.domains.length > 0 && !node.domains.includes(domainCode)) continue;
      const label = node.label.toLowerCase();
      if (!seen.has(label)) { seen.add(label); result.push({ title: label, value: keywordValues.find(v => v.field === label)?.value, status: keywordStatuses[label] as KwStatus }); }
      for (const kw of node.keywords) {
        const kwLabel = kw.replace(/-/g, " ");
        if (!seen.has(kwLabel)) { seen.add(kwLabel); result.push({ title: kwLabel, value: keywordValues.find(v => v.field === kwLabel)?.value, status: keywordStatuses[kwLabel] as KwStatus }); }
      }
    }
    for (const t of keywordTitles) { if (!seen.has(t)) { seen.add(t); result.push({ title: t }); } }
    return result;
  }, [domainCode, keywordTitles, keywordValues, keywordStatuses]);

  const commandAgents: CommandAgent[] = useMemo(() => [
    { id: "gatekeeper", name: "gatekeeper", description: "Scope check", layer: "foundation" },
    { id: "brief-editor", name: "brief-editor", description: "Edit brand brief", layer: "foundation" },
    { id: "knowledge-manager", name: "knowledge-manager", description: "Manage knowledge", layer: "foundation" },
    { id: "planner", name: "planner", description: "Strategic planning", layer: "strategy" },
    { id: "writer", name: "writer", description: "Create content", layer: "execution" },
    { id: "compliance-checker", name: "compliance-checker", description: "Check guidelines", layer: "monitoring" },
  ], []);

  // Expose send to parent via ref
  useEffect(() => {
    if (sendRef) sendRef.current = (text: string) => send(text);
    return () => { if (sendRef) sendRef.current = null; };
  }, [send, sendRef]);

  // ── Minimized rail (panel mode only) ────────────────────────────────────────

  if (minimized && !isCanvas) {
    return (
      <aside className="flex w-10 border-l border-border bg-background flex-col items-center shrink-0">
        <button
          onClick={() => setMinimized(false)}
          className="w-10 h-10 grid place-items-center text-foreground-dim hover:text-foreground transition-colors border-b border-border"
          title="Expand chat"
        >
          <IconChevronLeft size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => { setMinimized(false); setPanelTab("chat"); }}
          className="w-10 h-10 grid place-items-center text-foreground-dim hover:text-foreground-muted transition-colors"
          title="Open chat"
        >
          <IconMessageSquare size={14} strokeWidth={1.5} />
        </button>
        {conversations.length > 0 && (
          <span className="text-[9px] font-mono text-foreground-dim mt-1">{conversations.length}</span>
        )}
      </aside>
    );
  }

  // ── Expanded panel / full canvas ────────────────────────────────────────────

  return (
    <aside className={cn(
      "flex flex-col",
      isCanvas
        ? "flex-1 bg-background-deep overflow-hidden"
        : "w-[400px] border-l border-border bg-surface shrink-0",
    )}>
      {/* Header — panel mode only (canvas mode has no header, parent provides tabs) */}
      {!isCanvas && (
      <div className="flex items-center border-b border-border shrink-0 h-11 bg-background">
        <button
          onClick={() => setMinimized(true)}
          className="w-11 h-11 grid place-items-center text-foreground-muted hover:text-foreground transition-colors shrink-0 border-r border-border"
          title="Minimize"
        >
          <IconChevronRight size={14} strokeWidth={1.5} />
        </button>

        <div className="flex items-center gap-1 px-2 flex-1">
          <button
            onClick={() => setPanelTab("chat")}
            className={cn(
              "px-3 py-1.5 text-[11px] font-medium transition-colors",
              panelTab === "chat"
                ? "bg-surface-raised text-foreground"
                : "text-foreground-muted hover:text-foreground hover:bg-surface/50",
            )}
          >
            Chat
          </button>
          <button
            onClick={() => setPanelTab("history")}
            className={cn(
              "px-3 py-1.5 text-[11px] font-medium transition-colors",
              panelTab === "history"
                ? "bg-surface-raised text-foreground"
                : "text-foreground-muted hover:text-foreground hover:bg-surface/50",
            )}
          >
            History
            {conversations.length > 0 && (
              <span className="ml-1.5 text-[9px] font-mono text-foreground-dim">{conversations.length}</span>
            )}
          </button>
        </div>

        <button
          onClick={newConversation}
          className="h-7 px-2.5 mr-2.5 flex items-center gap-1.5 text-foreground-muted hover:text-foreground border border-border hover:border-foreground-muted transition-colors text-[11px] font-medium"
          title="New chat"
        >
          <IconPlus size={11} strokeWidth={1.5} />
          <span className="hidden xl:inline">New</span>
        </button>
      </div>
      )}

      {/* ── Chat ──────────────────────────────────────────── */}
      {(isCanvas || panelTab === "chat") && (
        <>
          <div className="flex-1 overflow-y-auto">
           <div className={cn(
             "flex flex-col gap-4",
             isCanvas ? "max-w-[700px] mx-auto px-6 py-6" : "px-4 py-4",
           )}>
            {loadingMsgs ? (
              <div className="flex-1 grid place-items-center"><IconLoader size={14} className="animate-spin text-foreground-dim" /></div>
            ) : messages.length === 0 && isCanvas && activeSection === "runway" ? (
              /* ── Runway empty state ── */
              <div className="max-w-[600px] mx-auto pt-12 pb-8">
                <div className="text-center mb-8">
                  <div className="w-10 h-10 mx-auto mb-3 grid place-items-center border-2" style={{ borderColor: domainColor }}>
                    <IconTarget size={18} strokeWidth={1.5} style={{ color: domainColor }} />
                  </div>
                  <h2 className="text-[16px] font-medium text-foreground mb-1">Runway — {domainName}</h2>
                  <p className="text-[12px] text-foreground-muted">
                    Execute tasks based on your approved knowledge. Tell me what you want to build.
                  </p>
                </div>
                {approvedConcepts && approvedConcepts.length > 0 && (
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
                {suggestedPrompts && suggestedPrompts.length > 0 && (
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
                {(!approvedConcepts || approvedConcepts.length === 0) && (
                  <div className="text-center mt-8 px-4 py-6 border border-border-subtle">
                    <IconLayers size={20} strokeWidth={1.5} className="text-foreground-dim mx-auto mb-2" />
                    <p className="text-[12px] text-foreground-muted mb-1">No approved knowledge yet</p>
                    <p className="text-[11px] text-foreground-dim">
                      Go to Studio, generate concepts, and approve them. Then come back here to execute.
                    </p>
                  </div>
                )}
              </div>
            ) : messages.length === 0 && !systemPrompt ? (
              <div className="flex-1 flex flex-col items-center justify-center pb-8">
                <div className="w-10 h-10 border border-border grid place-items-center mb-4">
                  <IconMessageSquare size={16} strokeWidth={1.5} className="text-foreground-dim" />
                </div>
                {activeSection === "studio" ? (
                  <>
                    <p className="text-[13px] text-foreground-muted mb-1.5">Brand Identity Specialist</p>
                    <p className="text-[11px] text-foreground-dim text-center max-w-[240px] leading-relaxed">
                      I help you refine your brand — voice, positioning, visual identity, and messaging.
                    </p>
                    <div className="mt-5 space-y-1.5 w-full max-w-[260px]">
                      {[
                        studioStep === "voice" ? "How can I make the brand voice more distinctive?" :
                        studioStep === "personality" ? "What archetype fits this brand best?" :
                        studioStep === "positioning" ? "How should we position against competitors?" :
                        studioStep === "visual" ? "What color palette conveys our brand values?" :
                        studioStep === "messaging" ? "Help me sharpen the value proposition" :
                        "Review my brand brief and suggest improvements",
                        "What's missing from the brand identity?",
                        "Update the brand description",
                      ].map((q, i) => (
                        <button key={i} onClick={() => send(q)} className="w-full text-left px-3 py-2 border border-border-subtle text-[11px] text-foreground-muted hover:text-foreground hover:border-border transition-colors">
                          {q}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-[13px] text-foreground-muted mb-1.5">Domain agent ready</p>
                    <p className="text-[11px] text-foreground-dim text-center max-w-[240px] leading-relaxed">
                      Ask questions, generate content, or manage your brand knowledge.
                    </p>
                    <div className="flex items-center gap-4 mt-5 text-[10px] font-mono text-foreground-dim">
                      <span className="flex items-center gap-1.5">
                        <span className="w-[5px] h-[5px] bg-success shrink-0" />
                        {domainSlug}
                      </span>
                      <span style={{ color: domainColor }}>@</span>
                      <span className="text-foreground-muted">agent</span>
                      <span style={{ color: domainColor }}>/</span>
                      <span className="text-foreground-muted">keyword</span>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
                {/* Orchestrator system prompt — shown as agent message (panel mode only) */}
                {systemPrompt && messages.length === 0 && !isCanvas && (
                  <div className="max-w-[95%]">
                    <div className="bg-background border border-warning/30 border-l-2 border-l-warning px-3.5 py-3">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-1.5 h-1.5 bg-warning animate-pulse" />
                        <span className="text-[9px] font-mono text-warning uppercase tracking-wider">Input needed</span>
                      </div>
                      <p className="text-[13px] text-foreground leading-relaxed">{systemPrompt}</p>
                      <p className="text-[10px] text-foreground-dim mt-2">Type your answer below ↓</p>
                    </div>
                  </div>
                )}
                {messages.map(msg => (
                  <div key={msg.id}>
                    {/* ── User message ─────────────────────────────── */}
                    {msg.role === "user" && (
                      <div className="flex justify-end">
                        <div className="max-w-[85%] bg-foreground text-background px-3.5 py-2.5">
                          <p className="text-[13px] leading-relaxed">{msg.content}</p>
                          <span className="block text-[9px] font-mono opacity-40 mt-1.5 text-right">
                            {new Date(msg.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* ── Assistant message ────────────────────────── */}
                    {msg.role === "assistant" && (
                      <div className="max-w-[95%]">
                        {/* Activity pipeline */}
                        {msg.activities && msg.activities.length > 0 && (
                          <div className={cn("bg-background border border-border px-3.5 py-3", msg.content && !msg.streaming && "border-b-0")}>
                            <div className="flex items-center justify-between mb-2.5">
                              <div className="flex items-center gap-2">
                                {msg.streaming
                                  ? <div className="w-2 h-2 bg-primary animate-pulse" />
                                  : <div className="w-2 h-2 bg-success" />
                                }
                                <span className="text-[10px] font-mono text-foreground-muted uppercase tracking-wider">
                                  {msg.streaming ? "Processing" : `${msg.activities.length} operations`}
                                </span>
                                <LiveTimer startTs={msg.startTs ?? msg.ts} running={!!msg.streaming} />
                              </div>
                              {msg.tokens && (msg.tokens.input + msg.tokens.output) > 0 && (
                                <span className={cn("text-[9px] font-mono tabular-nums", msg.streaming ? "text-primary/60" : "text-foreground-dim")}>
                                  {(msg.tokens.input + msg.tokens.output).toLocaleString()} tkn
                                </span>
                              )}
                            </div>

                            {/* Collapsed old steps */}
                            {msg.activities.length > 4 && (
                              <div className="flex items-center gap-2 mb-2 pl-0.5">
                                <div className="flex gap-[3px]">
                                  {msg.activities.slice(0, -4).map((a, i) => (
                                    <div key={i} className="w-1.5 h-1.5 opacity-30" style={{ backgroundColor: STEP_COLORS[a.type] ?? "#71717A" }} />
                                  ))}
                                </div>
                                <span className="text-[9px] font-mono text-foreground-dim">{msg.activities.length - 4} completed</span>
                              </div>
                            )}

                            {/* Recent steps */}
                            <div className="flex flex-col gap-2">
                              {(msg.activities.length > 4 ? msg.activities.slice(-4) : msg.activities).map((act, i) => {
                                const isRunning = act.status === "running";
                                return (
                                  <div key={`${act.type}-${act.ts}-${i}`} className="flex items-center gap-2.5">
                                    <div className={cn("shrink-0", isRunning ? "opacity-100" : "opacity-50")}>
                                      <StepShape type={act.type} running={isRunning} />
                                    </div>
                                    <span className={cn(
                                      "text-[11px] font-mono",
                                      isRunning ? "text-foreground" : "text-foreground-muted",
                                    )}>
                                      {act.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Streaming with no activities yet */}
                        {msg.streaming && (!msg.activities || msg.activities.length === 0) && (
                          <div className="bg-background border border-border px-3.5 py-3 flex items-center gap-2.5">
                            <IconLoader size={10} className="animate-spin text-foreground-muted" />
                            <span className="text-[11px] font-mono text-foreground-muted">Connecting…</span>
                          </div>
                        )}

                        {/* Message content */}
                        {!msg.streaming && msg.content && (
                          <div className="bg-background border border-border px-3.5 py-3">
                            <RunwayAwareContent
                              msgId={msg.id}
                              content={msg.content}
                              structured={msg.structured}
                              brandName={brandName || domainName}
                              keywordValues={keywordValues}
                              keywordStatuses={keywordStatuses as Record<string, KeywordStatus>}
                              keywordTitles={keywordTitles}
                              domainColor={domainColor}
                              cardState={cardStates[msg.id]}
                              onCardAction={(update) => {
                                setCardStates(prev => ({ ...prev, [msg.id]: { ...prev[msg.id], ...update } }));
                              }}
                              onSendReply={send}
                            />
                          </div>
                        )}

                        {/* Changes saved */}
                        {!msg.streaming && msg.activities && (() => {
                          const writes = msg.activities.filter(a => a.changeData);
                          if (writes.length === 0) return null;
                          const grouped: Record<string, number> = {};
                          for (const w of writes) { const t = w.changeData!.tool; grouped[t] = (grouped[t] ?? 0) + 1; }
                          return (
                            <div className="px-3.5 py-2 border border-t-0 border-success/20 bg-success/[0.04]">
                              <div className="flex items-center gap-2">
                                <svg width="8" height="8" viewBox="0 0 8 8" className="text-success shrink-0">
                                  <path d="M1 4l2 2 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" />
                                </svg>
                                <span className="text-[10px] font-mono text-success">
                                  {writes.length} change{writes.length > 1 ? "s" : ""} saved
                                </span>
                                <div className="flex gap-1.5 ml-auto">
                                  {Object.entries(grouped).map(([tool, count]) => (
                                    <span key={tool} className="text-[9px] font-mono text-foreground-dim">
                                      {tool.replace(/_/g, " ")}{count > 1 ? ` ×${count}` : ""}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Footer meta */}
                        {!msg.streaming && (
                          <div className="flex items-center gap-3 mt-1.5 px-1">
                            <span className="text-[9px] font-mono text-foreground-dim tabular-nums">
                              {new Date(msg.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            {msg.processingMs ? (
                              <span className="text-[9px] font-mono text-foreground-dim tabular-nums">
                                {msg.processingMs < 1000 ? `${msg.processingMs}ms` : `${(msg.processingMs / 1000).toFixed(1)}s`}
                              </span>
                            ) : null}
                            {msg.tokens && (msg.tokens.input + msg.tokens.output) > 0 && (
                              <span className="text-[9px] font-mono text-foreground-dim tabular-nums">
                                {msg.tokens.input.toLocaleString()}↓ {msg.tokens.output.toLocaleString()}↑
                              </span>
                            )}
                            {msg.activities && msg.activities.length > 0 && (
                              <div className="flex items-center gap-[3px] ml-auto">
                                {msg.activities.map((a, i) => (
                                  <div key={i} className="opacity-50"><StepShape type={a.type} /></div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </>
            )}
           </div>
          </div>

          {/* Composer */}
          <div className="border-t border-border bg-background px-4 py-3.5 shrink-0">
            <div className={isCanvas ? "max-w-[700px] mx-auto" : undefined}>
              <ChatCommandInput
                onSend={send}
                sending={sending}
                placeholder={isCanvas && activeSection === "runway"
                  ? (messages.length === 0 ? "What do you want to execute?" : "Continue the conversation...")
                  : activeSection === "studio"
                    ? (messages.length === 0 ? "Ask about your brand identity…" : "Refine your brand…")
                    : "Ask the domain agent…"
                }
                keywords={commandKeywords}
                agents={commandAgents}
                domainColor={domainColor}
              />
            </div>
          </div>
        </>
      )}

      {/* ── History (panel mode only — canvas uses external history) ── */}
      {!isCanvas && panelTab === "history" && (
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 pt-4 pb-2 text-os-title-sm text-foreground-muted">CONVERSATIONS</div>
          {loadingConvs ? (
            <div className="flex items-center justify-center py-8"><IconLoader size={12} className="animate-spin text-foreground-dim" /></div>
          ) : conversations.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <div className="w-8 h-8 border border-border grid place-items-center mx-auto mb-3">
                <IconMessageSquare size={14} strokeWidth={1.5} className="text-foreground-dim" />
              </div>
              <p className="text-[12px] text-foreground-muted">No conversations yet</p>
              <p className="text-[10px] font-mono text-foreground-dim mt-1">Send a message to start</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {conversations.map(conv => (
                <div
                  key={conv.id}
                  className={cn(
                    "group flex items-center px-4 py-3 transition-colors border-l-2 border-b border-b-border-subtle",
                    activeConvId === conv.id
                      ? "border-l-foreground bg-surface-raised"
                      : "border-l-transparent hover:bg-surface",
                  )}
                >
                  <button onClick={() => selectConversation(conv.id)} className="flex-1 text-left min-w-0">
                    <div className={cn("text-[13px] truncate", activeConvId === conv.id ? "text-foreground" : "text-foreground-muted")}>
                      {conv.title}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono text-foreground-dim">{conv.message_count} messages</span>
                      <span className="text-[10px] font-mono text-foreground-dim">
                        {new Date(conv.updated_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                    className="shrink-0 ml-2 p-1.5 text-transparent group-hover:text-foreground-dim hover:!text-error transition-colors"
                    title="Delete conversation"
                  >
                    <IconTrash size={12} strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// RUNWAY-AWARE CONTENT RENDERER
// Detects ```runway-*``` fenced blocks and renders interactive RunwayCards.
// Falls back to ChatMessageRenderer for everything else.
// ═══════════════════════════════════════════════════════════════════════════════

const CARD_REGEX = /```runway-(plan|approval|input|task|path|summary)\s*\n([\s\S]*?)```/g;

type KeywordStatus = "approved" | "missing" | "changed" | "default";

interface RunwayAwareContentProps {
  msgId: string;
  content: string;
  structured?: StructuredResponse | null;
  brandName?: string;
  keywordValues?: { value: string; field: string }[];
  keywordStatuses?: Record<string, KeywordStatus>;
  keywordTitles?: string[];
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

function RunwayAwareContent({
  msgId, content, structured, brandName, keywordValues, keywordStatuses,
  keywordTitles, domainColor, cardState, onCardAction, onSendReply,
}: RunwayAwareContentProps) {
  // Check for runway card blocks
  const matches = [...content.matchAll(CARD_REGEX)];

  if (matches.length === 0) {
    // No cards — render as normal chat message
    return (
      <ChatMessageRenderer
        content={content}
        role="assistant"
        brandName={brandName}
        keywordValues={keywordValues}
        keywordStatuses={keywordStatuses as Record<string, KeywordStatus>}
        keywordTitles={keywordTitles}
        structured={structured}
      />
    );
  }

  // Split content into text segments and card blocks
  const segments: Array<{ type: "text" | "card"; content: string; cardType?: string; cardData?: Record<string, unknown> }> = [];
  let lastIdx = 0;

  for (const match of matches) {
    const matchIdx = match.index ?? 0;
    if (matchIdx > lastIdx) {
      segments.push({ type: "text", content: content.slice(lastIdx, matchIdx) });
    }
    try {
      const cardData = JSON.parse(match[2]);
      segments.push({ type: "card", content: match[0], cardType: match[1], cardData });
    } catch {
      segments.push({ type: "text", content: match[0] });
    }
    lastIdx = matchIdx + match[0].length;
  }
  if (lastIdx < content.length) {
    segments.push({ type: "text", content: content.slice(lastIdx) });
  }

  return (
    <div className="space-y-3">
      {segments.map((seg, i) => {
        if (seg.type === "text" && seg.content.trim()) {
          return (
            <ChatMessageRenderer
              key={i}
              content={seg.content}
              role="assistant"
              brandName={brandName}
              keywordValues={keywordValues}
              keywordStatuses={keywordStatuses as Record<string, KeywordStatus>}
              keywordTitles={keywordTitles}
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
