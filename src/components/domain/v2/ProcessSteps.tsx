"use client";

import { cn } from "@/lib/utils";
import { IconCheck, IconLoader, IconAlertCircle, IconX } from "@/components/icons";
import { STEP_COLORS, type OrchestratorState } from "@/lib/domain-v2/orchestrator";

interface ProcessStepsProps {
  state: OrchestratorState;
  onStepClick: (stepIndex: number) => void;
  isGenerating?: boolean;
  onStop?: () => void;
}

export function ProcessSteps({ state, onStepClick, isGenerating, onStop }: ProcessStepsProps) {
  const totalConcepts = state.steps.reduce((s, st) => s + st.concepts.length, 0);
  const completedConcepts = state.steps.reduce((s, st) => s + st.concepts.filter(c => c.status === "complete" || c.status === "approved").length, 0);
  const progress = totalConcepts > 0 ? (completedConcepts / totalConcepts) * 100 : 0;

  return (
    <aside className="w-[260px] shrink-0 border-r border-border flex flex-col overflow-hidden bg-background hidden md:flex">
      {/* Progress header — stronger contrast */}
      <div className="px-5 pt-5 pb-4 border-b border-border shrink-0">
        <div className="text-os-title-sm text-foreground-muted mb-3">GENERATION PROGRESS</div>
        <div className="flex items-center gap-3 mb-2.5">
          <div className="flex-1 h-2 bg-border">
            <div
              className="h-full transition-all duration-700 ease-out"
              style={{ width: `${progress}%`, backgroundColor: progress === 100 ? "#22C55E" : "hsl(var(--foreground))" }}
            />
          </div>
          <span className="text-[12px] font-mono text-foreground tabular-nums font-medium">
            {completedConcepts}/{totalConcepts}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[11px] text-foreground-muted">
            {state.complete
              ? "All steps complete"
              : state.started
              ? `Step ${state.currentStepIndex + 1}: ${state.steps[state.currentStepIndex]?.label}`
              : "Ready to generate"}
          </p>
          {isGenerating && onStop && (
            <button
              onClick={onStop}
              className="flex items-center gap-1 px-2 py-1 text-[9px] font-mono text-error border border-error/30 hover:bg-error/10 transition-colors"
            >
              <IconX size={8} strokeWidth={2} />
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Steps with vertical timeline */}
      <div className="flex-1 overflow-y-auto py-2">
        {state.steps.map((step, i) => {
          const isActive = state.currentStepIndex === i && step.status !== "complete" && step.status !== "pending";
          const isComplete = step.status === "complete";
          const isGenerating = step.status === "generating";
          const isPending = step.status === "pending";
          const stepColor = STEP_COLORS[step.id] ?? "#D4D4D8";
          const completedCount = step.concepts.filter(c => c.status === "complete" || c.status === "approved").length;
          const totalCount = step.concepts.length;
          const isLast = i === state.steps.length - 1;

          return (
            <div key={step.id} className="relative">
              {/* Vertical timeline connector */}
              {!isLast && (
                <div
                  className="absolute left-[29px] w-px"
                  style={{
                    top: 36, bottom: 0,
                    backgroundColor: isComplete ? `${stepColor}40` : "hsl(var(--border))",
                  }}
                />
              )}

              {/* Active step left accent bar */}
              {(isActive || isGenerating) && (
                <div className="absolute left-0 top-1 bottom-1 w-[3px]" style={{ backgroundColor: stepColor }} />
              )}

              <button
                onClick={() => onStepClick(i)}
                className={cn(
                  "w-full text-left px-5 py-3.5 transition-colors relative",
                  (isActive || isGenerating) && "bg-surface",
                  isComplete && "hover:bg-surface/30",
                  isPending && "opacity-35",
                  !isPending && !isActive && !isGenerating && "hover:bg-surface/30",
                )}
              >
                <div className="flex items-start gap-3">
                  {/* Step badge — larger, more prominent */}
                  <div
                    className="w-6 h-6 shrink-0 grid place-items-center text-[10px] font-mono font-bold mt-0.5 relative z-10"
                    style={{
                      backgroundColor: isComplete ? stepColor : isGenerating ? `${stepColor}15` : "hsl(var(--background))",
                      border: isComplete ? "none" : `1.5px solid ${isPending ? "hsl(var(--border))" : stepColor}`,
                      color: isComplete ? "hsl(var(--background))" : isPending ? "hsl(var(--foreground-dim))" : stepColor,
                    }}
                  >
                    {isComplete ? <IconCheck size={10} strokeWidth={3} /> :
                     isGenerating ? <IconLoader size={10} strokeWidth={1.5} className="animate-spin" /> :
                     i + 1}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {/* Label + count */}
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "text-[12px] font-medium truncate",
                        (isActive || isGenerating || isComplete) ? "text-foreground" : "text-foreground-dim",
                      )}>
                        {step.label}
                      </span>
                      {isGenerating && (
                        <span className="text-[9px] font-mono font-medium tabular-nums shrink-0 px-1.5 py-px" style={{ color: stepColor, backgroundColor: `${stepColor}15` }}>
                          {completedCount}/{totalCount}
                        </span>
                      )}
                      {isComplete && (
                        <span className="text-[8px] font-mono shrink-0" style={{ color: stepColor }}>Done</span>
                      )}
                    </div>

                    {/* Description */}
                    <p className={cn(
                      "text-[10px] mt-0.5 leading-relaxed",
                      (isActive || isGenerating) ? "text-foreground-muted" : "text-foreground-dim",
                    )}>
                      {step.description}
                    </p>

                    {/* Concept list */}
                    <div className="mt-2.5 space-y-1">
                      {step.concepts.map((c, ci) => {
                        const isConceptComplete = c.status === "complete";
                        const isConceptGenerating = c.status === "generating";
                        const isConceptError = c.status === "error";

                        if (isPending && c.status === "pending") {
                          return (
                            <div key={c.id} className="flex items-center gap-2 animate-card-in" style={{ animationDelay: `${ci * 100}ms` }}>
                              <div className="w-[5px] h-[5px] shrink-0 bg-border" />
                              <div className="h-[7px] flex-1 animate-shimmer" style={{ maxWidth: `${60 + (ci % 3) * 15}%` }} />
                            </div>
                          );
                        }

                        return (
                          <div
                            key={c.id}
                            className="flex items-center gap-2 animate-card-in"
                            style={{ animationDelay: `${ci * 80}ms` }}
                          >
                            {/* Status indicator — square dot */}
                            <div
                              className={cn(
                                "w-[6px] h-[6px] shrink-0 transition-all duration-500",
                                isConceptGenerating && "animate-pulse",
                              )}
                              style={{
                                backgroundColor:
                                  isConceptComplete ? stepColor :
                                  isConceptGenerating ? stepColor :
                                  isConceptError ? "#EF4444" :
                                  "hsl(var(--border))",
                              }}
                            />
                            <span className={cn(
                              "text-[10px] font-mono truncate transition-colors duration-300",
                              isConceptComplete ? "text-foreground-muted" :
                              isConceptGenerating ? "text-foreground" :
                              isConceptError ? "text-error" :
                              "text-foreground-dim/40",
                            )}>
                              {c.label}
                            </span>
                            {isConceptComplete && (
                              <IconCheck size={8} strokeWidth={2.5} className="shrink-0 ml-auto" style={{ color: stepColor }} />
                            )}
                            {isConceptGenerating && (
                              <IconLoader size={8} strokeWidth={1.5} className="shrink-0 ml-auto animate-spin" style={{ color: stepColor }} />
                            )}
                            {isConceptError && (
                              <IconAlertCircle size={8} strokeWidth={1.5} className="shrink-0 ml-auto text-error" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Segmented progress bar for generating step */}
                    {isGenerating && (
                      <div className="flex gap-[2px] mt-2.5">
                        {step.concepts.map(c => (
                          <div
                            key={c.id}
                            className={cn("h-[3px] flex-1 transition-all duration-500", c.status === "generating" && "animate-pulse")}
                            style={{
                              backgroundColor:
                                c.status === "complete" ? stepColor :
                                c.status === "generating" ? `${stepColor}50` :
                                "hsl(var(--border))",
                            }}
                          />
                        ))}
                      </div>
                    )}

                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer — stronger status signal */}
      <div className="px-5 py-3.5 border-t border-border shrink-0">
        {state.complete ? (
          <div className="flex items-center gap-2.5 px-3 py-2 bg-success/10 border border-success/20">
            <div className="w-2.5 h-2.5 bg-success" />
            <span className="text-[10px] font-mono text-success font-medium">All steps complete</span>
          </div>
        ) : state.started ? (
          <div className="flex items-center gap-2.5">
            <div className={cn(
              "w-2 h-2",
              state.isRunning ? "bg-foreground animate-pulse" : "bg-primary",
            )} />
            <span className="text-[10px] font-mono text-foreground-muted">
              {state.isRunning
                ? "Generating..."
                : "Review & approve to continue"}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="w-2 h-2 bg-foreground-dim/30" />
            <span className="text-[10px] font-mono text-foreground-dim">Ready</span>
          </div>
        )}
      </div>
    </aside>
  );
}
