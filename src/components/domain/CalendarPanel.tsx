"use client";

import { useState, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { IconLoader, IconChevronLeft, IconChevronRight, IconClock, IconCalendar } from "@/components/icons";

interface ScheduleItem {
  id: string; kid: string; title: string; start_date: string; end_date: string;
  calendar_type: string; milestones: Array<{ date: string; label: string }>; status: string;
}

interface CalendarDay {
  date: Date; day: number; isCurrentMonth: boolean; isToday: boolean;
  items: Array<{ label: string; type: "schedule" | "milestone"; color: string }>;
}

function fmt(d: Date): string { return d.toISOString().split("T")[0]; }

function getMonthDays(year: number, month: number): CalendarDay[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPad = firstDay.getDay();
  const today = fmt(new Date());
  const days: CalendarDay[] = [];
  for (let i = startPad - 1; i >= 0; i--) {
    const d = new Date(year, month, -i);
    days.push({ date: d, day: d.getDate(), isCurrentMonth: false, isToday: false, items: [] });
  }
  for (let i = 1; i <= lastDay.getDate(); i++) {
    const d = new Date(year, month, i);
    days.push({ date: d, day: i, isCurrentMonth: true, isToday: fmt(d) === today, items: [] });
  }
  while (days.length < 42) {
    const d = new Date(year, month + 1, days.length - lastDay.getDate() - startPad + 1);
    days.push({ date: d, day: d.getDate(), isCurrentMonth: false, isToday: false, items: [] });
  }
  return days;
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAYS = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
const COLORS: Record<string, string> = { editorial: "#3B82F6", campaign: "#F59E0B", project: "#22C55E", content: "#06B6D4", social: "#8B5CF6" };

interface CalendarPanelProps { domainId: string; hideSidebar?: boolean }

export function CalendarPanel({ domainId, hideSidebar }: CalendarPanelProps) {
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeSchedule, setActiveSchedule] = useState<string | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/artifacts?domain_id=${domainId}&artifact_type=schedule&status=active`);
        if (res.ok) {
          const data = await res.json();
          setSchedules((data.artifacts ?? []).map((a: Record<string, unknown>) => ({
            id: (a._id as string) ?? a.id, kid: a.kid as string, title: a.title as string,
            start_date: (a.start_date as string) ?? "", end_date: (a.end_date as string) ?? "",
            calendar_type: (a.calendar_type as string) ?? "project",
            milestones: (a.milestones as Array<{ date: string; label: string }>) ?? [],
            status: a.status as string,
          })));
        }
      } catch { setError(true); }
      setLoading(false);
    })();
  }, [domainId]);

  const days = useMemo(() => {
    const monthDays = getMonthDays(year, month);
    for (const schedule of schedules) {
      if (activeSchedule && schedule.id !== activeSchedule) continue;
      const color = COLORS[schedule.calendar_type] ?? "#71717A";
      for (const day of monthDays) {
        const ds = fmt(day.date);
        if (schedule.start_date && schedule.end_date && ds >= schedule.start_date && ds <= schedule.end_date)
          day.items.push({ label: ds === schedule.start_date ? schedule.title : "", type: "schedule", color });
        for (const ms of schedule.milestones)
          if (ms.date === ds) day.items.push({ label: ms.label, type: "milestone", color });
      }
    }
    return monthDays;
  }, [year, month, schedules, activeSchedule]);

  if (loading) return <div className="flex flex-1 items-center justify-center gap-2 text-foreground-dim"><IconLoader size={14} className="animate-spin" /><span className="text-label-sm font-mono">Loading...</span></div>;

  if (error) return <div className="flex flex-1 items-center justify-center text-center"><div><IconCalendar size={18} className="text-foreground-dim mx-auto mb-2" /><p className="text-body-sm text-foreground-muted">Failed to load schedules</p><p className="text-[10px] font-mono text-foreground-dim mt-1">Check your connection and refresh</p></div></div>;

  return (
    <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">

      {/* Sidebar: schedule list (desktop only) */}
      {!hideSidebar && <aside className="w-56 shrink-0 border-r border-border bg-surface hidden md:flex flex-col overflow-hidden">
        <div className="shrink-0 px-3 py-3 border-b border-border">
          <p className="text-os-title-sm text-foreground-dim">SCHEDULES</p>
          <p className="text-label-sm text-foreground-dim mt-0.5">{schedules.length} active</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          <button
            onClick={() => setActiveSchedule(null)}
            className={cn("w-full text-left px-3 py-2 border-b border-border-subtle transition-colors",
              !activeSchedule ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50")}
          >
            <span className="text-body-sm">All schedules</span>
          </button>

          {schedules.map(s => {
            const color = COLORS[s.calendar_type] ?? "#71717A";
            const isActive = activeSchedule === s.id;
            return (
              <button key={s.id} onClick={() => setActiveSchedule(s.id)}
                className={cn("w-full text-left px-3 py-2.5 border-b border-border-subtle transition-colors",
                  isActive ? "bg-surface-raised text-foreground" : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50")}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 shrink-0" style={{ backgroundColor: color }} />
                  <span className="text-body-sm truncate flex-1">{s.title}</span>
                </div>
                <p className="text-[9px] font-mono text-foreground-dim mt-0.5 pl-4">{s.start_date} — {s.end_date}</p>
                {s.milestones.length > 0 && (
                  <p className="text-[8px] font-mono text-foreground-dim pl-4">{s.milestones.length} milestones</p>
                )}
              </button>
            );
          })}

          {schedules.length === 0 && (
            <div className="p-5 text-center">
              <IconClock size={16} className="text-foreground-dim mx-auto mb-3" />
              <p className="text-[11px] text-foreground-muted font-mono mb-1">No schedules yet</p>
              <p className="text-[10px] text-foreground-dim leading-relaxed max-w-[200px] mx-auto">
                Approve concepts in Studio to auto-generate tasks with schedules, or ask Ori to create a content calendar.
              </p>
            </div>
          )}
        </div>
      </aside>}

      {/* Content: calendar grid */}
      <div className="flex-1 overflow-y-auto bg-background p-4 min-w-0">
        {/* Month nav */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <button onClick={() => setCurrentDate(new Date(year, month - 1, 1))} className="w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors"><IconChevronLeft size={12} /></button>
            <button onClick={() => setCurrentDate(new Date(year, month + 1, 1))} className="w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors"><IconChevronRight size={12} /></button>
            <h3 className="text-module-md text-foreground ml-2">{MONTHS[month]} {year}</h3>
          </div>
          <button onClick={() => setCurrentDate(new Date())} className="text-[9px] font-mono text-primary border border-primary/30 px-3 py-1 hover:bg-primary/5 transition-colors">Today</button>
        </div>

        {/* Grid */}
        <div className="border border-border">
          <div className="grid grid-cols-7 border-b border-border">
            {DAYS.map(d => <div key={d} className="px-1 py-1.5 text-center"><span className="text-os-title-sm text-foreground-dim">{d}</span></div>)}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day, i) => (
              <div key={i} className={cn("min-h-[48px] sm:min-h-[72px] p-0.5 sm:p-1 border-b border-r border-border",
                !day.isCurrentMonth && "bg-background", day.isCurrentMonth && "bg-surface", day.isToday && "bg-primary/[0.04]", i % 7 === 6 && "border-r-0")}>
                <span className={cn("text-data-sm font-mono block mb-0.5",
                  day.isToday ? "text-primary font-bold" : day.isCurrentMonth ? "text-foreground-dim" : "text-foreground-dim/40")}>{day.day}</span>
                {day.items.slice(0, 2).map((item, j) => (
                  <div key={j} className="flex items-center gap-1 mb-0.5" title={item.label || undefined}>
                    {item.type === "milestone"
                      ? <div className="w-1.5 h-1.5 rotate-45 shrink-0" style={{ backgroundColor: item.color }} />
                      : <div className={cn("shrink-0", item.label ? "w-1 h-3" : "w-full h-0.5")} style={{ backgroundColor: item.color }} />}
                    {item.label && <span className="text-[8px] font-mono text-foreground-muted truncate">{item.label}</span>}
                  </div>
                ))}
                {day.items.length > 2 && <span className="text-[7px] font-mono text-foreground-dim">+{day.items.length - 2}</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
