"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  IconFileText, IconCheck, IconAlertTriangle,
  IconInbox, IconPlay, IconSparkles, IconCheckSquare, IconShieldCheck,
} from "@/components/icons";

// ── Mock data ─────────────────────────────────────────────────────────────

const TASKS = [
  { id: "BR-142", title: "Rewrite positioning for developer audience",     by: "you",            agent: "planner.brand",    status: "In review",  dot: "#F59E0B", tags: ["positioning", "v4"] },
  { id: "BR-141", title: "A/B test three headlines against voice ruleset",  by: "planner.brand",  agent: "writer.brand.01",  status: "Running",    dot: "#22C55E", tags: ["messaging"] },
  { id: "BR-140", title: "Approve brand-voice v4 as source of truth",      by: "planner.brand",  agent: null,               status: "Needs you",  dot: "#F59E0B", tags: ["brand-voice", "approval"] },
  { id: "BR-139", title: "Audit category copy against approved positioning", by: "you",           agent: "auditor.brand",    status: "Done",       dot: "#22C55E", tags: ["positioning"] },
  { id: "BR-138", title: "Draft persona: infra-focused developer",          by: "you",           agent: "researcher.brand", status: "Drafting",   dot: "#D4D4D8", tags: ["persona"] },
  { id: "BR-137", title: "New signal — developer-audience voice variant",   by: "scout.brand",   agent: null,               status: "Explore",    dot: "#A21CAF", tags: ["innovation"] },
  { id: "BR-136", title: "Proposal: tighten tone ruleset",                  by: "optimiser.brand", agent: null,             status: "Proposal",   dot: "#3B82F6", tags: ["voice"] },
];

// ── Exports ───────────────────────────────────────────────────────────────

interface TasksViewProps {
  taskMode: "doc" | "list";
  activeTask: string | null;
  onSelectTask: (id: string) => void;
}

export function TasksView({ taskMode, activeTask, onSelectTask }: TasksViewProps) {
  if (taskMode === "doc") return <TaskDocView />;
  return <TaskListView activeTask={activeTask} onSelectTask={onSelectTask} />;
}

// ── Doc-first view ────────────────────────────────────────────────────────

function TaskDocView() {
  const [activeConcept, setActiveConcept] = useState("positioning");

  const concepts = [
    { id: "brand-voice",  dot: undefined },
    { id: "positioning",  dot: "#F59E0B" },
    { id: "persona",      dot: undefined },
    { id: "messaging",    dot: undefined },
    { id: "editorial",    dot: undefined },
    { id: "color-system", dot: undefined },
  ];

  return (
    <>
      <aside className="w-[240px] border-r border-border bg-background-deep shrink-0 overflow-y-auto pt-4">
        <div className="px-4 pb-2 text-os-title-sm text-foreground-dim">CONCEPTS</div>
        {concepts.map(c => (
          <button key={c.id} onClick={() => setActiveConcept(c.id)}
            className={cn(
              "w-full flex items-center gap-2 px-4 py-1.5 text-[13px] transition-colors",
              activeConcept === c.id ? "text-foreground bg-surface border-l-2 border-foreground" : "text-foreground-muted hover:text-foreground border-l-2 border-transparent",
            )}>
            <IconFileText size={13} strokeWidth={1.5} className="opacity-70" />
            <span className="flex-1 text-left">{c.id}</span>
            {c.dot && <span className="w-1.5 h-1.5" style={{ backgroundColor: c.dot, borderRadius: 9999 }} />}
          </button>
        ))}
        <div className="px-4 pt-4 pb-2 text-os-title-sm text-foreground-dim">REQUESTS</div>
        <button className="w-full flex items-center gap-2 px-4 py-1.5 text-[13px] text-foreground-muted hover:text-foreground border-l-2 border-transparent">
          <IconInbox size={13} strokeWidth={1.5} />
          <span className="flex-1 text-left">Inbox</span>
          <span className="text-[10px] font-mono text-foreground-dim">3</span>
        </button>
        <button className="w-full flex items-center gap-2 px-4 py-1.5 text-[13px] text-foreground-muted hover:text-foreground border-l-2 border-transparent">
          <IconCheckSquare size={13} strokeWidth={1.5} />
          <span className="flex-1 text-left">Needs approval</span>
          <span className="text-[10px] font-mono text-warning">2</span>
        </button>
      </aside>

      <main className="flex-1 overflow-y-auto px-16 py-10">
        <div className="max-w-[620px]">
          <div className="text-[11px] font-mono text-foreground-dim mb-1.5">concepts / positioning</div>
          <h1 className="text-[36px] font-medium leading-tight tracking-tight text-foreground mb-1">Positioning</h1>
          <div className="flex items-center gap-3.5 text-[12px] text-foreground-muted mb-7">
            <span>v4 · draft</span><span>·</span>
            <span>edited 6m ago by <span className="text-foreground">planner.brand</span></span>
          </div>

          <div className="border border-border border-l-2 border-l-warning bg-surface px-4 py-3 mb-7">
            <div className="flex items-center gap-2.5 mb-1">
              <IconAlertTriangle size={14} className="text-warning" />
              <span className="text-[13px] font-medium text-foreground">Recent outputs drifted from this page</span>
              <div className="flex-1" />
              <span className="text-[11px] font-mono text-foreground-dim">6m ago</span>
            </div>
            <p className="text-[12px] text-foreground-muted ml-6">
              3 samples by <span className="text-foreground">writer.brand.01</span> diverged by −0.22.{" "}
              <span className="text-foreground underline underline-offset-[3px] cursor-pointer">Review &amp; retune</span>
            </p>
          </div>

          <p className="text-[14px] leading-[1.7] text-foreground mb-4">
            Vepartment is the <span className="bg-surface px-1.5 py-px border border-border-subtle text-[13px] font-mono font-medium">operating layer</span> for organisations that want every department to think, plan, and act without the friction of siloed tools.
          </p>
          <h2 className="text-[18px] font-medium text-foreground mt-6 mb-2.5">Category</h2>
          <p className="text-[14px] leading-[1.7] text-foreground mb-4">Agentic OS for organisations. Not: AI assistant. Not: automation platform. Not: vertical SaaS.</p>

          <div className="border border-border bg-background-deep px-4 py-3.5 my-4.5">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: "#22C55E", borderRadius: 9999 }} />
              <span className="text-[11px] font-mono text-foreground">planner.brand</span>
              <span className="text-[11px] font-mono text-foreground-dim">· 12m ago</span>
            </div>
            <p className="text-[13px] text-foreground leading-relaxed">
              I drafted three alternative headlines. Option 2 preserves the &quot;substrate&quot; metaphor; option 3 is safer. Want me to A/B them against the voice ruleset?
            </p>
            <div className="flex items-center gap-2 mt-2.5">
              <button className="bg-foreground text-background px-3 py-1.5 text-[12px] font-medium">Run A/B</button>
              <button className="border border-border px-3 py-1.5 text-[12px] font-medium text-foreground">Show drafts</button>
            </div>
          </div>

          <h2 className="text-[18px] font-medium text-foreground mt-6 mb-2.5">Audience</h2>
          <p className="text-[14px] leading-[1.7] text-foreground mb-4">Founders and operators at 20–200 person companies who feel their tool stack as drag, not leverage.</p>

          <div className="border border-border bg-background-deep px-4 py-3.5 mt-6 mb-3.5">
            <div className="flex items-center gap-2.5">
              <IconShieldCheck size={14} className="text-foreground-muted" />
              <span className="text-os-title-sm text-foreground-muted">YOUR APPROVAL</span>
              <div className="flex-1" />
              <span className="text-[11px] font-mono text-foreground-dim">queued 4m</span>
            </div>
            <p className="text-[14px] font-medium text-foreground mt-2">Lock this page as the source of truth for v4?</p>
            <p className="text-[12px] text-foreground-muted mt-1">Downstream: 4 pages reference this; 2 execution plans will replan.</p>
            <div className="flex items-center gap-2 mt-3">
              <button className="bg-foreground text-background px-3.5 py-1.5 text-[12px] font-medium">Approve</button>
              <button className="border border-border px-3.5 py-1.5 text-[12px] font-medium text-foreground">Request changes</button>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

// ── List view ─────────────────────────────────────────────────────────────

function TaskListView({ activeTask, onSelectTask }: { activeTask: string | null; onSelectTask: (id: string) => void }) {
  const [filter, setFilter] = useState("all");
  const filters = [
    { key: "all",       label: "All",        icon: IconInbox,        count: 12 },
    { key: "needs-you", label: "Needs you",  icon: IconAlertTriangle, count: 2, tone: "#F59E0B" },
    { key: "running",   label: "Running",    icon: IconPlay,          count: 3 },
    { key: "proposals", label: "Proposals",  icon: IconSparkles,      count: 2, tone: "#3B82F6" },
    { key: "done",      label: "Done",       icon: IconCheck,         count: 48 },
  ];

  return (
    <>
      <aside className="w-[200px] border-r border-border bg-background-deep shrink-0 overflow-y-auto pt-4">
        <div className="px-4 pb-2 text-os-title-sm text-foreground-dim">VIEWS</div>
        {filters.map(f => {
          const Icon = f.icon;
          return (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={cn(
                "w-full flex items-center gap-2.5 px-4 py-1.5 text-[13px] transition-colors",
                filter === f.key ? "text-foreground bg-surface border-l-2 border-foreground" : "text-foreground-muted hover:text-foreground border-l-2 border-transparent",
              )}>
              <Icon size={13} strokeWidth={1.5} />
              <span className="flex-1 text-left">{f.label}</span>
              <span className="text-[10px] font-mono" style={{ color: f.tone ?? "hsl(var(--foreground-dim))" }}>{f.count}</span>
            </button>
          );
        })}
        <div className="px-4 pt-5 pb-2 text-os-title-sm text-foreground-dim">CONCEPTS</div>
        {["brand-voice", "positioning", "persona", "messaging", "editorial"].map(c => (
          <button key={c} className="w-full flex items-center gap-2 px-4 py-1.5 text-[12px] text-foreground-muted hover:text-foreground border-l-2 border-transparent">
            <IconFileText size={12} strokeWidth={1.5} /><span>{c}</span>
          </button>
        ))}
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center h-10 px-5 border-b border-border shrink-0">
          <span className="text-[11px] font-mono text-foreground-muted">12 requests</span>
          <div className="flex-1" />
          <span className="text-[11px] font-mono text-foreground-dim">Group: status</span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <ListGroup title="NEEDS YOU" count={2} />
          {TASKS.filter(t => t.status === "In review" || t.status === "Needs you").map(t => (
            <TaskRow key={t.id} task={t} active={activeTask === t.id} onClick={() => onSelectTask(t.id)} />
          ))}
          <ListGroup title="RUNNING" count={2} />
          {TASKS.filter(t => t.status === "Running" || t.status === "Drafting").map(t => (
            <TaskRow key={t.id} task={t} active={activeTask === t.id} onClick={() => onSelectTask(t.id)} />
          ))}
          <ListGroup title="PROPOSALS FROM DOMAIN" count={2} />
          {TASKS.filter(t => t.status === "Explore" || t.status === "Proposal").map(t => (
            <TaskRow key={t.id} task={t} active={activeTask === t.id} onClick={() => onSelectTask(t.id)} />
          ))}
          <ListGroup title="DONE" count={48} />
          {TASKS.filter(t => t.status === "Done").map(t => (
            <TaskRow key={t.id} task={t} active={activeTask === t.id} onClick={() => onSelectTask(t.id)} />
          ))}
        </div>
      </div>
    </>
  );
}

// ── Shared ─────────────────────────────────────────────────────────────────

function ListGroup({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center gap-2 px-5 py-2.5 bg-background-deep border-b border-border-subtle">
      <span className="text-os-title-sm text-foreground-muted">{title}</span>
      <span className="text-[10px] font-mono text-foreground-dim">{count}</span>
    </div>
  );
}

function TaskRow({ task, active, onClick }: { task: typeof TASKS[0]; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-5 py-2.5 border-b border-border-subtle text-left transition-colors",
        active ? "bg-surface border-l-2 border-l-foreground" : "border-l-2 border-l-transparent hover:bg-surface/50",
      )}>
      <span className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: task.dot, borderRadius: 9999 }} />
      <span className="text-[11px] font-mono text-foreground-dim w-14 shrink-0">{task.id}</span>
      <span className="flex-1 text-[13px] text-foreground truncate">{task.title}</span>
      <span className="text-[11px] font-mono text-foreground-dim shrink-0">{task.agent ?? task.by}</span>
      <span className="text-[11px] font-mono text-foreground-muted shrink-0 w-[72px] text-right">{task.status}</span>
    </button>
  );
}
