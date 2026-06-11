"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import { CONCEPT_NODES, KEYWORD_META } from "@/lib/builder/keyword-graph";
import type { ConceptNode, KeywordMeta } from "@/lib/builder/keyword-graph";
import { cn } from "@/lib/utils";
import { IconChevronDown, IconChevronRight } from "@/components/icons";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";

// ── Layout constants ───────────────────────────────────────────────────────────

const NODE_W     = 224;
const NODE_H     = 106;   // exact collapsed card height — enforced via style
const KW_ROW_H   = 21;    // height per keyword row when expanded
const KW_PAD     = 20;    // extra padding inside expanded keyword area
const COL_GAP    = 110;   // horizontal gap between columns (bezier space)
const ROW_GAP    = 18;    // minimum vertical gap between siblings
const COL_STRIDE = NODE_W + COL_GAP;

// Line is anchored at HEADER_MID from the top of the card — always in the header band.
// This keeps anchors stable whether the card is collapsed or expanded.
const LINE_ANCHOR_Y = 22; // px from node top → right/left edge mid-point

// ── Domain filters ─────────────────────────────────────────────────────────────

// "exclusive" = must have at least one domain in the list (no universal bleed-in)
// "inclusive" = universal concepts (domains:[]) are also shown
const FILTERS: Array<{ code: string; label: string; codes: string[]; exclusive: boolean }> = [
  { code: "ALL", label: "All",            codes: [],                                              exclusive: false },
  { code: "BRD", label: "Branding",       codes: ["BI","BG","VS","CR"],    exclusive: true },
  { code: "BI",  label: "Brand Identity", codes: ["BI"],                   exclusive: true },
  { code: "VS",  label: "Visual System",  codes: ["BI","VS"],              exclusive: true },
  { code: "MKT", label: "Marketing",      codes: ["MKT"],                                         exclusive: true },
];

// ── Role colours ───────────────────────────────────────────────────────────────

const ROLE_COLOUR: Record<string, string> = {
  routing: "#00C8FF",
  context: "#4A4A54",
  prompt:  "#C97D14",
  action:  "#22C55E",
};

// Line colours: brighter so they're visible on dark background
const LINE_COLOUR: Record<string, string> = {
  routing: "#00C8FF",
  context: "#52525B",
  prompt:  "#D97706",
  action:  "#22C55E",
};

// ── Depth computation ──────────────────────────────────────────────────────────

function computeDepths(concepts: ConceptNode[]): Map<string, number> {
  const ids    = new Set(concepts.map(c => c.id));
  const depths = new Map<string, number>();

  function dfs(id: string, d: number) {
    if (depths.has(id)) return;
    depths.set(id, d);
    for (const c of concepts) {
      if (c.parent === id && ids.has(c.id)) dfs(c.id, d + 1);
    }
  }

  for (const c of concepts) {
    if (!c.parent || !ids.has(c.parent)) dfs(c.id, 0);
  }
  return depths;
}

// ── Tree layout (recursive DFS, leaves first, parents centred) ─────────────────
//
// Guarantees: no two siblings in the same column ever overlap.
// Parent y is centred on its children's vertical span.
// Line anchors use LINE_ANCHOR_Y (constant offset from node top) — not h/2 —
// so they never drift when the card is expanded.

function nodeH(id: string, expanded: Set<string>, kwByConceptId: Map<string, KeywordMeta[]>): number {
  if (!expanded.has(id)) return NODE_H;
  const kws = kwByConceptId.get(id)?.length ?? 0;
  return NODE_H + kws * KW_ROW_H + KW_PAD;
}

function computeLayout(
  concepts: ConceptNode[],
  depths:   Map<string, number>,
  expanded: Set<string>,
  kwByConceptId: Map<string, KeywordMeta[]>,
) {
  const ids = new Set(concepts.map(c => c.id));
  const maxDepth = Math.max(0, ...Array.from(depths.values()));

  // Build children map (ordered as they appear in CONCEPT_NODES)
  const childrenOf = new Map<string, string[]>();
  for (const c of concepts) childrenOf.set(c.id, []);
  for (const c of concepts) {
    if (c.parent && ids.has(c.parent)) {
      childrenOf.get(c.parent)!.push(c.id);
    }
  }

  // Roots: no parent, or parent outside the filtered set
  const roots = concepts.filter(c => !c.parent || !ids.has(c.parent));

  const pos = new Map<string, { x: number; y: number; h: number }>();
  let cursor = 0; // advances only when a leaf is placed

  function place(id: string, depth: number) {
    const children = childrenOf.get(id) ?? [];
    const h = nodeH(id, expanded, kwByConceptId);
    const x = depth * COL_STRIDE;

    if (children.length === 0) {
      // Leaf: consume vertical space
      pos.set(id, { x, y: cursor, h });
      cursor += h + ROW_GAP;
    } else {
      // Non-leaf: place children first, then centre on their span
      const beforeCursor = cursor;
      for (const cid of children) place(cid, depth + 1);

      const first = pos.get(children[0])!;
      const last  = pos.get(children[children.length - 1])!;

      // Anchor lines from the LINE_ANCHOR_Y point of each node
      const firstAnchor = first.y + LINE_ANCHOR_Y;
      const lastAnchor  = last.y  + LINE_ANCHOR_Y;
      const centredY    = (firstAnchor + lastAnchor) / 2 - LINE_ANCHOR_Y;

      // Never go above where we were before children (avoids negative y on first root)
      pos.set(id, { x, y: Math.max(beforeCursor, centredY), h });
    }
  }

  for (const root of roots) {
    place(root.id, 0);
    cursor += ROW_GAP * 4; // breathing room between root trees
  }

  const allPos  = Array.from(pos.values());
  const totalW  = (maxDepth + 1) * COL_STRIDE + 40;
  const totalH  = (allPos.length ? Math.max(...allPos.map(p => p.y + p.h)) : 400) + 80;

  return { pos, maxDepth, totalW, totalH };
}

// ── Bezier path ────────────────────────────────────────────────────────────────
// Anchors at LINE_ANCHOR_Y from the top of each node (stable, in the header band)

function bezierPath(
  px: number, py: number,
  cx: number, cy: number,
): string {
  const x1 = px + NODE_W;
  const y1 = py + LINE_ANCHOR_Y;
  const x2 = cx;
  const y2 = cy + LINE_ANCHOR_Y;
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

// ── Concept card ───────────────────────────────────────────────────────────────

function ConceptCard({
  concept, keywords, isExpanded, onToggle, x, y, h,
  isMatch, isCurrent, isDimmed, highlightKws, searchQuery,
}: {
  concept:      ConceptNode;
  keywords:     KeywordMeta[];
  isExpanded:   boolean;
  onToggle:     () => void;
  x: number; y: number; h: number;
  isMatch?:     boolean;
  isCurrent?:   boolean;
  isDimmed?:    boolean;
  highlightKws?: Set<string>;
  searchQuery?:  string;
}) {
  const role   = concept.defaultRoles[0] ?? "context";
  const accent = isCurrent ? "#00C8FF" : (ROLE_COLOUR[role] ?? "#4A4A54");

  // Highlight matching text in a string
  function hl(text: string) {
    if (!searchQuery?.trim()) return <>{text}</>;
    const q   = searchQuery.trim();
    const idx = text.toLowerCase().indexOf(q.toLowerCase());
    if (idx === -1) return <>{text}</>;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="bg-primary/30 text-primary rounded-none px-0">{text.slice(idx, idx + q.length)}</mark>
        {text.slice(idx + q.length)}
      </>
    );
  }

  return (
    <div
      style={{
        left: x, top: y, width: NODE_W, height: h,
        position: "absolute",
        opacity:  isDimmed ? 0.15 : 1,
        transition: "opacity 0.15s",
        zIndex:   isCurrent ? 10 : isMatch ? 5 : 1,
      }}
      className="select-none"
    >
      <div
        className={cn(
          "flex flex-col h-full border bg-surface cursor-pointer transition-colors",
          "hover:border-foreground-dim/60",
          isCurrent  ? "border-primary shadow-[0_0_0_1px_#00C8FF]" :
          isMatch    ? "border-primary/50" :
          isExpanded ? "border-foreground-dim/50" : "border-border",
        )}
        style={{ borderLeftColor: accent, borderLeftWidth: isCurrent ? 3 : 2 }}
        onClick={onToggle}
      >
        {/* Current match indicator */}
        {isCurrent && (
          <div className="absolute -top-px left-0 right-0 h-px bg-primary" />
        )}
        {/* ── Fixed header (always NODE_H tall) ── */}
        <div style={{ height: NODE_H, minHeight: NODE_H }} className="flex flex-col justify-between px-2.5 py-2.5 shrink-0 overflow-hidden">
          {/* Top: ID + chevron */}
          <div className="flex items-start justify-between gap-1">
            <span className="text-[10px] font-mono text-foreground leading-snug flex-1 min-w-0 break-all">
              {hl(concept.id)}
            </span>
            <span className="text-foreground-dim/60 shrink-0 mt-0.5">
              {isExpanded ? <IconChevronDown size={9} /> : <IconChevronRight size={9} />}
            </span>
          </div>

          {/* Label */}
          <span className="text-[9px] font-mono text-foreground-muted leading-tight truncate mt-1">
            {hl(concept.label)}
          </span>

          {/* Domain badges + kw count */}
          <div className="flex items-center gap-1 mt-1.5 flex-wrap">
            {concept.domains.slice(0, 4).map(d => (
              <span key={d} className="text-[7px] font-mono px-1 border border-border text-foreground-dim leading-[14px]">
                {d}
              </span>
            ))}
            {keywords.length > 0 && (
              <span className="text-[7px] font-mono text-foreground-dim/60 ml-auto shrink-0">
                {keywords.length} kw
              </span>
            )}
          </div>

          {/* Description (always 2 lines) */}
          <p className="text-[8px] font-mono text-foreground-dim leading-snug line-clamp-2 mt-1.5">
            {concept.description}
          </p>
        </div>

        {/* ── Expanded keyword list ── */}
        {isExpanded && keywords.length > 0 && (
          <div className="border-t border-border-subtle flex-1 overflow-y-auto px-2.5 py-1.5">
            {keywords.map(kw => {
              const kwRole   = kw.defaultRoles[0] ?? "context";
              const kwColour = ROLE_COLOUR[kwRole] ?? "#4A4A54";
              const kwHit    = highlightKws?.has(kw.kw);
              return (
                <div
                  key={kw.kw}
                  className={cn(
                    "flex items-center gap-1.5 py-[3px] rounded-none",
                    kwHit && "bg-primary/10",
                  )}
                >
                  <div className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: kwHit ? "#00C8FF" : kwColour }} />
                  <span className={cn("text-[8px] font-mono flex-1 truncate", kwHit ? "text-primary" : "text-foreground-muted")}>
                    {hl(kw.kw)}
                  </span>
                  <span className="text-[7px] font-mono shrink-0" style={{ color: kwColour }}>
                    {kwRole}
                  </span>
                  <div className="flex gap-0.5 shrink-0">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className="w-1.5 h-0.5"
                        style={{ backgroundColor: i < kw.weight ? "#71717A" : "#2A2A2E" }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────

export default function GraphPage() {
  const [domainFilter, setDomainFilter] = useState("BRD");
  const [expanded, setExpanded]         = useState<Set<string>>(new Set());
  const [pan, setPan]                   = useState({ x: 40, y: 40 });
  const [zoom, setZoom]                 = useState(1);
  const [dragging, setDragging]         = useState(false);
  const [query, setQuery]               = useState("");
  const [matchIndex, setMatchIndex]     = useState(0);
  const dragStart   = useRef<{ mx: number; my: number; px: number; py: number } | null>(null);
  const clickCount  = useRef(0);
  const clickTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canvasRef   = useRef<HTMLDivElement>(null);
  const searchRef   = useRef<HTMLInputElement>(null);

  const filterConfig = FILTERS.find(f => f.code === domainFilter) ?? FILTERS[0];

  // Filter: exclusive mode skips universal (domains:[]) concepts
  const filteredConcepts = useMemo(() => {
    if (filterConfig.codes.length === 0) return CONCEPT_NODES;
    return CONCEPT_NODES.filter(c => {
      if (c.domains.length === 0) return !filterConfig.exclusive; // skip universals in exclusive mode
      return c.domains.some(d => filterConfig.codes.includes(d));
    });
  }, [filterConfig]);

  const kwByConceptId = useMemo(() => {
    const map = new Map<string, KeywordMeta[]>();
    const ids = new Set(filteredConcepts.map(c => c.id));
    for (const kw of KEYWORD_META) {
      if (!ids.has(kw.conceptId)) continue;
      if (!map.has(kw.conceptId)) map.set(kw.conceptId, []);
      map.get(kw.conceptId)!.push(kw);
    }
    return map;
  }, [filteredConcepts]);

  const depths = useMemo(() => computeDepths(filteredConcepts), [filteredConcepts]);

  const { pos, maxDepth, totalW, totalH } = useMemo(
    () => computeLayout(filteredConcepts, depths, expanded, kwByConceptId),
    [filteredConcepts, depths, expanded, kwByConceptId],
  );

  // Lines: one per parent→child pair, both in filtered set
  const lines = useMemo(() => {
    const ids = new Set(filteredConcepts.map(c => c.id));
    return filteredConcepts
      .filter(c => c.parent && ids.has(c.parent))
      .map(c => ({
        parentId: c.parent!,
        childId:  c.id,
        role:     c.defaultRoles[0] ?? "context",
      }));
  }, [filteredConcepts]);

  // ── Search / highlight ────────────────────────────────────────────────────────

  // matchedIds: concepts that match query (by id / label / description / keyword)
  // kwMatchIds: concepts matched via a keyword hit (auto-expand these)
  const { matchedIds, kwMatchIds } = useMemo(() => {
    if (!query.trim()) return { matchedIds: new Set<string>(), kwMatchIds: new Set<string>() };
    const q = query.trim().toLowerCase();
    const matched  = new Set<string>();
    const kwMatch  = new Set<string>();

    for (const c of filteredConcepts) {
      const conceptHit =
        c.id.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q);
      if (conceptHit) matched.add(c.id);

      // Check keywords
      const kws = kwByConceptId.get(c.id) ?? [];
      const kwHit = kws.some(k =>
        k.kw.toLowerCase().includes(q) ||
        k.description.toLowerCase().includes(q)
      );
      if (kwHit) { matched.add(c.id); kwMatch.add(c.id); }
    }
    return { matchedIds: matched, kwMatchIds: kwMatch };
  }, [query, filteredConcepts, kwByConceptId]);

  // Ordered list of match ids for prev/next navigation
  const matchList = useMemo(
    () => filteredConcepts.filter(c => matchedIds.has(c.id)).map(c => c.id),
    [filteredConcepts, matchedIds],
  );

  // When query changes, reset index and auto-expand keyword-matched concepts
  const prevQuery = useRef("");
  useMemo(() => {
    if (query === prevQuery.current) return;
    prevQuery.current = query;
    setMatchIndex(0);
    if (kwMatchIds.size > 0) {
      setExpanded(prev => {
        const next = new Set(prev);
        kwMatchIds.forEach(id => next.add(id));
        return next;
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, kwMatchIds]);

  // Pan to a concept node
  function panToNode(id: string) {
    const p = pos.get(id);
    if (!p || !canvasRef.current) return;
    const rect    = canvasRef.current.getBoundingClientRect();
    const targetX = rect.width  / 2 - (p.x + NODE_W / 2) * zoom;
    const targetY = rect.height / 2 - (p.y + NODE_H  / 2) * zoom;
    setPan({ x: targetX, y: targetY });
  }

  function goToMatch(delta: number) {
    if (matchList.length === 0) return;
    const next = (matchIndex + delta + matchList.length) % matchList.length;
    setMatchIndex(next);
    panToNode(matchList[next]);
  }

  // Keyboard: Enter = next match, Shift+Enter = prev match, Escape = clear
  function onSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter")   { e.preventDefault(); goToMatch(e.shiftKey ? -1 : 1); }
    if (e.key === "Escape")  { setQuery(""); searchRef.current?.blur(); }
    if (e.key === "ArrowDown") { e.preventDefault(); goToMatch(1); }
    if (e.key === "ArrowUp")   { e.preventDefault(); goToMatch(-1); }
  }

  const searching = query.trim().length > 0;

  function toggleExpand(id: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function expandAll()   { setExpanded(new Set(filteredConcepts.map(c => c.id))); }
  function collapseAll() { setExpanded(new Set()); }
  function resetView()   { setPan({ x: 40, y: 40 }); setZoom(1); }

  // Pan handlers
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    dragStart.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    setDragging(true);
  }, [pan]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragStart.current) return;
    setPan({
      x: dragStart.current.px + (e.clientX - dragStart.current.mx),
      y: dragStart.current.py + (e.clientY - dragStart.current.my),
    });
  }, []);

  const onMouseUp = useCallback(() => { dragStart.current = null; setDragging(false); }, []);

  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const factor  = e.deltaY < 0 ? 1.08 : 0.93;
    const rect    = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    setZoom(prev => {
      const next = Math.min(2.5, Math.max(0.25, prev * factor));
      const cx   = (mx - pan.x) / prev;
      const cy   = (my - pan.y) / prev;
      setPan({ x: mx - cx * next, y: my - cy * next });
      return next;
    });
  }, [pan]);

  // Zoom toward click point
  function zoomAtPoint(mx: number, my: number, factor: number) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = (mx - rect.left - pan.x) / zoom;
    const cy = (my - rect.top  - pan.y) / zoom;
    const next = Math.min(2.5, Math.max(0.25, zoom * factor));
    setPan({ x: (mx - rect.left) - cx * next, y: (my - rect.top) - cy * next });
    setZoom(next);
  }

  // Double-click → zoom in · triple-click → zoom out
  const onCanvasClick = useCallback((e: React.MouseEvent) => {
    // Ignore if the user was dragging
    if (dragStart.current) return;

    clickCount.current += 1;
    if (clickTimer.current) clearTimeout(clickTimer.current);

    clickTimer.current = setTimeout(() => {
      const count = clickCount.current;
      clickCount.current = 0;
      if (count === 2) zoomAtPoint(e.clientX, e.clientY, 1.4);
      if (count >= 3)  zoomAtPoint(e.clientX, e.clientY, 1 / 1.4);
    }, 280); // wait to distinguish double vs triple
  }, [zoom, pan]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = {
    concepts:    filteredConcepts.length,
    keywords:    Array.from(kwByConceptId.values()).reduce((s, v) => s + v.length, 0),
    depth:       maxDepth + 1,
    connections: lines.length,
    matches:     matchList.length,
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Builder",   href: "/dashboard/builder" },
          { label: "Concept Graph" },
        ]} />

        {/* ── Page header ── */}
        <div className="border-b border-border px-5 py-3 shrink-0 bg-surface">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div>
              <h1 className="text-os-title-lg text-foreground tracking-widest mb-0.5">CONCEPT GRAPH</h1>
              <p className="text-[9px] font-mono text-foreground-dim">
                Dependency tree — drag to pan · scroll to zoom · click node to expand keywords
              </p>
            </div>

            <div className="flex items-center gap-0 border border-border">
              {([
                { label: "CONCEPTS",    value: stats.concepts    },
                { label: "KEYWORDS",    value: stats.keywords    },
                { label: "DEPTH",       value: stats.depth       },
                { label: "CONNECTIONS", value: stats.connections },
              ] as const).map((s, i) => (
                <div key={s.label} className={cn("px-3 py-2 text-center", i > 0 && "border-l border-border")}>
                  <div className="text-[13px] font-mono text-foreground leading-none">{s.value}</div>
                  <div className="text-[7px] font-mono text-foreground-dim tracking-widest mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Domain tabs */}
          <div className="flex items-center border-b border-border-subtle mb-2">
            {FILTERS.map(f => (
              <button
                key={f.code}
                onClick={() => setDomainFilter(f.code)}
                className={cn(
                  "text-[9px] font-mono px-3 py-1.5 border-b-2 transition-colors whitespace-nowrap",
                  domainFilter === f.code
                    ? "border-primary text-primary"
                    : "border-transparent text-foreground-dim hover:text-foreground-muted",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Controls + search + legend */}
          <div className="flex items-center gap-3 flex-wrap">

            {/* Search box */}
            <div className={cn(
              "flex items-center gap-2 border px-2.5 py-1 w-56 transition-colors",
              searching ? "border-primary/60 bg-primary/5" : "border-border",
            )}>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className="shrink-0">
                <circle cx="4" cy="4" r="3" stroke={searching ? "#00C8FF" : "#71717A"} strokeWidth="1.2" />
                <line x1="6.5" y1="6.5" x2="9" y2="9" stroke={searching ? "#00C8FF" : "#71717A"} strokeWidth="1.2" strokeLinecap="square" />
              </svg>
              <input
                ref={searchRef}
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={onSearchKeyDown}
                placeholder="Search concepts &amp; keywords…"
                className="bg-transparent text-[9px] font-mono text-foreground placeholder:text-foreground-dim outline-none w-full"
              />
              {searching && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[8px] font-mono text-primary/80">
                    {matchList.length > 0 ? `${matchIndex + 1}/${matchList.length}` : "0"}
                  </span>
                  <button onClick={() => goToMatch(-1)} className="text-foreground-dim hover:text-foreground-muted text-[10px] leading-none">↑</button>
                  <button onClick={() => goToMatch(1)}  className="text-foreground-dim hover:text-foreground-muted text-[10px] leading-none">↓</button>
                  <button onClick={() => setQuery("")}  className="text-foreground-dim hover:text-error transition-colors text-[10px] leading-none ml-0.5">✕</button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button onClick={expandAll}   className="text-[9px] font-mono px-2.5 py-1 border border-border text-foreground-dim hover:text-foreground-muted transition-colors">expand all</button>
              <button onClick={collapseAll} className="text-[9px] font-mono px-2.5 py-1 border border-border text-foreground-dim hover:text-foreground-muted transition-colors">collapse</button>
              <button onClick={resetView}   className="text-[9px] font-mono px-2.5 py-1 border border-border text-foreground-dim hover:text-foreground-muted transition-colors">reset view</button>
            </div>

            <div className="flex items-center gap-3 ml-2">
              <span className="text-[7px] font-mono text-foreground-dim tracking-widest">ROLE →</span>
              {Object.entries(LINE_COLOUR).map(([role, color]) => (
                <div key={role} className="flex items-center gap-1.5">
                  <div className="w-4 h-[2px]" style={{ backgroundColor: color }} />
                  <span className="text-[8px] font-mono text-foreground-dim">{role}</span>
                </div>
              ))}
            </div>

            <div className="ml-auto text-[8px] font-mono text-foreground-dim">
              zoom {Math.round(zoom * 100)}%
            </div>
          </div>
        </div>

        {/* ── Canvas ── */}
        <div
          ref={canvasRef}
          className={cn(
            "flex-1 overflow-hidden relative bg-background",
            dragging ? "cursor-grabbing" : "cursor-grab",
          )}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
          onWheel={onWheel}
          onClick={onCanvasClick}
        >
          {/* Dot grid */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.15]">
            <defs>
              <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill="#3F3F46" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)" />
          </svg>

          {/* Transformed canvas */}
          <div
            style={{
              transform:       `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "0 0",
              position:        "absolute",
              width:           totalW,
              height:          totalH,
            }}
          >
            {/* ── SVG lines (rendered UNDER nodes) ── */}
            <svg
              style={{
                position: "absolute",
                top: 0, left: 0,
                width: totalW, height: totalH,
                overflow: "visible",
                pointerEvents: "none",
              }}
            >
              {lines.map(({ parentId, childId, role }) => {
                const p = pos.get(parentId);
                const c = pos.get(childId);
                if (!p || !c) return null;
                const colour  = LINE_COLOUR[role] ?? "#52525B";
                const bothHit = searching && matchedIds.has(parentId) && matchedIds.has(childId);
                const anyHit  = searching && (matchedIds.has(parentId) || matchedIds.has(childId));
                const opacity = searching
                  ? (bothHit ? 0.9 : anyHit ? 0.4 : 0.08)
                  : 0.7;
                return (
                  <path
                    key={`${parentId}→${childId}`}
                    d={bezierPath(p.x, p.y, c.x, c.y)}
                    fill="none"
                    stroke={colour}
                    strokeWidth={bothHit ? 2 : 1.5}
                    strokeOpacity={opacity}
                  />
                );
              })}
            </svg>

            {/* ── Concept cards (rendered OVER lines) ── */}
            {filteredConcepts.map(concept => {
              const p = pos.get(concept.id);
              if (!p) return null;
              const isMatch    = searching && matchedIds.has(concept.id);
              const isCurrent  = searching && matchList[matchIndex] === concept.id;
              const isDimmed   = searching && !matchedIds.has(concept.id);
              const kwHit      = searching && kwMatchIds.has(concept.id);
              // Highlight matching keywords inside the card
              const highlightKws = kwHit
                ? new Set((kwByConceptId.get(concept.id) ?? [])
                    .filter(k => k.kw.toLowerCase().includes(query.toLowerCase()) ||
                                 k.description.toLowerCase().includes(query.toLowerCase()))
                    .map(k => k.kw))
                : new Set<string>();
              return (
                <ConceptCard
                  key={concept.id}
                  concept={concept}
                  keywords={kwByConceptId.get(concept.id) ?? []}
                  isExpanded={expanded.has(concept.id)}
                  onToggle={() => toggleExpand(concept.id)}
                  x={p.x} y={p.y} h={p.h}
                  isMatch={isMatch}
                  isCurrent={isCurrent}
                  isDimmed={isDimmed}
                  highlightKws={highlightKws}
                  searchQuery={query}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
