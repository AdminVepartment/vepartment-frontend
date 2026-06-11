"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import {
  IconLoader, IconTrendingUp, IconTrendingDown, IconMinus, IconAlertTriangle, IconAlertCircle,
  IconCheckCircle, IconShield, IconZap, IconTarget, IconActivity,
  IconBot, IconCalendar, IconFileText, IconMessageSquare,
} from "@/components/icons";
import type { DashboardAgent } from "@/app/dashboard/dashboard-context";
import { LAYER_META, type LayerSlug } from "@/lib/knowledge/layers";
import type { KnowledgeGraphState } from "@/lib/knowledge-graph-store";
import { RadarChart, type RadarDimension } from "@/components/ui/radar-chart";
import { evaluateBrandNotifications } from "@/lib/brand-notifications";
import { useNotifications } from "@/lib/notification-store";
import { MarkdownRenderer } from "@/components/chat/MarkdownRenderer";
import { IconLightbulb, IconRefresh } from "@/components/icons";

// ── Types ───────────────────────────────────────────────────────────────────

type Section = "overview" | "health" | "agents" | "growth" | "innovation";

interface UsageSnapshot {
  total_tokens: number;
  chat: { message_count: number; conversations: number };
  agents: { total_runs: number; total_cost: number };
}

interface BrandIndicator {
  id: string; label: string; description: string; score: number; color: string; formula?: string;
}

interface MetricsData {
  radar: Array<RadarDimension & { source: string }>;
  kpis: Array<{ id: string; label: string; value: number; unit: string }>;
  brand_indicators: BrandIndicator[];
  overall_score: number;
  approved_concepts: string[];
  has_monitoring_data: boolean;
}

interface DomainDashboardProps {
  domain: { id: string; name: string; slug: string; status: string };
  domainColor: string;
  agents: DashboardAgent[];
  presetCode?: string;
  presetConcepts?: string[];
  kg: KnowledgeGraphState;
  onSwitchTab: (tab: string) => void;
  /** Hide internal sidebar — used when parent already provides navigation */
  hideSidebar?: boolean;
}

// ── Agent Conversation View ─────────────────────────────────────────────────

// ── API Error Component ─────────────────────────────────────────────────────

function ApiError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  // Detect error type from message
  const isCredit = /credit|insufficient|balance|quota|usage.*limit/i.test(message);
  const isRateLimit = /rate.?limit|too many|429|try again later/i.test(message);
  const isApiKey = /api.?key|NO_API_KEY|unauthorized|authentication|invalid.*key/i.test(message);
  const isOverloaded = /overloaded|capacity|503|temporarily/i.test(message);
  const isTimeout = /timeout|timed? out|ETIMEDOUT/i.test(message);

  let icon = "⚠";
  let title = "Something went wrong";
  let description = message;
  let action = onRetry ? "Try again" : "";
  let actionHref = "";

  if (isCredit) {
    icon = "⊘";
    title = "API credits exhausted";
    description = "Your LLM provider account has run out of credits. Add credits to your provider account or switch to a different API key.";
    actionHref = "/dashboard/settings";
    action = "Manage API Keys";
  } else if (isRateLimit) {
    icon = "◷";
    title = "Rate limit reached";
    description = "Too many requests in a short period. The system allows 3 loops per hour per domain. Please wait a few minutes.";
    action = onRetry ? "Try again" : "";
  } else if (isApiKey) {
    icon = "⚷";
    title = "API key issue";
    description = "Your API key is missing, invalid, or expired. Update it in Settings.";
    actionHref = "/dashboard/settings";
    action = "Update API Key";
  } else if (isOverloaded) {
    icon = "◌";
    title = "Service temporarily unavailable";
    description = "The AI provider is currently overloaded. This usually resolves within a few minutes.";
    action = onRetry ? "Retry" : "";
  } else if (isTimeout) {
    icon = "◷";
    title = "Request timed out";
    description = "The operation took too long. This can happen with complex analyses. Try again or simplify the request.";
    action = onRetry ? "Retry" : "";
  }

  return (
    <div className="border border-error/20 bg-error/[0.03] p-4 space-y-3">
      <div className="flex items-start gap-3">
        <span className="text-[18px] text-error shrink-0 leading-none font-mono">{icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] text-foreground font-medium font-mono">{title}</p>
          <p className="text-[10px] text-foreground-muted mt-1 leading-relaxed">{description}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {actionHref ? (
          <a href={actionHref} className="text-[9px] font-mono text-primary border border-primary/30 px-3 py-1 hover:bg-primary/5 transition-colors">
            {action}
          </a>
        ) : action && onRetry ? (
          <button onClick={onRetry} className="text-[9px] font-mono text-foreground-muted border border-border px-3 py-1 hover:text-foreground hover:border-foreground-muted transition-colors">
            {action}
          </button>
        ) : null}
        <span className="text-[8px] font-mono text-foreground-dim/40 flex-1 text-right truncate">{message.slice(0, 80)}</span>
      </div>
    </div>
  );
}

const AGENT_COLORS: Record<string, string> = {
  collector: "#71717A",
  foundation: "#7B8494",
  strategy: "#6B8DAE",
  execution: "#B89B5E",
  monitoring: "#5A9E8F",
  growth: "#6A9E82",
  innovation: "#8B76A8",
  system: "#A1A1AA",
};

const AGENT_LABELS: Record<string, string> = {
  collector: "Data Collector",
  foundation: "Foundation Layer",
  strategy: "Strategy Layer",
  execution: "Execution Layer",
  monitoring: "Monitoring Layer",
  growth: "Growth Analyst",
  innovation: "Innovation Scout",
};

function AgentConversation({ steps, activeAgent }: {
  steps: Array<{ agent: string; role: string; content: string; status: "running" | "complete"; ts: number }>;
  activeAgent: string | null;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [steps]);

  // Determine which agent is the "lead" (growth or innovation) — appears on the right
  const leadAgent = steps.find(s => s.role !== "system" && (s.agent === "growth" || s.agent === "innovation"))?.agent;

  return (
    <div className="border border-border bg-background font-mono">
      <div className="px-4 py-2 border-b border-border flex items-center gap-2">
        {activeAgent
          ? <><div className="w-1.5 h-1.5 bg-primary animate-pulse" /><span className="text-[9px] text-foreground-dim uppercase tracking-wider">{AGENT_LABELS[activeAgent] ?? activeAgent} is speaking...</span></>
          : <><div className="w-1.5 h-1.5 bg-success" /><span className="text-[9px] text-foreground-dim uppercase tracking-wider">Conversation complete</span></>
        }
      </div>
      <div className="max-h-[500px] overflow-y-auto px-3 sm:px-4 py-3 space-y-3">
        {steps.filter(s => s.role !== "system" || s.content).map((step, i) => {
          const color = AGENT_COLORS[step.agent] ?? "#71717A";
          const label = AGENT_LABELS[step.agent] ?? step.agent;
          const isSystem = step.role === "system";
          const isLead = step.agent === leadAgent;

          if (step.role === "error") {
            return (
              <div key={`${step.agent}-${i}`}>
                <ApiError message={step.content} />
              </div>
            );
          }

          if (isSystem) {
            return (
              <div key={`${step.agent}-${i}`} className="flex justify-center">
                <p className="text-[8px] text-foreground-dim/60 bg-surface border border-border-subtle px-3 py-1">{step.content}</p>
              </div>
            );
          }

          return (
            <div key={`${step.agent}-${i}`} className={cn("flex gap-2.5", isLead && "flex-row-reverse")}>
              {/* Avatar */}
              <div className="w-6 h-6 flex items-center justify-center border shrink-0 mt-0.5" style={{ borderColor: `${color}40`, backgroundColor: `${color}08`, color }}>
                <span className="text-[7px] font-bold">{step.agent[0].toUpperCase()}</span>
              </div>
              {/* Bubble */}
              <div className={cn("max-w-[80%] min-w-0")}>
                <div className={cn("flex items-center gap-1.5 mb-0.5", isLead && "flex-row-reverse")}>
                  <span className="text-[8px] font-medium" style={{ color }}>{label}</span>
                  {step.status === "complete" && step.content && <span className="text-[7px] text-success">✓</span>}
                </div>
                {step.content ? (
                  <div className={cn(
                    "border px-3 py-2 text-[10px] leading-[1.6]",
                    isLead ? "border-primary/15 bg-primary/[0.02]" : "border-border-subtle/60 bg-surface/50",
                  )}>
                    <MarkdownRenderer content={step.content} className="font-mono" />
                    {step.status === "running" && <span className="inline-block w-1 h-3 bg-primary/60 animate-pulse ml-0.5" />}
                  </div>
                ) : step.status === "running" ? (
                  <div className={cn(
                    "border px-3 py-2 flex items-center gap-1.5",
                    isLead ? "border-primary/15 bg-primary/[0.02]" : "border-border-subtle/60 bg-surface/50",
                  )}>
                    <span className="text-[8px] text-foreground-dim/40">...</span>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    </div>
  );
}

// ── Proposal Cards ──────────────────────────────────────────────────────────

function ProposalCards({ proposals, onAction }: {
  proposals: Array<{ id: string; concept: string; conceptId?: string; content: string; score: string; keywords?: string[]; status: "pending" | "approved" | "rejected" | "saving" }>;
  onAction: (id: string, action: "approve" | "reject") => void;
}) {
  return (
    <div className="border border-border bg-background">
      <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
        <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Proposed Changes</span>
        <span className="text-[8px] font-mono text-foreground-dim">{proposals.filter(p => p.status === "pending").length} pending</span>
      </div>
      <div className="divide-y divide-border-subtle">
        {proposals.map(p => (
          <div key={p.id} className="px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] text-foreground font-medium truncate">{p.concept}</span>
                <span className="text-[8px] font-mono text-foreground-dim border border-border px-1.5 py-px shrink-0">{p.score}</span>
              </div>
              {p.status === "pending" && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => onAction(p.id, "approve")}
                    className="flex items-center gap-1 px-2.5 py-1 border border-success/40 text-success text-[9px] font-mono hover:bg-success/5 transition-colors">
                    <IconCheckCircle size={9} /> Approve
                  </button>
                  <button onClick={() => onAction(p.id, "reject")}
                    className="flex items-center gap-1 px-2.5 py-1 border border-error/40 text-error text-[9px] font-mono hover:bg-error/5 transition-colors">
                    Reject
                  </button>
                </div>
              )}
              {p.status === "saving" && <IconLoader size={10} className="animate-spin text-foreground-dim shrink-0" />}
              {p.status === "approved" && <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px shrink-0">APPROVED</span>}
              {p.status === "rejected" && <span className="text-[8px] font-mono text-error border border-error/30 px-1.5 py-px shrink-0">REJECTED</span>}
            </div>
            <div className={cn("border p-3 text-[11px] leading-relaxed", p.status === "rejected" ? "border-border-subtle bg-background opacity-50" : "border-border-subtle bg-surface")}>
              <MarkdownRenderer content={p.content} />
            </div>
            {p.keywords && p.keywords.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                <span className="text-[7px] font-mono text-foreground-dim/50 uppercase">Keywords:</span>
                {p.keywords.slice(0, 8).map(kw => (
                  <span key={kw} className="text-[7px] font-mono text-foreground-dim border border-border-subtle px-1 py-px">{kw}</span>
                ))}
                {p.keywords.length > 8 && <span className="text-[7px] font-mono text-foreground-dim/40">+{p.keywords.length - 8}</span>}
              </div>
            )}
            {p.conceptId && (
              <span className="text-[7px] font-mono text-foreground-dim/30">{p.conceptId}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Session History (Loop proposals + approvals) ────────────────────────────

function SessionHistory({ sessions, viewingId, onView }: {
  sessions: Array<{
    id: string; title: string; date: string; tags: string[];
    proposals: Array<{ concept: string; content: string; score: string }>;
    summary: string;
    conversation: Array<{ agent: string; role: string; content: string }>;
    approvals: Array<{ concept: string; action: "approve" | "reject"; timestamp: string }>;
  }>;
  viewingId: string | null;
  onView: (id: string | null) => void;
}) {
  if (sessions.length === 0) return null;

  return (
    <div className="border border-border bg-surface">
      <div className="px-4 py-2.5 border-b border-border flex items-center justify-between">
        <p className="text-os-title-sm text-foreground-dim">LOOP SESSIONS</p>
        <span className="text-[8px] font-mono text-foreground-dim">{sessions.length}</span>
      </div>
      <div className="divide-y divide-border-subtle">
        {sessions.map(s => {
          const isOpen = viewingId === s.id;
          const date = s.date ? new Date(s.date).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
          const proposalCount = s.proposals?.length ?? 0;
          const approvedCount = s.approvals?.filter(a => a.action === "approve").length ?? 0;
          const rejectedCount = s.approvals?.filter(a => a.action === "reject").length ?? 0;

          return (
            <div key={s.id}>
              <button onClick={() => onView(isOpen ? null : s.id)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-surface-raised transition-colors">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] text-foreground truncate">{s.title}</span>
                  {proposalCount > 0 && (
                    <span className="text-[8px] font-mono text-foreground-dim border border-border px-1.5 py-px shrink-0">{proposalCount} proposals</span>
                  )}
                  {approvedCount > 0 && (
                    <span className="text-[7px] font-mono text-success border border-success/30 px-1 py-px shrink-0">{approvedCount} approved</span>
                  )}
                  {rejectedCount > 0 && (
                    <span className="text-[7px] font-mono text-error border border-error/30 px-1 py-px shrink-0">{rejectedCount} rejected</span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] font-mono text-foreground-dim">{date}</span>
                  <span className="text-[9px] font-mono text-foreground-dim">{isOpen ? "▲" : "▼"}</span>
                </div>
              </button>
              {isOpen && (
                <div className="border-t border-border-subtle bg-background px-4 py-3 space-y-3">
                  {/* Summary */}
                  {s.summary && (
                    <div className="text-[10px] font-mono text-foreground-muted leading-relaxed">{s.summary}</div>
                  )}

                  {/* Proposals with approval status */}
                  {s.proposals && s.proposals.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">Proposals</p>
                      {s.proposals.map((p, i) => {
                        const approval = s.approvals?.find(a => a.concept === p.concept);
                        const isApproved = approval?.action === "approve";
                        const isRejected = approval?.action === "reject";

                        return (
                          <div key={i} className={cn("border p-3 space-y-1", isRejected ? "border-error/20 bg-error/[0.02] opacity-60" : isApproved ? "border-success/20 bg-success/[0.02]" : "border-border-subtle")}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] text-foreground font-medium font-mono">{p.concept}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[8px] font-mono text-foreground-dim border border-border px-1.5 py-px">{p.score}</span>
                                {isApproved && <span className="text-[7px] font-mono text-success border border-success/30 px-1.5 py-px">APPROVED</span>}
                                {isRejected && <span className="text-[7px] font-mono text-error border border-error/30 px-1.5 py-px">REJECTED</span>}
                                {!approval && <span className="text-[7px] font-mono text-foreground-dim border border-border px-1.5 py-px">PENDING</span>}
                              </div>
                            </div>
                            <p className="text-[9px] font-mono text-foreground-muted leading-relaxed">{p.content.slice(0, 200)}{p.content.length > 200 ? "..." : ""}</p>
                            {approval && (
                              <p className="text-[8px] font-mono text-foreground-dim/50">
                                {isApproved ? "✓" : "✗"} {new Date(approval.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Conversation log */}
                  {s.conversation && s.conversation.length > 0 && (
                    <details className="group">
                      <summary className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider cursor-pointer hover:text-foreground-muted">
                        Agent conversation ({s.conversation.length} turns) ▾
                      </summary>
                      <div className="mt-2 space-y-1.5 font-mono text-[9px]">
                        {s.conversation.map((turn, i) => (
                          <div key={i} className="flex gap-2">
                            <span className="shrink-0 w-20 text-right" style={{ color: AGENT_COLORS[turn.agent] ?? "#71717A" }}>
                              {AGENT_LABELS[turn.agent] ?? turn.agent}:
                            </span>
                            <span className="text-foreground-dim">{turn.content.slice(0, 150)}{turn.content.length > 150 ? "..." : ""}</span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Report History ──────────────────────────────────────────────────────────

function ReportHistory({ reports, viewingId, onView }: {
  reports: Array<{ id: string; label: string; content: string; date: string }>;
  viewingId: string | null;
  onView: (id: string | null) => void;
}) {
  if (reports.length === 0) return null;

  return (
    <div className="border border-border bg-surface">
      <div className="px-4 py-2.5 border-b border-border flex items-center justify-between">
        <p className="text-os-title-sm text-foreground-dim">PREVIOUS REPORTS</p>
        <span className="text-[8px] font-mono text-foreground-dim">{reports.length}</span>
      </div>
      <div className="divide-y divide-border-subtle">
        {reports.map(r => {
          const isOpen = viewingId === r.id;
          const date = r.date ? new Date(r.date).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
          return (
            <div key={r.id}>
              <button onClick={() => onView(isOpen ? null : r.id)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-left hover:bg-surface-raised transition-colors">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] text-foreground truncate">{r.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[9px] font-mono text-foreground-dim">{date}</span>
                  <span className="text-[9px] font-mono text-foreground-dim">{isOpen ? "▲" : "▼"}</span>
                </div>
              </button>
              {isOpen && (
                <div className="px-4 py-3 border-t border-border-subtle bg-background">
                  <MarkdownRenderer content={r.content} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function scoreColor(s: number) { return s >= 70 ? "text-success" : s >= 40 ? "text-warning" : "text-error"; }
function scoreBorder(s: number) { return s >= 70 ? "border-success/30" : s >= 40 ? "border-warning/30" : "border-error/30"; }

// ── Main Component ──────────────────────────────────────────────────────────

export function DomainDashboard({
  domain, domainColor, agents, presetCode, presetConcepts, kg, onSwitchTab, hideSidebar,
}: DomainDashboardProps) {
  const [section, setSection] = useState<Section>("overview");
  const [usage, setUsage] = useState<UsageSnapshot | null>(null);
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const notifFiredRef = useRef(false);
  const { add: addNotification } = useNotifications();

  // Load usage + metrics
  useEffect(() => {
    setLoadingMetrics(true);
    setLoadError(false);
    notifFiredRef.current = false;
    Promise.all([
      fetch(`/api/usage?domain_id=${domain.id}&period=30d`).then(r => r.json()).catch(() => null),
      fetch(`/api/dashboard/metrics?domain_id=${domain.id}&domain_slug=${domain.slug}`).then(r => r.json()).catch(() => null),
    ]).then(([u, m]) => {
      if (u) setUsage(u);
      if (m) setMetrics(m);
      if (!u && !m) setLoadError(true);
    }).finally(() => setLoadingMetrics(false));
  }, [domain.id, domain.slug]);

  // Push notifications when metrics change
  useEffect(() => {
    if (!metrics || !metrics.brand_indicators || notifFiredRef.current) return;
    notifFiredRef.current = true;

    const notifs = evaluateBrandNotifications(
      domain.slug,
      domain.name,
      metrics.brand_indicators,
      metrics.overall_score,
    );

    for (const n of notifs) {
      addNotification(n);
    }
  }, [metrics, domain.slug, domain.name, addNotification]);

  // Brief data
  const brief = kg.brief;
  const hasBrief = !!(brief?.brand_name);
  const approvedAssets = kg.assets.filter(a => a.status === "approved").length;

  // Agent status counts
  const activeAgents = agents.filter(a => a.status === "active").length;
  const totalAgents = agents.length;
  const layerCount = new Set(agents.map(a => a.layer)).size;

  // Completeness score
  const completenessItems = [
    { label: "Brief filled", done: hasBrief },
    { label: "Agents deployed", done: totalAgents > 0 },
    { label: "Studio content approved", done: approvedAssets > 0 },
    { label: "Chat conversations started", done: (usage?.chat.conversations ?? 0) > 0 },
  ];
  const completenessPct = Math.round((completenessItems.filter(i => i.done).length / completenessItems.length) * 100);

  // Report pipeline state
  interface AgentStep {
    agent: string;
    role: string;
    content: string;
    status: "running" | "complete";
    ts: number;
  }
  const [growthReport, setGrowthReport] = useState<string | null>(null);
  const [innovationReport, setInnovationReport] = useState<string | null>(null);
  const [generatingGrowth, setGeneratingGrowth] = useState(false);
  const [generatingInnovation, setGeneratingInnovation] = useState(false);
  const [growthSteps, setGrowthSteps] = useState<AgentStep[]>([]);
  const [innovationSteps, setInnovationSteps] = useState<AgentStep[]>([]);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);

  // Operational loop state — SEPARATED per type
  interface Proposal { id: string; concept: string; conceptId: string; content: string; score: string; keywords: string[]; status: "pending" | "approved" | "rejected" | "saving" }
  const [growthProposals, setGrowthProposals] = useState<Proposal[]>([]);
  const [innovationProposals, setInnovationProposals] = useState<Proposal[]>([]);

  // Previous reports + sessions
  interface SavedReport { id: string; label: string; content: string; date: string; type: string }
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [viewingReport, setViewingReport] = useState<string | null>(null);

  // Previous loop sessions
  interface LoopApproval { concept: string; action: "approve" | "reject"; timestamp: string }
  interface LoopSession { id: string; title: string; date: string; tags: string[]; proposals: Array<{ concept: string; content: string; score: string }>; summary: string; conversation: Array<{ agent: string; role: string; content: string }>; approvals: LoopApproval[] }
  const [savedSessions, setSavedSessions] = useState<LoopSession[]>([]);
  const [viewingSession, setViewingSession] = useState<string | null>(null);

  // Load saved reports + loop sessions when section opens
  useEffect(() => {
    if (section !== "growth" && section !== "innovation") return;
    setLoadingReports(true);

    const type = section;

    Promise.all([
      // Reports
      fetch(`/api/studio/assets?domain_id=${domain.id}&source_step=${type}`)
        .then(r => r.json()).catch(() => []),
      // Loop sessions
      fetch(`/api/artifacts?domain_id=${domain.id}&artifact_type=monitoring-summary&status=active`)
        .then(r => r.json()).catch(() => ({ artifacts: [] })),
    ]).then(([assets, artifactData]) => {
      if (Array.isArray(assets)) {
        setSavedReports(assets.map((a: Record<string, unknown>) => ({
          id: String(a._id ?? a.id ?? ""),
          label: String(a.label ?? "Report"),
          content: String(a.content ?? ""),
          date: String(a.created_at ?? a.updated_at ?? ""),
          type: String(a.source_step ?? type),
        })).filter((r: SavedReport) => r.content.length > 20));
      }
      const artifacts = artifactData?.artifacts ?? (Array.isArray(artifactData) ? artifactData : []);
      setSavedSessions(
        (artifacts as Array<Record<string, unknown>>)
          .filter(a => (a.tags as string[] | undefined)?.includes(type))
          .map(a => ({
            id: String(a._id ?? a.kid ?? ""),
            title: String(a.title ?? "Loop session"),
            date: String(a.created_at ?? ""),
            tags: (a.tags as string[]) ?? [],
            proposals: (a as Record<string, unknown>).proposals as LoopSession["proposals"] ?? [],
            summary: String((a as Record<string, unknown>).summary ?? ""),
            conversation: ((a as Record<string, unknown>).conversation as LoopSession["conversation"]) ?? [],
            approvals: ((a as Record<string, unknown>).approvals as LoopApproval[]) ?? [],
          }))
      );
    }).finally(() => setLoadingReports(false));
  }, [section, domain.id]);
  const [loopRunning, setLoopRunning] = useState<"growth" | "innovation" | null>(null);
  const [growthLoopSteps, setGrowthLoopSteps] = useState<AgentStep[]>([]);
  const [innovationLoopSteps, setInnovationLoopSteps] = useState<AgentStep[]>([]);
  const [growthLoopMeta, setGrowthLoopMeta] = useState<{ domainId: string; wsId: string; deptId: string; sessionId?: string } | null>(null);
  const [innovationLoopMeta, setInnovationLoopMeta] = useState<{ domainId: string; wsId: string; deptId: string; sessionId?: string } | null>(null);
  const [domainRecommendation, setDomainRecommendation] = useState<string | null>(null);

  const [seedingKnowledge, setSeedingKnowledge] = useState(false);
  const [seedResult, setSeedResult] = useState<{ generated: number; total: number } | null>(null);

  // Seed knowledge — generate content for all concepts from brief
  async function seedKnowledge() {
    setSeedingKnowledge(true);
    setSeedResult(null);
    try {
      const res = await fetch(`/api/domain/${domain.slug}/seed-knowledge`, { method: "POST" });
      const data = await res.json();
      if (res.ok) setSeedResult({ generated: data.generated, total: data.total });
    } catch { /* */ }
    finally { setSeedingKnowledge(false); }
  }

  // Generate report — stream agent conversation live
  async function generateReport(type: "growth" | "innovation") {
    const setter = type === "growth" ? setGrowthReport : setInnovationReport;
    const stepsSetter = type === "growth" ? setGrowthSteps : setInnovationSteps;
    const setLoading = type === "growth" ? setGeneratingGrowth : setGeneratingInnovation;
    setLoading(true);
    setter(null);
    stepsSetter([]);
    try {
      const res = await fetch(`/api/domain/${domain.slug}/generate-report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setter(`Error: ${err.message || err.error || "Pipeline failed"}`);
        return;
      }
      const reader = res.body?.getReader();
      if (!reader) { setter("Error: No stream"); return; }
      const dec = new TextDecoder();
      let buf = "";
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
            if (evt.type === "STEP") {
              setActiveAgent(evt.status === "running" ? evt.agent : null);
              if (evt.status === "running") {
                stepsSetter(prev => [...prev,
                  { agent: evt.agent, role: "system", content: evt.label || `${evt.agent} processing...`, status: "running", ts: Date.now() },
                  { agent: evt.agent, role: evt.agent, content: "", status: "running", ts: Date.now() + 1 },
                ]);
              } else {
                stepsSetter(prev => prev.map(s => s.agent === evt.agent ? { ...s, status: "complete" } : s));
              }
            }
            if (evt.type === "TOKEN") {
              // Append token to the last message from this agent
              stepsSetter(prev => {
                const idx = prev.findLastIndex(s => s.agent === evt.agent && s.role !== "system");
                if (idx === -1) return prev;
                const updated = [...prev];
                updated[idx] = { ...updated[idx], content: updated[idx].content + evt.text };
                return updated;
              });
            }
            if (evt.type === "MSG") {
              stepsSetter(prev => [...prev, { agent: evt.agent, role: "system", content: evt.content, status: "complete", ts: Date.now() }]);
            }
            if (evt.type === "REPORT") {
              setter(evt.content);
            }
            if (evt.type === "ERROR") {
              setter(`Error: ${evt.message}`);
            }
          } catch { /* skip */ }
        }
      }
    } catch {
      setter("Error: Could not reach the report pipeline.");
    } finally {
      setLoading(false);
      setActiveAgent(null);
    }
  }

  // Run operational loop — agents converse and propose changes
  async function runLoop(type: "growth" | "innovation") {
    const stepsSetter = type === "growth" ? setGrowthLoopSteps : setInnovationLoopSteps;
    const proposalsSetter = type === "growth" ? setGrowthProposals : setInnovationProposals;
    const metaSetter = type === "growth" ? setGrowthLoopMeta : setInnovationLoopMeta;
    setLoopRunning(type);
    stepsSetter([]);
    proposalsSetter([]);
    metaSetter(null);
    if (type === "innovation") setDomainRecommendation(null);
    try {
      const res = await fetch(`/api/domain/${domain.slug}/run-loop`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type }),
      });
      if (!res.ok) return;
      const reader = res.body?.getReader();
      if (!reader) return;
      const dec = new TextDecoder();
      let buf = "";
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
            if (evt.type === "SYSTEM") {
              stepsSetter(prev => [...prev, { agent: "system", role: "system", content: evt.content, status: "complete", ts: Date.now() }]);
            }
            if (evt.type === "STEP") {
              setActiveAgent(evt.status === "running" ? evt.agent : null);
              if (evt.status === "running") {
                stepsSetter(prev => [...prev,
                  { agent: evt.agent, role: evt.agent, content: "", status: "running", ts: Date.now() },
                ]);
              } else {
                stepsSetter(prev => prev.map(s => s.agent === evt.agent ? { ...s, status: "complete" } : s));
              }
            }
            if (evt.type === "TOKEN") {
              stepsSetter(prev => {
                const idx = prev.findLastIndex(s => s.agent === evt.agent && s.role !== "system");
                if (idx === -1) return prev;
                const updated = [...prev];
                updated[idx] = { ...updated[idx], content: updated[idx].content + evt.text };
                return updated;
              });
            }
            if (evt.type === "PROPOSALS") {
              proposalsSetter((evt.proposals as Array<{ id: string; concept: string; conceptId: string; content: string; score: string; keywords: string[] }>).map(p => ({ ...p, status: "pending" as const })));
              metaSetter({ domainId: evt.domainId as string, wsId: evt.wsId as string, deptId: evt.deptId as string, sessionId: evt.sessionId as string });
              if (evt.domainRecommendation) setDomainRecommendation(evt.domainRecommendation as string);
            }
            if (evt.type === "ERROR") {
              stepsSetter(prev => [...prev, { agent: "error", role: "error", content: String(evt.message), status: "complete", ts: Date.now() }]);
            }
          } catch { /* skip */ }
        }
      }
    } catch { /* */ }
    finally { setLoopRunning(null); setActiveAgent(null); }
  }

  // Approve or reject a proposal — finds which type it belongs to
  async function handleProposal(proposalId: string, action: "approve" | "reject") {
    const gp = growthProposals.find(p => p.id === proposalId);
    const ip = innovationProposals.find(p => p.id === proposalId);
    const proposal = gp || ip;
    const meta = gp ? growthLoopMeta : innovationLoopMeta;
    const setter = gp ? setGrowthProposals : setInnovationProposals;
    if (!proposal || !meta) return;
    setter(prev => prev.map(p => p.id === proposalId ? { ...p, status: "saving" as const } : p));
    try {
      const res = await fetch(`/api/domain/${domain.slug}/approve-proposal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, concept: proposal.concept, conceptId: proposal.conceptId, keywords: proposal.keywords, content: proposal.content, sessionId: meta.sessionId, ...meta }),
      });
      if (res.ok) {
        setter(prev => prev.map(p => p.id === proposalId ? { ...p, status: action === "approve" ? "approved" as const : "rejected" as const } : p));
      }
    } catch { /* */ }
  }

  const sections: Array<{ id: Section; label: string }> = [
    { id: "overview", label: "Overview" },
    { id: "health", label: "Health & Scores" },
    { id: "agents", label: "Agent Status" },
    { id: "growth", label: "Growth" },
    { id: "innovation", label: "Innovation" },
  ];

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">

      {/* Mobile: horizontal tabs */}
      {!hideSidebar && (
        <div className="md:hidden shrink-0 border-b border-border bg-surface overflow-x-auto scrollbar-none">
          <div className="flex">
            {sections.map(s => (
              <button key={s.id} onClick={() => setSection(s.id)}
                className={cn(
                  "px-3 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors",
                  section === s.id ? "bg-foreground text-background" : "text-foreground-dim",
                )}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Desktop: sidebar */}
      {!hideSidebar && (
        <aside className="w-56 shrink-0 border-r border-border bg-surface hidden md:flex flex-col overflow-hidden">
          <div className="shrink-0 px-3 py-3 border-b border-border">
            <p className="text-os-title-sm text-foreground-dim">DASHBOARD</p>
            <p className="text-[11px] text-foreground-muted mt-0.5">{domain.name}</p>
          </div>
          <div className="flex-1 overflow-y-auto">
            {sections.map(s => (
              <button key={s.id} onClick={() => setSection(s.id)}
                className={cn(
                  "w-full text-left px-3 py-2.5 border-b border-border-subtle transition-colors",
                  section === s.id ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50",
                )}>
                <span className="text-body-sm">{s.label}</span>
              </button>
            ))}
          </div>

          {/* Quick nav */}
          <div className="shrink-0 border-t border-border p-3 space-y-1">
            <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider mb-1.5">Quick Nav</p>
            {[
              { label: "Studio", tab: "studio" },
              { label: "Chat", tab: "chat" },
              { label: "Configure", tab: "configure" },
            ].map(n => (
              <button key={n.tab} onClick={() => onSwitchTab(n.tab)}
                className="w-full text-left text-[10px] font-mono text-foreground-dim hover:text-primary px-2 py-1 transition-colors">
                → {n.label}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-background p-5 min-w-0">

        {/* ── Overview ────────────────────────────────────────── */}
        {section === "overview" && (
          <div className="max-w-3xl space-y-4">

            {/* Radar + Health Score */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Radar chart */}
              <div className="border border-border bg-surface p-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-os-title-sm text-foreground-dim">CONCEPT HEALTH</p>
                  {metrics?.has_monitoring_data && <span className="text-[7px] font-mono text-success border border-success/30 px-1.5 py-px">LIVE</span>}
                  {metrics && !metrics.has_monitoring_data && <span className="text-[7px] font-mono text-foreground-dim border border-border px-1.5 py-px">COMPLETENESS</span>}
                </div>
                {loadingMetrics ? (
                  <div className="flex items-center justify-center h-48 gap-2 text-foreground-dim">
                    <IconLoader size={14} className="animate-spin" /><span className="text-[10px] font-mono">Loading...</span>
                  </div>
                ) : loadError ? (
                  <div className="flex flex-col items-center justify-center h-48 text-center">
                    <IconAlertCircle size={20} className="text-foreground-dim mb-2" />
                    <p className="text-[11px] text-foreground-muted">Failed to load metrics</p>
                    <p className="text-[9px] text-foreground-dim mt-1">Check your connection and refresh</p>
                  </div>
                ) : metrics && metrics.radar.length >= 3 ? (
                  <RadarChart dimensions={metrics.radar} size={280} />
                ) : (
                  <div className="flex flex-col items-center justify-center h-48 text-center">
                    <IconShield size={20} className="text-foreground-dim mb-2" />
                    <p className="text-[11px] text-foreground-muted">Not enough concepts scored yet</p>
                    <p className="text-[9px] text-foreground-dim mt-1">Approve content in Studio to build scores</p>
                  </div>
                )}
              </div>

              {/* KPI cards */}
              <div className="space-y-3">
                {/* Overall health */}
                <div className={cn("border p-4 flex items-center gap-4", scoreBorder(metrics?.overall_score ?? 0))}>
                  <div className="flex-1">
                    <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Domain Health</p>
                    <p className={cn("text-[32px] font-mono font-bold leading-none mt-1", scoreColor(metrics?.overall_score ?? 0))}>
                      {metrics?.overall_score ?? "—"}
                    </p>
                    <p className="text-[9px] font-mono text-foreground-dim mt-0.5">/ 100</p>
                  </div>
                  <div className="space-y-1.5 shrink-0">
                    {completenessItems.map(item => (
                      <div key={item.label} className="flex items-center gap-1.5">
                        <div className={cn("w-2 h-2 shrink-0", item.done ? "bg-success" : "bg-border")} />
                        <span className="text-[9px] text-foreground-dim">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* KPI grid */}
                {metrics && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {metrics.kpis.map(kpi => (
                      <div key={kpi.id} className="border border-border bg-surface px-3 py-2.5">
                        <p className="text-data-md font-mono text-foreground">{kpi.value}<span className="text-[9px] text-foreground-dim">{kpi.unit}</span></p>
                        <p className="text-[8px] font-mono text-foreground-dim uppercase mt-0.5">{kpi.label}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Brand indicators */}
            {metrics && metrics.brand_indicators && metrics.brand_indicators.length > 0 && (
              <div className="border border-border bg-surface p-4 space-y-3">
                <p className="text-os-title-sm text-foreground-dim">BRAND HEALTH INDICATORS</p>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  {metrics.brand_indicators.map(ind => (
                    <div key={ind.id} className="border border-border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: ind.color }} />
                          <span className="text-[11px] text-foreground font-medium">{ind.label}</span>
                        </div>
                        <span className={cn("text-data-md font-mono font-bold", scoreColor(ind.score))}>{ind.score}</span>
                      </div>
                      <div className="w-full h-1 bg-border">
                        <div className="h-full transition-all" style={{ width: `${ind.score}%`, backgroundColor: ind.color }} />
                      </div>
                      <p className="text-[9px] text-foreground-dim leading-relaxed">{ind.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Concept coverage grid */}
            {metrics && metrics.radar.length > 0 && (
              <div className="border border-border bg-surface p-4 space-y-3">
                <p className="text-os-title-sm text-foreground-dim">CONCEPT COVERAGE</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-px border border-border bg-border">
                  {metrics.radar.map(d => (
                    <div key={d.label} className="p-2.5 bg-surface flex items-center gap-2">
                      <div className="w-2 h-2 shrink-0" style={{ backgroundColor: d.color }} />
                      <span className="text-[10px] text-foreground-muted truncate flex-1">{d.label}</span>
                      <span className={cn("text-data-sm font-mono", scoreColor(d.value))}>{d.value}%</span>
                    </div>
                  ))}
                </div>
                {!metrics.has_monitoring_data && (
                  <p className="text-[9px] text-foreground-dim">Scores based on content completeness. Run monitoring agents for real compliance scores.</p>
                )}
              </div>
            )}

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{activeAgents}/{totalAgents}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Active Agents</p>
              </div>
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{layerCount}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Layers</p>
              </div>
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{approvedAssets}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Approved Assets</p>
              </div>
              <div className="border border-border bg-surface px-3 py-3">
                <p className="text-data-lg font-mono text-foreground">{(usage?.total_tokens ?? 0).toLocaleString()}</p>
                <p className="text-[9px] font-mono text-foreground-dim uppercase">Tokens (30d)</p>
              </div>
            </div>

            {/* Brief summary */}
            {hasBrief && (
              <div className="border border-border bg-surface p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-os-title-sm text-foreground-dim">BRAND BRIEF</p>
                  <button onClick={() => onSwitchTab("configure")} className="text-[9px] font-mono text-primary hover:text-primary/80 transition-colors">Edit →</button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase">Brand</p>
                    <p className="text-[12px] text-foreground">{brief?.brand_name}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase">Sector</p>
                    <p className="text-[12px] text-foreground-muted">{brief?.sector || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-mono text-foreground-dim uppercase">Audience</p>
                    <p className="text-[12px] text-foreground-muted truncate">{brief?.target_audience || "—"}</p>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* ── Health & Scores ─────────────────────────────────── */}
        {section === "health" && (
          <div className="max-w-3xl space-y-4">
            <p className="text-os-title-sm text-foreground-dim">HEALTH & COMPLIANCE</p>

            {/* Large radar */}
            {metrics && metrics.radar.length >= 3 ? (
              <div className="border border-border bg-surface p-6 flex flex-col items-center">
                <RadarChart dimensions={metrics.radar} size={360} />
                {!metrics.has_monitoring_data && (
                  <p className="text-[9px] text-foreground-dim mt-3">Showing content completeness. Use monitoring agents for real compliance scores.</p>
                )}
              </div>
            ) : (
              <div className="border border-dashed border-border p-8 text-center">
                <IconShield size={20} className="text-foreground-dim mx-auto mb-2" />
                <p className="text-body-sm text-foreground-muted">Not enough concept data for radar</p>
                <p className="text-[10px] font-mono text-foreground-dim mt-1">Approve content in Studio to build scores</p>
              </div>
            )}

            {/* Score breakdown table */}
            {metrics && metrics.radar.length > 0 && (
              <div className="border border-border bg-surface">
                <div className="grid grid-cols-[1fr_80px_80px_60px] px-4 py-2 border-b border-border bg-surface-raised">
                  <span className="text-[9px] font-mono text-foreground-dim uppercase">Concept</span>
                  <span className="text-[9px] font-mono text-foreground-dim uppercase text-right">Score</span>
                  <span className="text-[9px] font-mono text-foreground-dim uppercase text-right">Source</span>
                  <span className="text-[9px] font-mono text-foreground-dim uppercase text-center">Status</span>
                </div>
                {metrics.radar.map(d => (
                  <div key={d.label} className="grid grid-cols-[1fr_80px_80px_60px] px-4 py-2.5 border-b border-border-subtle items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 shrink-0" style={{ backgroundColor: d.color }} />
                      <span className="text-[11px] text-foreground-muted">{d.label}</span>
                    </div>
                    <span className={cn("text-data-sm font-mono text-right", scoreColor(d.value))}>{d.value}%</span>
                    <span className="text-[9px] font-mono text-foreground-dim text-right">{(d as RadarDimension & { source: string }).source}</span>
                    <div className="flex justify-center">
                      {d.value >= 70 ? <IconCheckCircle size={12} className="text-success" />
                        : d.value >= 40 ? <IconMinus size={12} className="text-warning" />
                        : d.value > 0 ? <IconAlertTriangle size={12} className="text-error" />
                        : <IconMinus size={12} className="text-foreground-dim/30" />}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Brand indicators — detailed */}
            {metrics && metrics.brand_indicators && metrics.brand_indicators.length > 0 && (
              <div className="border border-border bg-surface">
                <div className="px-4 py-2.5 border-b border-border bg-surface-raised">
                  <p className="text-os-title-sm text-foreground-dim">STRATEGIC BRAND INDICATORS</p>
                  <p className="text-[9px] text-foreground-dim mt-0.5">Semantic health metrics — measures whether the brand has the strategic foundation to succeed</p>
                </div>
                {metrics.brand_indicators.map(ind => (
                  <div key={ind.id} className="px-4 py-3 border-b border-border-subtle last:border-b-0">
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 shrink-0" style={{ backgroundColor: ind.color }} />
                        <span className="text-[12px] text-foreground font-medium">{ind.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("text-data-md font-mono font-bold", scoreColor(ind.score))}>{ind.score}%</span>
                        {ind.score >= 70 ? <IconCheckCircle size={12} className="text-success" />
                          : ind.score >= 40 ? <IconMinus size={12} className="text-warning" />
                          : ind.score > 0 ? <IconAlertTriangle size={12} className="text-error" />
                          : <IconMinus size={12} className="text-foreground-dim/30" />}
                      </div>
                    </div>
                    <div className="w-full h-1.5 bg-border mb-1.5">
                      <div className="h-full transition-all" style={{ width: `${ind.score}%`, backgroundColor: ind.color }} />
                    </div>
                    <p className="text-[10px] text-foreground-dim">{ind.description}</p>
                    {ind.formula && (
                      <p className="text-[8px] font-mono text-foreground-dim/50 mt-1">Formula: {ind.formula}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Run monitoring CTA */}
            <div className="border border-border bg-surface p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-foreground">Run monitoring agents to get real compliance scores</p>
                <p className="text-[9px] text-foreground-dim">Ask in Chat: &quot;Run a health check&quot; or &quot;Score brand voice compliance&quot;</p>
              </div>
              <button onClick={() => onSwitchTab("chat")}
                className="text-[10px] font-mono text-primary border border-primary/30 px-3 py-1.5 hover:bg-primary/5 transition-colors shrink-0">
                Open Chat →
              </button>
            </div>
          </div>
        )}

        {/* ── Agent Status ────────────────────────────────────── */}
        {section === "agents" && (
          <div className="max-w-3xl space-y-4">
            <p className="text-os-title-sm text-foreground-dim">{totalAgents} AGENTS DEPLOYED</p>

            {Object.entries(
              agents.reduce<Record<string, DashboardAgent[]>>((acc, a) => {
                if (!acc[a.layer]) acc[a.layer] = [];
                acc[a.layer].push(a);
                return acc;
              }, {})
            ).map(([layer, layerAgents]) => {
              const meta = LAYER_META[layer as LayerSlug];
              return (
                <div key={layer} className="border border-border bg-surface">
                  <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-surface-raised">
                    <div className="w-3 h-3" style={{ backgroundColor: meta?.color ?? "#71717A" }} />
                    <span className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider flex-1">{layer}</span>
                    <span className="text-[9px] font-mono text-foreground-dim">{meta?.description ?? ""}</span>
                  </div>
                  {layerAgents.map(a => (
                    <div key={a.id} className="flex items-center gap-3 px-4 py-2.5 border-b border-border-subtle last:border-b-0">
                      <div className={cn("w-2 h-2 shrink-0", a.status === "active" ? "bg-success" : a.status === "idle" ? "bg-warning" : "bg-error")} />
                      <div className="flex-1 min-w-0">
                        <p className="text-[12px] text-foreground">{a.name}</p>
                        <p className="text-[9px] font-mono text-foreground-dim">{a.code} · L{a.has_level}</p>
                      </div>
                      <span className={cn("text-[8px] font-mono px-2 py-0.5 border",
                        a.status === "active" ? "border-success/30 text-success" : a.status === "idle" ? "border-warning/30 text-warning" : "border-error/30 text-error")}>
                        {a.status.toUpperCase()}
                      </span>
                      <p className="text-[10px] text-foreground-dim max-w-[200px] truncate hidden lg:block">{a.description}</p>
                    </div>
                  ))}
                </div>
              );
            })}

            {totalAgents === 0 && (
              <div className="border border-dashed border-border p-8 text-center">
                <IconBot size={20} className="text-foreground-dim mx-auto mb-2" />
                <p className="text-body-sm text-foreground-muted">No agents deployed</p>
                <button onClick={() => onSwitchTab("configure")}
                  className="mt-2 text-[10px] font-mono text-primary border border-primary/30 px-3 py-1 hover:bg-primary/5 transition-colors">
                  Configure Agents →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Growth ─────────────────────────────────────────── */}
        {section === "growth" && (
          <div className="max-w-3xl space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-os-title-sm text-foreground-dim">GROWTH</p>
                <p className="text-[10px] text-foreground-dim mt-0.5">Analyze, draft, score — with agent approval loop</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => runLoop("growth")}
                  disabled={!!loopRunning || generatingGrowth}
                  className={cn("flex items-center gap-1.5 px-3 py-1.5 border text-[10px] font-mono transition-colors",
                    loopRunning || generatingGrowth ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}
                >
                  {loopRunning === "growth" ? <><IconLoader size={10} className="animate-spin" /> Running loop...</> : <><IconZap size={10} /> Run Loop</>}
                </button>
                <button
                  onClick={() => generateReport("growth")}
                  disabled={generatingGrowth || !!loopRunning}
                  className={cn("flex items-center gap-1.5 px-3 py-1.5 border text-[10px] font-mono transition-colors",
                    generatingGrowth || loopRunning ? "border-border text-foreground-dim" : "border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted")}
                >
                  {generatingGrowth ? <><IconLoader size={10} className="animate-spin" /> Report...</> : <><IconRefresh size={10} /> Report</>}
                </button>
              </div>
            </div>

            {generatingGrowth && !loopRunning && (
              <div className="border border-border bg-surface p-6 flex items-center justify-center gap-2">
                <IconLoader size={14} className="animate-spin text-foreground-dim" />
                <span className="text-[11px] font-mono text-foreground-dim">Growth agent analyzing...</span>
              </div>
            )}

            {/* Live agent conversation */}
            {growthSteps.length > 0 && (
              <AgentConversation steps={growthSteps} activeAgent={generatingGrowth ? activeAgent : null} />
            )}

            {growthReport && !generatingGrowth && (
              growthReport.startsWith("Error:") ? (
                <ApiError message={growthReport.replace(/^Error:\s*/, "")} onRetry={() => generateReport("growth")} />
              ) : (
                <div className="border border-border bg-surface">
                  <div className="px-4 py-2.5 border-b border-border flex items-center justify-between">
                    <p className="text-os-title-sm text-foreground-dim">FINAL REPORT</p>
                    <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px">GENERATED</span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <MarkdownRenderer content={growthReport} />
                  </div>
                </div>
              )
            )}

            {/* Previous loop sessions */}
            {section === "growth" && savedSessions.length > 0 && (
              <SessionHistory sessions={savedSessions} viewingId={viewingSession} onView={setViewingSession} />
            )}

            {/* Previous reports */}
            {section === "growth" && savedReports.length > 0 && (
              <ReportHistory reports={savedReports} viewingId={viewingReport} onView={setViewingReport} />
            )}

            {!growthReport && !generatingGrowth && growthSteps.length === 0 && (
              <div className="space-y-4">
                <div className="border border-dashed border-border p-6 text-center space-y-3">
                  <IconTrendingUp size={20} className="text-foreground-dim mx-auto" />
                  <p className="text-body-sm text-foreground-muted">No growth report yet</p>
                  <p className="text-[10px] text-foreground-dim">The Growth agent needs concept content to analyze. Seed knowledge first, then generate.</p>
                </div>

                {/* Seed knowledge button */}
                <div className="border border-border bg-surface p-4 space-y-2">
                  <p className="text-os-title-sm text-foreground-dim">STEP 1: SEED KNOWLEDGE</p>
                  <p className="text-[10px] text-foreground-dim">Generate content for all {presetConcepts?.length ?? 0} concepts from your brand brief. Required before reports work.</p>
                  {seedResult && (
                    <p className="text-[10px] font-mono text-success">Generated {seedResult.generated} of {seedResult.total} concepts</p>
                  )}
                  <button onClick={seedKnowledge} disabled={seedingKnowledge}
                    className={cn("flex items-center gap-1.5 px-3 py-1.5 border text-[10px] font-mono transition-colors",
                      seedingKnowledge ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}>
                    {seedingKnowledge ? <><IconLoader size={10} className="animate-spin" /> Seeding concepts...</> : <><IconZap size={10} /> Seed All Concepts</>}
                  </button>
                </div>
              </div>
            )}

            {/* Loop conversation */}
            {loopRunning === "growth" || growthLoopSteps.length > 0 ? (
              <AgentConversation steps={growthLoopSteps} activeAgent={loopRunning === "growth" ? activeAgent : null} />
            ) : null}

            {/* Proposals awaiting approval */}
            {growthProposals.length > 0 && section === "growth" && (
              <ProposalCards proposals={growthProposals} onAction={handleProposal} />
            )}

          </div>
        )}

        {/* ── Innovation ──────────────────────────────────────── */}
        {section === "innovation" && (
          <div className="max-w-3xl space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-os-title-sm text-foreground-dim">INNOVATION</p>
                <p className="text-[10px] text-foreground-dim mt-0.5">Discover gaps, draft proposals, score with monitoring</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => runLoop("innovation")}
                  disabled={!!loopRunning || generatingInnovation}
                  className={cn("flex items-center gap-1.5 px-3 py-1.5 border text-[10px] font-mono transition-colors",
                    loopRunning || generatingInnovation ? "border-border text-foreground-dim" : "border-primary text-primary hover:bg-primary/5")}
                >
                  {loopRunning === "innovation" ? <><IconLoader size={10} className="animate-spin" /> Running loop...</> : <><IconZap size={10} /> Run Loop</>}
                </button>
                <button
                  onClick={() => generateReport("innovation")}
                  disabled={generatingInnovation || !!loopRunning}
                  className={cn("flex items-center gap-1.5 px-3 py-1.5 border text-[10px] font-mono transition-colors",
                    generatingInnovation || loopRunning ? "border-border text-foreground-dim" : "border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted")}
                >
                  {generatingInnovation ? <><IconLoader size={10} className="animate-spin" /> Report...</> : <><IconLightbulb size={10} /> Report</>}
                </button>
              </div>
            </div>

            {generatingInnovation && !loopRunning && (
              <div className="border border-border bg-surface p-6 flex items-center justify-center gap-2">
                <IconLoader size={14} className="animate-spin text-foreground-dim" />
                <span className="text-[11px] font-mono text-foreground-dim">Innovation agent scanning for opportunities...</span>
              </div>
            )}

            {/* Live agent conversation */}
            {innovationSteps.length > 0 && (
              <AgentConversation steps={innovationSteps} activeAgent={generatingInnovation ? activeAgent : null} />
            )}

            {innovationReport && !generatingInnovation && (
              innovationReport.startsWith("Error:") ? (
                <ApiError message={innovationReport.replace(/^Error:\s*/, "")} onRetry={() => generateReport("innovation")} />
              ) : (
                <div className="border border-border bg-surface">
                  <div className="px-4 py-2.5 border-b border-border flex items-center justify-between">
                    <p className="text-os-title-sm text-foreground-dim">FINAL REPORT</p>
                    <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px">GENERATED</span>
                  </div>
                  <div className="p-4 sm:p-5">
                    <MarkdownRenderer content={innovationReport} />
                  </div>
                </div>
              )
            )}

            {/* Previous loop sessions */}
            {section === "innovation" && savedSessions.length > 0 && (
              <SessionHistory sessions={savedSessions} viewingId={viewingSession} onView={setViewingSession} />
            )}

            {/* Previous reports */}
            {section === "innovation" && savedReports.length > 0 && (
              <ReportHistory reports={savedReports} viewingId={viewingReport} onView={setViewingReport} />
            )}

            {!innovationReport && !generatingInnovation && innovationSteps.length === 0 && (
              <div className="border border-dashed border-border p-6 text-center space-y-3">
                <IconLightbulb size={20} className="text-foreground-dim mx-auto" />
                <p className="text-body-sm text-foreground-muted">No innovation report yet</p>
                <p className="text-[10px] text-foreground-dim">The Innovation agent analyzes your domain through Foundation and Monitoring lenses, then generates opportunities.</p>
              </div>
            )}

            {/* Loop conversation */}
            {loopRunning === "innovation" || innovationLoopSteps.length > 0 ? (
              <AgentConversation steps={innovationLoopSteps} activeAgent={loopRunning === "innovation" ? activeAgent : null} />
            ) : null}

            {/* Proposals */}
            {innovationProposals.length > 0 && section === "innovation" && (
              <ProposalCards proposals={innovationProposals} onAction={handleProposal} />
            )}

            {/* Domain Recommendation (Innovation only) */}
            {domainRecommendation && section === "innovation" && (
              <div className="border border-primary/20 bg-primary/[0.02]">
                <div className="px-4 py-2.5 border-b border-primary/10 flex items-center gap-2">
                  <IconLightbulb size={12} className="text-primary" />
                  <p className="text-os-title-sm text-primary">NEXT DOMAIN RECOMMENDATION</p>
                </div>
                <div className="p-4">
                  <MarkdownRenderer content={domainRecommendation} />
                </div>
                <div className="px-4 py-2.5 border-t border-primary/10 flex items-center gap-2">
                  <a href="/dashboard" className="text-[9px] font-mono text-primary border border-primary/30 px-3 py-1 hover:bg-primary/5 transition-colors">
                    Browse Marketplace
                  </a>
                  <span className="text-[8px] font-mono text-foreground-dim">Deploy new domains from the dashboard</span>
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
}
