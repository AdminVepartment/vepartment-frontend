"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import * as Icons from "@/components/icons";
import * as VIcons from "@/components/icons/vepartment";
import {
  IconBot, IconLoader, IconAlertCircle, IconZap, IconSearch, IconArrowUpRight, IconRefresh,
  IconBox, IconCheckCircle, IconClock, IconPlay, IconTarget, IconCalendar,
  IconFileText, IconImage, IconUpload, IconFilter, IconSettings2, IconKey,
  IconBookOpen, IconPlug, IconTrash, IconUsers, IconActivity, IconGauge,
  IconWorkflow, IconSend, IconCheckSquare, IconArrowRight, IconLayers,
  IconFolder, IconShield, IconBrain, IconCalendarDays, IconFlag,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardHeader } from "@/components/dashboard/header";
import { UsageBadge } from "@/components/dashboard/usage-badge";
import { useDashboard } from "@/app/dashboard/dashboard-context";
import { useKnowledgeGraph } from "@/lib/knowledge-graph-store";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";
import type { ComponentType, CSSProperties } from "react";
import { GenerationPanel } from "./GenerationPanel";
import { ProcessSteps } from "./ProcessSteps";
import { LiveCanvas } from "./LiveCanvas";
import type { MainView } from "./DomainLeftRail";
import { useOrchestrator } from "@/lib/domain-v2/use-orchestrator";
import { ConfigurePanel } from "@/components/domain/ConfigurePanel";
import { AssetsPanel } from "@/components/domain/AssetsPanel";
import { CalendarPanel } from "@/components/domain/CalendarPanel";
import { HealthView, ActivityView } from "@/components/domain/shell/mock-views/HealthView";
import { ThermalEditorial } from "@/components/domain/editorial/ThermalEditorial";
import { TasksView } from "@/components/domain/shell/mock-views/TasksView";
import { DomainDashboard } from "@/components/domain/DomainDashboard";
import { DomainChatSidePanel } from "@/components/domain/shell/DomainChatSidePanel";
import type { DomainTab } from "@/components/domain/shell/DomainTabBar";
import { useRunwayTasks, type RunwayTask, type RunwayCounts } from "@/hooks/use-runway-tasks";
import { useEditorialSignals, type EditorialSignal } from "@/hooks/use-editorial-signals";
import { RunwayBoard } from "./runway/RunwayBoard";
import { LaunchGate } from "./runway/LaunchGate";
import { RunwaySidebar } from "./runway/RunwaySidebar";
import { RunwayHistory } from "./runway/RunwayHistory";
import type { RunwayStatus } from "@/lib/runway/types";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

// ── V2 Domain Workspace — HAS 3 Co-Creation ───────────��────────────────────
// 3-panel layout: Steps | Canvas | Chat
// AI auto-generates, canvas shows results, chat is the only interaction point.

interface DomainV2WorkspaceProps {
  deptSlug: string;
  domainSlug: string;
}

export function DomainV2Workspace({ deptSlug, domainSlug }: DomainV2WorkspaceProps) {
  const { departments, domains, agents } = useDashboard();
  const knowledgeGraph = useKnowledgeGraph();

  const [scrollToStep, setScrollToStep] = useState<number | null>(null);
  const [mainView, setMainView] = useState<"studio" | "runway" | "editorial" | "assets" | "calendar" | "configure">("studio");
  const [editorialSub, setEditorialSub] = useState<"overview" | "pipeline" | "stack" | "loom" | "graph">("overview");
  const [apiKeyMissing, setApiKeyMissing] = useState(false);

  // Check API key status on mount
  useEffect(() => {
    fetch("/api/settings/api-keys")
      .then(r => r.json())
      .then(d => {
        const keys = d.keys || {};
        const hasKey = ["anthropic", "openai", "google"].some(p => keys[p]?.set);
        const hasTrial = d.trial_active;
        setApiKeyMissing(!hasKey && !hasTrial);
      })
      .catch(() => {});
  }, []);

  // Resolve domain + preset
  const dept = departments.find(d => d.slug === deptSlug);
  const domain = domains.find(d =>
    d.slug === domainSlug && (dept ? d.department_id === dept.id : true)
  );

  const preset = useMemo(() => {
    if (!domain) return null;
    return DOMAIN_PRESETS.find(p =>
      p.code.toLowerCase() === domain.slug ||
      p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === domain.slug ||
      domain.name.toLowerCase().includes(p.name.toLowerCase())
    ) ?? null;
  }, [domain]);

  const domainColor = dept?.color ?? preset?.color ?? "#00C8FF";
  const AllIcons = { ...Icons, ...VIcons } as Record<string, AnyIcon>;
  const DomainIcon = preset?.icon ? (AllIcons[preset.icon] ?? IconBot) : IconBot;

  // ── Real data hooks for Runway + Editorial ─────────────────────────────
  const { tasks: runwayTasks, counts: runwayCounts, loading: runwayLoading, generating: runwayGenerating, refresh: runwayRefresh, generate: runwayGenerate, updateStatus: runwayUpdateStatus } = useRunwayTasks(domain?.id);
  const [launchGateTask, setLaunchGateTask] = useState<RunwayTask | null>(null);
  const { signals: editorialSignals } = useEditorialSignals(domain?.id, domainSlug);

  // ── Approved concepts for Runway sidebar + chat ────────────────────────
  const [approvedConcepts, setApprovedConcepts] = useState<Array<{ id: string; label: string }>>([]);
  const runwayChatSendRef = useRef<((text: string) => void) | null>(null);
  const [runwayConvId, setRunwayConvId] = useState<string | null>(null);

  useEffect(() => {
    if (!domain?.id) return;
    fetch(`/api/studio/assets?domain_id=${domain.id}&status=approved`)
      .then(r => r.ok ? r.json() : { assets: [] })
      .then(data => {
        const assets = (data.assets ?? data ?? []) as Array<{ step_id?: string; label?: string }>;
        const unique = new Map<string, string>();
        for (const a of assets) {
          if (a.step_id && a.label && !unique.has(a.step_id)) {
            unique.set(a.step_id, a.label);
          }
        }
        setApprovedConcepts(Array.from(unique.entries()).map(([id, label]) => ({ id, label })));
      })
      .catch(() => {});
  }, [domain?.id]);

  const suggestedPrompts = useMemo(() => {
    // Build suggestions from preset task templates that match approved concepts
    const approvedIds = new Set(approvedConcepts.map(c => c.id));
    const presetV2 = preset ? (DOMAIN_PRESETS as Array<{ code: string; taskTemplates?: Array<{ trigger: string; description: string }> }>).find(p => p.code === preset.code) : null;
    // Try to get taskTemplates from preset registry
    const suggestions: string[] = [];
    // Generic suggestions based on approved concepts
    for (const c of approvedConcepts.slice(0, 4)) {
      suggestions.push(`Create an actionable guide from the approved "${c.label}" concept`);
    }
    if (suggestions.length === 0) {
      suggestions.push("Help me understand what I can execute in this domain");
    }
    return suggestions;
  }, [approvedConcepts, preset]);

  // ── Runway system prompt ─────────────────────────────────────────────────
  const runwaySystemPrompt = useMemo(() => {
    const conceptList = approvedConcepts.map(c => c.label).join(", ");
    return [
      `You are in RUNWAY MODE for the ${domain?.name ?? domainSlug} domain.`,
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
        steps: [{ order: 1, action: "What to do", tool: "agent/tool", success_criteria: "How to verify" }],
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
      JSON.stringify({ title: "I need some information", fields: [{ id: "field1", label: "Field Label", type: "text", required: true }] }),
      "```",
      "",
      "To ask user to do something manually:",
      "```runway-task",
      JSON.stringify({ task: "Review the document", instructions: "Check for accuracy" }),
      "```",
      "",
      "To let user choose a direction:",
      "```runway-path",
      JSON.stringify({ question: "Which approach?", paths: [{ id: "a", label: "Option A", description: "Description" }, { id: "b", label: "Option B", description: "Description" }] }),
      "```",
      "",
      "After execution, show summary:",
      "```runway-summary",
      JSON.stringify({ title: "What was done", steps_completed: 3, steps_total: 3, confidence: 85, outputs: [{ type: "document", title: "Output name", preview: "First line..." }], sources: ["brand-voice"], duration_ms: 5000 }),
      "```",
      "",
      "IMPORTANT: Always start with a plan card. Always end with a summary card.",
      "You produce REAL output — not summaries. Create actual content, templates, guides.",
    ].join("\n");
  }, [domain?.name, domainSlug, approvedConcepts]);

  // GAP 9 fix: include ALL brief fields for richer generation context
  const briefCtx = useMemo(() => {
    const b = knowledgeGraph.brief;
    if (!b) return "";
    return [
      b.brand_name && `Brand: ${b.brand_name}`,
      b.sector && `Sector: ${b.sector}`,
      b.stage && `Stage: ${b.stage}`,
      b.description && `Description: ${b.description}`,
      b.target_audience && `Audience: ${b.target_audience}`,
      b.audience_pain_points && `Pain Points: ${b.audience_pain_points}`,
      b.differentiator && `Differentiator: ${b.differentiator}`,
      b.competitors && `Competitors: ${b.competitors}`,
      b.mission && `Mission: ${b.mission}`,
      b.vision && `Vision: ${b.vision}`,
      b.values && `Values: ${b.values}`,
      b.policies && `Policies: ${b.policies}`,
      b.constraints && `Constraints: ${b.constraints}`,
      b.tone_guidelines && `Tone: ${b.tone_guidelines}`,
    ].filter(Boolean).join("\n");
  }, [knowledgeGraph.brief]);

  const hasBrief = !!(knowledgeGraph.brief?.brand_name && knowledgeGraph.brief?.sector);
  const hasLevel = parseInt(knowledgeGraph.brief?.has_level ?? "3") || 3;
  const domainCode = preset?.code ?? domainSlug.split("-").map(w => w[0]?.toUpperCase()).join("").slice(0, 3);

  // Approval-gated orchestrator — generates ONE concept at a time, waits for approval
  const orchestrator = useOrchestrator({
    domainSlug: domain?.slug ?? domainSlug,
    domainCode,
    briefCtx,
    hasBrief,
  });

  // ── Toast state ────────────────────────────────────────────────────────────
  const [toast, setToast] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // ── Persist approval to API (callback for orchestrator.approveConcept) ─────
  const persistApproval = useCallback(async (conceptId: string) => {
    const concept = orchestrator.state.steps
      .flatMap(s => s.concepts)
      .find(c => c.id === conceptId);
    if (!concept) return false;

    try {
      // P0-3 fix: use dept.id (ObjectId) not deptSlug (string)
      const res = await fetch("/api/studio/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department_id: dept?.id ?? deptSlug,
          domain_id: domain?.id,
          step_id: conceptId,
          label: concept.label,
          content: JSON.stringify(concept.sections),
          status: "approved",
          linked_concepts: [conceptId],
          source_prompt: briefCtx.slice(0, 500),
        }),
      });

      if (res.ok) {
        knowledgeGraph.refresh();
        setToast({ text: `${concept.label} approved`, type: "success" });
        setTimeout(() => setToast(null), 3000);
        return true;
      } else {
        setToast({ text: `Failed to approve ${concept.label}`, type: "error" });
        setTimeout(() => setToast(null), 4000);
        return false;
      }
    } catch {
      setToast({ text: "Connection failed — try again", type: "error" });
      setTimeout(() => setToast(null), 4000);
      return false;
    }
  }, [orchestrator.state.steps, dept?.id, deptSlug, domain?.id, briefCtx, knowledgeGraph]);

  // Wrapper: approve concept in orchestrator + persist + auto-generate next
  const handleApprove = useCallback(async (conceptId: string, notes?: string) => {
    await orchestrator.approveConcept(conceptId, notes, persistApproval);
  }, [orchestrator, persistApproval]);

  const handleEditSection = useCallback((conceptId: string, sectionIndex: number, newBody: string) => {
    const stepIndex = orchestrator.state.steps.findIndex(s =>
      s.concepts.some(c => c.id === conceptId)
    );
    if (stepIndex < 0) return;

    orchestrator.dispatch({ type: "SECTION_EDIT", stepIndex, conceptId, sectionIndex, newBody });

    // Persist draft to API (non-blocking)
    const concept = orchestrator.state.steps[stepIndex].concepts.find(c => c.id === conceptId);
    if (concept) {
      const updatedSections = [...concept.sections];
      updatedSections[sectionIndex] = { ...updatedSections[sectionIndex], body: newBody };
      fetch("/api/studio/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department_id: dept?.id ?? deptSlug,
          domain_id: domain?.id,
          step_id: conceptId,
          label: concept.label,
          content: JSON.stringify(updatedSections),
          status: "draft",
          linked_concepts: [conceptId],
        }),
      }).catch(() => {});
    }
  }, [orchestrator.state.steps, orchestrator.dispatch, dept?.id, deptSlug, domain?.id]);

  const handleStepClick = useCallback((stepIndex: number) => {
    setScrollToStep(stepIndex);
  }, []);

  const handleScrollComplete = useCallback(() => {
    setScrollToStep(null);
  }, []);

  // ── Not found ──────────────────────────────────────��───────────────────────
  if (!domain) {
    return (
      <div className="flex h-screen bg-background">
        <div className="flex-1 flex flex-col min-w-0">
          <DashboardHeader breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: dept?.name ?? deptSlug, href: `/dashboard/${deptSlug}` },
            { label: domainSlug },
          ]} />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              <IconAlertCircle size={24} className="text-foreground-dim mx-auto" />
              <p className="text-body-md text-foreground-muted">Domain not deployed</p>
              <p className="text-body-sm text-foreground-dim font-mono">{domainSlug}</p>
              <Link href={`/dashboard/${deptSlug}`} className="inline-flex items-center gap-1.5 px-4 py-2 border border-primary text-primary text-body-sm hover:bg-primary/5 transition-colors mt-2">
                <IconZap size={12} /> Deploy from department
              </Link>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // ── Brief gate — only redirect to setup AFTER loading finishes ───────────
  const briefEmpty = !knowledgeGraph.brief?.brand_name;

  if (briefEmpty && !knowledgeGraph.loading) {
    return (
      <div className="flex h-screen bg-background">
        <div className="flex-1 flex flex-col min-w-0">
          {/* GAP 10 fix: add header with breadcrumbs to brief gate */}
          <DashboardHeader breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: dept?.name ?? deptSlug, href: `/dashboard/${deptSlug}` },
            { label: domain.name },
          ]} />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3 max-w-[360px]">
              <IconAlertCircle size={24} className="text-foreground-dim mx-auto" />
              <p className="text-body-md text-foreground-muted">Brand brief required</p>
              <p className="text-body-sm text-foreground-dim">
                Complete the brand brief first. After setup, you&apos;ll be redirected back here to start generation.
              </p>
              <Link
                href={`/dashboard/${deptSlug}/${domainSlug}/setup?return=v2`}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-foreground text-background text-body-sm font-medium hover:bg-foreground/90 transition-colors"
              >
                <IconZap size={12} /> Start Brand Brief
              </Link>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // ── V2 Shell: 3-panel layout ─────────���────────────────────────────────────
  return (
    <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Combined header — breadcrumb + domain identity + progress */}
        <header className="shrink-0 border-b border-border bg-background">
          {/* Top row: breadcrumb + search */}
          <div className="flex items-center gap-4 h-11 px-6 border-b border-border-subtle">
            <div className="flex items-center gap-2 text-[11px] font-mono whitespace-nowrap">
              <Link href={`/dashboard/${deptSlug}`} className="text-foreground-muted hover:text-foreground transition-colors">
                {dept?.name ?? deptSlug}
              </Link>
              <span className="text-foreground-dim">/</span>
              <span className="text-foreground font-medium">{domain.slug}</span>
            </div>
            <div className="flex-1" />
            <UsageBadge />
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 border border-border text-[11px] font-mono text-foreground-dim w-[200px]">
              <IconSearch size={12} strokeWidth={1.5} />
              <span className="flex-1">search…</span>
              <kbd className="px-1.5 py-px border border-border text-[10px] font-mono text-foreground-muted bg-background">⌘K</kbd>
            </div>
          </div>

          {/* Bottom row: domain identity + progress */}
          <div className="flex items-center gap-4 px-6 py-3">
            {/* Domain icon — filled with domain color */}
            <div
              className="w-9 h-9 grid place-items-center shrink-0"
              style={{ backgroundColor: domainColor, color: "hsl(var(--background))" }}
            >
              <DomainIcon size={16} strokeWidth={1.5} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[16px] font-medium text-foreground">{domain.name}</span>
              </div>
              {orchestrator.currentStep && (
                <span className="text-[11px] font-mono text-foreground-muted">
                  {orchestrator.isGenerating
                    ? `Generating · ${orchestrator.currentStep.label}`
                    : orchestrator.state.complete
                    ? "Complete"
                    : orchestrator.currentConcept
                    ? `Review · ${orchestrator.currentConcept.label}`
                    : orchestrator.currentStep.label}
                </span>
              )}
            </div>

            {/* Progress — compact on mobile, expanded on desktop */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-16 sm:w-24 h-2 bg-border">
                <div className="h-full transition-all duration-700" style={{ width: `${orchestrator.progress}%`, backgroundColor: orchestrator.progress === 100 ? "#22C55E" : domainColor }} />
              </div>
              <span className="text-[11px] font-mono text-foreground tabular-nums font-medium">
                {orchestrator.completedSteps}/{orchestrator.totalSteps}
              </span>
            </div>

            <button
              onClick={() => orchestrator.resetAndRestart()}
              className="flex items-center justify-center w-8 h-8 border border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted hover:bg-surface transition-colors shrink-0"
              title="Reset & restart generation"
            >
              <IconRefresh size={11} />
            </button>

            <Link
              href={`/dashboard/${deptSlug}`}
              className="flex items-center justify-center w-8 h-8 border border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted hover:bg-surface transition-colors shrink-0"
              title={dept?.name ?? "Back to department"}
            >
              <IconArrowUpRight size={11} />
            </Link>
          </div>
        </header>

        {/* Top nav: [Studio] [Ops] [Control Room]       [Configure] */}
        <div className="shrink-0 flex items-center border-b border-border bg-background px-4">
          {(["studio", "runway", "editorial"] as const).map((id) => (
            <button
              key={id}
              onClick={() => setMainView(id)}
              className={cn(
                "px-4 py-2 text-[10px] font-mono uppercase tracking-wider transition-colors border-b-2",
                mainView === id
                  ? "text-primary border-primary"
                  : "text-foreground-dim border-transparent hover:text-foreground",
              )}
            >
              {id === "studio" ? "Studio" : id === "runway" ? "Runway" : "Editorial"}
            </button>
          ))}
          <div className="flex-1" />
          {(["assets", "calendar", "configure"] as const).map((id) => (
            <button
              key={id}
              onClick={() => setMainView(id)}
              className={cn(
                "px-4 py-2 text-[10px] font-mono uppercase tracking-wider transition-colors border-b-2",
                mainView === id
                  ? "text-primary border-primary"
                  : "text-foreground-dim border-transparent hover:text-foreground",
              )}
            >
              {id}
            </button>
          ))}
        </div>

        {/* API key missing banner */}
        {apiKeyMissing && mainView === "studio" && (
          <div className="flex items-center gap-3 px-5 py-2.5 border-b border-error/20 bg-error/5 shrink-0">
            <IconKey size={12} className="text-error shrink-0" />
            <span className="text-[11px] text-foreground-muted flex-1">No API key configured. Generation won&apos;t work without one.</span>
            <a href="/dashboard/settings" className="text-[10px] font-mono text-primary border border-primary/30 px-3 py-1 hover:bg-primary/10 transition-colors shrink-0">
              Add API Key
            </a>
          </div>
        )}

        {/* 3-panel layout: Left Sidebar | Center Canvas | Right Chat */}
        <div className="flex-1 flex min-h-0">

          {/* ── LEFT SIDEBAR (changes content per tab, same structure) ── */}
          {mainView === "studio" ? (
            <ProcessSteps
              state={orchestrator.state}
              onStepClick={handleStepClick}
              isGenerating={orchestrator.isGenerating}
              onStop={orchestrator.stopGeneration}
            />
          ) : mainView === "runway" ? (
            <RunwaySidebar
              domainColor={domainColor}
              domainName={domain?.name ?? domainSlug}
              tasks={runwayTasks}
              counts={runwayCounts}
              loading={runwayLoading}
              generating={runwayGenerating}
              approvedConcepts={approvedConcepts}
              onGenerate={async () => {
                try {
                  const units = await runwayGenerate();
                  if (units.length > 0) {
                    setToast({ text: `Generated ${units.length} unit(s)`, type: "success" });
                  } else {
                    setToast({ text: "No units generated", type: "error" });
                  }
                  setTimeout(() => setToast(null), 3000);
                } catch (err) {
                  setToast({ text: err instanceof Error ? err.message : "Failed", type: "error" });
                  setTimeout(() => setToast(null), 4000);
                }
              }}
              onSelectTask={(taskId) => {
                const task = runwayTasks.find(t => t.id === taskId);
                if (task && runwayChatSendRef.current) {
                  runwayChatSendRef.current(`Tell me about the execution unit "${task.title}" — what was done and what's the status?`);
                }
              }}
              onSuggest={(prompt) => {
                if (runwayChatSendRef.current) runwayChatSendRef.current(prompt);
              }}
            />
          ) : mainView === "editorial" ? (
            <EditorialSidebar agents={agents.filter(a => a.domain_id === domain.id)} domainColor={domainColor} activeSub={editorialSub} onSubChange={setEditorialSub} signals={editorialSignals} />
          ) : mainView === "assets" ? (
            <AssetsSidebar domainColor={domainColor} />
          ) : mainView === "calendar" ? (
            <CalendarSidebar domainColor={domainColor} />
          ) : (
            <ConfigureSidebar domainColor={domainColor} />
          )}

          {/* ── CENTER CANVAS (changes per tab) ───────────────────────── */}
          {mainView === "studio" ? (
            <LiveCanvas
              state={orchestrator.state}
              scrollToStep={scrollToStep}
              onScrollComplete={handleScrollComplete}
              onRetry={(conceptId) => orchestrator.retryConcept(conceptId)}
              onApprove={handleApprove}
              onEditSection={handleEditSection}
              onRegenerate={(conceptId, direction) => orchestrator.regenerateConcept(conceptId, direction)}
              onGenerateNext={() => orchestrator.generateNextConcept()}
              brief={knowledgeGraph.brief as Record<string, string> | null}
            />
          ) : mainView === "runway" ? (
            <DomainChatSidePanel
              domainSlug={domainSlug}
              domainName={domain?.name ?? domainSlug}
              domainColor={domainColor}
              domainCode={domainCode}
              deptSlug={deptSlug}
              knowledgeGraph={knowledgeGraph}
              activeSection="runway"
              layout="canvas"
              systemPrompt={runwaySystemPrompt}
              approvedConcepts={approvedConcepts}
              suggestedPrompts={suggestedPrompts}
              sendRef={runwayChatSendRef}
              conversationId={runwayConvId}
              onConversationChange={setRunwayConvId}
            />
          ) : mainView === "assets" ? (
            <div className="flex-1 overflow-y-auto bg-background-deep">
              <AssetsPanel
                knowledgeGraph={knowledgeGraph}
                domainSlug={domainSlug}
                deptSlug={deptSlug}
                hideSidebar
              />
            </div>
          ) : mainView === "calendar" ? (
            <div className="flex-1 overflow-y-auto bg-background-deep">
              <CalendarPanel domainId={domain.id} hideSidebar />
            </div>
          ) : mainView === "editorial" ? (
            <div className="flex-1 overflow-y-auto bg-background-deep">
              <ThermalEditorial sub={editorialSub} domainSlug={domainSlug} />
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto bg-background-deep">
              <ConfigurePanel
                domain={{ id: domain.id, name: domain.name, slug: domain.slug, status: "active" }}
                domainColor={domainColor}
                agents={agents.filter(a => a.domain_id === domain.id)}
                presetCode={preset?.code}
                presetConcepts={preset?.concepts}
                presetDescription={preset?.description}
                deptSlug={deptSlug}
                deptName={dept?.name}
                brief={knowledgeGraph.brief ? {
                  brand_name: knowledgeGraph.brief.brand_name,
                  sector: knowledgeGraph.brief.sector,
                  stage: knowledgeGraph.brief.stage,
                  description: knowledgeGraph.brief.description,
                  target_audience: knowledgeGraph.brief.target_audience,
                  differentiator: knowledgeGraph.brief.differentiator,
                } : null}
                hideSidebar
              />
            </div>
          )}

          {/* ── RIGHT SIDEBAR: Full chat (V1 features) or Generation narration ── */}
          {mainView === "studio" ? (
            <GenerationPanel
              state={orchestrator.state}
              onRetry={(conceptId) => orchestrator.retryConcept(conceptId)}
              onGenerateNext={() => orchestrator.generateNextConcept()}
              currentConcept={orchestrator.currentConcept}
              nextPending={orchestrator.nextPending}
              isGenerating={orchestrator.isGenerating}
              domainColor={domainColor}
              domainSlug={domainSlug}
            />
          ) : mainView === "runway" ? (
            <RunwayHistory
              domainSlug={domainSlug}
              domainColor={domainColor}
              activeConvId={runwayConvId}
              onSelectConversation={(id) => setRunwayConvId(id)}
              onNewConversation={() => setRunwayConvId(null)}
            />
          ) : (
            <DomainChatSidePanel
              domainSlug={domainSlug}
              domainName={domain?.name ?? domainSlug}
              domainColor={domainColor}
              domainCode={domainCode}
              deptSlug={deptSlug}
              knowledgeGraph={knowledgeGraph}
              activeSection={mainView as DomainTab}
            />
          )}
        </div>

        {/* Floating "Generate Next" button — when idle with pending concepts */}
        {mainView === "studio" && !orchestrator.isGenerating && !orchestrator.state.complete && orchestrator.nextPending && !orchestrator.currentConcept && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
            <button
              onClick={() => orchestrator.generateNextConcept()}
              className="flex items-center gap-2 px-5 py-2.5 border text-[11px] font-mono font-medium transition-all hover:scale-[1.02]"
              style={{ backgroundColor: domainColor, borderColor: domainColor, color: "#0D0D0F" }}
            >
              <IconPlay size={14} strokeWidth={1.5} />
              Generate {orchestrator.nextPending.label}
            </button>
          </div>
        )}

        {/* Toast notification */}
        {toast && (
          <div className={cn(
            "fixed bottom-6 right-6 z-[200] flex items-center gap-2 px-4 py-2.5 border text-[11px] font-mono animate-in slide-in-from-bottom-2",
            toast.type === "success" ? "border-success/30 bg-surface text-success" : "border-error/30 bg-surface text-error",
          )}>
            {toast.type === "success" ? <IconCheckCircle size={12} /> : <IconAlertCircle size={12} />}
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Runway Sidebar — task queue + filters ────────────────────────────────────

function RunwaySidebarCompact({ domainColor, tasks: realTasks, counts, loading }: {
  domainColor: string;
  tasks: RunwayTask[];
  counts: RunwayCounts;
  loading: boolean;
}) {
  const [activeFilter, setActiveFilter] = useState("all");

  const doneCount = (counts.completed ?? 0) + (counts.complete ?? 0);
  const filters = [
    { id: "all", label: "All units", icon: IconCheckSquare, count: counts.total, color: undefined },
    { id: "active", label: "Active", icon: IconPlay, count: counts.active, color: "#22C55E" },
    { id: "planned", label: "Planned", icon: IconTarget, count: counts.planned ?? 0, color: "#3B82F6" },
    { id: "queued", label: "Queued", icon: IconClock, count: counts.queued, color: "#F59E0B" },
    { id: "complete", label: "Complete", icon: IconCheckCircle, count: doneCount, color: "#71717A" },
    { id: "failed", label: "Failed", icon: IconAlertCircle, count: counts.failed ?? 0, color: "#EF4444" },
  ];

  // Map real tasks to sidebar display format
  const tasks = realTasks.map(t => ({
    id: t.kid?.split("-").slice(-1)[0]?.toUpperCase() ?? t.id.slice(-6),
    label: t.title,
    agent: t.assigned_agent,
    status: t.status,
  }));

  const statusColor = (s: string) =>
    s === "active" ? "#22C55E" : s === "queued" ? "#F59E0B" : s === "planned" ? "#3B82F6"
    : s === "failed" ? "#EF4444" : s === "blocked" ? "#EF4444" : "#71717A";

  const filteredTasks = activeFilter === "all" ? tasks : tasks.filter(t => t.status === activeFilter);

  return (
    <aside className="hidden lg:flex flex-col w-[260px] shrink-0 border-r border-border bg-background overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <div className="text-os-title-sm text-foreground-muted mb-3">RUNWAY QUEUE</div>
        <div className="flex items-center gap-3 mb-2">
          <div className="flex-1 h-2 bg-border">
            <div
              className="h-full transition-all duration-700"
              style={{ width: counts.total > 0 ? `${Math.round((doneCount / counts.total) * 100)}%` : "0%", backgroundColor: domainColor }}
            />
          </div>
          <span className="text-[12px] font-mono text-foreground tabular-nums font-medium">
            {doneCount}/{counts.total}
          </span>
        </div>
        <p className="text-[11px] text-foreground-muted">
          {loading ? "Loading..." : counts.total === 0 ? "No tasks yet" : `${counts.active} active, ${counts.queued} queued`}
        </p>
      </div>

      {/* Filters */}
      <div className="px-3 py-2.5 border-b border-border shrink-0 space-y-0.5">
        {filters.map(({ id, label, icon: Icon, count, color }) => (
          <button
            key={id}
            onClick={() => setActiveFilter(id)}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 text-[11px] font-mono transition-colors",
              activeFilter === id
                ? "text-foreground bg-surface-raised border border-border"
                : "text-foreground-dim hover:text-foreground border border-transparent",
            )}
          >
            <Icon size={12} strokeWidth={1.5} style={activeFilter === id && color ? { color } : undefined} />
            <span className="flex-1 text-left">{label}</span>
            <span className="tabular-nums" style={color ? { color } : undefined}>{count}</span>
          </button>
        ))}
      </div>

      {/* Task items */}
      <div className="flex-1 overflow-y-auto py-1">
        {filteredTasks.map((task) => (
          <button
            key={task.id}
            className="w-full text-left px-5 py-3 transition-colors hover:bg-surface border-b border-border-subtle group"
          >
            <div className="flex items-start gap-2.5">
              <div
                className={cn("w-[6px] h-[6px] shrink-0 mt-1.5", task.status === "active" && "animate-pulse")}
                style={{ backgroundColor: statusColor(task.status) }}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-foreground-dim">{task.id}</span>
                </div>
                <p className="text-[11px] text-foreground mt-0.5 truncate group-hover:text-foreground">
                  {task.label}
                </p>
                {task.agent && (
                  <p className="text-[9px] font-mono text-foreground-dim mt-1 flex items-center gap-1">
                    <IconBot size={8} strokeWidth={1.5} />
                    {task.agent}
                  </p>
                )}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Footer */}
      <div className="px-5 py-3.5 border-t border-border shrink-0">
        <button
          className="w-full flex items-center justify-center gap-2 px-3 py-2 border text-[10px] font-mono transition-colors hover:bg-surface"
          style={{ borderColor: `${domainColor}40`, color: domainColor }}
        >
          <IconPlay size={10} strokeWidth={1.5} />
          Launch Task
        </button>
      </div>
    </aside>
  );
}

// ── Runway Canvas — vertical feed like Studio ───────────────────────────────

function RunwayCanvas({ domainColor, tasks: realTasks, onExecute }: { domainColor: string; tasks: RunwayTask[]; onExecute?: (taskId: string) => void }) {
  // Group real tasks into sections by status
  const timeAgo = (d: string | null) => {
    if (!d) return "";
    const ms = Date.now() - new Date(d).getTime();
    const min = Math.floor(ms / 60000);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    return `${Math.floor(hr / 24)}d ago`;
  };

  const mapTask = (t: RunwayTask, status: "running" | "review" | "scheduled" | "complete") => ({
    id: t.kid?.split("-").slice(-1)[0]?.toUpperCase() ?? t.id.slice(-6),
    taskId: t.id,
    title: t.title,
    agent: t.assigned_agent,
    status,
    progress: status === "running" ? undefined : status === "complete" || status === "review" ? 100 : 0,
    time: timeAgo(t.started_at ?? t.created_at),
  });

  const sections = [
    {
      id: "active",
      label: "Active Tasks",
      description: "Tasks currently being executed by agents",
      color: "#22C55E",
      items: realTasks.filter(t => t.status === "active").map(t => mapTask(t, "running")),
    },
    {
      id: "review",
      label: "Queued",
      description: "Tasks waiting to be picked up",
      color: "#F59E0B",
      items: realTasks.filter(t => t.status === "queued").map(t => mapTask(t, "review")),
    },
    {
      id: "draft",
      label: "Draft",
      description: "Tasks in draft state",
      color: "#3B82F6",
      items: realTasks.filter(t => t.status === "draft").map(t => mapTask(t, "scheduled")),
    },
    {
      id: "launched",
      label: "Completed",
      description: "Finished tasks",
      color: domainColor,
      items: realTasks.filter(t => t.status === "completed").map(t => mapTask(t, "complete")),
    },
  ].filter(s => s.items.length > 0);

  const statusIcon = (s: string) =>
    s === "running" ? <IconLoader size={12} strokeWidth={1.5} className="text-success animate-spin" /> :
    s === "review" ? <IconClock size={12} strokeWidth={1.5} className="text-warning" /> :
    s === "scheduled" ? <IconCalendar size={12} strokeWidth={1.5} className="text-foreground-dim" /> :
    <IconCheckCircle size={12} strokeWidth={1.5} className="text-success" />;

  if (sections.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background-deep">
        <div className="text-center px-8">
          <IconCheckSquare size={24} strokeWidth={1.5} className="text-foreground-dim mx-auto mb-3" />
          <p className="text-[14px] text-foreground-muted mb-1">No tasks yet</p>
          <p className="text-[11px] text-foreground-dim max-w-[280px]">
            Tasks are automatically created when you approve concepts in Studio.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-background-deep">
      <div className="max-w-[760px] mx-auto px-6 sm:px-10 py-8">
        {sections.map((section, si) => (
          <section key={section.id} className={cn(si > 0 && "mt-12")}>
            {/* Section divider — same style as Studio */}
            {si > 0 && (
              <div className="flex items-center gap-4 mb-8">
                <div className="flex-1 h-px" style={{ backgroundColor: `${section.color}30` }} />
                <div className="flex items-center gap-2.5 px-3 py-1.5 border" style={{ borderColor: `${section.color}30` }}>
                  <div className="w-2 h-2" style={{ backgroundColor: section.color }} />
                  <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: section.color }}>{section.label}</span>
                </div>
                <div className="flex-1 h-px" style={{ backgroundColor: `${section.color}30` }} />
              </div>
            )}

            {/* Section header — same style as Studio step headers */}
            <div className="flex items-start gap-4 mb-6 px-4 py-4 border border-border" style={{ backgroundColor: `${section.color}05` }}>
              <div
                className="w-9 h-9 grid place-items-center text-[12px] font-mono font-bold shrink-0"
                style={{
                  backgroundColor: `${section.color}15`,
                  border: `2px solid ${section.color}`,
                  color: section.color,
                }}
              >
                {section.items.length}
              </div>
              <div className="flex-1 min-w-0 pt-0.5">
                <h2 className="text-[18px] font-medium text-foreground">{section.label}</h2>
                <p className="text-[12px] text-foreground-muted mt-1">{section.description}</p>
              </div>
            </div>

            {/* Task cards — simple vertical list */}
            <div className="ml-12 space-y-3">
              {section.items.map((item) => (
                <div key={item.id} className="border border-border bg-surface hover:bg-surface-raised transition-colors cursor-pointer">
                  <div className="h-[3px]" style={{ backgroundColor: section.color, opacity: item.status === "scheduled" ? 0.2 : 0.5 }} />
                  <div className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 mt-0.5">
                        {statusIcon(item.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-mono text-foreground-dim">{item.id}</span>
                          <span className="text-[10px] font-mono text-foreground-dim ml-auto">{item.time}</span>
                        </div>
                        <p className="text-[14px] font-medium text-foreground">{item.title}</p>
                        {item.agent && (
                          <div className="flex items-center gap-1.5 mt-2">
                            <IconBot size={10} strokeWidth={1.5} className="text-foreground-dim" />
                            <span className="text-[10px] font-mono text-foreground-dim">{item.agent}</span>
                          </div>
                        )}
                        {/* Progress bar for running tasks */}
                        {item.status === "running" && (
                          <div className="flex items-center gap-3 mt-3">
                            <div className="flex-1 h-1.5 bg-border">
                              <div
                                className="h-full transition-all duration-700 animate-pulse"
                                style={{ width: `${item.progress}%`, backgroundColor: section.color }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-foreground-muted tabular-nums">{item.progress}%</span>
                          </div>
                        )}
                        {/* Execute button for queued tasks */}
                        {(item.status === "review" || item.status === "scheduled") && onExecute && (
                          <button
                            onClick={(e) => { e.stopPropagation(); onExecute(item.taskId); }}
                            className="flex items-center gap-1.5 mt-3 px-3 py-1.5 text-[10px] font-mono font-medium border transition-colors"
                            style={{ borderColor: `${section.color}40`, color: section.color }}
                          >
                            <IconPlay size={10} strokeWidth={1.5} />
                            Run task
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

// ── Editorial Sidebar — views + agents + signals ────────────────────────────

function EditorialSidebar({ agents, domainColor, activeSub, onSubChange, signals: realSignals }: {
  agents: Array<{ id: string; name: string; layer: string; status: string }>;
  domainColor: string;
  activeSub: string;
  onSubChange: (sub: "overview" | "pipeline" | "stack" | "loom" | "graph") => void;
  signals: EditorialSignal[];
}) {
  const subs = [
    { id: "overview" as const, label: "Overview", icon: IconGauge },
    { id: "pipeline" as const, label: "Pipeline", icon: IconWorkflow },
    { id: "stack" as const, label: "Stack", icon: IconLayers },
    { id: "loom" as const, label: "Loom", icon: IconActivity },
    { id: "graph" as const, label: "Graph", icon: IconBrain },
  ];

  // P2-22 fix: show "loading" instead of permanent "alert" when no signals
  const signals = realSignals.length > 0 ? realSignals : [
    { label: "Waiting for data", status: "good" as const },
  ];

  const signalColor = (s: string) =>
    s === "good" ? "#22C55E" : s === "warning" ? "#F59E0B" : s === "alert" ? "#EF4444" : "#71717A";

  return (
    <aside className="hidden lg:flex flex-col w-[260px] shrink-0 border-r border-border bg-background overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <div className="text-os-title-sm text-foreground-muted mb-2">EDITORIAL</div>
        <p className="text-[11px] text-foreground-muted">Review, curate, monitor quality</p>
      </div>

      {/* Sub-views */}
      <div className="px-3 py-2.5 border-b border-border shrink-0 space-y-0.5">
        {subs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onSubChange(id)}
            className={cn(
              "w-full flex items-center gap-2.5 px-3 py-2 text-[11px] font-mono transition-colors",
              activeSub === id
                ? "text-foreground bg-surface-raised border border-border"
                : "text-foreground-dim hover:text-foreground border border-transparent",
            )}
          >
            <Icon size={12} strokeWidth={1.5} style={activeSub === id ? { color: domainColor } : undefined} />
            <span className="flex-1 text-left">{label}</span>
            {activeSub === id && (
              <div className="w-1.5 h-1.5" style={{ backgroundColor: domainColor }} />
            )}
          </button>
        ))}
      </div>

      {/* Signals */}
      <div className="px-5 py-2.5 border-b border-border shrink-0">
        <span className="text-os-title-sm text-foreground-dim">SIGNALS</span>
      </div>
      <div className="px-3 py-1 space-y-0.5">
        {signals.map((sig) => (
          <div key={sig.label} className="flex items-center gap-2.5 px-3 py-2 hover:bg-surface transition-colors cursor-pointer">
            <div className="w-[6px] h-[6px] shrink-0" style={{ backgroundColor: signalColor(sig.status) }} />
            <span className="text-[10px] font-mono text-foreground-muted flex-1 truncate">{sig.label}</span>
          </div>
        ))}
      </div>

      {/* Agents */}
      <div className="px-5 py-2.5 border-b border-border border-t border-border mt-1 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-os-title-sm text-foreground-dim">AGENTS</span>
          <span className="text-[9px] font-mono text-foreground-dim tabular-nums">{agents.length}</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {agents.map((agent) => (
          <button key={agent.id} className="w-full text-left px-5 py-2.5 transition-colors hover:bg-surface border-b border-border-subtle">
            <div className="flex items-center gap-2.5">
              <div className={cn(
                "w-[6px] h-[6px] shrink-0",
                agent.status === "active" ? "bg-success" : "bg-foreground-dim",
              )} />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-mono text-foreground truncate">{agent.name}</p>
                <p className="text-[9px] font-mono text-foreground-dim">{agent.layer}</p>
              </div>
              {agent.status === "active" && (
                <span className="text-[8px] font-mono text-success">ON</span>
              )}
            </div>
          </button>
        ))}
        {agents.length === 0 && (
          <div className="px-5 py-8 text-center">
            <IconBot size={16} strokeWidth={1.5} className="text-foreground-dim mx-auto mb-2" />
            <p className="text-[11px] text-foreground-dim">No agents deployed</p>
          </div>
        )}
      </div>
    </aside>
  );
}

// ── Calendar Sidebar — schedule types + upcoming items ───────────────────────

function CalendarSidebar({ domainColor }: { domainColor: string }) {
  return (
    <aside className="hidden lg:flex flex-col w-[260px] shrink-0 border-r border-border bg-background overflow-hidden">
      <div className="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <div className="text-os-title-sm text-foreground-muted mb-2">SCHEDULES</div>
        <p className="text-[11px] text-foreground-muted">Plan and track domain milestones</p>
      </div>
      <div className="flex-1 flex items-center justify-center px-5">
        <div className="text-center space-y-2">
          <IconCalendar size={20} strokeWidth={1.5} className="text-foreground-dim mx-auto" />
          <p className="text-[12px] text-foreground-muted">No schedules yet</p>
          <p className="text-[10px] text-foreground-dim">Schedules will appear here when tasks are created in Runway.</p>
        </div>
      </div>
      <div className="px-5 py-3.5 border-t border-border shrink-0">
        <button
          className="w-full flex items-center justify-center gap-2 px-3 py-2 border text-[10px] font-mono transition-colors hover:bg-surface"
          style={{ borderColor: `${domainColor}40`, color: domainColor }}
        >
          <IconCalendarDays size={10} strokeWidth={1.5} />
          New Schedule
        </button>
      </div>
    </aside>
  );
}

// ── Assets Sidebar — filters, groups, formats ───────────────────────────────

function AssetsSidebar({ domainColor }: { domainColor: string }) {
  return (
    <aside className="hidden lg:flex flex-col w-[260px] shrink-0 border-r border-border bg-background overflow-hidden">
      <div className="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <div className="text-os-title-sm text-foreground-muted mb-3">ASSET LIBRARY</div>
        <p className="text-[11px] text-foreground-muted">Approved concepts become assets</p>
      </div>
      <div className="flex-1 flex items-center justify-center px-5">
        <div className="text-center space-y-2">
          <IconFolder size={20} strokeWidth={1.5} className="text-foreground-dim mx-auto" />
          <p className="text-[12px] text-foreground-muted">Assets appear as you approve</p>
          <p className="text-[10px] text-foreground-dim">Approve concepts in Studio to build your asset library.</p>
        </div>
      </div>
      <div className="px-5 py-3.5 border-t border-border shrink-0">
        <button
          className="w-full flex items-center justify-center gap-2 px-3 py-2 border text-[10px] font-mono transition-colors hover:bg-surface"
          style={{ borderColor: `${domainColor}40`, color: domainColor }}
        >
          <IconUpload size={10} strokeWidth={1.5} />
          Import Assets
        </button>
      </div>
    </aside>
  );
}

// ── Configure Sidebar — settings navigation with icons + sections ───────────

function ConfigureSidebar({ domainColor }: { domainColor: string }) {
  const [activeSection, setActiveSection] = useState("domain");

  const sections = [
    { id: "domain", label: "Domain", icon: IconSettings2, description: "Name, slug, status" },
    { id: "agents", label: "Agents", icon: IconBot, description: "Deploy and configure" },
    { id: "api-keys", label: "API Keys", icon: IconKey, description: "Provider credentials" },
    { id: "knowledge", label: "Knowledge", icon: IconBrain, description: "Graph and embeddings" },
    { id: "connections", label: "Connections", icon: IconPlug, description: "External services" },
  ];

  const dangerSection = { id: "danger", label: "Danger Zone", icon: IconTrash, description: "Reset or delete" };

  return (
    <aside className="hidden lg:flex flex-col w-[260px] shrink-0 border-r border-border bg-background overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <div className="text-os-title-sm text-foreground-muted mb-2">SETTINGS</div>
        <p className="text-[11px] text-foreground-muted">Domain configuration</p>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-2">
        {sections.map((section) => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            className={cn(
              "w-full text-left px-5 py-3 transition-colors relative",
              activeSection === section.id
                ? "bg-surface"
                : "hover:bg-surface/30",
            )}
          >
            {activeSection === section.id && (
              <div className="absolute left-0 top-1 bottom-1 w-[3px]" style={{ backgroundColor: domainColor }} />
            )}
            <div className="flex items-start gap-3">
              <div
                className="w-7 h-7 shrink-0 grid place-items-center mt-0.5"
                style={{
                  backgroundColor: activeSection === section.id ? `${domainColor}15` : "transparent",
                  border: `1.5px solid ${activeSection === section.id ? domainColor : "hsl(var(--border))"}`,
                }}
              >
                <section.icon
                  size={12}
                  strokeWidth={1.5}
                  style={{ color: activeSection === section.id ? domainColor : "hsl(var(--foreground-dim))" }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <span className={cn(
                  "text-[12px] font-medium",
                  activeSection === section.id ? "text-foreground" : "text-foreground-dim",
                )}>
                  {section.label}
                </span>
                <p className="text-[10px] text-foreground-dim mt-0.5">{section.description}</p>
              </div>
            </div>
          </button>
        ))}

        {/* Separator */}
        <div className="mx-5 my-2 h-px bg-border" />

        {/* Danger zone */}
        <button
          onClick={() => setActiveSection("danger")}
          className={cn(
            "w-full text-left px-5 py-3 transition-colors relative",
            activeSection === "danger" ? "bg-error/5" : "hover:bg-surface/30",
          )}
        >
          {activeSection === "danger" && (
            <div className="absolute left-0 top-1 bottom-1 w-[3px] bg-error" />
          )}
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "w-7 h-7 shrink-0 grid place-items-center mt-0.5 border-[1.5px]",
                activeSection === "danger" ? "border-error bg-error/10" : "border-border",
              )}
            >
              <dangerSection.icon
                size={12}
                strokeWidth={1.5}
                className={activeSection === "danger" ? "text-error" : "text-foreground-dim"}
              />
            </div>
            <div className="flex-1 min-w-0">
              <span className={cn(
                "text-[12px] font-medium",
                activeSection === "danger" ? "text-error" : "text-foreground-dim",
              )}>
                {dangerSection.label}
              </span>
              <p className="text-[10px] text-foreground-dim mt-0.5">{dangerSection.description}</p>
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}

// ── Mobile input bar (shown only on small screens when GenerationPanel is hidden) ──

function MobileInputBar({ prompt, onProvideInput }: { prompt: string | null; onProvideInput: (d: string) => void }) {
  const [input, setInput] = useState("");
  return (
    <div className="lg:hidden shrink-0 border-t border-border bg-surface px-4 py-3">
      {prompt && (
        <p className="text-[11px] text-foreground-muted mb-2 flex items-center gap-2">
          <span className="w-2 h-2 bg-warning animate-pulse shrink-0" />
          {prompt}
        </p>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter" && input.trim()) {
              onProvideInput(input.trim());
              setInput("");
            }
          }}
          placeholder="Type your direction..."
          className="flex-1 bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted"
        />
        <button
          onClick={() => { if (input.trim()) { onProvideInput(input.trim()); setInput(""); } }}
          disabled={!input.trim()}
          className="w-9 h-9 border border-border grid place-items-center text-foreground-dim hover:text-foreground hover:bg-surface disabled:opacity-30 transition-colors shrink-0"
        >
          <IconArrowUpRight size={12} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
