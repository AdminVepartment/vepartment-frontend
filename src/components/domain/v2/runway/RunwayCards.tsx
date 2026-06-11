"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  IconCheck, IconX, IconPlay, IconEdit, IconTrash,
  IconChevronDown, IconChevronUp, IconAlertCircle,
  IconTarget, IconLayers, IconCheckCircle, IconClock,
  IconArrowRight, IconMessageSquare, IconZap, IconFlag,
} from "@/components/icons";

// ═══════════════════════════════════════════════════════════════════════════════
// RUNWAY INTERACTIVE CARDS
// Render inside chat messages to give user agency over execution:
//   1. PlanPreview   — editable steps before execution
//   2. ApprovalGate  — pause for yes/no decision
//   3. DataInputCard — pause for user data
//   4. TaskComplete  — pause for manual real-world action
//   5. PathSelect    — pause for user to choose direction
//   6. ExecSummary   — post-execution confidence + results
// ═══════════════════════════════════════════════════════════════════════════════

// ── 1. Plan Preview Card ─────────────────────────────────────────────────────
// Shows numbered execution steps. User can edit, remove, reorder, then approve.

export interface PlanStep {
  id: string;
  order: number;
  action: string;
  tool: string;
  success_criteria: string;
  enabled: boolean;
}

interface PlanPreviewProps {
  title: string;
  objective: string;
  steps: PlanStep[];
  sources: string[];
  domainColor: string;
  onApprove: (steps: PlanStep[]) => void;
  onReject: () => void;
  locked?: boolean;
}

export function PlanPreview({
  title, objective, steps: initialSteps, sources, domainColor,
  onApprove, onReject, locked = false,
}: PlanPreviewProps) {
  const [steps, setSteps] = useState(initialSteps);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const enabledSteps = steps.filter(s => s.enabled);

  function toggleStep(id: string) {
    if (locked) return;
    setSteps(prev => prev.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  }

  function startEdit(step: PlanStep) {
    if (locked) return;
    setEditing(step.id);
    setEditText(step.action);
  }

  function saveEdit(id: string) {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, action: editText } : s));
    setEditing(null);
  }

  function moveStep(id: string, dir: -1 | 1) {
    if (locked) return;
    setSteps(prev => {
      const idx = prev.findIndex(s => s.id === id);
      if (idx < 0) return prev;
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy.map((s, i) => ({ ...s, order: i + 1 }));
    });
  }

  return (
    <div className="border border-border bg-surface my-2">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border-subtle flex items-start gap-3">
        <div className="w-7 h-7 grid place-items-center shrink-0 border-2" style={{ borderColor: domainColor }}>
          <IconTarget size={14} strokeWidth={1.5} style={{ color: domainColor }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-widest mb-0.5">Execution Plan</div>
          <p className="text-[13px] font-medium text-foreground">{title}</p>
          <p className="text-[11px] text-foreground-muted mt-0.5">{objective}</p>
        </div>
      </div>

      {/* Steps */}
      <div className="px-4 py-3 space-y-1.5">
        {steps.map((step) => (
          <div
            key={step.id}
            className={cn(
              "flex items-start gap-2.5 px-3 py-2 transition-colors",
              step.enabled ? "bg-background" : "bg-background/50 opacity-40",
              !locked && "group",
            )}
          >
            {/* Toggle checkbox */}
            <button
              onClick={() => toggleStep(step.id)}
              disabled={locked}
              className={cn(
                "w-5 h-5 shrink-0 mt-0.5 grid place-items-center border transition-colors",
                step.enabled ? "border-primary bg-primary/10" : "border-border",
              )}
            >
              {step.enabled && <IconCheck size={10} strokeWidth={2} className="text-primary" />}
            </button>

            {/* Step content */}
            <div className="flex-1 min-w-0">
              {editing === step.id ? (
                <div className="flex items-center gap-2">
                  <input
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") saveEdit(step.id); if (e.key === "Escape") setEditing(null); }}
                    className="flex-1 px-2 py-1 bg-background border border-border text-[11px] font-mono text-foreground focus:outline-none focus:border-primary"
                    autoFocus
                  />
                  <button onClick={() => saveEdit(step.id)} className="text-success"><IconCheck size={12} strokeWidth={1.5} /></button>
                  <button onClick={() => setEditing(null)} className="text-foreground-dim"><IconX size={12} strokeWidth={1.5} /></button>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <span className="text-[10px] font-mono text-foreground-dim shrink-0 mt-0.5 w-4 text-right">{step.order}.</span>
                  <div className="flex-1">
                    <p className="text-[11px] text-foreground">{step.action}</p>
                    {step.tool && (
                      <span className="text-[9px] font-mono text-foreground-dim mt-0.5 inline-block">[{step.tool}]</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Edit controls */}
            {!locked && step.enabled && editing !== step.id && (
              <div className="hidden group-hover:flex items-center gap-1 shrink-0">
                <button onClick={() => moveStep(step.id, -1)} className="p-0.5 text-foreground-dim hover:text-foreground"><IconChevronUp size={10} strokeWidth={1.5} /></button>
                <button onClick={() => moveStep(step.id, 1)} className="p-0.5 text-foreground-dim hover:text-foreground"><IconChevronDown size={10} strokeWidth={1.5} /></button>
                <button onClick={() => startEdit(step)} className="p-0.5 text-foreground-dim hover:text-foreground"><IconEdit size={10} strokeWidth={1.5} /></button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Sources */}
      {sources.length > 0 && (
        <div className="px-4 py-2 border-t border-border-subtle flex items-center gap-1.5 flex-wrap">
          <IconLayers size={10} strokeWidth={1.5} className="text-foreground-dim" />
          <span className="text-[9px] font-mono text-foreground-dim">From:</span>
          {sources.map((s, i) => (
            <span key={i} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">{s}</span>
          ))}
        </div>
      )}

      {/* Actions */}
      {!locked && (
        <div className="px-4 py-3 border-t border-border flex items-center gap-2">
          <button
            onClick={() => onApprove(enabledSteps)}
            disabled={enabledSteps.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 text-[11px] font-mono font-medium border transition-colors disabled:opacity-40"
            style={{ borderColor: `${domainColor}40`, color: domainColor }}
          >
            <IconPlay size={11} strokeWidth={1.5} />
            Execute {enabledSteps.length} step{enabledSteps.length !== 1 ? "s" : ""}
          </button>
          <button
            onClick={onReject}
            className="flex items-center gap-1.5 px-4 py-2 text-[11px] font-mono text-foreground-dim border border-border transition-colors hover:bg-surface-raised"
          >
            <IconX size={11} strokeWidth={1.5} />
            Revise
          </button>
          <span className="text-[9px] font-mono text-foreground-dim ml-auto">
            {enabledSteps.length}/{steps.length} steps
          </span>
        </div>
      )}

      {locked && (
        <div className="px-4 py-2 border-t border-border">
          <span className="text-[9px] font-mono text-success flex items-center gap-1.5">
            <IconCheckCircle size={10} strokeWidth={1.5} />
            Plan approved — {enabledSteps.length} steps executing
          </span>
        </div>
      )}
    </div>
  );
}

// ── 2. Approval Gate Card ────────────────────────────────────────────────────
// Mid-execution pause: agent asks for permission to continue.

interface ApprovalGateProps {
  question: string;
  context?: string;
  stepNumber?: number;
  domainColor: string;
  onApprove: () => void;
  onReject: (reason?: string) => void;
  resolved?: "approved" | "rejected";
}

export function ApprovalGate({
  question, context, stepNumber, domainColor,
  onApprove, onReject, resolved,
}: ApprovalGateProps) {
  return (
    <div className="border border-border bg-surface my-2">
      <div className="px-4 py-3 flex items-start gap-3">
        <div className="w-6 h-6 grid place-items-center shrink-0 border border-warning/50 bg-warning/10">
          <IconAlertCircle size={12} strokeWidth={1.5} className="text-warning" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            {stepNumber && <span className="text-[9px] font-mono text-foreground-dim">Step {stepNumber}</span>}
            <span className="text-[9px] font-mono text-warning uppercase tracking-wider">Approval Required</span>
          </div>
          <p className="text-[12px] text-foreground font-medium">{question}</p>
          {context && <p className="text-[11px] text-foreground-muted mt-1">{context}</p>}
        </div>
      </div>
      {!resolved ? (
        <div className="px-4 py-2.5 border-t border-border flex items-center gap-2">
          <button
            onClick={onApprove}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-medium border transition-colors"
            style={{ borderColor: `${domainColor}40`, color: domainColor }}
          >
            <IconCheck size={10} strokeWidth={1.5} />
            Approve
          </button>
          <button
            onClick={() => onReject()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono text-foreground-dim border border-border transition-colors hover:bg-surface-raised"
          >
            <IconX size={10} strokeWidth={1.5} />
            Reject
          </button>
        </div>
      ) : (
        <div className="px-4 py-2 border-t border-border">
          <span className={cn("text-[9px] font-mono flex items-center gap-1.5", resolved === "approved" ? "text-success" : "text-error")}>
            {resolved === "approved" ? <IconCheckCircle size={10} strokeWidth={1.5} /> : <IconX size={10} strokeWidth={1.5} />}
            {resolved === "approved" ? "Approved — continuing" : "Rejected — revising"}
          </span>
        </div>
      )}
    </div>
  );
}

// ── 3. Data Input Card ───────────────────────────────────────────────────────
// Mid-execution pause: agent needs information from the user.

interface DataField {
  id: string;
  label: string;
  type: "text" | "textarea" | "select";
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

interface DataInputCardProps {
  title: string;
  description?: string;
  fields: DataField[];
  domainColor: string;
  onSubmit: (data: Record<string, string>) => void;
  onSkip?: () => void;
  resolved?: boolean;
}

export function DataInputCard({
  title, description, fields, domainColor, onSubmit, onSkip, resolved,
}: DataInputCardProps) {
  const [values, setValues] = useState<Record<string, string>>({});

  const allRequiredFilled = fields
    .filter(f => f.required)
    .every(f => values[f.id]?.trim());

  if (resolved) {
    return (
      <div className="border border-border bg-surface my-2 px-4 py-2.5">
        <span className="text-[9px] font-mono text-success flex items-center gap-1.5">
          <IconCheckCircle size={10} strokeWidth={1.5} />
          Data provided — continuing execution
        </span>
      </div>
    );
  }

  return (
    <div className="border border-border bg-surface my-2">
      <div className="px-4 py-3 border-b border-border-subtle">
        <div className="text-[9px] font-mono text-primary uppercase tracking-widest mb-0.5">Input Needed</div>
        <p className="text-[12px] font-medium text-foreground">{title}</p>
        {description && <p className="text-[11px] text-foreground-muted mt-0.5">{description}</p>}
      </div>
      <div className="px-4 py-3 space-y-3">
        {fields.map((field) => (
          <div key={field.id}>
            <label className="text-[10px] font-mono text-foreground-muted mb-1 block">
              {field.label}{field.required && <span className="text-error ml-0.5">*</span>}
            </label>
            {field.type === "select" ? (
              <select
                value={values[field.id] ?? ""}
                onChange={e => setValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                className="w-full px-2 py-1.5 bg-background border border-border text-[11px] text-foreground focus:outline-none focus:border-primary"
              >
                <option value="">Select...</option>
                {field.options?.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : field.type === "textarea" ? (
              <textarea
                value={values[field.id] ?? ""}
                onChange={e => setValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                placeholder={field.placeholder}
                rows={3}
                className="w-full px-2 py-1.5 bg-background border border-border text-[11px] text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-primary resize-none"
              />
            ) : (
              <input
                type="text"
                value={values[field.id] ?? ""}
                onChange={e => setValues(prev => ({ ...prev, [field.id]: e.target.value }))}
                placeholder={field.placeholder}
                className="w-full px-2 py-1.5 bg-background border border-border text-[11px] text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-primary"
              />
            )}
          </div>
        ))}
      </div>
      <div className="px-4 py-2.5 border-t border-border flex items-center gap-2">
        <button
          onClick={() => onSubmit(values)}
          disabled={!allRequiredFilled}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-medium border transition-colors disabled:opacity-40"
          style={{ borderColor: `${domainColor}40`, color: domainColor }}
        >
          <IconArrowRight size={10} strokeWidth={1.5} />
          Continue
        </button>
        {onSkip && (
          <button onClick={onSkip} className="text-[10px] font-mono text-foreground-dim hover:text-foreground transition-colors">
            Skip
          </button>
        )}
      </div>
    </div>
  );
}

// ── 4. Task Completion Card ──────────────────────────────────────────────────
// Pause for a real-world action the user performs manually.

interface TaskCompleteCardProps {
  task: string;
  instructions?: string;
  domainColor: string;
  onDone: () => void;
  resolved?: boolean;
}

export function TaskCompleteCard({ task, instructions, domainColor, onDone, resolved }: TaskCompleteCardProps) {
  if (resolved) {
    return (
      <div className="border border-border bg-surface my-2 px-4 py-2.5">
        <span className="text-[9px] font-mono text-success flex items-center gap-1.5">
          <IconCheckCircle size={10} strokeWidth={1.5} />
          Task completed — continuing
        </span>
      </div>
    );
  }

  return (
    <div className="border border-warning/30 bg-warning/5 my-2">
      <div className="px-4 py-3">
        <div className="flex items-center gap-2 mb-1">
          <IconFlag size={10} strokeWidth={1.5} className="text-warning" />
          <span className="text-[9px] font-mono text-warning uppercase tracking-widest">Manual Action Required</span>
        </div>
        <p className="text-[12px] font-medium text-foreground">{task}</p>
        {instructions && <p className="text-[11px] text-foreground-muted mt-1">{instructions}</p>}
      </div>
      <div className="px-4 py-2.5 border-t border-warning/20">
        <button
          onClick={onDone}
          className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono font-medium border transition-colors"
          style={{ borderColor: `${domainColor}40`, color: domainColor }}
        >
          <IconCheck size={10} strokeWidth={1.5} />
          Mark as Done
        </button>
      </div>
    </div>
  );
}

// ── 5. Path Selection Card ───────────────────────────────────────────────────
// Pause for user to choose a direction.

interface PathOption {
  id: string;
  label: string;
  description: string;
}

interface PathSelectProps {
  question: string;
  paths: PathOption[];
  domainColor: string;
  onSelect: (pathId: string) => void;
  selected?: string;
}

export function PathSelect({ question, paths, domainColor, onSelect, selected }: PathSelectProps) {
  return (
    <div className="border border-border bg-surface my-2">
      <div className="px-4 py-3 border-b border-border-subtle">
        <div className="text-[9px] font-mono text-primary uppercase tracking-widest mb-0.5">Choose Direction</div>
        <p className="text-[12px] font-medium text-foreground">{question}</p>
      </div>
      <div className="px-4 py-3 space-y-1.5">
        {paths.map((path) => (
          <button
            key={path.id}
            onClick={() => !selected && onSelect(path.id)}
            disabled={!!selected}
            className={cn(
              "w-full text-left px-3 py-2.5 border transition-colors",
              selected === path.id
                ? "border-primary bg-primary/5"
                : selected
                  ? "border-border-subtle opacity-40"
                  : "border-border hover:border-foreground-dim hover:bg-surface-raised",
            )}
          >
            <div className="flex items-start gap-2.5">
              <div className={cn(
                "w-4 h-4 shrink-0 mt-0.5 grid place-items-center border",
                selected === path.id ? "border-primary" : "border-border",
              )}>
                {selected === path.id && <div className="w-2 h-2" style={{ backgroundColor: domainColor }} />}
              </div>
              <div>
                <p className="text-[11px] font-medium text-foreground">{path.label}</p>
                <p className="text-[10px] text-foreground-muted mt-0.5">{path.description}</p>
              </div>
            </div>
          </button>
        ))}
      </div>
      {selected && (
        <div className="px-4 py-2 border-t border-border">
          <span className="text-[9px] font-mono text-success flex items-center gap-1.5">
            <IconCheckCircle size={10} strokeWidth={1.5} />
            Path selected — continuing with "{paths.find(p => p.id === selected)?.label}"
          </span>
        </div>
      )}
    </div>
  );
}

// ── 6. Execution Summary Card ────────────────────────────────────────────────
// Post-execution: glanceable confidence check + outputs produced.

interface ExecOutput {
  type: "document" | "template" | "config" | "asset";
  title: string;
  preview?: string;
}

interface ExecSummaryProps {
  title: string;
  stepsCompleted: number;
  stepsTotal: number;
  confidence: number;       // 0-100
  outputs: ExecOutput[];
  sources: string[];
  durationMs: number;
  domainColor: string;
}

const OUTPUT_ICONS: Record<string, typeof IconCheckCircle> = {
  document: IconMessageSquare,
  template: IconLayers,
  config: IconTarget,
  asset: IconZap,
};

export function ExecSummary({
  title, stepsCompleted, stepsTotal, confidence, outputs, sources, durationMs, domainColor,
}: ExecSummaryProps) {
  const confidenceColor = confidence >= 80 ? "#22C55E" : confidence >= 50 ? "#F59E0B" : "#EF4444";
  const confidenceLabel = confidence >= 80 ? "High" : confidence >= 50 ? "Medium" : "Low";

  return (
    <div className="border border-border bg-surface my-2">
      {/* Header with confidence bar */}
      <div className="px-4 py-3 border-b border-border-subtle">
        <div className="flex items-start gap-3">
          <div className="w-7 h-7 grid place-items-center shrink-0 border-2 border-success bg-success/10">
            <IconCheckCircle size={14} strokeWidth={1.5} className="text-success" />
          </div>
          <div className="flex-1">
            <div className="text-[9px] font-mono text-success uppercase tracking-widest mb-0.5">Execution Complete</div>
            <p className="text-[13px] font-medium text-foreground">{title}</p>
          </div>
        </div>

        {/* Confidence bar */}
        <div className="flex items-center gap-3 mt-3">
          <span className="text-[9px] font-mono text-foreground-dim">Confidence</span>
          <div className="flex-1 h-1.5 bg-border">
            <div className="h-full transition-all duration-700" style={{ width: `${confidence}%`, backgroundColor: confidenceColor }} />
          </div>
          <span className="text-[10px] font-mono font-medium tabular-nums" style={{ color: confidenceColor }}>
            {confidence}% {confidenceLabel}
          </span>
        </div>
      </div>

      {/* Stats row */}
      <div className="px-4 py-2.5 border-b border-border-subtle flex items-center gap-6">
        <div>
          <span className="text-[9px] font-mono text-foreground-dim">Steps</span>
          <p className="text-[12px] font-mono text-foreground tabular-nums">{stepsCompleted}/{stepsTotal}</p>
        </div>
        <div>
          <span className="text-[9px] font-mono text-foreground-dim">Duration</span>
          <p className="text-[12px] font-mono text-foreground tabular-nums">{(durationMs / 1000).toFixed(1)}s</p>
        </div>
        <div>
          <span className="text-[9px] font-mono text-foreground-dim">Outputs</span>
          <p className="text-[12px] font-mono text-foreground tabular-nums">{outputs.length}</p>
        </div>
      </div>

      {/* Outputs produced */}
      {outputs.length > 0 && (
        <div className="px-4 py-3 space-y-1.5">
          <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-widest">Produced</span>
          {outputs.map((out, i) => {
            const OutputIcon = OUTPUT_ICONS[out.type] ?? IconCheckCircle;
            return (
              <div key={i} className="flex items-start gap-2 px-2 py-1.5 bg-background">
                <OutputIcon size={11} strokeWidth={1.5} style={{ color: domainColor }} className="shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-foreground">{out.title}</p>
                  {out.preview && <p className="text-[10px] text-foreground-muted mt-0.5 truncate">{out.preview}</p>}
                </div>
                <span className="text-[8px] font-mono text-foreground-dim uppercase shrink-0">{out.type}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* Knowledge sources */}
      {sources.length > 0 && (
        <div className="px-4 py-2 border-t border-border-subtle flex items-center gap-1.5 flex-wrap">
          <IconLayers size={10} strokeWidth={1.5} className="text-foreground-dim" />
          <span className="text-[9px] font-mono text-foreground-dim">Built from:</span>
          {sources.map((s, i) => (
            <span key={i} className="text-[9px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">{s}</span>
          ))}
        </div>
      )}
    </div>
  );
}
