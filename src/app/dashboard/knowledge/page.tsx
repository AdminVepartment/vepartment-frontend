"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  IconPlus, IconChevronRight, IconChevronDown, IconSearch,
  IconCheck, IconX, IconLock, IconBot, IconShield,
  IconLayers, IconFileText, IconTarget, IconUsers,
  IconActivity, IconZap, IconAlertTriangle, IconBookOpen,
  IconArrowUpRight, IconLoader,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { DOMAIN_PRESETS, getPresetsByLevel } from "@/lib/builder/domain-presets";
import type { DomainPreset } from "@/lib/builder/domain-presets";
import { useDashboard } from "../dashboard-context";

// ── Types ────────────────────────────────────────────────────────────────────

interface KnowledgeEntry {
  id: string;
  kid: string;
  parent_id: string | null;
  parent_kid: string | null;
  path: string | null;
  depth: number;
  title: string;
  description: string | null;
  category: string;
  keywords: string[];
  content_type: string;
  content: string | null;
  status: string;
  required: boolean;
  completeness: number;
  created_by_type: string;
  created_by_agent: string | null;
  approval_type: string;
  approved_by: string | null;
  sensitive: boolean;
  locked: boolean;
  scope: string;
  injection_point: string;
  weight: number;
  always_include: boolean;
  can_generate: boolean;
  usage_count: number;
  sort_order: number;
}

// ── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_ICONS: Record<string, typeof IconFileText> = {
  brand: IconTarget,
  product: IconLayers,
  audience: IconUsers,
  platform: IconActivity,
  campaign: IconZap,
  compliance: IconShield,
  template: IconFileText,
  knowledge: IconBookOpen,
  example: IconFileText,
  restriction: IconAlertTriangle,
};

const STATUS_STYLES: Record<string, { label: string; color: string }> = {
  active: { label: "ACTIVE", color: "text-success border-success/30" },
  draft: { label: "DRAFT", color: "text-foreground-dim border-border" },
  pending: { label: "PENDING", color: "text-warning border-warning/30" },
  generated: { label: "AI GEN", color: "text-info border-info/30" },
  locked: { label: "LOCKED", color: "text-foreground-dim border-border" },
  archived: { label: "ARCHIVED", color: "text-foreground-dim border-border-subtle" },
};

// ── Page ─────────────────────────────────────────────────────────────────────

export default function KnowledgeBasePage() {
  const { workspace } = useDashboard();
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [showCreate, setShowCreate] = useState(false);
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [showHierarchy, setShowHierarchy] = useState(false);
  const [coverageDept, setCoverageDept] = useState<string>("all");

  // New entry form
  const [newKid, setNewKid] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("knowledge");
  const [newContentType, setNewContentType] = useState("static");
  const [newContent, setNewContent] = useState("");
  const [newKeywords, setNewKeywords] = useState("");
  const [newInjection, setNewInjection] = useState("context");
  const [newWeight, setNewWeight] = useState(5);
  const [newAlwaysInclude, setNewAlwaysInclude] = useState(false);
  const [newSensitive, setNewSensitive] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchEntries = useCallback(async () => {
    try {
      const res = await fetch("/api/knowledge");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setEntries(Array.isArray(data) ? data : []);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  function toggleExpand(id: string) {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function handleCreate() {
    if (!newKid || !newTitle) return;
    setSaving(true);
    try {
      const res = await fetch("/api/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kid: newKid,
          title: newTitle,
          category: newCategory,
          content_type: newContentType,
          content: newContent || null,
          keywords: newKeywords.split(",").map(k => k.trim()).filter(Boolean),
          injection_point: newInjection,
          weight: newWeight,
          always_include: newAlwaysInclude,
          sensitive: newSensitive,
        }),
      });
      if (!res.ok) throw new Error();
      setShowCreate(false);
      setNewKid(""); setNewTitle(""); setNewContent(""); setNewKeywords("");
      await fetchEntries();
    } catch {
      // error
    } finally {
      setSaving(false);
    }
  }

  // Domain hierarchy — concept coverage + cross-dept relationships
  const hierarchyLevels = (() => {
    const byLevel = getPresetsByLevel();
    const entryKeywords = entries.flatMap(e => e.keywords.map(k => k.toLowerCase()));
    const presetByCode = new Map(DOMAIN_PRESETS.map(p => [p.code, p]));
    const LEVEL_LABELS: Record<number, string> = { 0: "L0 — ROOTS", 1: "L1 — CORE", 2: "L2 — OPERATIONAL", 3: "L3 — ADVANCED", 4: "L4 — FULL STACK" };

    const result: Array<{
      level: number;
      label: string;
      presets: Array<{
        code: string; name: string; color: string; departmentCode: string;
        concepts: string[]; coveredConcepts: string[];
        crossDeptRequires: { code: string; name: string; dept: string; deptCode: string }[];
        feedsDepts: { name: string; deptCode: string }[];
      }>;
    }> = [];

    byLevel.forEach((presets, level) => {
      result.push({
        level,
        label: LEVEL_LABELS[level] ?? `L${level}`,
        presets: presets.map(p => {
          const crossDeptRequires = p.requires
            .map(code => presetByCode.get(code))
            .filter((dep): dep is DomainPreset => !!dep && dep.departmentCode !== p.departmentCode)
            .map(dep => ({ code: dep.code, name: dep.name, dept: dep.department, deptCode: dep.departmentCode }));

          const feedsDepts = [
            ...new Map(
              DOMAIN_PRESETS
                .filter(other => other.departmentCode !== p.departmentCode && other.requires.includes(p.code))
                .map(other => [other.departmentCode, { name: other.department, deptCode: other.departmentCode }])
            ).values(),
          ];

          return {
            code: p.code,
            name: p.name,
            color: p.color,
            departmentCode: p.departmentCode,
            concepts: p.concepts,
            coveredConcepts: p.concepts.filter(c => entryKeywords.includes(c.toLowerCase())),
            crossDeptRequires,
            feedsDepts,
          };
        }),
      });
    });
    return result.sort((a, b) => a.level - b.level);
  })();

  // Filter + search
  const filtered = entries.filter(e => {
    if (filterCategory !== "all" && e.category !== filterCategory) return false;
    if (filterStatus !== "all" && e.status !== filterStatus) return false;
    if (filterDomain !== "all") {
      const preset = DOMAIN_PRESETS.find(p => p.code === filterDomain);
      if (preset) {
        const domainKws = preset.keywords.map(k => k.toLowerCase());
        const domainConcepts = preset.concepts.map(c => c.toLowerCase());
        const entryKws = e.keywords.map(k => k.toLowerCase());
        if (!entryKws.some(k => domainKws.includes(k) || domainConcepts.includes(k))) return false;
      }
    }
    if (search) {
      const q = search.toLowerCase();
      return e.kid.toLowerCase().includes(q)
        || e.title.toLowerCase().includes(q)
        || e.keywords.some(k => k.toLowerCase().includes(q));
    }
    return true;
  });

  // Build tree structure
  const roots = filtered.filter(e => !e.parent_id);
  const childrenOf = (parentId: string) => filtered.filter(e => e.parent_id === parentId);

  // Stats
  const aklCount = entries.filter(e => e.status === "active").length;
  const pendingCount = entries.filter(e => e.status === "pending" || e.status === "generated").length;
  const lockedCount = entries.filter(e => e.status === "locked").length;

  function EntryRow({ entry, indent = 0 }: { entry: KnowledgeEntry; indent?: number }) {
    const children = childrenOf(entry.id);
    const hasChildren = children.length > 0;
    const expanded = expandedIds.has(entry.id);
    const CatIcon = CATEGORY_ICONS[entry.category] || IconFileText;
    const statusStyle = STATUS_STYLES[entry.status] || STATUS_STYLES.draft;

    return (
      <>
        <div
          className="flex items-center gap-2 px-4 py-3 border-b border-border-subtle hover:bg-surface-raised/50 transition-colors cursor-pointer"
          style={{ paddingLeft: `${16 + indent * 20}px` }}
          onClick={() => hasChildren ? toggleExpand(entry.id) : undefined}
        >
          {/* Expand/collapse */}
          <div className="w-4 shrink-0">
            {hasChildren ? (
              <button onClick={(e) => { e.stopPropagation(); toggleExpand(entry.id); }}>
                {expanded ? <IconChevronDown size={12} className="text-foreground-dim" /> : <IconChevronRight size={12} className="text-foreground-dim" />}
              </button>
            ) : (
              <div className="w-3 h-px bg-border-subtle ml-1" />
            )}
          </div>

          {/* Icon */}
          <CatIcon size={13} className="text-foreground-dim shrink-0" />

          {/* KID */}
          <span className="text-[9px] font-mono text-foreground-dim shrink-0 w-[180px] truncate">{entry.kid}</span>

          {/* Title */}
          <span className="text-body-sm text-foreground flex-1 truncate">{entry.title}</span>

          {/* Keywords */}
          <div className="hidden lg:flex items-center gap-1 shrink-0 max-w-[200px] overflow-hidden">
            {entry.keywords.slice(0, 3).map((kw, i) => (
              <span key={`${kw}-${i}`} className="text-[8px] font-mono text-foreground-dim border border-border-subtle px-1 py-px">{kw}</span>
            ))}
            {entry.keywords.length > 3 && <span className="text-[8px] font-mono text-foreground-dim">+{entry.keywords.length - 3}</span>}
          </div>

          {/* Type badge */}
          <span className="text-[8px] font-mono text-foreground-dim border border-border-subtle px-1.5 py-0.5 shrink-0 uppercase">
            {(entry.content_type || "sta").slice(0, 3)}
          </span>

          {/* Status */}
          <span className={cn("text-[8px] font-mono border px-1.5 py-0.5 shrink-0", statusStyle.color)}>
            {statusStyle.label}
          </span>

          {/* Indicators */}
          {entry.always_include && <div className="w-1.5 h-1.5 bg-success shrink-0" />}
          {entry.sensitive && <IconLock size={10} className="text-warning shrink-0" />}
          {entry.locked && <IconLock size={10} className="text-foreground-dim shrink-0" />}
        </div>

        {/* Children */}
        {expanded && children.map((child, i) => (
          <EntryRow key={child.id || child.kid || `child-${i}`} entry={child} indent={indent + 1} />
        ))}
      </>
    );
  }

  return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Knowledge Base" }]} />

        <main className="flex-1 overflow-auto bg-background">
          <div className="max-w-[1000px] mx-auto px-4 py-6 lg:px-10 lg:py-8">

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-module-lg font-medium text-foreground">Knowledge Base</h1>
                <p className="text-label-sm text-foreground-dim font-mono mt-1">
                  {entries.length} entries · {aklCount} in AKL · {pendingCount} pending · {lockedCount} locked
                </p>
              </div>
              <button
                onClick={() => setShowCreate(true)}
                className="flex items-center gap-2 h-8 px-4 border border-border text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
              >
                <IconPlus size={12} />
                <span className="text-label-sm">New Entry</span>
              </button>
            </div>

            {/* AKL progress bar */}
            <div className="border border-border bg-surface p-4 mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-os-title-sm text-foreground-dim">APPROVED KNOWLEDGE LAYER</span>
                <span className="text-label-sm text-foreground-dim font-mono">{entries.length > 0 ? Math.round((aklCount / entries.length) * 100) : 0}% ready</span>
              </div>
              <div className="w-full h-2 bg-border overflow-hidden">
                <div className="h-full bg-success transition-all" style={{ width: entries.length > 0 ? `${(aklCount / entries.length) * 100}%` : "0%" }} />
              </div>
            </div>

            {/* Domain Hierarchy Panel */}
            <div className="border border-border bg-surface mb-4">
              <button
                type="button"
                onClick={() => setShowHierarchy(h => !h)}
                className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-surface-raised transition-colors"
              >
                <span className="text-os-title-sm text-foreground-dim uppercase tracking-widest">Domain Coverage</span>
                <div className="flex items-center gap-2">
                  <span className="text-label-sm font-mono text-foreground-dim">
                    {hierarchyLevels.flatMap(l => l.presets).filter(p => p.coveredConcepts.length > 0).length} / {hierarchyLevels.flatMap(l => l.presets).length} domains with entries
                  </span>
                  <IconChevronDown size={11} className={cn("text-foreground-dim transition-transform", showHierarchy && "rotate-180")} />
                </div>
              </button>

              {showHierarchy && (() => {
                const allDepts = Array.from(
                  new Map(DOMAIN_PRESETS.map(p => [p.departmentCode, { code: p.departmentCode, name: p.department }])).values()
                );
                return (
                <div className="border-t border-border">
                  {/* Department filter strip */}
                  <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border bg-surface-raised overflow-x-auto">
                    <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider shrink-0 mr-1">Dept:</span>
                    <button
                      type="button"
                      onClick={() => setCoverageDept("all")}
                      className={cn(
                        "h-5 px-2 text-[9px] font-mono border transition-colors shrink-0",
                        coverageDept === "all" ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim",
                      )}
                    >
                      All
                    </button>
                    {allDepts.map(d => (
                      <button
                        key={d.code}
                        type="button"
                        onClick={() => setCoverageDept(coverageDept === d.code ? "all" : d.code)}
                        className={cn(
                          "h-5 px-2 text-[9px] font-mono border transition-colors shrink-0",
                          coverageDept === d.code ? "border-primary text-primary bg-primary/5" : "border-border text-foreground-dim hover:border-foreground-dim",
                        )}
                      >
                        {d.name}
                      </button>
                    ))}
                  </div>

                  <div className="overflow-x-auto">
                  <div className="flex gap-0 min-w-max">
                    {hierarchyLevels.map(({ level, label, presets }) => {
                      const visible = coverageDept === "all" ? presets : presets.filter(p => p.departmentCode === coverageDept);
                      return (
                      <div key={level} className="flex flex-col w-[160px] border-r border-border last:border-r-0">
                        <div className="px-3 py-2 border-b border-border bg-surface-raised">
                          <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">{label}</p>
                          {visible.length > 0
                            ? <p className="text-[8px] font-mono text-foreground-dim mt-0.5">{visible.length} domains</p>
                            : <p className="text-[8px] font-mono text-foreground-dim/40 mt-0.5">— none</p>
                          }
                        </div>
                        <div className="flex flex-col divide-y divide-border-subtle">
                          {visible.length === 0 ? (
                            <div className="flex items-center justify-center py-6 opacity-25">
                              <span className="text-[8px] font-mono text-foreground-dim">—</span>
                            </div>
                          ) : visible.map(p => {
                            const pct = p.concepts.length > 0 ? Math.round((p.coveredConcepts.length / p.concepts.length) * 100) : 0;
                            const isSelected = filterDomain === p.code;
                            return (
                              <button
                                key={p.code}
                                type="button"
                                onClick={() => setFilterDomain(isSelected ? "all" : p.code)}
                                className={cn(
                                  "px-3 py-2.5 text-left transition-colors",
                                  isSelected ? "bg-primary/5 border-l-2 border-primary" : "hover:bg-surface-raised border-l-2 border-transparent",
                                )}
                              >
                                <div className="flex items-center gap-1.5 mb-1">
                                  <div className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: p.color }} />
                                  <span className="text-label-sm font-mono text-primary">{p.code}</span>
                                </div>
                                <p className="text-[9px] text-foreground-muted leading-tight mb-1.5 truncate">{p.name}</p>

                                {/* Concept coverage bar */}
                                {p.concepts.length > 0 ? (
                                  <>
                                    <div className="w-full h-1 bg-border mb-1">
                                      <div className="h-full bg-success transition-all" style={{ width: `${pct}%` }} />
                                    </div>
                                    <div className="flex flex-wrap gap-px mb-1.5">
                                      {p.concepts.map(c => {
                                        const covered = p.coveredConcepts.includes(c);
                                        const isCross = p.feedsDepts.length > 0;
                                        return (
                                          <span key={c} className={cn(
                                            "text-[7px] font-mono px-0.5 leading-none border",
                                            covered
                                              ? isCross ? "border-primary/40 text-primary" : "border-success/40 text-success"
                                              : "border-border-subtle text-foreground-dim opacity-50",
                                          )}>
                                            {c.split("-").map(w => w[0]).join("")}{isCross ? "→" : ""}
                                          </span>
                                        );
                                      })}
                                    </div>
                                    <p className="text-[7px] font-mono text-foreground-dim">{p.coveredConcepts.length}/{p.concepts.length}</p>
                                  </>
                                ) : (
                                  <p className="text-[8px] font-mono text-foreground-dim">no concepts</p>
                                )}

                                {/* Cross-dept incoming deps */}
                                {p.crossDeptRequires.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-0.5 mt-1.5 pt-1.5 border-t border-border-subtle">
                                    <span className="text-[7px] font-mono text-warning/70">←</span>
                                    {p.crossDeptRequires.map(dep => (
                                      <span key={dep.code} className="text-[7px] font-mono text-warning/80 border border-warning/20 px-0.5">
                                        {dep.code}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {/* Cross-dept outgoing feeds */}
                                {p.feedsDepts.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-0.5 mt-0.5">
                                    <span className="text-[7px] font-mono text-primary/60">→</span>
                                    {p.feedsDepts.map(fd => (
                                      <span key={fd.deptCode} className="text-[7px] font-mono text-primary/70 border border-primary/20 px-0.5">
                                        {fd.deptCode}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      );
                    })}

                  </div>
                  </div>
                </div>
                );
              })()}
            </div>

            {/* Search + Filters */}
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              {filterDomain !== "all" && (
                <button
                  type="button"
                  onClick={() => setFilterDomain("all")}
                  className="flex items-center gap-1.5 h-8 px-3 border border-primary/40 text-label-sm font-mono text-primary hover:bg-primary/5 transition-colors"
                >
                  <span>{filterDomain}</span>
                  <IconX size={10} />
                </button>
              )}
              <div className="flex-1 min-w-[200px] relative">
                <IconSearch size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-dim" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search KID, title, or keyword..."
                  className="w-full h-8 bg-background border border-border pl-8 pr-3 text-body-sm font-mono placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted"
                />
              </div>
              <select
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className="h-8 bg-background border border-border px-2 text-label-sm font-mono text-foreground-muted focus:outline-none appearance-none"
              >
                <option value="all">All categories</option>
                {["brand", "product", "audience", "platform", "campaign", "compliance", "template", "knowledge", "example", "restriction"].map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="h-8 bg-background border border-border px-2 text-label-sm font-mono text-foreground-muted focus:outline-none appearance-none"
              >
                <option value="all">All statuses</option>
                {["active", "draft", "pending", "generated", "locked", "archived"].map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Entry list */}
            <div className="border border-border bg-surface">
              {/* Header row */}
              <div className="flex items-center gap-2 px-4 py-2 border-b border-border bg-surface-raised text-[9px] font-mono text-foreground-dim uppercase tracking-wider">
                <div className="w-4" />
                <div className="w-4" />
                <span className="w-[180px]">KID</span>
                <span className="flex-1">Title</span>
                <span className="hidden lg:block w-[200px]">Keywords</span>
                <span className="w-10 text-center">Type</span>
                <span className="w-16 text-center">Status</span>
                <span className="w-8" />
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-16">
                  <IconLoader size={16} className="text-foreground-dim animate-spin" />
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-2">
                  <IconBookOpen size={20} className="text-foreground-dim/30" />
                  <span className="text-label-sm text-foreground-dim font-mono">
                    {entries.length === 0 ? "No knowledge entries yet" : "No entries match filters"}
                  </span>
                  {entries.length === 0 && (
                    <div className="flex flex-col items-center gap-3 mt-3">
                      <button onClick={() => setShowCreate(true)} className="text-label-sm text-foreground-muted hover:text-foreground transition-colors">
                        Create your first entry →
                      </button>
                      <span className="text-[9px] text-foreground-dim">or</span>
                      <button
                        onClick={async () => {
                          setSaving(true);
                          try {
                            const res = await fetch("/api/knowledge/seed", { method: "POST" });
                            const data = await res.json();
                            if (data.seeded) await fetchEntries();
                          } catch { /* */ }
                          setSaving(false);
                        }}
                        disabled={saving}
                        className="h-8 px-4 border border-border text-label-sm text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors font-mono"
                      >
                        {saving ? "Seeding..." : "Seed SM-E1 starter knowledge (13 entries)"}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                roots.map((entry, i) => <EntryRow key={entry.id || entry.kid || `entry-${i}`} entry={entry} />)
              )}
            </div>

          </div>
        </main>

      </div>

      {/* Create modal */}
      {showCreate && (
        <>
          <div className="fixed inset-0 z-40 bg-background/70" onClick={() => setShowCreate(false)} />
          <div className="fixed inset-4 z-50 flex items-center justify-center">
            <div className="w-full max-w-[560px] max-h-[85vh] bg-surface border border-border flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
                <h2 className="text-module-md font-medium text-foreground">New Knowledge Entry</h2>
                <button onClick={() => setShowCreate(false)} className="w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors">
                  <IconX size={12} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-os-title-sm text-foreground-dim block mb-1">KID</label>
                    <input value={newKid} onChange={e => setNewKid(e.target.value)} placeholder="S-WS-brand-voice" className="w-full h-9 bg-background border border-border px-3 text-body-sm font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted" />
                  </div>
                  <div>
                    <label className="text-os-title-sm text-foreground-dim block mb-1">CATEGORY</label>
                    <select value={newCategory} onChange={e => setNewCategory(e.target.value)} className="w-full h-9 bg-background border border-border px-3 text-body-sm text-foreground focus:outline-none appearance-none">
                      {["brand", "product", "audience", "platform", "campaign", "compliance", "template", "knowledge", "example", "restriction"].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-os-title-sm text-foreground-dim block mb-1">TITLE</label>
                  <input value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Brand Voice Guidelines" className="w-full h-9 bg-background border border-border px-3 text-body-sm text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted" />
                </div>
                <div>
                  <label className="text-os-title-sm text-foreground-dim block mb-1">KEYWORDS (comma separated)</label>
                  <input value={newKeywords} onChange={e => setNewKeywords(e.target.value)} placeholder="brand, voice, tone, style" className="w-full h-9 bg-background border border-border px-3 text-body-sm font-mono text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-os-title-sm text-foreground-dim block mb-1">CONTENT TYPE</label>
                    <select value={newContentType} onChange={e => setNewContentType(e.target.value)} className="w-full h-9 bg-background border border-border px-3 text-body-sm text-foreground focus:outline-none appearance-none">
                      <option value="static">Static</option>
                      <option value="versioned">Versioned</option>
                      <option value="reference">Reference</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-os-title-sm text-foreground-dim block mb-1">INJECTION POINT</label>
                    <select value={newInjection} onChange={e => setNewInjection(e.target.value)} className="w-full h-9 bg-background border border-border px-3 text-body-sm text-foreground focus:outline-none appearance-none">
                      <option value="system">System</option>
                      <option value="rules">Rules</option>
                      <option value="context">Context</option>
                      <option value="examples">Examples</option>
                      <option value="output_format">Output Format</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-os-title-sm text-foreground-dim block mb-1">CONTENT</label>
                  <textarea value={newContent} onChange={e => setNewContent(e.target.value)} rows={6} placeholder="Enter the knowledge content..." className="w-full bg-background border border-border px-3 py-2 text-body-sm text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted font-mono resize-none" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-os-title-sm text-foreground-dim block mb-1">WEIGHT (1-10)</label>
                    <input type="number" min={1} max={10} value={newWeight} onChange={e => setNewWeight(Number(e.target.value))} className="w-full h-9 bg-background border border-border px-3 text-body-sm font-mono text-foreground focus:outline-none focus:border-foreground-muted" />
                  </div>
                  <div className="flex items-end gap-2 pb-1">
                    <button onClick={() => setNewAlwaysInclude(!newAlwaysInclude)} className={cn("w-4 h-4 border flex items-center justify-center", newAlwaysInclude ? "border-success bg-success/10" : "border-border")}>
                      {newAlwaysInclude && <IconCheck size={10} className="text-success" />}
                    </button>
                    <span className="text-label-sm text-foreground-muted">Always include</span>
                  </div>
                  <div className="flex items-end gap-2 pb-1">
                    <button onClick={() => setNewSensitive(!newSensitive)} className={cn("w-4 h-4 border flex items-center justify-center", newSensitive ? "border-warning bg-warning/10" : "border-border")}>
                      {newSensitive && <IconLock size={10} className="text-warning" />}
                    </button>
                    <span className="text-label-sm text-foreground-muted">Sensitive</span>
                  </div>
                </div>
              </div>
              <div className="border-t border-border px-6 py-3 flex items-center justify-end gap-2 shrink-0">
                <button onClick={() => setShowCreate(false)} className="h-8 px-4 border border-border text-label-sm text-foreground-dim hover:text-foreground transition-colors">Cancel</button>
                <button onClick={handleCreate} disabled={saving || !newKid || !newTitle} className="h-8 px-4 bg-foreground text-background text-label-sm font-mono disabled:opacity-40">
                  {saving ? "Saving..." : "Create Entry"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
