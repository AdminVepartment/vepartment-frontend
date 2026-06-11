"use client";

import { useState, useRef, useEffect } from "react";
import type { ComponentType, CSSProperties } from "react";
import {
  IconSearch,
  IconChevronRight, IconChevronDown, IconArrowUpRight,
  IconFileText, IconFileBarChart, IconFileSpreadsheet, IconBarChart,
  IconX, IconLayers, IconArchive, IconBot, IconPlus, IconEye,
  IconEdit, IconCheck, IconLoader,
} from "@/components/icons";
import {
  IconMarketing, IconBranding, IconProduct, IconSales,
  IconSustainability, IconOperations,
} from "@/components/icons";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { useDashboard } from "../dashboard-context";
import { cn } from "@/lib/utils";
import { AssetsSearchGuide } from "./guide";
import Link from "next/link";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

// ── Icon mapping ─────────────────────────────────────────────────────────────

const DEPT_ICON_MAP: Record<string, AnyIcon> = {
  marketing:      IconMarketing as AnyIcon,
  branding:       IconBranding as AnyIcon,
  product:        IconProduct as AnyIcon,
  sales:          IconSales as AnyIcon,
  sustainability: IconSustainability as AnyIcon,
  operations:     IconOperations as AnyIcon,
};

// ── Filter dropdown ───────────────────────────────────────────────────────────

function FilterButton({
  label, options, value, onChange,
}: {
  label: string; options: string[]; value: string; onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setOpen(o => !o)}
        className={cn(
          "flex items-center gap-1.5 h-8 px-3 border text-label-sm font-mono transition-colors",
          value
            ? "border-foreground-muted text-foreground bg-surface-raised"
            : "border-border text-foreground-muted hover:border-foreground-muted hover:text-foreground"
        )}
      >
        <span>{value || label}</span>
        {value
          ? <IconX size={10} onClick={(e) => { e.stopPropagation(); onChange(""); setOpen(false); }} className="text-foreground-muted hover:text-foreground" />
          : <IconChevronDown size={10} />}
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1 z-30 bg-surface border border-border min-w-[160px] shadow-sm">
          {options.map(opt => (
            <button
              key={opt}
              onClick={() => { onChange(opt); setOpen(false); }}
              className={cn(
                "w-full text-left px-3 py-2 text-label-sm font-mono transition-colors",
                opt === value ? "text-foreground bg-surface-raised" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised"
              )}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Types ─────────────────────────────────────────────────────────────────────

interface VeptAssetData {
  name: string;
  colorVar: string;
  Icon: AnyIcon;
  slug: string;
  totalAssets: number;
  domains: { name: string; slug: string; active: boolean; assets: number }[];
  agents: { name: string; code: string }[];
}

// ── Vepartment card ───────────────────────────────────────────────────────────

function VeptCard({ vept, studioAssets }: { vept: VeptAssetData; studioAssets: StudioAssetItem[] }) {
  const deptColor = `hsl(var(--dept-${vept.colorVar}-main))`;
  const DeptIcon  = vept.Icon;
  const totalApproved = studioAssets.filter(a => a.status === "approved").length;

  return (
    <div
      className="bg-surface border border-border flex flex-col"
      style={{ borderTopColor: deptColor, borderTopWidth: 3 }}
    >
      {/* Header */}
      <div className="flex items-start gap-3 px-5 py-4 border-b border-border-subtle">
        <div className="w-9 h-9 flex items-center justify-center border border-border shrink-0">
          <DeptIcon size={18} strokeWidth={1.5} className="text-foreground-muted" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-module-sm font-semibold text-foreground">{vept.name}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="text-label-sm text-foreground-muted font-mono">{vept.domains.length} domains</span>
            {totalApproved > 0 && <><div className="w-px h-2.5 bg-border" /><span className="text-label-sm text-success font-mono">{totalApproved} assets</span></>}
          </div>
        </div>
        <Link href={`/dashboard/${vept.slug}`} className="flex items-center gap-1 border border-border px-2 py-1.5 shrink-0 hover:border-foreground-muted transition-colors">
          <span className="text-label-sm text-foreground-muted">Open</span>
          <IconArrowUpRight size={10} className="text-foreground-muted" />
        </Link>
      </div>

      {/* Domains — just name + asset count, links to domain */}
      {vept.domains.map((d, i) => {
        const domainAssets = studioAssets.filter(a => {
          const slug = d.slug.toLowerCase();
          return slug.includes("brand-identity") || slug.includes("branding");
        });
        const approvedCount = domainAssets.filter(a => a.status === "approved").length;

        return (
          <Link key={d.name} href={`/dashboard/assets?domain=${d.slug}`}
            className={cn("flex items-center gap-2.5 px-5 py-3 hover:bg-surface-raised/50 transition-colors", i < vept.domains.length - 1 && "border-b border-border-subtle")}>
            <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", d.active ? "bg-success" : "bg-border")} />
            <span className={cn("flex-1 text-body-sm", d.active ? "text-foreground" : "text-foreground-dim")}>{d.name}</span>
            {approvedCount > 0 && <span className="text-[9px] font-mono text-success">{approvedCount} assets</span>}
            <IconChevronRight size={9} className="text-foreground-dim" />
          </Link>
        );
      })}
    </div>
  );
}

// ── Studio Assets Section — Notion-style table ──────────────────────────────

interface StudioAssetItem {
  _id: string;
  step_id: string;
  source_step?: string;
  source_section?: string;
  label: string;
  content: string;
  status: "draft" | "approved" | "rejected";
  version?: number;
  knowledge_entry_id: string | null;
  linked_concepts?: string[];
  brief_snapshot?: Record<string, unknown>;
  source_prompt?: string;
  approved_at: string | null;
  approved_by?: string | null;
  usage_count?: number;
  created_at: string;
  created_by?: string | null;
}

const STEP_LABELS: Record<string, string> = {
  voice: "Voice & Tone",
  personality: "Personality",
  visual: "Visual Identity",
  messaging: "Messaging",
  guidelines: "Guidelines",
};

// Content type derived from section name
function getContentType(label: string, step: string): string {
  const l = label.toLowerCase();
  if (l.includes("tagline") || l.includes("pitch") || l.includes("positioning") || l.includes("promise")) return "Statement";
  if (l.includes("rule") || l.includes("principle") || l.includes("never")) return "Rules";
  if (l.includes("color") || l.includes("typography") || l.includes("layout") || l.includes("photo")) return "Visual Spec";
  if (l.includes("word") || l.includes("writing")) return "Word List";
  if (l.includes("trait") || l.includes("archetype") || l.includes("character") || l.includes("anti")) return "Persona";
  if (l.includes("tone") || l.includes("voice") || l.includes("essence")) return "Voice Guide";
  if (l.includes("message") || l.includes("core")) return "Messaging";
  if (l.includes("overview") || l.includes("reference") || l.includes("channel") || l.includes("health")) return "Document";
  if (step === "guidelines") return "Guideline";
  return "Content";
}

function StudioAssetsSection() {
  const [assets, setAssets] = useState<StudioAssetItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/studio/assets")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setAssets(d); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return null;
  if (assets.length === 0) return null;

  const approved = assets.filter(a => a.status === "approved");

  return (
    <div className="space-y-3 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-os-title-sm text-foreground-dim">BRAND IDENTITY · STUDIO ASSETS</span>
          <div className="w-px h-3 bg-border" />
          <span className="text-label-sm text-foreground-muted font-mono">{assets.length} total</span>
          <div className="w-px h-3 bg-border" />
          <span className="text-label-sm text-success font-mono">{approved.length} approved</span>
        </div>
        <Link href="/dashboard/branding/brand-identity" className="flex items-center gap-1 text-[10px] font-mono text-primary hover:text-primary/80 transition-colors">
          Open Studio <IconChevronRight size={8} />
        </Link>
      </div>

      {/* Flat table — all data in one row */}
      <div className="border border-border overflow-x-auto">
        {/* Header */}
        <div className="grid grid-cols-[minmax(160px,1fr)_100px_80px_90px_minmax(200px,2fr)_80px_70px_80px_90px] bg-surface border-b border-border">
          {["Name", "Step", "Type", "By", "Content", "Status", "Ver.", "Concepts", "Date"].map(h => (
            <div key={h} className="px-3 py-2 border-r border-border-subtle last:border-r-0">
              <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">{h}</span>
            </div>
          ))}
        </div>

        {/* Rows */}
        {assets.map((asset, ri) => {
          const step = asset.source_step || asset.step_id.split("--")[0] || "";
          const contentType = getContentType(asset.label, step);
          const preview = asset.content.split("\n").filter(l => l.trim()).slice(0, 2).join(" ").slice(0, 120);

          return (
            <div key={asset._id} className={cn(
              "grid grid-cols-[minmax(160px,1fr)_100px_80px_90px_minmax(200px,2fr)_80px_70px_80px_90px] border-b border-border-subtle/50",
              ri % 2 === 0 ? "bg-background" : "bg-surface-raised/30",
              "hover:bg-surface-raised/60 transition-colors",
            )}>
              {/* Name */}
              <div className="flex items-center gap-2 px-3 py-2 border-r border-border-subtle/30">
                <div className={cn("w-2 h-2 rounded-full shrink-0", asset.status === "approved" ? "bg-success" : asset.status === "draft" ? "bg-primary/40" : "bg-error/40")} />
                <span className="text-[11px] text-foreground truncate">{asset.label}</span>
              </div>

              {/* Step */}
              <div className="flex items-center px-3 py-2 border-r border-border-subtle/30">
                <span className="text-[10px] font-mono text-primary/70 truncate">{STEP_LABELS[step] ?? step}</span>
              </div>

              {/* Type */}
              <div className="flex items-center px-2 py-2 border-r border-border-subtle/30">
                <span className={cn(
                  "text-[8px] font-mono px-1.5 py-0.5 border truncate",
                  contentType === "Statement" ? "border-primary/30 text-primary/70" :
                  contentType === "Rules" ? "border-warning/30 text-warning/70" :
                  contentType === "Visual Spec" ? "border-[#9E87B5]/30 text-[#9E87B5]/70" :
                  contentType === "Persona" ? "border-[#EC4899]/30 text-[#EC4899]/70" :
                  contentType === "Voice Guide" ? "border-[#06B6D4]/30 text-[#06B6D4]/70" :
                  "border-border text-foreground-dim",
                )}>{contentType}</span>
              </div>

              {/* By */}
              <div className="flex items-center px-3 py-2 border-r border-border-subtle/30">
                <span className="text-[9px] font-mono text-foreground-dim truncate">
                  {asset.approved_by || asset.created_by ? "AI + Human" : "AI Studio"}
                </span>
              </div>

              {/* Content preview */}
              <div className="flex items-center px-3 py-2 border-r border-border-subtle/30 overflow-hidden">
                <p className="text-[10px] text-foreground-muted truncate leading-tight">{preview || "—"}{preview.length >= 120 ? "…" : ""}</p>
              </div>

              {/* Status */}
              <div className="flex items-center px-3 py-2 border-r border-border-subtle/30">
                <span className={cn(
                  "text-[9px] font-mono",
                  asset.status === "approved" ? "text-success" : asset.status === "draft" ? "text-foreground-dim" : "text-error",
                )}>{asset.status}</span>
              </div>

              {/* Version */}
              <div className="flex items-center px-3 py-2 border-r border-border-subtle/30">
                <span className="text-[10px] font-mono text-foreground-dim">v{asset.version ?? 1}</span>
              </div>

              {/* Concepts */}
              <div className="flex items-center gap-1 px-2 py-2 border-r border-border-subtle/30 overflow-hidden">
                {(asset.linked_concepts ?? []).length > 0
                  ? <span className="text-[8px] font-mono text-primary/50 truncate">{asset.linked_concepts!.slice(0, 2).join(", ")}{asset.linked_concepts!.length > 2 ? ` +${asset.linked_concepts!.length - 2}` : ""}</span>
                  : <span className="text-[8px] font-mono text-foreground-dim/30">—</span>}
              </div>

              {/* Date */}
              <div className="flex items-center px-3 py-2">
                <span className="text-[9px] font-mono text-foreground-dim">
                  {asset.approved_at ? new Date(asset.approved_at).toLocaleDateString() : new Date(asset.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function AssetsPage() {
  const { departments, domains, agents } = useDashboard();
  const [query, setQuery]     = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [studioAssets, setStudioAssets] = useState<StudioAssetItem[]>([]);
  const [openAsset, setOpenAsset] = useState<StudioAssetItem | null>(null);
  const [editingContent, setEditingContent] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Check for ?domain= filter in URL
  const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const domainFilter = searchParams?.get("domain") ?? null;

  useEffect(() => {
    fetch("/api/studio/assets")
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setStudioAssets(d); })
      .catch(() => {});
  }, []);

  // Derive vepartment asset cards from real data
  const VEPTS: VeptAssetData[] = departments.map(dept => {
    const deptDomains = domains.filter(d => d.department_id === dept.id);
    const deptAgents = agents.filter(a => deptDomains.some(d => d.id === a.domain_id));
    return {
      name: dept.name,
      colorVar: dept.slug,
      slug: dept.slug,
      Icon: DEPT_ICON_MAP[dept.slug] || (IconLayers as AnyIcon),
      totalAssets: deptAgents.length, // agents as proxy for assets until assets table exists
      domains: deptDomains.map(d => ({
        name: d.name,
        slug: d.slug,
        active: d.status === "active",
        assets: agents.filter(a => a.domain_id === d.id).length,
      })),
      agents: deptAgents.map(a => ({ name: a.name, code: a.code })),
    };
  });

  const TOTAL_ASSETS = VEPTS.reduce((s, v) => s + v.totalAssets, 0);

  // Dynamic filter options from real data
  const FILTER_DEFS = [
    { key: "vept",   label: "Vepartment", options: departments.map(d => d.name) },
    { key: "domain", label: "Domain",     options: domains.map(d => d.name) },
    { key: "agent",  label: "Agent",      options: agents.map(a => a.name) },
    { key: "type",   label: "Type",       options: ["Report", "Dataset", "Document", "Dashboard"] },
  ];

  // Filter vepartments
  const filteredVepts = VEPTS.filter(v => {
    if (filters.vept && v.name !== filters.vept) return false;
    if (filters.domain && !v.domains.some(d => d.name === filters.domain)) return false;
    if (filters.agent && !v.agents.some(a => a.name === filters.agent)) return false;
    if (query) {
      const q = query.toLowerCase();
      const match = v.name.toLowerCase().includes(q)
        || v.domains.some(d => d.name.toLowerCase().includes(q))
        || v.agents.some(a => a.name.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  const activeCount = Object.values(filters).filter(Boolean).length;

  function setFilter(key: string, val: string) {
    setFilters(prev => ({ ...prev, [key]: val }));
  }

  function clearAll() {
    setFilters({});
  }

  return (
    <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      <DashboardSidebar />

      {/* ── Main ─────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Assets" }]} />

        <main className="flex-1 overflow-auto bg-background">
          <div className="px-10 py-8 space-y-6">

            {/* ── Domain asset view ───────────────────────────────────── */}
            {domainFilter && (() => {
              const domainName = domains.find(d => d.slug === domainFilter)?.name ?? domainFilter;
              const domainAssets = studioAssets;
              const approved = domainAssets.filter(a => a.status === "approved");

              return (
                <div className="space-y-5">
                  {/* Back + header */}
                  <div className="flex items-center gap-3">
                    <Link href="/dashboard/assets" className="text-[11px] font-mono text-foreground-dim hover:text-foreground transition-colors">← All assets</Link>
                    <div className="w-px h-4 bg-border" />
                    <h1 className="text-[16px] text-foreground font-medium">{domainName} — Assets</h1>
                    <span className="text-[10px] font-mono text-foreground-dim">{domainAssets.length} total · {approved.length} approved</span>
                  </div>

                  {/* Full table */}
                  {domainAssets.length === 0 ? (
                    <div className="border border-border bg-surface px-6 py-10 text-center">
                      <p className="text-[13px] text-foreground-muted">No assets yet for this domain</p>
                      <Link href={`/dashboard/branding/${domainFilter}`} className="inline-flex items-center gap-1 mt-3 text-[11px] font-mono text-primary hover:text-primary/80">
                        Open Studio <IconChevronRight size={8} />
                      </Link>
                    </div>
                  ) : (
                    <div className="border border-border overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-surface border-b border-border">
                            {["Name", "Step", "Type", "Format", "Generated by", "Output", "Status", "Version", "Concepts", "Date"].map(h => (
                              <th key={h} className="px-3 py-2.5 text-[9px] font-mono text-foreground-dim uppercase tracking-wider font-normal border-r border-border-subtle/30 last:border-r-0">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {domainAssets.map((asset, ai) => {
                            const step = asset.source_step || asset.step_id.split("--")[0] || "";
                            const contentType = getContentType(asset.label, step);
                            // Detect format from content
                            const format = asset.content.match(/\.(mp3|wav|ogg)/i) ? "Audio"
                              : asset.content.match(/\.(mp4|mov|webm)/i) ? "Video"
                              : asset.content.match(/\.(png|jpg|svg|webp)/i) ? "Image"
                              : "Text";
                            const formatIcon = format === "Audio" ? "🔊" : format === "Video" ? "🎬" : format === "Image" ? "🖼" : "📄";

                            return (
                              <tr key={asset._id} className={cn("border-b border-border-subtle/50 last:border-b-0", ai % 2 === 0 ? "bg-background" : "bg-surface-raised/20")}>
                                {/* Name */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20">
                                  <div className="flex items-center gap-2">
                                    <div className={cn("w-2 h-2 rounded-full shrink-0", asset.status === "approved" ? "bg-success" : asset.status === "draft" ? "bg-primary/40" : "bg-error/40")} />
                                    <span className="text-[12px] text-foreground">{asset.label}</span>
                                    {asset.knowledge_entry_id && <span className="text-[7px] font-mono text-success/50">KE</span>}
                                  </div>
                                </td>
                                {/* Step */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20"><span className="text-[10px] font-mono text-primary/70">{STEP_LABELS[step] ?? step}</span></td>
                                {/* Type */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20">
                                  <span className={cn(
                                    "text-[8px] font-mono px-1.5 py-0.5 border",
                                    contentType === "Voice Guide" ? "border-[#06B6D4]/20 text-[#06B6D4]/60" :
                                    contentType === "Persona" ? "border-[#EC4899]/20 text-[#EC4899]/60" :
                                    contentType === "Statement" ? "border-primary/20 text-primary/60" :
                                    contentType === "Rules" ? "border-warning/20 text-warning/60" :
                                    contentType === "Visual Spec" ? "border-[#9E87B5]/20 text-[#9E87B5]/60" :
                                    "border-border text-foreground-dim/50",
                                  )}>{contentType}</span>
                                </td>
                                {/* Format */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20">
                                  <span className="text-[10px] font-mono text-foreground-dim">{formatIcon} {format}</span>
                                </td>
                                {/* Generated by */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20"><span className="text-[10px] font-mono text-foreground-dim">{asset.approved_by || asset.created_by ? "AI + Human" : "AI Studio"}</span></td>
                                {/* Output — open button */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20">
                                  <button onClick={() => { setOpenAsset(asset); setEditingContent(null); }} className="flex items-center gap-1.5 text-[10px] font-mono text-primary hover:text-primary/80 transition-colors">
                                    <IconEye size={9} /> Open
                                  </button>
                                </td>
                                {/* Status */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20"><span className={cn("text-[10px] font-mono", asset.status === "approved" ? "text-success" : "text-foreground-dim")}>{asset.status}</span></td>
                                {/* Version */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20"><span className="text-[10px] font-mono text-foreground-dim">v{asset.version ?? 1}</span></td>
                                {/* Concepts */}
                                <td className="px-3 py-2.5 border-r border-border-subtle/20">
                                  {(asset.linked_concepts?.length ?? 0) > 0
                                    ? <span className="text-[9px] font-mono text-primary/50">{asset.linked_concepts!.join(", ")}</span>
                                    : <span className="text-[9px] font-mono text-foreground-dim/30">—</span>}
                                </td>
                                {/* Date */}
                                <td className="px-3 py-2.5"><span className="text-[10px] font-mono text-foreground-dim">{asset.approved_at ? new Date(asset.approved_at).toLocaleDateString() : "—"}</span></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* ── Page hero (hidden when domain filter active) ─────────── */}
            {!domainFilter && (<>

            {/* ── Page hero ──────────────────────────────────────────── */}
            <div>
              <h1 className="text-module-lg font-semibold text-foreground mb-1">Assets</h1>
              <p className="text-body-sm text-foreground-muted">Browse and manage outputs generated across departments.</p>
            </div>

            {/* ── Search ─────────────────────────────────────────────── */}
            <div className="relative">
              <AssetsSearchGuide />
            </div>
            <div className="flex items-center gap-3 h-12 border border-border bg-surface px-4">
              <IconSearch size={14} className="text-foreground-muted shrink-0" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search assets, reports, documents, datasets, agents…"
                className="flex-1 text-body-md text-foreground bg-transparent outline-none placeholder:text-foreground-dim font-mono"
              />
              {query && (
                <button onClick={() => setQuery("")}>
                  <IconX size={13} className="text-foreground-muted hover:text-foreground" />
                </button>
              )}
            </div>

            {/* ── Filters ────────────────────────────────────────────── */}
            <div className="flex items-center gap-2 flex-wrap">
              {FILTER_DEFS.map(f => (
                <FilterButton
                  key={f.key}
                  label={f.label}
                  options={f.options}
                  value={filters[f.key] ?? ""}
                  onChange={v => setFilter(f.key, v)}
                />
              ))}
              {activeCount > 0 && (
                <button
                  onClick={clearAll}
                  className="flex items-center gap-1.5 h-8 px-3 text-label-sm text-foreground-muted font-mono hover:text-foreground transition-colors ml-1"
                >
                  <IconX size={10} />
                  Clear all
                </button>
              )}
            </div>

            {/* ── Section header ─────────────────────────────────────── */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-os-title-sm text-foreground-dim">VEPARTMENTS</span>
                <div className="w-px h-3 bg-border" />
                <span className="text-label-sm text-foreground-muted font-mono">{filteredVepts.length} of {VEPTS.length} shown</span>
                <div className="w-px h-3 bg-border" />
                <span className="text-label-sm text-foreground-muted font-mono">{TOTAL_ASSETS} agents total</span>
              </div>
            </div>

            {/* ── Vepartment grid ────────────────────────────────────── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredVepts.map(vept => (
                <VeptCard key={vept.name} vept={vept} studioAssets={studioAssets} />
              ))}
            </div>

            {/* ── Studio Assets ──────────────────────────────────────── */}
            </>)}
          </div>
        </main>
      </div>

      {/* ── Asset detail modal ────────────────────────────────────── */}
      {openAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-background/80" onClick={() => { setOpenAsset(null); setEditingContent(null); }} />

          {/* Panel */}
          <div className="relative w-full max-w-3xl max-h-[85vh] border border-border bg-surface flex flex-col mx-4">
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
              <div className="flex items-center gap-3">
                <div className={cn("w-2.5 h-2.5 rounded-full shrink-0", openAsset.status === "approved" ? "bg-success" : "bg-primary/40")} />
                <div>
                  <h2 className="text-[14px] text-foreground font-medium">{openAsset.label}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[9px] font-mono text-primary/60">{STEP_LABELS[openAsset.source_step || openAsset.step_id.split("--")[0] || ""] ?? openAsset.step_id}</span>
                    <span className="text-[9px] font-mono text-foreground-dim">v{openAsset.version ?? 1}</span>
                    <span className={cn("text-[9px] font-mono", openAsset.status === "approved" ? "text-success" : "text-foreground-dim")}>{openAsset.status}</span>
                  </div>
                </div>
              </div>
              <button onClick={() => { setOpenAsset(null); setEditingContent(null); }} className="p-1.5 text-foreground-dim hover:text-foreground transition-colors">
                <IconX size={14} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto">
              {editingContent !== null ? (
                <div className="p-5">
                  <textarea
                    value={editingContent}
                    onChange={e => setEditingContent(e.target.value)}
                    rows={20}
                    className="w-full bg-background border border-border px-4 py-3 text-[12px] text-foreground font-mono focus:outline-none focus:border-primary resize-y transition-colors"
                  />
                </div>
              ) : (
                <div className="p-5 space-y-1">
                  {openAsset.content.split("\n").map((line, j) => {
                    const t = line.trim();
                    if (!t) return <div key={j} className="h-2" />;
                    if (/^\d+\.\s/.test(t)) {
                      const kv = t.replace(/^\d+\.\s/, "").match(/^([^:—–]+)[:\u2014\u2013–]\s*(.+)/);
                      return kv ? (
                        <p key={j} className="text-[12px] mt-2 first:mt-0"><span className="text-foreground font-medium">{t.match(/^\d+/)?.[0]}. {kv[1].trim()}</span><span className="text-foreground-muted"> — {kv[2].trim()}</span></p>
                      ) : (
                        <p key={j} className="text-[12px] text-foreground mt-2 first:mt-0">{t}</p>
                      );
                    }
                    if (/^[-•]\s/.test(t)) return <p key={j} className="text-[12px] text-foreground-muted pl-3">&#9670; {t.replace(/^[-•]\s/, "")}</p>;
                    if (/^[A-Z]/.test(t) && t.length < 60 && !t.includes(":")) return <p key={j} className="text-[10px] font-mono text-primary uppercase tracking-wider mt-4 first:mt-0 mb-1">{t}</p>;
                    return <p key={j} className="text-[12px] text-foreground-muted leading-relaxed">{t}</p>;
                  })}
                </div>
              )}
            </div>

            {/* Metadata bar */}
            <div className="flex flex-wrap gap-4 px-5 py-2.5 border-t border-border-subtle bg-surface-raised text-[9px] font-mono text-foreground-dim shrink-0">
              {openAsset.approved_at && <span>Approved: {new Date(openAsset.approved_at).toLocaleString()}</span>}
              {openAsset.knowledge_entry_id && <span>KE: {openAsset.knowledge_entry_id.slice(-12)}</span>}
              {(openAsset.linked_concepts?.length ?? 0) > 0 && <span>Concepts: {openAsset.linked_concepts!.join(", ")}</span>}
              <span>Format: Text</span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 px-5 py-3 border-t border-border shrink-0">
              {editingContent !== null ? (
                <>
                  <button onClick={async () => {
                    setSaving(true);
                    try {
                      await fetch("/api/studio/assets", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ department_id: "branding", step_id: openAsset.step_id, label: openAsset.label, content: editingContent, status: openAsset.status }),
                      });
                      setStudioAssets(prev => prev.map(a => a._id === openAsset._id ? { ...a, content: editingContent } : a));
                      setOpenAsset({ ...openAsset, content: editingContent });
                      setEditingContent(null);
                    } catch {} finally { setSaving(false); }
                  }} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 border border-primary text-primary text-[11px] font-mono hover:bg-primary/5 transition-colors">
                    {saving ? <IconLoader size={10} className="animate-spin" /> : <IconCheck size={10} />} Save changes
                  </button>
                  <button onClick={() => setEditingContent(null)} className="flex items-center gap-1.5 px-4 py-2 border border-border text-foreground-dim text-[11px] font-mono hover:text-foreground transition-colors">
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setEditingContent(openAsset.content)} className="flex items-center gap-1.5 px-4 py-2 border border-border text-foreground-dim text-[11px] font-mono hover:text-foreground transition-colors">
                    <IconEdit size={10} /> Edit content
                  </button>
                  <button onClick={() => { setOpenAsset(null); setEditingContent(null); }} className="flex items-center gap-1.5 px-4 py-2 border border-border text-foreground-dim text-[11px] font-mono hover:text-foreground transition-colors ml-auto">
                    Close
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
