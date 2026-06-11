"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import {
  IconPlus, IconX, IconTrash, IconZoomIn, IconZoomOut,
  IconTarget, IconCheck, IconChevronDown, IconChevronRight,
  IconBot, IconSearch, IconNetwork, IconWrench,
  IconHash, IconLayers, IconActivity,
} from "@/components/icons";

// ── Types ─────────────────────────────────────────────────────────────────────

interface FlowNode {
  id: string;
  code: string;
  name: string;
  layer: string;
  model: string;
  tools: string[];
  routing_keywords: string[];
  x: number;
  y: number;
}

interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  condition: "always" | "on_success" | "on_fail" | "conditional";
}

// ── Constants ─────────────────────────────────────────────────────────────────

const LAYER_COLOR: Record<string, string> = {
  foundation: "#8C90A0",
  strategy:   "#7B9EB8",
  execution:  "#B89560",
  monitoring: "#5FA89A",
  growth:     "#7BA680",
  innovation: "#9E87B5",
  platform:   "#00C8FF",
  unknown:    "#71717A",
};

const LAYER_ORDER = ["foundation", "strategy", "execution", "monitoring", "growth", "innovation"];

const TOOLS_CATALOG: { group: string; tools: { id: string; label: string; desc: string }[] }[] = [
  {
    group: "Knowledge",
    tools: [
      { id: "get_knowledge_entry",    label: "Get Knowledge",    desc: "Retrieve a knowledge entry by KID" },
      { id: "list_knowledge_entries", label: "List Knowledge",   desc: "Query knowledge by scope/category" },
      { id: "save_knowledge_entry",   label: "Save Knowledge",   desc: "Create or update a knowledge entry" },
      { id: "extract_structured_data",label: "Extract Data",     desc: "Parse & structure raw text into entries" },
    ],
  },
  {
    group: "Tasks",
    tools: [
      { id: "create_task",   label: "Create Task",   desc: "Spawn a task for another agent" },
      { id: "update_task",   label: "Update Task",   desc: "Update status or data on a task" },
      { id: "complete_task", label: "Complete Task",  desc: "Mark a task done with output" },
    ],
  },
  {
    group: "Integrations",
    tools: [
      { id: "trigger_webhook",      label: "Trigger Webhook", desc: "Fire a webhook to an external service" },
      { id: "schedule_post",        label: "Schedule Post",  desc: "Queue content for scheduled publish" },
      { id: "send_message",         label: "Send Message",   desc: "Dispatch a message to a channel" },
    ],
  },
  {
    group: "Analysis",
    tools: [
      { id: "analyze_performance", label: "Analyze Performance", desc: "Compute metrics from raw data" },
      { id: "generate_report",     label: "Generate Report",    desc: "Produce a structured output report" },
      { id: "search_web",          label: "Search Web",         desc: "Retrieve external search results" },
    ],
  },
];

const AGENT_PALETTE: { code: string; name: string; layer: string; model: string; routing_keywords: string[]; tools: string[] }[] = [
  { code: "F1", name: "Foundation",  layer: "foundation", model: "gpt-4o",      routing_keywords: ["rules", "context", "knowledge", "policy"],    tools: ["get_knowledge_entry", "save_knowledge_entry", "list_knowledge_entries"] },
  { code: "S1", name: "Strategist",  layer: "strategy",   model: "gpt-4o",      routing_keywords: ["strategy", "plan", "campaign", "goal"],        tools: ["get_knowledge_entry", "list_knowledge_entries", "create_task"] },
  { code: "E1", name: "Executor 1",  layer: "execution",  model: "gpt-4o",      routing_keywords: ["write", "create", "draft", "publish"],         tools: ["get_knowledge_entry", "create_task", "trigger_webhook"] },
  { code: "E2", name: "Executor 2",  layer: "execution",  model: "gpt-4o",      routing_keywords: ["schedule", "queue", "calendar", "timing"],     tools: ["schedule_post", "create_task", "update_task"] },
  { code: "M1", name: "Monitor",     layer: "monitoring", model: "gpt-4o",      routing_keywords: ["review", "quality", "check", "validate"],      tools: ["get_knowledge_entry", "update_task", "complete_task"] },
  { code: "G1", name: "Analyst",     layer: "growth",     model: "gpt-4o",      routing_keywords: ["analytics", "metrics", "performance", "data"], tools: ["analyze_performance", "generate_report", "list_knowledge_entries"] },
  { code: "I1", name: "Innovator",   layer: "innovation", model: "gpt-4o-mini", routing_keywords: ["trend", "explore", "research", "emerging"],    tools: ["search_web", "create_task", "save_knowledge_entry"] },
  { code: "PLATFORM", name: "Platform Core", layer: "platform", model: "gpt-4o", routing_keywords: ["route", "dispatch", "orchestrate"],           tools: ["create_task", "list_knowledge_entries", "trigger_webhook"] },
];

const CONDITION_OPTS: FlowEdge["condition"][] = ["always", "on_success", "on_fail", "conditional"];
const CONDITION_COLOR: Record<string, string> = {
  always:      "#8C90A0",
  on_success:  "#5FA89A",
  on_fail:     "#B86060",
  conditional: "#B89560",
};

const NODE_W = 192;
const NODE_H = 140;

// ── Helpers ───────────────────────────────────────────────────────────────────

function uid() { return Math.random().toString(36).slice(2, 9); }

function nodePort(node: FlowNode, side: "out" | "in") {
  if (side === "out") return { x: node.x + NODE_W, y: node.y + NODE_H / 2 };
  return { x: node.x, y: node.y + NODE_H / 2 };
}

function bezier(from: { x: number; y: number }, to: { x: number; y: number }) {
  const dx = Math.abs(to.x - from.x) * 0.5;
  return `M ${from.x} ${from.y} C ${from.x + dx} ${from.y}, ${to.x - dx} ${to.y}, ${to.x} ${to.y}`;
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function FlowBuilderPage() {
  // Canvas state
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [edges, setEdges] = useState<FlowEdge[]>([]);
  const [translate, setTranslate] = useState({ x: 60, y: 60 });
  const [scale, setScale] = useState(1);

  // Interaction state
  const [draggingNode, setDraggingNode] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState({ mx: 0, my: 0, nx: 0, ny: 0 });
  const [panning, setPanning] = useState(false);
  const [panStart, setPanStart] = useState({ mx: 0, my: 0, tx: 0, ty: 0 });
  const [connecting, setConnecting] = useState<string | null>(null); // node id being connected FROM
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null);
  const [hoveredPort, setHoveredPort] = useState<{ id: string; side: "in" | "out" } | null>(null);
  const [domainCode, setDomainCode] = useState("SM");

  // Panels
  const [toolkitOpen, setToolkitOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(true);
  const [expandedGroup, setExpandedGroup] = useState<string | null>("Knowledge");

  const svgRef = useRef<SVGSVGElement>(null);

  // Derived
  const selNode = nodes.find(n => n.id === selectedNode) ?? null;
  const selEdge = edges.find(e => e.id === selectedEdge) ?? null;

  // ── SVG coordinate helper ────────────────────────────────────────────────
  function svgPoint(clientX: number, clientY: number) {
    if (!svgRef.current) return { x: clientX, y: clientY };
    const rect = svgRef.current.getBoundingClientRect();
    return {
      x: (clientX - rect.left - translate.x) / scale,
      y: (clientY - rect.top  - translate.y) / scale,
    };
  }

  // ── Add node from palette ────────────────────────────────────────────────
  function addNode(template: typeof AGENT_PALETTE[number]) {
    const id = uid();
    const offset = nodes.length * 40;
    setNodes(prev => [...prev, {
      id,
      code: `${domainCode}-${template.code}`,
      name: template.name,
      layer: template.layer,
      model: template.model,
      tools: [...template.tools],
      routing_keywords: [...template.routing_keywords],
      x: 80 + offset,
      y: 80 + offset,
    }]);
    setSelectedNode(id);
  }

  // ── Delete node ──────────────────────────────────────────────────────────
  function deleteNode(id: string) {
    setNodes(prev => prev.filter(n => n.id !== id));
    setEdges(prev => prev.filter(e => e.from !== id && e.to !== id));
    if (selectedNode === id) setSelectedNode(null);
  }

  // ── Delete edge ──────────────────────────────────────────────────────────
  function deleteEdge(id: string) {
    setEdges(prev => prev.filter(e => e.id !== id));
    if (selectedEdge === id) setSelectedEdge(null);
  }

  // ── Connect two nodes ────────────────────────────────────────────────────
  function handleNodePortClick(nodeId: string, side: "in" | "out", e: React.MouseEvent) {
    e.stopPropagation();
    if (side === "out") {
      setConnecting(nodeId);
      return;
    }
    // side === "in" — complete connection
    if (connecting && connecting !== nodeId) {
      // Avoid duplicate
      const exists = edges.some(e => e.from === connecting && e.to === nodeId);
      if (!exists) {
        setEdges(prev => [...prev, { id: uid(), from: connecting, to: nodeId, label: "", condition: "always" }]);
      }
    }
    setConnecting(null);
  }

  // ── Canvas mouse handlers ─────────────────────────────────────────────────
  function onCanvasMouseDown(e: React.MouseEvent) {
    if (e.button !== 0) return;
    if (connecting) { setConnecting(null); return; }
    setSelectedNode(null);
    setSelectedEdge(null);
    setPanning(true);
    setPanStart({ mx: e.clientX, my: e.clientY, tx: translate.x, ty: translate.y });
  }

  function onNodeMouseDown(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    if (connecting) return;
    setDraggingNode(id);
    setSelectedNode(id);
    setSelectedEdge(null);
    const node = nodes.find(n => n.id === id)!;
    setDragStart({ mx: e.clientX, my: e.clientY, nx: node.x, ny: node.y });
  }

  function onMouseMove(e: React.MouseEvent) {
    if (draggingNode) {
      const dx = (e.clientX - dragStart.mx) / scale;
      const dy = (e.clientY - dragStart.my) / scale;
      setNodes(prev => prev.map(n =>
        n.id === draggingNode ? { ...n, x: dragStart.nx + dx, y: dragStart.ny + dy } : n
      ));
    } else if (panning) {
      setTranslate({
        x: panStart.tx + (e.clientX - panStart.mx),
        y: panStart.ty + (e.clientY - panStart.my),
      });
    }
  }

  function onMouseUp() {
    setDraggingNode(null);
    setPanning(false);
  }

  function onWheel(e: React.WheelEvent) {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setScale(s => Math.max(0.2, Math.min(2.5, s * delta)));
  }

  // ── Keyboard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setConnecting(null); setSelectedNode(null); setSelectedEdge(null); }
      if ((e.key === "Delete" || e.key === "Backspace") && !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)) {
        if (selectedNode) deleteNode(selectedNode);
        if (selectedEdge) deleteEdge(selectedEdge);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedNode, selectedEdge]);

  // ── Tool toggle on selected node ─────────────────────────────────────────
  function toggleTool(toolId: string) {
    if (!selectedNode) return;
    setNodes(prev => prev.map(n => {
      if (n.id !== selectedNode) return n;
      const has = n.tools.includes(toolId);
      return { ...n, tools: has ? n.tools.filter(t => t !== toolId) : [...n.tools, toolId] };
    }));
  }

  // ── Edge condition update ────────────────────────────────────────────────
  function updateEdgeCondition(edgeId: string, condition: FlowEdge["condition"]) {
    setEdges(prev => prev.map(e => e.id === edgeId ? { ...e, condition } : e));
  }

  function updateEdgeLabel(edgeId: string, label: string) {
    setEdges(prev => prev.map(e => e.id === edgeId ? { ...e, label } : e));
  }

  // ── Zoom controls ────────────────────────────────────────────────────────
  function resetView() { setTranslate({ x: 60, y: 60 }); setScale(1); }

  // ── Midpoint of edge for label ───────────────────────────────────────────
  function edgeMid(edge: FlowEdge) {
    const fn = nodes.find(n => n.id === edge.from);
    const tn = nodes.find(n => n.id === edge.to);
    if (!fn || !tn) return null;
    const from = nodePort(fn, "out");
    const to   = nodePort(tn, "in");
    return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  }

  const sortedNodes = useMemo(() => {
    return [...nodes].sort((a, b) =>
      LAYER_ORDER.indexOf(a.layer) - LAYER_ORDER.indexOf(b.layer)
    );
  }, [nodes]);

  return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Builder",   href: "/dashboard/builder" },
          { label: "Flow" },
        ]} />

        <div className="flex-1 flex overflow-hidden">

          {/* ── Left: Toolkit + Palette ───────────────────────────────── */}
          <aside className="w-[220px] shrink-0 border-r border-border bg-surface flex flex-col overflow-hidden">

            {/* Domain code input */}
            <div className="px-3 py-2.5 border-b border-border-subtle">
              <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Domain prefix</label>
              <div className="flex items-center gap-2">
                <input
                  value={domainCode}
                  onChange={e => setDomainCode(e.target.value.toUpperCase().slice(0, 3))}
                  placeholder="SM"
                  className="flex-1 h-7 bg-background border border-border px-2 font-mono text-body-sm text-foreground focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Agent palette */}
            <div className="border-b border-border-subtle">
              <button
                onClick={() => setPaletteOpen(v => !v)}
                className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-surface-raised transition-colors"
              >
                <IconBot size={12} className="text-foreground-dim" />
                <span className="text-os-title-sm text-foreground-muted uppercase tracking-widest flex-1">Agent Palette</span>
                <IconChevronDown size={10} className={cn("text-foreground-dim transition-transform", paletteOpen && "rotate-180")} />
              </button>
              {paletteOpen && (
                <div className="pb-1">
                  {AGENT_PALETTE.map(t => {
                    const color = LAYER_COLOR[t.layer] || "#8C90A0";
                    return (
                      <button
                        key={t.code}
                        onClick={() => addNode(t)}
                        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface-raised transition-colors text-left group"
                      >
                        <div className="w-2 h-2 shrink-0" style={{ backgroundColor: color }} />
                        <div className="flex-1 min-w-0">
                          <span className="text-body-sm text-foreground block">{domainCode}-{t.code}</span>
                          <span className="text-[9px] font-mono text-foreground-dim">{t.layer}</span>
                        </div>
                        <IconPlus size={10} className="text-foreground-dim opacity-0 group-hover:opacity-100 transition-opacity" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Toolkit catalog */}
            <div className="flex-1 overflow-y-auto">
              <button
                onClick={() => setToolkitOpen(v => !v)}
                className="w-full flex items-center gap-2 px-3 py-2 text-left hover:bg-surface-raised transition-colors"
              >
                <IconWrench size={12} className="text-foreground-dim" />
                <span className="text-os-title-sm text-foreground-muted uppercase tracking-widest flex-1">Toolkit</span>
                <IconChevronDown size={10} className={cn("text-foreground-dim transition-transform", toolkitOpen && "rotate-180")} />
              </button>
              {toolkitOpen && (
                <div className="pb-2">
                  {TOOLS_CATALOG.map(group => (
                    <div key={group.group}>
                      <button
                        onClick={() => setExpandedGroup(expandedGroup === group.group ? null : group.group)}
                        className="w-full flex items-center gap-2 px-4 py-1.5 text-left hover:bg-surface-raised transition-colors"
                      >
                        <span className="text-[9px] font-mono text-foreground-dim uppercase flex-1">{group.group}</span>
                        <IconChevronRight size={9} className={cn("text-foreground-dim transition-transform", expandedGroup === group.group && "rotate-90")} />
                      </button>
                      {expandedGroup === group.group && (
                        <div>
                          {group.tools.map(tool => {
                            const assigned = selNode?.tools.includes(tool.id);
                            return (
                              <div
                                key={tool.id}
                                onClick={() => toggleTool(tool.id)}
                                className={cn(
                                  "flex items-start gap-2 px-4 py-2 cursor-pointer transition-colors",
                                  assigned ? "bg-primary/5 hover:bg-primary/10" : "hover:bg-surface-raised"
                                )}
                              >
                                <div className={cn(
                                  "w-3 h-3 border shrink-0 mt-0.5 flex items-center justify-center",
                                  assigned ? "border-primary bg-primary/10" : "border-border"
                                )}>
                                  {assigned && <IconCheck size={8} className="text-primary" />}
                                </div>
                                <div>
                                  <span className="text-body-sm text-foreground block">{tool.label}</span>
                                  <span className="text-[9px] font-mono text-foreground-dim">{tool.desc}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* ── Canvas ────────────────────────────────────────────────── */}
          <div className="flex-1 relative overflow-hidden bg-background" style={{ cursor: panning ? "grabbing" : connecting ? "crosshair" : "default" }}>

            {/* Dot grid background */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="dots" width={24 * scale} height={24 * scale} patternUnits="userSpaceOnUse"
                  x={translate.x % (24 * scale)} y={translate.y % (24 * scale)}>
                  <circle cx={1} cy={1} r={0.8} fill="#2A2A2E" fillOpacity={0.5} />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#dots)" />
            </svg>

            {/* Main SVG canvas */}
            <svg
              ref={svgRef}
              className="absolute inset-0 w-full h-full select-none"
              onMouseDown={onCanvasMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              onWheel={onWheel}
            >
              <g transform={`translate(${translate.x},${translate.y}) scale(${scale})`}>

                {/* Edges */}
                {edges.map(edge => {
                  const fn = nodes.find(n => n.id === edge.from);
                  const tn = nodes.find(n => n.id === edge.to);
                  if (!fn || !tn) return null;
                  const from = nodePort(fn, "out");
                  const to   = nodePort(tn, "in");
                  const mid  = edgeMid(edge)!;
                  const color = CONDITION_COLOR[edge.condition];
                  const isSel = selectedEdge === edge.id;

                  return (
                    <g key={edge.id} onClick={e => { e.stopPropagation(); setSelectedEdge(edge.id); setSelectedNode(null); }}>
                      {/* Hit area */}
                      <path d={bezier(from, to)} fill="none" stroke="transparent" strokeWidth={12} style={{ cursor: "pointer" }} />
                      {/* Visible line */}
                      <path
                        d={bezier(from, to)}
                        fill="none"
                        stroke={color}
                        strokeWidth={isSel ? 1.5 : 1}
                        strokeOpacity={isSel ? 1 : 0.6}
                        strokeDasharray={edge.condition === "conditional" ? "4 3" : undefined}
                      />
                      {/* Arrow head */}
                      <polygon
                        points={`${to.x},${to.y} ${to.x - 7},${to.y - 4} ${to.x - 7},${to.y + 4}`}
                        fill={color}
                        fillOpacity={isSel ? 1 : 0.6}
                      />
                      {/* Condition badge */}
                      <rect x={mid.x - 22} y={mid.y - 8} width={44} height={14}
                        fill="#141416" stroke={color} strokeOpacity={0.4} strokeWidth={0.75} />
                      <text x={mid.x} y={mid.y + 3} textAnchor="middle"
                        fontSize={7} fontFamily="IBM Plex Mono, monospace"
                        fill={color} fillOpacity={0.8}>
                        {edge.condition}
                      </text>
                    </g>
                  );
                })}

                {/* Pending connection line */}
                {connecting && (() => {
                  const cn2 = nodes.find(n => n.id === connecting);
                  if (!cn2) return null;
                  const from = nodePort(cn2, "out");
                  return (
                    <line x1={from.x} y1={from.y} x2={from.x + 60} y2={from.y}
                      stroke="#00C8FF" strokeWidth={1} strokeDasharray="4 3" strokeOpacity={0.7} />
                  );
                })()}

                {/* Nodes */}
                {sortedNodes.map(node => {
                  const color = LAYER_COLOR[node.layer] || "#8C90A0";
                  const isSel = selectedNode === node.id;
                  const isConnSrc = connecting === node.id;

                  return (
                    <g key={node.id}
                      style={{ cursor: draggingNode === node.id ? "grabbing" : "grab" }}
                      onMouseDown={e => onNodeMouseDown(node.id, e)}
                    >
                      {/* Selection ring */}
                      {(isSel || isConnSrc) && (
                        <rect
                          x={node.x - 3} y={node.y - 3}
                          width={NODE_W + 6} height={NODE_H + 6}
                          fill="none" stroke={isSel ? "#00C8FF" : color}
                          strokeWidth={1} strokeOpacity={0.6}
                        />
                      )}

                      {/* Node body */}
                      <rect
                        x={node.x} y={node.y}
                        width={NODE_W} height={NODE_H}
                        fill="#141416" stroke={color}
                        strokeWidth={1} strokeOpacity={0.5}
                      />

                      {/* Layer accent bar */}
                      <rect x={node.x} y={node.y} width={3} height={NODE_H} fill={color} fillOpacity={0.8} />

                      {/* Header */}
                      <rect x={node.x + 3} y={node.y} width={NODE_W - 3} height={28}
                        fill={`${color}18`} />
                      <text x={node.x + 12} y={node.y + 10}
                        fontSize={9} fontFamily="IBM Plex Mono, monospace"
                        fill={color} fillOpacity={0.7}>
                        {node.layer}
                      </text>
                      <text x={node.x + 12} y={node.y + 22}
                        fontSize={11} fontFamily="IBM Plex Mono, monospace"
                        fill="#F0F0F2" fontWeight="600">
                        {node.code}
                      </text>

                      {/* Model badge */}
                      <text x={node.x + NODE_W - 8} y={node.y + 22}
                        fontSize={8} fontFamily="IBM Plex Mono, monospace"
                        fill="#71717A" textAnchor="end">
                        {node.model}
                      </text>

                      {/* Tools list */}
                      {node.tools.slice(0, 4).map((t, i) => (
                        <text key={t} x={node.x + 12} y={node.y + 42 + i * 14}
                          fontSize={8} fontFamily="IBM Plex Mono, monospace" fill="#A1A1AA">
                          · {t.replace(/_/g, " ")}
                        </text>
                      ))}
                      {node.tools.length > 4 && (
                        <text x={node.x + 12} y={node.y + 42 + 4 * 14}
                          fontSize={8} fontFamily="IBM Plex Mono, monospace" fill="#71717A">
                          +{node.tools.length - 4} more
                        </text>
                      )}

                      {/* Input port */}
                      <g onMouseEnter={() => setHoveredPort({ id: node.id, side: "in" })}
                        onMouseLeave={() => setHoveredPort(null)}
                        onClick={e => handleNodePortClick(node.id, "in", e)}
                        style={{ cursor: "crosshair" }}>
                        <rect
                          x={node.x - 6} y={node.y + NODE_H / 2 - 6}
                          width={12} height={12}
                          fill={connecting && connecting !== node.id ? "#00C8FF" : "#141416"}
                          stroke={color} strokeWidth={1}
                          fillOpacity={hoveredPort?.id === node.id && hoveredPort.side === "in" ? 0.6 : 0.3}
                        />
                      </g>

                      {/* Output port */}
                      <g onMouseEnter={() => setHoveredPort({ id: node.id, side: "out" })}
                        onMouseLeave={() => setHoveredPort(null)}
                        onClick={e => handleNodePortClick(node.id, "out", e)}
                        style={{ cursor: "crosshair" }}>
                        <rect
                          x={node.x + NODE_W - 6} y={node.y + NODE_H / 2 - 6}
                          width={12} height={12}
                          fill={connecting === node.id ? "#00C8FF" : "#141416"}
                          stroke={color} strokeWidth={1}
                          fillOpacity={hoveredPort?.id === node.id && hoveredPort.side === "out" ? 0.8 : 0.4}
                        />
                        <text x={node.x + NODE_W + 2} y={node.y + NODE_H / 2 + 3}
                          fontSize={8} fontFamily="IBM Plex Mono, monospace"
                          fill={color} fillOpacity={0.5}>
                          →
                        </text>
                      </g>
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Empty state */}
            {nodes.length === 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <IconNetwork size={32} className="text-foreground-dim mx-auto mb-3 opacity-30" />
                  <p className="text-body-sm text-foreground-dim opacity-50">Add agents from the palette to start building</p>
                  <p className="text-[10px] font-mono text-foreground-dim opacity-30 mt-1">click output port → click input port to connect</p>
                </div>
              </div>
            )}

            {/* Connecting hint */}
            {connecting && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-surface border border-primary px-3 py-1.5 text-[10px] font-mono text-primary pointer-events-none">
                click input port on target agent — ESC to cancel
              </div>
            )}

            {/* Zoom controls */}
            <div className="absolute bottom-4 right-4 flex flex-col gap-1">
              <button onClick={() => setScale(s => Math.min(2.5, s * 1.2))}
                className="w-7 h-7 border border-border bg-surface flex items-center justify-center text-foreground-dim hover:text-foreground hover:bg-surface-raised transition-colors">
                <IconZoomIn size={12} />
              </button>
              <button onClick={() => setScale(s => Math.max(0.2, s * 0.8))}
                className="w-7 h-7 border border-border bg-surface flex items-center justify-center text-foreground-dim hover:text-foreground hover:bg-surface-raised transition-colors">
                <IconZoomOut size={12} />
              </button>
              <button onClick={resetView}
                className="w-7 h-7 border border-border bg-surface flex items-center justify-center text-[9px] font-mono text-foreground-dim hover:text-foreground hover:bg-surface-raised transition-colors">
                1:1
              </button>
            </div>

            {/* Scale indicator */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[9px] font-mono text-foreground-dim opacity-40 pointer-events-none">
              {Math.round(scale * 100)}%
            </div>
          </div>

          {/* ── Right: Config panel ───────────────────────────────────── */}
          {(selNode || selEdge) && (
            <aside className="w-[240px] shrink-0 border-l border-border bg-surface flex flex-col overflow-hidden">

              {/* Node config */}
              {selNode && (
                <>
                  <div className="px-3 py-2.5 border-b border-border-subtle flex items-center gap-2">
                    <div className="w-2 h-2 shrink-0" style={{ backgroundColor: LAYER_COLOR[selNode.layer] }} />
                    <span className="text-body-sm text-foreground font-mono flex-1">{selNode.code}</span>
                    <button onClick={() => deleteNode(selNode.id)} className="text-foreground-dim hover:text-error transition-colors">
                      <IconTrash size={12} />
                    </button>
                    <button onClick={() => setSelectedNode(null)} className="text-foreground-dim hover:text-foreground transition-colors">
                      <IconX size={12} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 space-y-4">
                    {/* Code */}
                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Agent Code</label>
                      <input
                        value={selNode.code}
                        onChange={e => setNodes(prev => prev.map(n => n.id === selNode.id ? { ...n, code: e.target.value } : n))}
                        className="w-full h-7 bg-background border border-border px-2 font-mono text-body-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* Name */}
                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Name</label>
                      <input
                        value={selNode.name}
                        onChange={e => setNodes(prev => prev.map(n => n.id === selNode.id ? { ...n, name: e.target.value } : n))}
                        className="w-full h-7 bg-background border border-border px-2 text-body-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>

                    {/* Layer */}
                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Layer</label>
                      <select
                        value={selNode.layer}
                        onChange={e => setNodes(prev => prev.map(n => n.id === selNode.id ? { ...n, layer: e.target.value } : n))}
                        className="w-full h-7 bg-background border border-border px-2 text-body-sm text-foreground focus:outline-none focus:border-primary"
                      >
                        {[...LAYER_ORDER, "platform"].map(l => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>

                    {/* Model */}
                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Model</label>
                      <select
                        value={selNode.model}
                        onChange={e => setNodes(prev => prev.map(n => n.id === selNode.id ? { ...n, model: e.target.value } : n))}
                        className="w-full h-7 bg-background border border-border px-2 text-body-sm text-foreground focus:outline-none focus:border-primary"
                      >
                        {["gpt-4o", "gpt-4o-mini", "claude-sonnet-4-6", "claude-opus-4-6"].map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    {/* Routing keywords */}
                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Routing Keywords</label>
                      <div className="flex flex-wrap gap-1 p-2 border border-border bg-background min-h-[36px]">
                        {selNode.routing_keywords.map(kw => (
                          <span key={kw} className="flex items-center gap-1 px-1.5 py-0.5 bg-surface-raised text-[9px] font-mono text-foreground-muted border border-border-subtle">
                            {kw}
                            <button onClick={() => setNodes(prev => prev.map(n =>
                              n.id === selNode.id ? { ...n, routing_keywords: n.routing_keywords.filter(k => k !== kw) } : n
                            ))} className="text-foreground-dim hover:text-foreground">
                              <IconX size={7} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Assigned tools */}
                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">
                        Tools ({selNode.tools.length})
                      </label>
                      <div className="space-y-1">
                        {selNode.tools.map(t => (
                          <div key={t} className="flex items-center gap-2 py-1">
                            <div className="w-1.5 h-1.5 bg-primary shrink-0" />
                            <span className="text-body-sm font-mono text-foreground-muted flex-1">{t.replace(/_/g, " ")}</span>
                            <button onClick={() => toggleTool(t)} className="text-foreground-dim hover:text-error">
                              <IconX size={10} />
                            </button>
                          </div>
                        ))}
                        {selNode.tools.length === 0 && (
                          <p className="text-[9px] font-mono text-foreground-dim">No tools — select from Toolkit panel</p>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Edge config */}
              {selEdge && !selNode && (
                <>
                  <div className="px-3 py-2.5 border-b border-border-subtle flex items-center gap-2">
                    <IconActivity size={12} className="text-foreground-dim" />
                    <span className="text-body-sm text-foreground flex-1">Connection</span>
                    <button onClick={() => deleteEdge(selEdge.id)} className="text-foreground-dim hover:text-error transition-colors">
                      <IconTrash size={12} />
                    </button>
                    <button onClick={() => setSelectedEdge(null)} className="text-foreground-dim hover:text-foreground transition-colors">
                      <IconX size={12} />
                    </button>
                  </div>

                  <div className="p-3 space-y-4">
                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">From → To</label>
                      <div className="font-mono text-body-sm text-foreground-muted">
                        {nodes.find(n => n.id === selEdge.from)?.code} → {nodes.find(n => n.id === selEdge.to)?.code}
                      </div>
                    </div>

                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Condition</label>
                      <div className="space-y-1">
                        {CONDITION_OPTS.map(c => (
                          <button
                            key={c}
                            onClick={() => updateEdgeCondition(selEdge.id, c)}
                            className={cn(
                              "w-full flex items-center gap-2 px-2 py-1.5 border transition-colors text-left",
                              selEdge.condition === c ? "border-primary/40 bg-primary/5" : "border-border hover:bg-surface-raised"
                            )}
                          >
                            <div className="w-2 h-2 shrink-0" style={{ backgroundColor: CONDITION_COLOR[c] }} />
                            <span className="text-body-sm font-mono text-foreground">{c}</span>
                            {selEdge.condition === c && <IconCheck size={10} className="text-primary ml-auto" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-os-title-sm text-foreground-dim uppercase tracking-widest block mb-1">Label</label>
                      <input
                        value={selEdge.label}
                        onChange={e => updateEdgeLabel(selEdge.id, e.target.value)}
                        placeholder="e.g. approved"
                        className="w-full h-7 bg-background border border-border px-2 text-body-sm text-foreground focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                </>
              )}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
