"use client";

import { cn } from "@/lib/utils";
import {
  IconLoader, IconHeart, IconTarget, IconCpu, IconClock,
  IconCheck, IconChevronRight, IconAlertCircle,
  IconEdit, IconSparkles, IconMessage, IconTrendingUp, IconShield,
} from "@/components/icons";
import { useDomainOverview } from "@/hooks/use-domain-overview";
import type { KnowledgeGraphState } from "@/lib/knowledge-graph-store";

// ── Getting Started Steps ───────────────────────────────────────────────────

interface GettingStartedStep {
  id: string;
  number: number;
  title: string;
  description: string;
  action: string;
  tab: string;
  icon: typeof IconEdit;
  check: (ctx: StepContext) => boolean;
}

interface StepContext {
  hasBrief: boolean;
  hasAssets: boolean;
  hasApprovedAssets: boolean;
  goalCount: number;
  healthScore: number;
}

const GETTING_STARTED: GettingStartedStep[] = [
  {
    id: "brief",
    number: 1,
    title: "Fill your brand profile",
    description: "Add your brand name, sector, audience, values, and tone. This is the foundation everything builds on.",
    action: "Open Build tab",
    tab: "build",
    icon: IconEdit,
    check: (ctx) => ctx.hasBrief,
  },
  {
    id: "generate",
    number: 2,
    title: "Generate brand assets",
    description: "Use AI to create your voice guide, personality profile, visual system, messaging, and brand guidelines.",
    action: "Generate in Build tab",
    tab: "build",
    icon: IconSparkles,
    check: (ctx) => ctx.hasAssets,
  },
  {
    id: "approve",
    number: 3,
    title: "Review and approve",
    description: "Review each generated section. Approve the ones you like — they get saved to the knowledge graph and feed all agents.",
    action: "Review in Build tab",
    tab: "build",
    icon: IconCheck,
    check: (ctx) => ctx.hasApprovedAssets,
  },
  {
    id: "chat",
    number: 4,
    title: "Talk to your agents",
    description: "Use Chat to ask questions, create strategies, generate content, or get advice. Agents use your approved brand data.",
    action: "Open Chat",
    tab: "chat",
    icon: IconMessage,
    check: () => false, // always available as next step
  },
  {
    id: "strategy",
    number: 5,
    title: "Set goals and track progress",
    description: "Create strategic goals, plans, and schedules. Monitor your brand health and compliance scores.",
    action: "View Strategy",
    tab: "strategy",
    icon: IconTarget,
    check: (ctx) => ctx.goalCount > 0,
  },
];

// ── Helpers ─────────────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 70) return "text-success";
  if (score >= 40) return "text-warning";
  return "text-error";
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// ── Component ───────────────────────────────────────────────────────────────

interface OverviewPanelProps {
  domainSlug: string;
  domainId: string;
  domainName: string;
  agentCount: number;
  knowledgeGraph: KnowledgeGraphState;
  onSwitchTab: (tab: string) => void;
}

export function OverviewPanel({ domainSlug, domainId, domainName, agentCount, knowledgeGraph, onSwitchTab }: OverviewPanelProps) {
  const { data, loading } = useDomainOverview(domainSlug, domainId, agentCount);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 gap-2 text-foreground-dim">
        <IconLoader size={14} className="animate-spin" />
        <span className="text-label-sm font-mono">Loading...</span>
      </div>
    );
  }

  // ── Compute step context ──────────────────────────────────────────
  const brief = knowledgeGraph.brief;
  const hasBrief = !!(brief?.brand_name && brief?.sector && brief?.target_audience);
  const hasAssets = knowledgeGraph.assets.length > 0;
  const hasApprovedAssets = knowledgeGraph.assets.some(a => a.status === "approved");

  const stepCtx: StepContext = {
    hasBrief,
    hasAssets,
    hasApprovedAssets,
    goalCount: data?.stats.activeGoals ?? 0,
    healthScore: data?.stats.healthScore ?? 0,
  };

  // Find first incomplete step
  const currentStepIdx = GETTING_STARTED.findIndex(s => !s.check(stepCtx));
  const completedCount = currentStepIdx === -1 ? GETTING_STARTED.length : currentStepIdx;
  const isNewDomain = completedCount === 0;
  const stats = data?.stats;

  return (
    <div className="space-y-4 p-4 max-w-3xl mx-auto">

      {/* ── Domain Header ────────────────────────────────────────────── */}
      <div className="border border-border bg-surface p-5">
        <span className="text-os-title-sm text-foreground-dim">DOMAIN</span>
        <h2 className="text-module-lg text-foreground mt-1">{domainName}</h2>
        {isNewDomain && (
          <p className="text-body-sm text-foreground-muted mt-2">
            Welcome. Follow the steps below to set up your brand identity. Each step builds on the previous one.
          </p>
        )}
      </div>

      {/* ── Getting Started / Progress ────────────────────────────────── */}
      <div className="border border-border bg-surface p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {isNewDomain ? (
              <IconAlertCircle size={14} className="text-primary" />
            ) : completedCount >= GETTING_STARTED.length ? (
              <IconCheck size={14} className="text-success" />
            ) : (
              <IconCpu size={14} className="text-foreground-dim" />
            )}
            <span className="text-os-title-sm text-foreground-dim">
              {isNewDomain ? "GETTING STARTED" : `PROGRESS — ${completedCount} OF ${GETTING_STARTED.length}`}
            </span>
          </div>
          <span className="text-data-sm font-mono text-foreground-dim">
            {Math.round((completedCount / GETTING_STARTED.length) * 100)}%
          </span>
        </div>

        {/* Progress bar */}
        <div className="w-full h-1 bg-border mb-5">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${(completedCount / GETTING_STARTED.length) * 100}%` }}
          />
        </div>

        {/* Steps */}
        <div className="space-y-1">
          {GETTING_STARTED.map((step, idx) => {
            const done = step.check(stepCtx);
            const isCurrent = idx === currentStepIdx;
            const isFuture = idx > currentStepIdx && currentStepIdx !== -1;
            const StepIcon = step.icon;

            return (
              <button
                key={step.id}
                onClick={() => onSwitchTab(step.tab)}
                disabled={isFuture}
                className={cn(
                  "w-full text-left flex items-start gap-3 p-3 border transition-colors",
                  done
                    ? "border-success/20 bg-success/[0.03]"
                    : isCurrent
                    ? "border-primary/40 bg-primary/[0.03] hover:bg-primary/[0.06]"
                    : isFuture
                    ? "border-border opacity-40 cursor-not-allowed"
                    : "border-border hover:bg-surface-raised",
                )}
              >
                {/* Step indicator */}
                <div className={cn(
                  "w-6 h-6 flex items-center justify-center border shrink-0 mt-0.5",
                  done
                    ? "border-success/40 bg-success/10 text-success"
                    : isCurrent
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border text-foreground-dim",
                )}>
                  {done ? <IconCheck size={10} /> : <span className="text-[10px] font-mono">{step.number}</span>}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-body-sm font-medium",
                      done ? "text-success" : isCurrent ? "text-foreground" : "text-foreground-muted",
                    )}>
                      {step.title}
                    </span>
                    {done && <span className="text-[8px] font-mono text-success border border-success/30 px-1.5 py-px">DONE</span>}
                  </div>
                  <p className="text-[11px] text-foreground-dim mt-0.5">{step.description}</p>
                </div>

                {/* Action arrow */}
                {!isFuture && (
                  <div className={cn(
                    "flex items-center gap-1 shrink-0 mt-1",
                    isCurrent ? "text-primary" : "text-foreground-dim",
                  )}>
                    <span className="text-[9px] font-mono uppercase tracking-wider">{step.action}</span>
                    <IconChevronRight size={10} />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Quick Stats (only show when there's data) ────────────────── */}
      {(stats?.healthScore !== undefined || stats?.activeGoals || stats?.pendingApprovals) ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px border border-border bg-border">
          {[
            { label: "HEALTH", value: stats.healthScore || "—", icon: IconHeart, color: stats.healthScore ? scoreColor(stats.healthScore) : "text-foreground-dim" },
            { label: "GOALS", value: stats.activeGoals, icon: IconTarget, color: stats.activeGoals > 0 ? "text-primary" : "text-foreground-dim" },
            { label: "APPROVED", value: knowledgeGraph.assets.filter(a => a.status === "approved").length, icon: IconShield, color: hasApprovedAssets ? "text-success" : "text-foreground-dim" },
            { label: "AGENTS", value: stats.activeAgents, icon: IconCpu, color: "text-foreground-dim" },
          ].map((stat) => (
            <div key={stat.label} className="bg-surface p-3 flex flex-col items-center">
              <stat.icon size={12} className="text-foreground-dim mb-1.5" />
              <span className={cn("text-[20px] font-mono font-bold leading-none", stat.color)}>{stat.value}</span>
              <span className="text-os-title-sm text-foreground-dim mt-1">{stat.label}</span>
            </div>
          ))}
        </div>
      ) : null}

      {/* ── Recent Activity ──────────────────────────────────────────── */}
      {data?.recentActivity && data.recentActivity.length > 0 && (
        <div className="border border-border bg-surface p-4">
          <div className="flex items-center gap-2 mb-3">
            <IconClock size={14} className="text-foreground-dim" />
            <span className="text-os-title-sm text-foreground-dim">RECENT ACTIVITY</span>
          </div>
          <div className="space-y-1">
            {data.recentActivity.map((entry, i) => (
              <div key={i} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[12px] shrink-0">{entry.icon || ">"}</span>
                  <span className="text-body-sm text-foreground truncate">{entry.title}</span>
                </div>
                <span className="text-label-sm text-foreground-dim shrink-0 ml-2">
                  {timeAgo(entry.created_at)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
