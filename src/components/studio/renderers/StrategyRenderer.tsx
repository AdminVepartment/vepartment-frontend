"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { IconCheck, IconLoader, IconZap, IconEdit, IconRefresh, IconX, IconLock } from "@/components/icons";
import type { ConceptNode } from "@/lib/builder/keyword-graph";
import { ConceptVisual } from "./ConceptVisuals";

// ── STRATEGIZE Phase Renderer ────────────────────────────────────────────────
// AI generates, user reviews sections, approves/edits. Periodic updates.

interface Section {
  title: string;
  body: string;
  approved: boolean;
}

interface StrategyRendererProps {
  concept: ConceptNode;
  sections: Section[];
  status: "empty" | "generating" | "draft" | "approved";
  briefContext: string;
  onGenerate: () => Promise<void>;
  onApproveSection: (index: number) => void;
  onApproveAll: () => void;
  onEditSection: (index: number, body: string) => void;
  onRegenerate: () => Promise<void>;
  locked?: boolean;
  lockReason?: string;
}

export function StrategyRenderer({
  concept, sections, status, briefContext, onGenerate,
  onApproveSection, onApproveAll, onEditSection, onRegenerate,
  locked, lockReason,
}: StrategyRendererProps) {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  const allApproved = sections.length > 0 && sections.every(s => s.approved);
  const someApproved = sections.some(s => s.approved);

  function startEdit(idx: number) {
    setEditingIdx(idx);
    setEditText(sections[idx].body);
  }

  function saveEdit(idx: number) {
    onEditSection(idx, editText);
    setEditingIdx(null);
  }

  if (locked) {
    return (
      <div className="border border-border-subtle border-l-2 border-l-foreground-dim px-4 py-5 flex items-center gap-3">
        <IconLock size={14} className="text-foreground-dim" />
        <div>
          <p className="text-[13px] text-foreground">This concept is locked</p>
          <p className="text-[11px] text-foreground-dim mt-0.5">{lockReason ?? "Complete prerequisite concepts first."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {/* Actions bar */}
      <div className="flex items-center gap-1.5">
        {status === "empty" && (
          <button
            onClick={onGenerate}
            disabled={!briefContext}
            className={cn(
              "h-7 px-2.5 flex items-center gap-1.5 text-[11px] font-medium border transition-colors",
              briefContext
                ? "bg-primary text-primary-foreground border-primary"
                : "border-border text-foreground-dim cursor-not-allowed opacity-50",
            )}
          >
            <IconZap size={11} /> Generate
          </button>
        )}

        {status === "generating" && (
          <div className="flex items-center gap-2">
            <IconLoader size={12} className="animate-spin text-primary" />
            <span className="text-[11px] font-mono text-foreground-dim">Generating...</span>
          </div>
        )}

        {status === "draft" && (
          <>
            {!allApproved && (
              <button onClick={onApproveAll} className="h-7 px-2.5 flex items-center gap-1.5 bg-primary text-primary-foreground border border-primary text-[11px] font-medium">
                <IconCheck size={11} /> Approve all
              </button>
            )}
            <button onClick={onRegenerate} className="h-7 px-2.5 flex items-center gap-1.5 border border-transparent text-[11px] font-medium text-foreground-muted hover:text-foreground transition-colors">
              <IconRefresh size={11} /> Regenerate
            </button>
          </>
        )}

        {status === "approved" && (
          <>
            <span className="flex items-center gap-1.5 text-success text-[11px] font-mono">
              <IconCheck size={11} /> All approved
            </span>
            <button onClick={onRegenerate} className="h-7 px-2.5 flex items-center gap-1.5 border border-transparent text-[11px] font-medium text-foreground-muted hover:text-foreground transition-colors">
              <IconRefresh size={11} /> Regenerate
            </button>
          </>
        )}
      </div>

      {/* Concept-specific visualization */}
      <ConceptVisual
        conceptId={concept.id}
        sections={sections}
        status={status}
        brandName={briefContext.match(/Brand:\s*(.+)/)?.[1]?.trim()}
        sector={briefContext.match(/Sector:\s*(.+)/)?.[1]?.trim()}
      />

      {/* Sections */}
      {sections.length > 0 && (
        <div className="flex flex-col">
          {sections.map((sec, i) => {
            const dotColor = sec.approved ? "#22C55E" : "#F59E0B";
            return (
              <div key={i} className="border-t border-border-subtle py-5">
                <div className={cn("flex items-center gap-3", editingIdx === i ? "mb-3" : sec.body ? "mb-2.5" : "")}>
                  <span className="w-[5px] h-[5px] shrink-0" style={{ background: sec.approved ? "#22C55E" : "#F59E0B" }} />
                  <span className="text-[14px] font-medium text-foreground flex-1">{sec.title}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-os-title-sm text-foreground-dim">{sec.approved ? "APPROVED" : "REVIEW"}</span>
                    {!sec.approved && (
                      <>
                        <button onClick={() => onApproveSection(i)} className="text-[10px] font-mono px-2 py-0.5 border border-success/40 text-success hover:bg-success/10 transition-colors">Approve</button>
                        <button onClick={() => startEdit(i)} className="text-[10px] font-mono px-2 py-0.5 border border-border text-foreground-dim hover:text-foreground transition-colors">Edit</button>
                      </>
                    )}
                  </div>
                </div>

                {editingIdx === i ? (
                  <div className="pl-[17px] space-y-2">
                    <textarea
                      value={editText}
                      onChange={e => setEditText(e.target.value)}
                      rows={6}
                      className="w-full bg-background border border-border px-3 py-2 text-[13px] text-foreground focus:outline-none focus:border-foreground-muted resize-y transition-colors"
                    />
                    <div className="flex gap-1.5">
                      <button onClick={() => saveEdit(i)} className="h-7 px-2.5 bg-primary text-primary-foreground border border-primary text-[11px] font-medium">Save</button>
                      <button onClick={() => setEditingIdx(null)} className="h-7 px-2.5 border border-transparent text-[11px] font-medium text-foreground-muted hover:text-foreground transition-colors">Cancel</button>
                    </div>
                  </div>
                ) : sec.body ? (
                  <p className="text-[13px] text-foreground-muted leading-relaxed pl-[17px] whitespace-pre-wrap">{sec.body}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {status === "empty" && (
        <div className="border-t border-border-subtle py-8 text-center">
          <p className="text-[13px] text-foreground-muted">No content yet.</p>
          <p className="text-[11px] text-foreground-dim mt-1">Click &quot;Generate with AI&quot; to create {concept.label.toLowerCase()} content.</p>
        </div>
      )}
    </div>
  );
}
