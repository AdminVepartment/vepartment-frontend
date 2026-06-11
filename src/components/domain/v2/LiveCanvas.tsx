"use client";

import { useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { IconCheck, IconLoader, IconMessageSquare, IconAlertCircle } from "@/components/icons";
import { STEP_COLORS, type OrchestratorState } from "@/lib/domain-v2/orchestrator";
import { CanvasCard } from "./CanvasCard";

interface LiveCanvasProps {
  state: OrchestratorState;
  scrollToStep?: number | null;
  onScrollComplete?: () => void;
  onRetry?: (conceptId: string) => void;
  onApprove?: (conceptId: string, notes?: string) => void;
  onEditSection?: (conceptId: string, sectionIndex: number, newBody: string) => void;
  onRegenerate?: (conceptId: string, direction?: string) => void;
  onGenerateNext?: () => void;
  brief?: Record<string, string> | null;
}

export function LiveCanvas({ state, scrollToStep, onScrollComplete, onRetry, onApprove, onEditSection, onRegenerate, onGenerateNext, brief }: LiveCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (scrollToStep == null) return;
    const step = state.steps[scrollToStep];
    if (!step) return;
    const el = stepRefs.current[step.id];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      onScrollComplete?.();
    }
  }, [scrollToStep, state.steps, onScrollComplete]);

  const setStepRef = useCallback((id: string) => (el: HTMLDivElement | null) => {
    stepRefs.current[id] = el;
  }, []);

  // GAP 16 fix: auto-scroll to bottom when generation completes
  const completionRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.complete) {
      completionRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [state.complete]);

  const hasAnyContent = state.steps.some(s => s.status !== "pending");

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto bg-background-deep">
      {!hasAnyContent && !state.started ? (
        <div className="max-w-[600px] mx-auto px-6 sm:px-10 py-8">
          <div className="mb-6">
            <h2 className="text-[16px] font-medium text-foreground mb-1">Generation Plan</h2>
            <p className="text-[12px] text-foreground-muted">
              Here&apos;s what will be generated from your brief. Generation starts automatically.
            </p>
          </div>
          {state.steps.map((step, si) => {
            const stepColor = STEP_COLORS[step.id] ?? "#A1A1AA";
            return (
              <div key={step.id} className="mb-4 border border-border">
                <div className="px-4 py-3 border-b border-border flex items-center gap-3" style={{ backgroundColor: `${stepColor}08` }}>
                  <div className="w-7 h-7 grid place-items-center text-[11px] font-mono font-bold shrink-0" style={{ backgroundColor: `${stepColor}15`, border: `1.5px solid ${stepColor}`, color: stepColor }}>
                    {si + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-[13px] font-medium text-foreground">{step.label}</p>
                    <p className="text-[10px] text-foreground-muted">{step.description}</p>
                  </div>
                  <span className="text-[9px] font-mono text-foreground-dim">{step.concepts.length} concepts</span>
                </div>
                <div className="px-4 py-2 space-y-1">
                  {step.concepts.map(c => (
                    <div key={c.id} className="flex items-center gap-2.5 py-1.5">
                      <div className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: stepColor }} />
                      <span className="text-[11px] text-foreground flex-1">{c.label}</span>
                      {c.keywords && c.keywords.length > 0 && (
                        <span className="text-[8px] font-mono text-foreground-dim">{c.keywords.length} kw</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="mt-2 flex items-center gap-3">
            <div className="w-3 h-3 bg-foreground-dim animate-pulse" />
            <span className="text-[11px] text-foreground-dim">Starting generation...</span>
          </div>
        </div>
      ) : (
        <div className="max-w-[760px] mx-auto px-6 sm:px-10 py-8">
          {state.steps.map((step, i) => {
            const isPending = step.status === "pending";
            const isGenerating = step.status === "generating";
            const isComplete = step.status === "complete";
            const hasConcepts = step.concepts.some(c => c.status !== "pending");
            const stepColor = STEP_COLORS[step.id] ?? "#D4D4D8";
            const completedCount = step.concepts.filter(c => c.status === "complete" || c.status === "approved").length;
            const errorCount = step.concepts.filter(c => c.status === "error").length;
            const isBriefStep = step.id === "brief";

            // Show brief step as a summary card
            if (isBriefStep) {
              if (!brief) return null;
              return (
                <section key="brief" ref={setStepRef("brief")} className="mb-8">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-9 h-9 grid place-items-center bg-primary text-background">
                      <IconCheck size={14} strokeWidth={2.5} />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-medium text-foreground">Brief</h2>
                      <p className="text-[12px] text-foreground-muted">Your project context</p>
                    </div>
                  </div>
                  <div className="ml-12 border border-border bg-surface p-4 space-y-2">
                    {[
                      ["Brand", brief.brand_name],
                      ["Sector", brief.sector],
                      ["Audience", brief.target_audience],
                      ["Differentiator", brief.differentiator],
                      ["Stage", brief.stage],
                    ].filter(([, v]) => v).map(([label, value]) => (
                      <div key={label} className="flex gap-3">
                        <span className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider w-24 shrink-0 pt-0.5">{label}</span>
                        <span className="text-[13px] text-foreground-muted">{value}</span>
                      </div>
                    ))}
                  </div>
                </section>
              );
            }

            if (isPending && !hasConcepts) return null;

            return (
              <section key={step.id} ref={setStepRef(step.id)} className={cn(i > 0 && "mt-12")}>
                {/* Step divider — colored accent line */}
                {i > 0 && (
                  <div className="flex items-center gap-4 mb-8">
                    <div className="flex-1 h-px" style={{ backgroundColor: `${stepColor}30` }} />
                    <div className="flex items-center gap-2.5 px-3 py-1.5 border" style={{ borderColor: `${stepColor}30` }}>
                      <div className="w-2 h-2" style={{ backgroundColor: stepColor }} />
                      <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: stepColor }}>Step {i + 1}</span>
                    </div>
                    <div className="flex-1 h-px" style={{ backgroundColor: `${stepColor}30` }} />
                  </div>
                )}

                {/* Step header — stronger with accent tint */}
                <div className="flex items-start gap-4 mb-6 px-4 py-4 border border-border" style={{ backgroundColor: `${stepColor}05` }}>
                  <div className="shrink-0 relative">
                    <div
                      className={cn(
                        "w-9 h-9 grid place-items-center text-[12px] font-mono font-bold",
                        isComplete ? "text-background" : "text-foreground",
                      )}
                      style={{
                        backgroundColor: isComplete ? stepColor : isGenerating ? `${stepColor}15` : "transparent",
                        border: isComplete ? "none" : `2px solid ${isGenerating ? stepColor : "#303035"}`,
                        color: isComplete ? "hsl(var(--background))" : isGenerating ? stepColor : "hsl(var(--foreground-dim))",
                      }}
                    >
                      {isComplete ? <IconCheck size={14} strokeWidth={2.5} /> :
                       isGenerating ? <IconLoader size={14} strokeWidth={1.5} className="animate-spin" /> :
                       i + 1}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-center gap-3">
                      <h2 className="text-[18px] font-medium text-foreground">
                        {step.label}
                      </h2>
                      {isGenerating && (
                        <span className="text-[10px] font-mono font-medium px-2.5 py-1 border" style={{ borderColor: `${stepColor}50`, color: stepColor, backgroundColor: `${stepColor}08` }}>
                          {completedCount}/{step.concepts.length}
                        </span>
                      )}
                      {isComplete && (
                        <span className="text-[10px] font-mono font-medium px-2 py-0.5" style={{ color: stepColor, backgroundColor: `${stepColor}10` }}>Complete</span>
                      )}
                      {errorCount > 0 && (
                        <span className="text-[10px] font-mono font-medium px-2 py-0.5 flex items-center gap-1 bg-error/10 text-error">
                          <IconAlertCircle size={10} strokeWidth={1.5} />
                          {errorCount} failed
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-foreground-muted mt-1">{step.description}</p>
                  </div>
                </div>

                {/* Concept cards */}
                <div className="ml-12 space-y-3">
                  {step.concepts.map((concept, ci) => (
                    <CanvasCard
                      key={concept.id}
                      concept={concept}
                      stepColor={stepColor}
                      index={ci}
                      onRetry={onRetry}
                      onApprove={onApprove}
                      onEditSection={onEditSection}
                      onRegenerate={onRegenerate}
                      isApproved={concept.status === "approved"}
                    />
                  ))}
                </div>
              </section>
            );
          })}

          {/* Completion */}
          {state.complete && (
            <div ref={completionRef} className="mt-12 mb-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="flex-1 border-t border-foreground/20" />
                <div className="w-3 h-3 bg-foreground rotate-45" />
                <div className="flex-1 border-t border-foreground/20" />
              </div>
              <div className="text-center">
                <p className="text-[16px] font-medium text-foreground mb-1">Brand generation complete</p>
                <p className="text-[12px] text-foreground-muted">
                  {state.steps.reduce((sum, s) => sum + s.concepts.length, 0)} concepts generated. Use the chat to refine any section.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
