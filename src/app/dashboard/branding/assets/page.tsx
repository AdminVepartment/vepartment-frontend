"use client";

import { useState, useEffect } from "react";
import {
  IconCheck, IconLoader, IconChevronRight, IconChevronDown,
  IconBookOpen, IconTarget, IconHash, IconMessageSquare,
  IconPalette, IconEye, IconShield, IconEdit, IconQuote,
  IconArrowUpRight,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import Link from "next/link";

// ── Types ────────────────────────────────────────────────────────────────────

interface Asset {
  _id: string;
  step_id: string;
  source_step: string;
  source_section: string;
  label: string;
  content: string;
  status: "draft" | "approved" | "rejected";
  version: number;
  knowledge_entry_id: string | null;
  linked_concepts: string[];
  source_prompt: string;
  brief_snapshot: Record<string, unknown>;
  approved_at: string | null;
  approved_by: string | null;
  usage_count: number;
  last_used_at: string | null;
  injected_by_agents: string[];
  created_at: string;
  updated_at: string;
}

// ── Step icons ───────────────────────────────────────────────────────────────

const STEP_ICON: Record<string, typeof IconTarget> = {
  voice: IconMessageSquare,
  personality: IconTarget,
  visual: IconPalette,
  messaging: IconQuote,
  guidelines: IconShield,
};

const STEP_LABEL: Record<string, string> = {
  voice: "Brand Voice & Tone",
  personality: "Brand Personality",
  visual: "Visual Identity",
  messaging: "Messaging Framework",
  guidelines: "Brand Guidelines",
};

// ── Styles ───────────────────────────────────────────────────────────────────

const S = {
  label: "text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em]",
  hint: "text-[9px] font-mono text-foreground-dim/60",
  chip: "text-[9px] font-mono px-2 py-0.5 border",
};

// ── Page ─────────────────────────────────────────────────────────────────────

export default function BrandingAssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "approved" | "draft">("all");

  useEffect(() => {
    fetch("/api/studio/assets?department_id=branding")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setAssets(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const approved = assets.filter(a => a.status === "approved");
  const filtered = filter === "all" ? assets : assets.filter(a => a.status === filter);

  // Group by source_step
  const groups = new Map<string, Asset[]>();
  for (const a of filtered) {
    const step = a.source_step || a.step_id.split("--")[0] || "other";
    if (!groups.has(step)) groups.set(step, []);
    groups.get(step)!.push(a);
  }

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Branding", href: "/dashboard/branding" },
          { label: "Assets" },
        ]} />

        <main className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto px-8 py-8 space-y-6">

            {/* Header */}
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-[18px] text-foreground font-medium">Brand Identity Assets</h1>
                <p className="text-[13px] text-foreground-muted mt-1">
                  Approved outputs from the Brand Identity Studio. Each asset is saved to the knowledge graph and available to all agents.
                </p>
              </div>
              <Link
                href="/dashboard/branding/brand-identity"
                className="flex items-center gap-1.5 px-3 py-1.5 border border-primary text-primary text-[11px] font-mono hover:bg-primary/5 transition-colors shrink-0"
              >
                <IconArrowUpRight size={10} /> Open Studio
              </Link>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { label: "Total assets", value: assets.length, color: "text-foreground" },
                { label: "Approved", value: approved.length, color: "text-success" },
                { label: "In knowledge graph", value: assets.filter(a => a.knowledge_entry_id).length, color: "text-primary" },
                { label: "Avg version", value: assets.length ? (assets.reduce((s, a) => s + (a.version || 1), 0) / assets.length).toFixed(1) : "—", color: "text-foreground-muted" },
              ].map((s, i) => (
                <div key={i} className="border border-border bg-surface px-4 py-3">
                  <p className={S.label}>{s.label}</p>
                  <p className={cn("text-[20px] font-mono mt-1", s.color)}>{s.value}</p>
                </div>
              ))}
            </div>

            {/* Filter */}
            <div className="flex items-center gap-2">
              {(["all", "approved", "draft"] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)} className={cn(
                  "text-[10px] font-mono uppercase tracking-wider px-3 py-1 border transition-colors",
                  filter === f ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:text-foreground",
                )}>
                  {f} {f === "all" ? `(${assets.length})` : `(${assets.filter(a => a.status === f).length})`}
                </button>
              ))}
            </div>

            {/* Loading */}
            {loading && (
              <div className="flex items-center justify-center py-12">
                <IconLoader size={16} className="animate-spin text-foreground-dim" />
              </div>
            )}

            {/* Empty */}
            {!loading && assets.length === 0 && (
              <div className="border border-border bg-surface px-6 py-12 text-center">
                <IconBookOpen size={20} className="text-foreground-dim mx-auto mb-3" />
                <p className="text-[13px] text-foreground-muted">No assets yet</p>
                <p className="text-[11px] text-foreground-dim mt-1">Generate and approve sections in the Studio to create assets.</p>
                <Link href="/dashboard/branding/brand-identity" className="inline-flex items-center gap-1 mt-4 text-[11px] font-mono text-primary hover:text-primary/80">
                  Go to Studio <IconArrowUpRight size={9} />
                </Link>
              </div>
            )}

            {/* Asset groups */}
            {Array.from(groups.entries()).map(([step, items]) => {
              const Icon = STEP_ICON[step] ?? IconBookOpen;
              const stepLabel = STEP_LABEL[step] ?? step;
              const stepApproved = items.filter(a => a.status === "approved").length;

              return (
                <div key={step} className="border border-border">
                  {/* Group header */}
                  <div className="flex items-center justify-between px-4 py-3 bg-surface border-b border-border-subtle">
                    <div className="flex items-center gap-2.5">
                      <Icon size={14} className="text-primary" />
                      <span className="text-[13px] text-foreground font-medium">{stepLabel}</span>
                      <span className={S.hint}>{items.length} sections</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn(S.chip, "border-success/30 text-success")}>{stepApproved} approved</span>
                    </div>
                  </div>

                  {/* Assets */}
                  {items.map(asset => {
                    const isExpanded = expandedId === asset._id;
                    return (
                      <div key={asset._id} className="border-b border-border-subtle/50 last:border-b-0">
                        {/* Row */}
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : asset._id)}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-raised/50 transition-colors"
                        >
                          <div className={cn(
                            "w-2.5 h-2.5 rounded-full shrink-0",
                            asset.status === "approved" ? "bg-success" : asset.status === "draft" ? "bg-primary/40" : "bg-error/40",
                          )} />
                          <span className="text-[12px] text-foreground flex-1">{asset.label}</span>
                          {asset.version > 1 && <span className={cn(S.chip, "border-border text-foreground-dim")}>v{asset.version}</span>}
                          {asset.knowledge_entry_id && <span className={cn(S.chip, "border-success/20 text-success/70")}>in knowledge</span>}
                          {asset.linked_concepts?.length > 0 && <span className={cn(S.chip, "border-border text-foreground-dim")}>{asset.linked_concepts.length} concepts</span>}
                          {asset.approved_at && <span className="text-[9px] font-mono text-foreground-dim">{new Date(asset.approved_at).toLocaleDateString()}</span>}
                          <IconChevronRight size={9} className={cn("text-foreground-dim transition-transform", isExpanded && "rotate-90")} />
                        </button>

                        {/* Expanded detail */}
                        {isExpanded && (
                          <div className="bg-surface-raised border-t border-border-subtle">
                            {/* Content preview */}
                            <div className="px-4 py-3 max-h-52 overflow-y-auto border-b border-border-subtle">
                              {asset.content.split("\n").filter(l => l.trim()).map((line, j) => (
                                <p key={j} className="text-[11px] text-foreground-muted leading-relaxed">{line}</p>
                              ))}
                            </div>

                            {/* Metadata grid */}
                            <div className="grid grid-cols-2 gap-px bg-border-subtle">
                              {[
                                { label: "Status", value: asset.status },
                                { label: "Version", value: `v${asset.version || 1}` },
                                { label: "Step", value: asset.source_step || "—" },
                                { label: "Section", value: asset.source_section || asset.label },
                                { label: "Approved", value: asset.approved_at ? new Date(asset.approved_at).toLocaleString() : "—" },
                                { label: "Knowledge ID", value: asset.knowledge_entry_id?.slice(-12) ?? "—" },
                                { label: "Linked concepts", value: asset.linked_concepts?.join(", ") || "—" },
                                { label: "Usage count", value: String(asset.usage_count ?? 0) },
                              ].map((m, i) => (
                                <div key={i} className="bg-surface px-3 py-2">
                                  <p className={S.hint}>{m.label}</p>
                                  <p className="text-[11px] text-foreground font-mono mt-0.5 truncate">{m.value}</p>
                                </div>
                              ))}
                            </div>

                            {/* Brief snapshot */}
                            {asset.brief_snapshot && Object.keys(asset.brief_snapshot).length > 0 && (
                              <details className="border-t border-border-subtle">
                                <summary className="px-4 py-2 text-[9px] font-mono text-foreground-dim cursor-pointer hover:text-foreground-muted list-none flex items-center gap-1">
                                  <IconChevronRight size={8} className="group-open:rotate-90" /> Brief at time of generation
                                </summary>
                                <div className="px-4 py-2 space-y-1 bg-background">
                                  {Object.entries(asset.brief_snapshot).map(([k, v]) => (
                                    <p key={k} className="text-[10px] font-mono">
                                      <span className="text-foreground-dim">{k}:</span>{" "}
                                      <span className="text-foreground-muted">{Array.isArray(v) ? v.join(", ") : String(v)}</span>
                                    </p>
                                  ))}
                                </div>
                              </details>
                            )}

                            {/* Source prompt */}
                            {asset.source_prompt && (
                              <details className="border-t border-border-subtle">
                                <summary className="px-4 py-2 text-[9px] font-mono text-foreground-dim cursor-pointer hover:text-foreground-muted list-none flex items-center gap-1">
                                  <IconChevronRight size={8} /> Source prompt
                                </summary>
                                <div className="px-4 py-2 bg-background max-h-32 overflow-y-auto">
                                  <p className="text-[10px] font-mono text-foreground-dim whitespace-pre-wrap">{asset.source_prompt}</p>
                                </div>
                              </details>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}

          </div>
        </main>
      </div>
    </div>
  );
}
