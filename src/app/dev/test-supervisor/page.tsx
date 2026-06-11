"use client";

import { useState, useRef } from "react";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

interface AgentEvent {
  type: string;
  ts: number;
  data?: Record<string, unknown>;
  __layer?: string;
  __task_id?: string;
}

interface SupervisorState {
  status: string;
  active_goal: string;
  task_queue: unknown[];
  in_progress: unknown[];
  completed: unknown[];
  blocked: unknown[];
  memory_snapshot: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const WORKSPACE_ID = "69caa8bd2aa0d22ac486a11d";
const DOMAIN_SLUG  = "brand-identity";

const PRESET_GOALS = [
  "Define the brand voice and tone guidelines for Vepartment's external communications",
  "Audit the current visual identity system and flag any inconsistencies with brand guidelines",
  "Create a verbal identity framework including taglines, naming conventions, and messaging hierarchy",
];

const EVENT_COLORS: Record<string, string> = {
  LLM_CALLED:        "text-foreground-dim",
  LLM_RESPONDED:     "text-foreground-muted",
  PROMPT_ASSEMBLED:  "text-foreground-muted",
  SCOPE_CHECKED:     "text-foreground-dim",
  TOOL_CALLED:       "text-warning",
  TOOL_RESULT:       "text-foreground-muted",
  GATE_CHECKED:      "text-foreground-dim",
  AWAITING_APPROVAL: "text-warning",
  EVALUATION:        "text-foreground-muted",
  RETRY:             "text-warning",
  COMPLETE:          "text-success",
  ESCALATE:          "text-error",
  ERROR:             "text-error",
};

const LAYER_COLORS: Record<string, string> = {
  foundation:  "text-primary",
  strategy:    "text-warning",
  execution:   "text-foreground",
  monitoring:  "text-foreground-muted",
  growth:      "text-success",
  innovation:  "text-primary/70",
};

// ── Event row ─────────────────────────────────────────────────────────────────

function EventRow({ event, index }: { event: AgentEvent; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const color = EVENT_COLORS[event.type] ?? "text-foreground";
  const layerColor = event.__layer ? (LAYER_COLORS[event.__layer] ?? "text-foreground-dim") : "text-foreground-dim";
  const ts = new Date(event.ts).toISOString().slice(11, 23);
  const hasData = event.data && Object.keys(event.data).length > 0;

  return (
    <div
      className={cn(
        "border-b border-border/40 px-3 py-1.5 font-mono text-body-sm",
        event.type === "ERROR" || event.type === "ESCALATE" ? "bg-error/5" : "",
        event.type === "COMPLETE" ? "bg-success/5" : "",
      )}
    >
      <div
        className={cn("flex items-start gap-3 cursor-pointer select-none", hasData && "hover:opacity-80")}
        onClick={() => hasData && setExpanded(v => !v)}
      >
        <span className="text-foreground-dim text-label-sm w-8 shrink-0 tabular-nums">{String(index + 1).padStart(3, "0")}</span>
        <span className="text-foreground-dim text-label-sm w-28 shrink-0 tabular-nums">{ts}</span>
        <span className={cn("w-36 shrink-0 text-label-sm uppercase tracking-widest", color)}>{event.type}</span>
        <span className={cn("w-24 shrink-0 text-label-sm", layerColor)}>{event.__layer ?? "—"}</span>
        <span className="text-foreground-dim text-label-sm truncate flex-1">
          {event.__task_id ? event.__task_id.slice(0, 24) : ""}
          {event.data?.phase ? ` [${event.data.phase}]` : ""}
          {event.data?.message ? ` ${String(event.data.message).slice(0, 60)}` : ""}
          {event.data?.reason ? ` ${String(event.data.reason).slice(0, 60)}` : ""}
          {event.data?.preview ? ` "${String(event.data.preview).slice(0, 50)}…"` : ""}
          {event.type === "EVALUATION" ? ` pass=${event.data?.pass} conf=${event.data?.confidence}` : ""}
          {event.type === "LLM_RESPONDED" ? ` ${event.data?.tokens}t ${event.data?.latency_ms}ms` : ""}
          {event.type === "COMPLETE" && event.data?.tasks ? ` ${event.data.tasks} tasks planned` : ""}
          {event.type === "COMPLETE" && event.data?.confidence ? ` conf=${event.data.confidence}` : ""}
        </span>
        {hasData && (
          <span className="text-foreground-dim text-label-sm shrink-0">{expanded ? "▲" : "▼"}</span>
        )}
      </div>
      {expanded && hasData && (
        <pre className="mt-1 ml-[calc(2rem+7rem+9rem+6rem)] text-label-sm text-foreground-muted overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(event.data, null, 2)}
        </pre>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function TestSupervisorPage() {
  const [goal, setGoal] = useState(PRESET_GOALS[0]);
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [state, setState] = useState<SupervisorState | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<string>("idle");
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // ── Submit goal ─────────────────────────────────────────────────────────────
  async function submitGoal() {
    if (!goal.trim() || running) return;

    setEvents([]);
    setState(null);
    setError(null);
    setPhase("starting");
    setRunning(true);

    const abort = new AbortController();
    abortRef.current = abort;

    try {
      const res = await fetch(`/api/supervisor/${DOMAIN_SLUG}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, workspace_id: WORKSPACE_ID, agency_level: 1, stream: true }),
        signal: abort.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? `HTTP ${res.status}`);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No response body");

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
            const evt = JSON.parse(line) as AgentEvent;
            setEvents(prev => {
              const next = [...prev, evt];
              // Auto-scroll
              requestAnimationFrame(() => {
                if (logRef.current) {
                  logRef.current.scrollTop = logRef.current.scrollHeight;
                }
              });
              return next;
            });

            if (evt.data?.phase) setPhase(String(evt.data.phase));
            if (evt.type === "COMPLETE" && !evt.__layer) setPhase("complete");
            if (evt.type === "ESCALATE")               setPhase("escalated");
            if (evt.type === "ERROR")                  setPhase("error");
          } catch {
            // skip malformed line
          }
        }
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        setError(e instanceof Error ? e.message : "Unknown error");
        setPhase("error");
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  }

  // ── Fetch current state ─────────────────────────────────────────────────────
  async function fetchState() {
    try {
      const res = await fetch(
        `/api/supervisor/${DOMAIN_SLUG}?workspace_id=${WORKSPACE_ID}`,
      );
      const data = await res.json();
      setState(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "State fetch failed");
    }
  }

  // ── Stop ────────────────────────────────────────────────────────────────────
  function stop() {
    abortRef.current?.abort();
    setRunning(false);
    setPhase("aborted");
  }

  // ── Stats ───────────────────────────────────────────────────────────────────
  const stats = {
    total:    events.length,
    complete: events.filter(e => e.type === "COMPLETE").length,
    llm:      events.filter(e => e.type === "LLM_RESPONDED").length,
    tools:    events.filter(e => e.type === "TOOL_CALLED").length,
    errors:   events.filter(e => e.type === "ERROR" || e.type === "ESCALATE").length,
    retries:  events.filter(e => e.type === "RETRY").length,
    tokens:   events
      .filter(e => e.type === "LLM_RESPONDED" && typeof e.data?.tokens === "number")
      .reduce((acc, e) => acc + (e.data?.tokens as number), 0),
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-mono flex flex-col">

      {/* Header */}
      <div className="border-b border-border px-6 py-3 flex items-center gap-4">
        <div>
          <p className="text-os-title-sm text-foreground-dim uppercase tracking-widest">DEV — STEP 10</p>
          <h1 className="text-module-md text-foreground">Supervisor End-to-End Test</h1>
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2">
          <span className="text-label-sm text-foreground-dim">domain:</span>
          <span className="text-label-sm text-primary">{DOMAIN_SLUG}</span>
        </div>
        <div
          className={cn(
            "text-label-sm uppercase tracking-widest px-2 py-0.5 border",
            phase === "complete"  ? "border-success/40 text-success" :
            phase === "escalated" ? "border-error/40 text-error" :
            phase === "error"     ? "border-error/40 text-error" :
            running               ? "border-primary/40 text-primary" :
                                    "border-border text-foreground-dim",
          )}
        >
          {phase}
        </div>
      </div>

      {/* Goal input */}
      <div className="border-b border-border px-6 py-4 space-y-3">
        <div className="flex gap-2">
          <textarea
            value={goal}
            onChange={e => setGoal(e.target.value)}
            disabled={running}
            rows={2}
            className={cn(
              "flex-1 bg-surface border border-border px-3 py-2 text-body-md text-foreground",
              "focus:outline-none focus:border-primary resize-none",
              "disabled:opacity-50",
            )}
            placeholder="Enter a brand identity goal…"
          />
          <div className="flex flex-col gap-1">
            <button
              onClick={submitGoal}
              disabled={running || !goal.trim()}
              className={cn(
                "border border-primary text-primary px-4 py-2 text-body-sm",
                "hover:bg-primary/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors",
              )}
            >
              {running ? "Running…" : "▶ Run"}
            </button>
            {running && (
              <button
                onClick={stop}
                className="border border-error/60 text-error px-4 py-2 text-body-sm hover:bg-error/10"
              >
                ■ Stop
              </button>
            )}
          </div>
        </div>

        {/* Preset goals */}
        <div className="flex gap-2 flex-wrap">
          {PRESET_GOALS.map((g, i) => (
            <button
              key={i}
              onClick={() => setGoal(g)}
              disabled={running}
              className={cn(
                "text-label-sm border px-2 py-1 transition-colors disabled:opacity-40",
                goal === g
                  ? "border-primary/40 text-primary"
                  : "border-border text-foreground-dim hover:border-border-subtle hover:text-foreground-muted",
              )}
            >
              Preset {i + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Stats bar */}
      <div className="border-b border-border px-6 py-2 flex gap-6">
        {[
          { label: "Events",   value: stats.total },
          { label: "LLM calls", value: stats.llm },
          { label: "Completes", value: stats.complete },
          { label: "Tools",    value: stats.tools },
          { label: "Retries",  value: stats.retries },
          { label: "Errors",   value: stats.errors },
          { label: "Tokens",   value: stats.tokens },
        ].map(({ label, value }) => (
          <div key={label} className="flex items-baseline gap-1.5">
            <span className="text-label-sm text-foreground-dim uppercase tracking-widest">{label}</span>
            <span className={cn(
              "text-data-md tabular-nums",
              label === "Errors" && value > 0 ? "text-error" :
              label === "Completes" && value > 0 ? "text-success" :
              "text-foreground",
            )}>{value}</span>
          </div>
        ))}
      </div>

      {/* Error banner */}
      {error && (
        <div className="border-b border-error/40 bg-error/5 px-6 py-3">
          <span className="text-label-sm text-error uppercase tracking-widest mr-2">Error</span>
          <span className="text-body-sm text-foreground">{error}</span>
        </div>
      )}

      {/* Event log */}
      <div className="flex flex-1 min-h-0">
        <div ref={logRef} className="flex-1 overflow-y-auto">
          {events.length === 0 && !running && (
            <div className="p-6 text-foreground-dim text-body-sm">
              No events yet. Submit a goal to run the full pipeline.
            </div>
          )}
          {/* Column headers */}
          {events.length > 0 && (
            <div className="sticky top-0 bg-background border-b border-border px-3 py-1 flex gap-3 text-label-sm text-foreground-dim uppercase tracking-widest">
              <span className="w-8 shrink-0">#</span>
              <span className="w-28 shrink-0">Time</span>
              <span className="w-36 shrink-0">Event</span>
              <span className="w-24 shrink-0">Layer</span>
              <span className="flex-1">Details</span>
            </div>
          )}
          {events.map((e, i) => (
            <EventRow key={i} event={e} index={i} />
          ))}
          {running && (
            <div className="px-3 py-2 text-label-sm text-primary animate-pulse">
              ● streaming…
            </div>
          )}
        </div>

        {/* State panel */}
        <div className="w-72 border-l border-border flex flex-col">
          <div className="border-b border-border px-4 py-2 flex items-center justify-between">
            <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Supervisor State</span>
            <button
              onClick={fetchState}
              className="text-label-sm text-primary hover:text-primary/80"
            >
              Refresh
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {!state && (
              <p className="text-body-sm text-foreground-dim">Click Refresh after running.</p>
            )}
            {state && (
              <>
                <div>
                  <p className="text-label-sm text-foreground-dim uppercase tracking-widest mb-1">Status</p>
                  <p className={cn(
                    "text-data-md",
                    state.status === "completed" ? "text-success" :
                    state.status === "blocked"   ? "text-error" :
                    state.status === "running"   ? "text-primary" :
                    "text-foreground",
                  )}>{state.status}</p>
                </div>
                <div>
                  <p className="text-label-sm text-foreground-dim uppercase tracking-widest mb-1">Active Goal</p>
                  <p className="text-body-sm text-foreground">{state.active_goal || "—"}</p>
                </div>
                {[
                  { label: "Queue",       items: state.task_queue },
                  { label: "In Progress", items: state.in_progress },
                  { label: "Completed",   items: state.completed },
                  { label: "Blocked",     items: state.blocked },
                ].map(({ label, items }) => (
                  <div key={label}>
                    <p className="text-label-sm text-foreground-dim uppercase tracking-widest mb-1">
                      {label} <span className="text-foreground">{items.length}</span>
                    </p>
                    {items.map((t, i) => {
                      const task = t as Record<string, unknown>;
                      return (
                        <div key={i} className="border border-border p-2 mb-1">
                          <p className="text-label-sm text-foreground truncate">{String(task.task ?? "").slice(0, 50)}</p>
                          <p className="text-label-sm text-foreground-dim">{String(task.layer ?? "")} · {String(task.status ?? "")}</p>
                        </div>
                      );
                    })}
                  </div>
                ))}
                {state.memory_snapshot && (
                  <div>
                    <p className="text-label-sm text-foreground-dim uppercase tracking-widest mb-1">Memory</p>
                    <pre className="text-label-sm text-foreground-dim whitespace-pre-wrap">{state.memory_snapshot}</pre>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
