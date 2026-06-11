"use client";

import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { CONCEPT_NODES, KEYWORD_META } from "@/lib/builder/keyword-graph";
import type { ConceptNode, KeywordMeta } from "@/lib/builder/keyword-graph";
import { cn } from "@/lib/utils";
import {
  IconCheck, IconX, IconChevronRight, IconChevronDown,
  IconRotateCcw, IconFilter,
} from "@/components/icons";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";

// ── Types ──────────────────────────────────────────────────────────────────────

type ApprovalStatus = "pending" | "approved" | "rejected";
type ApprovalMap    = Record<string, ApprovalStatus>;

const CONCEPT_KEY_BASE = "vepartment:review:concepts";
const KEYWORD_KEY_BASE = "vepartment:review:keywords";

// ── Domain filter config ───────────────────────────────────────────────────────

const DOMAIN_FILTERS: Array<{ code: string; label: string; codes: string[] }> = [
  { code: "ALL", label: "All",              codes: [] },
  { code: "BRD", label: "Branding",         codes: ["BI","BG","VS","CR"] },
  { code: "BI",  label: "Brand Identity",   codes: ["BI"] },
  { code: "VS",  label: "Visual System",    codes: ["BI","VS"] },
  { code: "CR",  label: "Content & Copy",   codes: ["BI","CR"] },
  { code: "MKT", label: "Marketing",        codes: ["MKT"] },
  { code: "PPL", label: "People",           codes: ["PPL"] },
];

// ── Small atoms ────────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  const s: Record<string, string> = {
    routing: "text-primary/80 border-primary/30 bg-primary/5",
    context: "text-foreground-muted border-border",
    prompt:  "text-warning/80 border-warning/30 bg-warning/5",
    action:  "text-success/80 border-success/30 bg-success/5",
  };
  return (
    <span className={cn("text-[8px] font-mono px-1.5 py-0.5 border leading-none", s[role] ?? "text-foreground-dim border-border-subtle")}>
      {role}
    </span>
  );
}

function LayerBadge({ layer }: { layer: string }) {
  return (
    <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim leading-none">
      {layer}
    </span>
  );
}

function DomainBadge({ code }: { code: string }) {
  return (
    <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-muted leading-none">
      {code}
    </span>
  );
}

function WeightBar({ weight }: { weight: number }) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={cn("w-2 h-1", i < weight ? "bg-foreground-muted" : "bg-border")}
          />
        ))}
      </div>
      <span className="text-[9px] font-mono text-foreground-dim">{weight}/5</span>
    </div>
  );
}

function StatusPill({ status }: { status: ApprovalStatus }) {
  const s: Record<ApprovalStatus, string> = {
    pending:  "text-foreground-dim border-border",
    approved: "text-success border-success/40 bg-success/5",
    rejected: "text-error border-error/40 bg-error/5",
  };
  return (
    <span className={cn("text-[8px] font-mono px-2 py-1 border leading-none uppercase tracking-wider", s[status])}>
      {status}
    </span>
  );
}

function ApprovalButtons({
  status, onApprove, onReject, onReset,
}: {
  status: ApprovalStatus;
  onApprove: () => void;
  onReject: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {status !== "pending" && (
        <button
          onClick={onReset}
          title="Reset"
          className="w-6 h-6 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground-muted hover:border-foreground-dim transition-colors"
        >
          <IconRotateCcw size={9} />
        </button>
      )}
      <button
        onClick={onApprove}
        title="Approve"
        className={cn(
          "w-6 h-6 flex items-center justify-center border transition-colors",
          status === "approved"
            ? "border-success/60 text-success bg-success/10"
            : "border-border text-foreground-dim hover:border-success/60 hover:text-success"
        )}
      >
        <IconCheck size={10} />
      </button>
      <button
        onClick={onReject}
        title="Reject"
        className={cn(
          "w-6 h-6 flex items-center justify-center border transition-colors",
          status === "rejected"
            ? "border-error/60 text-error bg-error/10"
            : "border-border text-foreground-dim hover:border-error/60 hover:text-error"
        )}
      >
        <IconX size={10} />
      </button>
    </div>
  );
}

// ── Keyword card ───────────────────────────────────────────────────────────────

function KeywordCard({
  meta, status, onApprove, onReject, onReset,
}: {
  meta: KeywordMeta;
  status: ApprovalStatus;
  onApprove: () => void;
  onReject: () => void;
  onReset: () => void;
}) {
  return (
    <div className={cn(
      "border-b border-border-subtle last:border-b-0 px-4 py-3 transition-colors",
      status === "approved" && "bg-success/3",
      status === "rejected" && "bg-error/3 opacity-55",
    )}>
      <div className="flex items-start gap-4">
        {/* Left indent */}
        <div className="flex items-start gap-3 shrink-0 pt-0.5">
          <div className="w-px h-full min-h-[24px] bg-border-subtle" />
        </div>

        {/* Main content */}
        <div className="flex-1 min-w-0 grid grid-cols-[180px_1fr_auto] gap-4 items-start">

          {/* Col 1 — Keyword name + roles + weight */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono text-foreground block">{meta.kw}</span>
            <div className="flex flex-wrap gap-1">
              {meta.defaultRoles.map(r => <RoleBadge key={r} role={r} />)}
            </div>
            <WeightBar weight={meta.weight} />
          </div>

          {/* Col 2 — Description + suggests + altConcepts */}
          <div className="space-y-1.5 min-w-0">
            <p className="text-[10px] font-mono text-foreground-muted leading-relaxed">
              {meta.description}
            </p>
            {meta.suggests.length > 0 && (
              <div className="flex items-start gap-1.5 flex-wrap">
                <span className="text-[8px] font-mono text-foreground-dim shrink-0 pt-0.5 tracking-wider">SUGGESTS</span>
                {meta.suggests.map(s => (
                  <span key={s} className="text-[8px] font-mono text-foreground-dim border border-border-subtle px-1 py-0.5 leading-none">
                    {s}
                  </span>
                ))}
              </div>
            )}
            {meta.altConcepts && meta.altConcepts.length > 0 && (
              <div className="flex items-start gap-1.5 flex-wrap">
                <span className="text-[8px] font-mono text-foreground-dim shrink-0 pt-0.5 tracking-wider">ALSO IN</span>
                {meta.altConcepts.map(c => (
                  <span key={c} className="text-[8px] font-mono text-primary/60 border border-primary/20 px-1 py-0.5 leading-none">
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Col 3 — Status + approval */}
          <div className="flex flex-col items-end gap-2">
            <StatusPill status={status} />
            <ApprovalButtons
              status={status}
              onApprove={onApprove}
              onReject={onReject}
              onReset={onReset}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Concept card ───────────────────────────────────────────────────────────────

function ConceptCard({
  concept, keywords, conceptStatus, keywordStatuses,
  expanded, onToggle,
  onConceptApprove, onConceptReject, onConceptReset,
  onKeywordApprove, onKeywordReject, onKeywordReset,
  onApproveAll,
  parentLabel,
}: {
  concept: ConceptNode;
  keywords: KeywordMeta[];
  conceptStatus: ApprovalStatus;
  keywordStatuses: Record<string, ApprovalStatus>;
  expanded: boolean;
  onToggle: () => void;
  onConceptApprove: () => void;
  onConceptReject: () => void;
  onConceptReset: () => void;
  onKeywordApprove: (kw: string) => void;
  onKeywordReject: (kw: string) => void;
  onKeywordReset: (kw: string) => void;
  onApproveAll: () => void;
  parentLabel?: string;
}) {
  const approvedKw = keywords.filter(k => keywordStatuses[k.kw] === "approved").length;
  const rejectedKw = keywords.filter(k => keywordStatuses[k.kw] === "rejected").length;
  const pendingKw  = keywords.length - approvedKw - rejectedKw;

  return (
    <div className={cn(
      "border mb-2 transition-colors",
      conceptStatus === "approved" ? "border-success/25" :
      conceptStatus === "rejected" ? "border-error/25 opacity-70" :
      "border-border",
    )}>
      {/* ── Concept header ── */}
      <div
        className="px-4 py-3 cursor-pointer hover:bg-surface-raised/40 transition-colors select-none bg-surface"
        onClick={onToggle}
      >
        <div className="flex items-start gap-3">
          {/* Expand toggle */}
          <span className="text-foreground-dim mt-0.5 shrink-0">
            {expanded ? <IconChevronDown size={11} /> : <IconChevronRight size={11} />}
          </span>

          {/* Main info */}
          <div className="flex-1 min-w-0 space-y-2">

            {/* Row 1 — ID + Name + Status + Approval */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-[12px] font-mono text-foreground font-medium">{concept.id}</span>
              <span className="text-[11px] font-mono text-foreground-muted">{concept.label}</span>
              {concept.parent && parentLabel && (
                <span className="text-[9px] font-mono text-foreground-dim">
                  ↳ <span className="text-primary/60">{concept.parent}</span>
                  <span className="text-foreground-dim ml-1">({parentLabel})</span>
                </span>
              )}
              {concept.parent && !parentLabel && (
                <span className="text-[9px] font-mono text-foreground-dim">
                  ↳ <span className="text-primary/60">{concept.parent}</span>
                </span>
              )}
              <div className="ml-auto flex items-center gap-2" onClick={e => e.stopPropagation()}>
                <StatusPill status={conceptStatus} />
                <ApprovalButtons
                  status={conceptStatus}
                  onApprove={onConceptApprove}
                  onReject={onConceptReject}
                  onReset={onConceptReset}
                />
              </div>
            </div>

            {/* Row 2 — Description */}
            <p className="text-[10px] font-mono text-foreground-dim leading-relaxed pr-4">
              {concept.description}
            </p>

            {/* Row 3 — Domains + Layers + Default Roles */}
            <div className="flex items-center gap-4 flex-wrap">
              {/* Domains */}
              {concept.domains.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[8px] font-mono text-foreground-dim tracking-wider">DOMAINS</span>
                  <div className="flex gap-1 flex-wrap">
                    {concept.domains.map(d => <DomainBadge key={d} code={d} />)}
                  </div>
                </div>
              )}
              {concept.domains.length === 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[8px] font-mono text-foreground-dim tracking-wider">DOMAINS</span>
                  <span className="text-[8px] font-mono text-foreground-dim italic">universal</span>
                </div>
              )}

              {/* Layers */}
              {concept.layers.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[8px] font-mono text-foreground-dim tracking-wider">LAYERS</span>
                  <div className="flex gap-1 flex-wrap">
                    {concept.layers.map(l => <LayerBadge key={l} layer={l} />)}
                  </div>
                </div>
              )}

              {/* Default roles */}
              {concept.defaultRoles.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[8px] font-mono text-foreground-dim tracking-wider">DEFAULT ROLES</span>
                  <div className="flex gap-1 flex-wrap">
                    {concept.defaultRoles.map(r => <RoleBadge key={r} role={r} />)}
                  </div>
                </div>
              )}

              {/* Keyword stats */}
              <div className="ml-auto flex items-center gap-3">
                {keywords.length > 0 && (
                  <>
                    <span className="text-[9px] font-mono text-success">{approvedKw} ✓</span>
                    <span className="text-[9px] font-mono text-error">{rejectedKw} ✗</span>
                    <span className="text-[9px] font-mono text-foreground-dim">{pendingKw} pending</span>
                    <span className="text-[9px] font-mono text-foreground-dim border-l border-border pl-3">{keywords.length} keywords</span>
                  </>
                )}
                {keywords.length === 0 && (
                  <span className="text-[9px] font-mono text-foreground-dim">no keywords</span>
                )}

                {/* Approve all kw shortcut */}
                {keywords.length > 0 && approvedKw < keywords.length && (
                  <button
                    onClick={e => { e.stopPropagation(); onApproveAll(); }}
                    className="text-[8px] font-mono px-2 py-1 border border-success/30 text-success/70 hover:bg-success/10 transition-colors"
                  >
                    approve all kw
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Keyword list ── */}
      {expanded && keywords.length > 0 && (
        <div className="border-t border-border-subtle bg-background">
          {/* Keyword table header */}
          <div className="grid grid-cols-[28px_180px_1fr_auto] gap-4 px-4 py-1.5 border-b border-border-subtle bg-surface/60">
            <div />
            <span className="text-[8px] font-mono text-foreground-dim tracking-widest">KEYWORD / ROLE / WEIGHT</span>
            <span className="text-[8px] font-mono text-foreground-dim tracking-widest">DESCRIPTION · SUGGESTS · ALSO IN</span>
            <span className="text-[8px] font-mono text-foreground-dim tracking-widest text-right">STATUS</span>
          </div>
          {keywords.map(meta => (
            <KeywordCard
              key={meta.kw}
              meta={meta}
              status={keywordStatuses[meta.kw] ?? "pending"}
              onApprove={() => onKeywordApprove(meta.kw)}
              onReject={() => onKeywordReject(meta.kw)}
              onReset={() => onKeywordReset(meta.kw)}
            />
          ))}
        </div>
      )}

      {/* Empty keyword state */}
      {expanded && keywords.length === 0 && (
        <div className="px-4 py-3 border-t border-border-subtle bg-background">
          <span className="text-[9px] font-mono text-foreground-dim">No keywords defined for this concept.</span>
        </div>
      )}
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function ConceptReviewPage() {
  const { data: session } = useSession();
  const wsId = (session?.user as Record<string, unknown> | undefined)?.workspace_id as string | undefined;
  const CONCEPT_KEY = useMemo(() => wsId ? `${CONCEPT_KEY_BASE}-${wsId}` : CONCEPT_KEY_BASE, [wsId]);
  const KEYWORD_KEY = useMemo(() => wsId ? `${KEYWORD_KEY_BASE}-${wsId}` : KEYWORD_KEY_BASE, [wsId]);

  const [conceptApprovals, setConceptApprovals] = useState<ApprovalMap>({});
  const [keywordApprovals, setKeywordApprovals] = useState<ApprovalMap>({});
  const [expanded, setExpanded]     = useState<Set<string>>(new Set());
  const [domainFilter, setDomainFilter] = useState("BRD");
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | "all">("all");
  const [searchQuery, setSearchQuery]   = useState("");

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const ca = localStorage.getItem(CONCEPT_KEY);
      const ka = localStorage.getItem(KEYWORD_KEY);
      if (ca) setConceptApprovals(JSON.parse(ca));
      if (ka) setKeywordApprovals(JSON.parse(ka));
    } catch {}
  }, []);

  function setConceptStatus(id: string, status: ApprovalStatus | null) {
    setConceptApprovals(prev => {
      const next = { ...prev };
      if (status === null) delete next[id];
      else next[id] = status;
      localStorage.setItem(CONCEPT_KEY, JSON.stringify(next));
      return next;
    });
  }

  function setKeywordStatus(kw: string, status: ApprovalStatus | null) {
    setKeywordApprovals(prev => {
      const next = { ...prev };
      if (status === null) delete next[kw];
      else next[kw] = status;
      localStorage.setItem(KEYWORD_KEY, JSON.stringify(next));
      return next;
    });
  }

  function toggleExpand(id: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Build parent label lookup
  const parentLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of CONCEPT_NODES) map[c.id] = c.label;
    return map;
  }, []);

  // Domain config
  const domainConfig = DOMAIN_FILTERS.find(f => f.code === domainFilter) ?? DOMAIN_FILTERS[0];

  // Filtered concepts
  const filteredConcepts = useMemo(() => {
    return CONCEPT_NODES.filter(c => {
      if (domainConfig.codes.length > 0) {
        if (c.domains.length > 0 && !c.domains.some(d => domainConfig.codes.includes(d))) return false;
      }
      if (statusFilter !== "all") {
        if ((conceptApprovals[c.id] ?? "pending") !== statusFilter) return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const kwHit = KEYWORD_META.some(k => k.conceptId === c.id && k.kw.toLowerCase().includes(q));
        if (!c.id.includes(q) && !c.label.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q) && !kwHit) {
          return false;
        }
      }
      return true;
    });
  }, [domainConfig, statusFilter, searchQuery, conceptApprovals]);

  // Keywords indexed by concept id
  const keywordsByConceptId = useMemo(() => {
    const map: Record<string, KeywordMeta[]> = {};
    const ids = new Set(filteredConcepts.map(c => c.id));
    for (const kw of KEYWORD_META) {
      if (!ids.has(kw.conceptId)) continue;
      if (!map[kw.conceptId]) map[kw.conceptId] = [];
      map[kw.conceptId].push(kw);
    }
    return map;
  }, [filteredConcepts]);

  // Stats
  const stats = useMemo(() => {
    const total    = filteredConcepts.length;
    const approved = filteredConcepts.filter(c => conceptApprovals[c.id] === "approved").length;
    const rejected = filteredConcepts.filter(c => conceptApprovals[c.id] === "rejected").length;

    let totalKw = 0, approvedKw = 0, rejectedKw = 0;
    for (const kws of Object.values(keywordsByConceptId)) {
      totalKw    += kws.length;
      approvedKw += kws.filter(k => keywordApprovals[k.kw] === "approved").length;
      rejectedKw += kws.filter(k => keywordApprovals[k.kw] === "rejected").length;
    }

    return { total, approved, rejected, totalKw, approvedKw, rejectedKw };
  }, [filteredConcepts, conceptApprovals, keywordApprovals, keywordsByConceptId]);

  function approveAll() {
    filteredConcepts.forEach(c => setConceptStatus(c.id, "approved"));
    for (const kws of Object.values(keywordsByConceptId)) kws.forEach(k => setKeywordStatus(k.kw, "approved"));
  }

  function resetAll() {
    filteredConcepts.forEach(c => setConceptStatus(c.id, null));
    for (const kws of Object.values(keywordsByConceptId)) kws.forEach(k => setKeywordStatus(k.kw, null));
  }

  function expandAll()   { setExpanded(new Set(filteredConcepts.map(c => c.id))); }
  function collapseAll() { setExpanded(new Set()); }

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
      <DashboardHeader breadcrumbs={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Builder", href: "/dashboard/builder" },
        { label: "Concept Review" },
      ]} />

      {/* ── Page header ── */}
      <div className="border-b border-border px-6 py-4 shrink-0 bg-surface">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-os-title-lg text-foreground tracking-widest mb-1">
              CONCEPT & KEYWORD REVIEW
            </h1>
            <p className="text-[10px] font-mono text-foreground-dim">
              Review all concepts and keywords — approve or reject before deploying domains
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={resetAll}
              className="text-[9px] font-mono px-3 py-1.5 border border-border text-foreground-dim hover:text-foreground-muted hover:border-foreground-dim transition-colors flex items-center gap-1.5"
            >
              <IconRotateCcw size={9} /> Reset visible
            </button>
            <button
              onClick={approveAll}
              className="text-[9px] font-mono px-3 py-1.5 border border-success/40 text-success/80 hover:bg-success/10 transition-colors flex items-center gap-1.5"
            >
              <IconCheck size={9} /> Approve all visible
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-px border border-border mb-4">
          {[
            { label: "CONCEPTS", total: stats.total,   approved: stats.approved,   rejected: stats.rejected,   pending: stats.total   - stats.approved   - stats.rejected },
            { label: "KEYWORDS", total: stats.totalKw, approved: stats.approvedKw, rejected: stats.rejectedKw, pending: stats.totalKw - stats.approvedKw - stats.rejectedKw },
          ].map(s => (
            <div key={s.label} className="px-4 py-3 bg-background">
              <div className="text-[8px] font-mono text-foreground-dim tracking-widest mb-2">{s.label}</div>
              <div className="flex items-end gap-4 mb-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-[26px] font-mono text-foreground leading-none">{s.total}</span>
                  <span className="text-[9px] font-mono text-foreground-dim">total</span>
                </div>
                <div className="flex items-center gap-4 pb-0.5 text-[11px] font-mono">
                  <span className="text-success">{s.approved} approved</span>
                  <span className="text-error">{s.rejected} rejected</span>
                  <span className="text-foreground-dim">{s.pending} pending</span>
                </div>
              </div>
              <div className="h-0.5 bg-border flex overflow-hidden">
                <div className="bg-success h-full" style={{ width: `${(s.approved / Math.max(s.total, 1)) * 100}%` }} />
                <div className="bg-error   h-full" style={{ width: `${(s.rejected / Math.max(s.total, 1)) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Domain tabs */}
        <div className="flex items-center border-b border-border-subtle mb-3 overflow-x-auto">
          {DOMAIN_FILTERS.map(f => (
            <button
              key={f.code}
              onClick={() => setDomainFilter(f.code)}
              className={cn(
                "text-[9px] font-mono px-3 py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0",
                domainFilter === f.code
                  ? "border-primary text-primary"
                  : "border-transparent text-foreground-dim hover:text-foreground-muted"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 border border-border px-2 py-1 w-60">
            <IconFilter size={10} className="text-foreground-dim shrink-0" />
            <input
              type="text"
              placeholder="Search concepts or keywords..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-transparent text-[10px] font-mono text-foreground placeholder:text-foreground-dim outline-none w-full"
            />
          </div>

          <div className="flex items-center gap-0.5">
            {(["all", "pending", "approved", "rejected"] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "text-[9px] font-mono px-2.5 py-1 border transition-colors capitalize",
                  statusFilter === s
                    ? s === "approved" ? "border-success/60 text-success bg-success/10"
                    : s === "rejected" ? "border-error/60 text-error bg-error/10"
                    : "border-foreground-muted text-foreground bg-surface-raised"
                    : "border-border text-foreground-dim hover:text-foreground-muted"
                )}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-0.5 ml-auto">
            <button onClick={expandAll}   className="text-[9px] font-mono px-2.5 py-1 border border-border text-foreground-dim hover:text-foreground-muted transition-colors">expand all</button>
            <button onClick={collapseAll} className="text-[9px] font-mono px-2.5 py-1 border border-border text-foreground-dim hover:text-foreground-muted transition-colors">collapse all</button>
          </div>
        </div>
      </div>

      {/* ── List ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {filteredConcepts.length === 0 ? (
          <div className="flex items-center justify-center py-24">
            <span className="text-[10px] font-mono text-foreground-dim">No concepts match current filters</span>
          </div>
        ) : (
          filteredConcepts.map(concept => {
            const keywords = keywordsByConceptId[concept.id] ?? [];
            return (
              <ConceptCard
                key={concept.id}
                concept={concept}
                keywords={keywords}
                conceptStatus={conceptApprovals[concept.id] ?? "pending"}
                keywordStatuses={keywordApprovals}
                expanded={expanded.has(concept.id)}
                onToggle={() => toggleExpand(concept.id)}
                onConceptApprove={() => setConceptStatus(concept.id, "approved")}
                onConceptReject={() => setConceptStatus(concept.id, "rejected")}
                onConceptReset={() => setConceptStatus(concept.id, null)}
                onKeywordApprove={kw => setKeywordStatus(kw, "approved")}
                onKeywordReject={kw => setKeywordStatus(kw, "rejected")}
                onKeywordReset={kw => setKeywordStatus(kw, null)}
                onApproveAll={() => keywords.forEach(k => setKeywordStatus(k.kw, "approved"))}
                parentLabel={concept.parent ? parentLabelMap[concept.parent] : undefined}
              />
            );
          })
        )}
      </div>
      </div>
    </div>
  );
}
