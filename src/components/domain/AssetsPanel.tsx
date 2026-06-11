"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  IconBookOpen, IconTarget, IconMessageSquare, IconPalette, IconQuote,
  IconShield, IconUpload, IconZap, IconChevronRight,
} from "@/components/icons";
import type { KnowledgeGraphState } from "@/lib/knowledge-graph-store";
import { ImportZone } from "@/components/ui/import-zone";

// ── Config ──────────────────────────────────────────────────────────────────

const STEP_ICONS: Record<string, typeof IconTarget> = {
  voice: IconMessageSquare, personality: IconTarget, visual: IconPalette,
  messaging: IconQuote, guidelines: IconShield, exec: IconZap,
};
const STEP_NAMES: Record<string, string> = {
  voice: "Voice", personality: "Personality", visual: "Visual",
  messaging: "Messaging", guidelines: "Guidelines",
};

function stepKey(id: string) { return id.split("--")[0] || "other"; }
function stepName(id: string) { return STEP_NAMES[stepKey(id)] ?? stepKey(id).replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()); }
function getStepIcon(id: string) { return STEP_ICONS[stepKey(id)] ?? IconBookOpen; }

function detectFormat(asset: { step_id: string; content: string; label: string; source_step: string }): string {
  const step = asset.source_step || stepKey(asset.step_id);
  const label = asset.label.toLowerCase();
  const content = asset.content.toLowerCase();

  // Image/visual
  if (label.includes("photo") || label.includes("image") || label.includes("logo") || label.includes("color palette") || step === "visual") return "image";
  // Audio
  if (label.includes("sonic") || label.includes("audio") || label.includes("sound") || label.includes("jingle")) return "audio";
  // Video
  if (label.includes("video") || label.includes("motion") || label.includes("animation")) return "video";
  // Data/metrics
  if (label.includes("metric") || label.includes("score") || label.includes("kpi") || content.includes("score:")) return "data";
  // Document (long-form)
  if (asset.content.length > 500 || label.includes("guide") || label.includes("manual") || label.includes("document")) return "document";
  // Default: text
  return "text";
}

const FORMAT_COLORS: Record<string, string> = {
  text: "text-foreground-dim",
  image: "text-primary/70",
  audio: "text-warning/70",
  video: "text-error/70",
  data: "text-success/70",
  document: "text-foreground-muted",
};

// ── Component ───────────────────────────────────────────────────────────────

interface Props {
  knowledgeGraph: KnowledgeGraphState;
  domainSlug?: string;
  deptSlug?: string;
  hideSidebar?: boolean;
}

export function AssetsPanel({ knowledgeGraph, domainSlug, deptSlug, hideSidebar }: Props) {
  const router = useRouter();
  const assets = knowledgeGraph.assets;
  const [filter, setFilter] = useState<"all" | "approved" | "draft" | "rejected">("all");
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [showImport, setShowImport] = useState(false);

  const approvedCount = assets.filter(a => a.status === "approved").length;
  const draftCount = assets.filter(a => a.status === "draft").length;

  const filtered = useMemo(() => {
    let list = filter === "all" ? assets : assets.filter(a => a.status === filter);
    if (activeGroup) list = list.filter(a => stepKey(a.step_id) === activeGroup);
    return list;
  }, [assets, filter, activeGroup]);

  const groups = useMemo(() => {
    const m = new Map<string, { count: number; approved: number }>();
    for (const a of assets) {
      const k = stepKey(a.step_id);
      const g = m.get(k) ?? { count: 0, approved: 0 };
      g.count++;
      if (a.status === "approved") g.approved++;
      m.set(k, g);
    }
    return Array.from(m.entries());
  }, [assets]);

  function openAsset(id: string) {
    if (deptSlug && domainSlug) {
      router.push(`/dashboard/${deptSlug}/${domainSlug}/assets/${id}`);
    }
  }

  return (
    <div className="flex flex-col md:flex-row w-full h-full overflow-hidden">

      {/* ── Mobile filter bar ────────────────────────────────── */}
      <div className="md:hidden shrink-0 border-b border-border bg-surface overflow-x-auto scrollbar-none">
        <div className="flex">
          {(["all", "approved", "draft"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} className={cn(
              "px-3 py-2 text-[9px] font-mono uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors",
              filter === f ? "bg-foreground text-background" : "text-foreground-dim",
            )}>{f}</button>
          ))}
          <div className="flex-1" />
          <span className="text-[9px] font-mono text-foreground-dim px-3 py-2 shrink-0">{approvedCount}/{assets.length}</span>
        </div>
      </div>

      {/* ── Sidebar (desktop) ───────────────────────────────── */}
      {!hideSidebar && <aside className="w-56 shrink-0 border-r border-border bg-surface hidden md:flex flex-col overflow-hidden">
        <div className="px-3 py-3 border-b border-border space-y-2 shrink-0">
          <div className="flex items-center justify-between">
            <p className="text-os-title-sm text-foreground-dim">ASSETS</p>
            <span className="text-data-sm font-mono text-foreground-dim">{approvedCount}/{assets.length}</span>
          </div>
          <div className="w-full h-1 bg-border"><div className="h-full bg-success transition-all" style={{ width: `${assets.length ? (approvedCount / assets.length) * 100 : 0}%` }} /></div>
          <div className="flex gap-1">
            {(["all", "approved", "draft"] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} className={cn(
                "text-[8px] font-mono uppercase px-1.5 py-0.5 border transition-colors flex-1",
                filter === f ? "border-primary text-primary" : "border-border text-foreground-dim hover:text-foreground",
              )}>{f}</button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <button onClick={() => setActiveGroup(null)} className={cn(
            "w-full text-left px-3 py-2 border-b border-border-subtle transition-colors",
            !activeGroup ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:bg-surface-raised/50",
          )}>
            <div className="flex items-center justify-between">
              <span className="text-body-sm">All</span>
              <span className="text-[8px] font-mono text-foreground-dim">{assets.length}</span>
            </div>
          </button>

          {groups.map(([step, info]) => {
            const Icon = STEP_ICONS[step] ?? IconBookOpen;
            const name = STEP_NAMES[step] ?? step;
            const active = activeGroup === step;
            return (
              <button key={step} onClick={() => setActiveGroup(active ? null : step)} className={cn(
                "w-full text-left px-3 py-2.5 border-b border-border-subtle transition-colors",
                active ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:bg-surface-raised/50",
              )}>
                <div className="flex items-center gap-2">
                  <Icon size={11} className={active ? "text-primary" : "text-foreground-dim"} />
                  <span className="text-body-sm flex-1 truncate">{name}</span>
                  <span className="text-[8px] font-mono text-foreground-dim">{info.approved}/{info.count}</span>
                </div>
              </button>
            );
          })}

          <button onClick={() => setShowImport(!showImport)} className={cn(
            "w-full text-left px-3 py-2.5 border-b border-border-subtle transition-colors",
            showImport ? "text-primary bg-primary/5" : "text-primary/70 hover:text-primary hover:bg-primary/5",
          )}>
            <div className="flex items-center gap-2">
              <IconUpload size={11} />
              <span className="text-[10px] font-mono uppercase tracking-wider">Import</span>
            </div>
          </button>
        </div>

        <div className="shrink-0 border-t border-border px-3 py-2 grid grid-cols-2 gap-2">
          <div><span className="text-data-sm text-success font-mono block">{approvedCount}</span><span className="text-[7px] font-mono text-foreground-dim uppercase">approved</span></div>
          <div><span className="text-data-sm text-warning font-mono block">{draftCount}</span><span className="text-[7px] font-mono text-foreground-dim uppercase">pending</span></div>
        </div>
      </aside>}

      {/* ── Content ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-h-0 bg-background">

        {showImport && domainSlug && (
          <div className="shrink-0 p-4 border-b border-border">
            <ImportZone placeholder="Upload brand guide, competitor data, or paste text..."
              onImport={async (data) => {
                const msg = data.type === "url" ? `Import from URL: ${data.url}` : data.type === "file" ? `Import file ${data.filename}: ${data.content.slice(0, 3000)}` : `Import: ${data.content.slice(0, 3000)}`;
                await fetch(`/api/chat/${domainSlug}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: msg }) });
                setShowImport(false);
              }} />
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <IconBookOpen size={28} className="text-foreground-dim/40 mb-4" />
            <p className="text-module-sm text-foreground-muted mb-1">{activeGroup ? `No ${stepName(activeGroup + "--")} assets` : "No assets yet"}</p>
            <p className="text-body-sm text-foreground-dim max-w-md">Generate and approve content in the Studio. Each approved section becomes an asset here.</p>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setShowImport(true)} className="flex items-center gap-2 px-4 py-2 border border-border text-foreground-dim hover:text-foreground text-body-sm transition-colors"><IconUpload size={12} /> Import</button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">

            {/* Table */}
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="bg-surface border-b border-border">
                  <th className="w-5 px-1.5 py-1.5" />
                  <th className="text-os-title-sm text-foreground-dim text-left px-2 py-1.5 font-normal">Name</th>
                  <th className="text-os-title-sm text-foreground-dim text-center px-2 py-1.5 font-normal w-16">Format</th>
                  <th className="text-os-title-sm text-foreground-dim text-left px-2 py-1.5 font-normal w-28">Section</th>
                  <th className="text-os-title-sm text-foreground-dim text-center px-2 py-1.5 font-normal w-18">Status</th>
                  <th className="text-os-title-sm text-foreground-dim text-center px-2 py-1.5 font-normal w-14">Ver</th>
                  <th className="text-os-title-sm text-foreground-dim text-center px-2 py-1.5 font-normal w-14">Links</th>
                  <th className="text-os-title-sm text-foreground-dim text-left px-2 py-1.5 font-normal w-24">Agent</th>
                  <th className="text-os-title-sm text-foreground-dim text-right px-2 py-1.5 font-normal w-20">Date</th>
                  <th className="w-4 px-1 py-1.5" />
                </tr>
              </thead>
            </table>

            {/* Scrollable rows */}
            <div className="flex-1 overflow-y-auto">
              <table className="w-full border-collapse">
                <tbody>
                  {filtered.map((asset) => {
                    const section = asset.source_section || asset.step_id.split("--").slice(1).join(" ").replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()) || "—";
                    // Detect content format from content/step
                    const format = detectFormat(asset);

                    return (
                      <tr
                        key={asset.id}
                        onClick={() => openAsset(asset.id)}
                        className="border-b border-border-subtle/50 hover:bg-surface-raised/40 cursor-pointer group transition-colors"
                      >
                        <td className="w-5 px-1.5 py-1.5">
                          <div className={cn("w-1.5 h-1.5",
                            asset.status === "approved" ? "bg-success" : asset.status === "draft" ? "bg-warning" : "bg-error")} />
                        </td>
                        <td className="px-2 py-1.5">
                          <span className="text-[11px] text-foreground group-hover:text-primary transition-colors truncate block">{asset.label}</span>
                        </td>
                        <td className="px-2 py-1.5 w-16 text-center">
                          <span className={cn("text-[8px] font-mono uppercase", FORMAT_COLORS[format] ?? "text-foreground-dim")}>{format}</span>
                        </td>
                        <td className="px-2 py-1.5 w-28">
                          <span className="text-[9px] font-mono text-foreground-dim/60 truncate block">{section}</span>
                        </td>
                        <td className="px-2 py-1.5 w-18 text-center">
                          <span className={cn("text-[8px] font-mono px-1.5 py-px border inline-block",
                            asset.status === "approved" ? "border-success/30 text-success" :
                            asset.status === "draft" ? "border-warning/30 text-warning" : "border-error/30 text-error")}>{asset.status}</span>
                        </td>
                        <td className="px-2 py-1.5 w-14 text-center">
                          <span className="text-[9px] font-mono text-foreground-dim/50">v{asset.version ?? 1}</span>
                        </td>
                        <td className="px-2 py-1.5 w-14 text-center">
                          <span className="text-[9px] font-mono text-foreground-dim/50">{asset.linked_concepts?.length || "—"}</span>
                        </td>
                        <td className="px-2 py-1.5 w-24">
                          <span className="text-[9px] font-mono text-foreground-dim/50 truncate block">{asset.created_by_agent ?? "user"}</span>
                        </td>
                        <td className="px-2 py-1.5 w-20 text-right">
                          <span className="text-[9px] font-mono text-foreground-dim">
                            {asset.approved_at ? new Date(asset.approved_at).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
                          </span>
                        </td>
                        <td className="w-4 px-1 py-1.5">
                          <IconChevronRight size={8} className="text-foreground-dim/0 group-hover:text-foreground-dim/40 transition-colors" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="shrink-0 flex items-center justify-between px-4 py-1.5 border-t border-border bg-surface">
              <span className="text-[8px] font-mono text-foreground-dim">{filtered.length} row{filtered.length !== 1 ? "s" : ""}</span>
              <span className="text-[8px] font-mono text-foreground-dim">{approvedCount} approved · {draftCount} draft</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
