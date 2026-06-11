"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "../admin-shell";
import { IconChevronLeft, IconChevronRight, IconAlertTriangle } from "@/components/icons";

interface ActivityRow {
  id: string;
  workspace_name: string;
  icon: string;
  title: string;
  dept: string;
  context: string;
  created_at: string;
}

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<ActivityRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const limit = 50;

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/admin/activity?page=${page}&limit=${limit}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setLogs(data.items || []);
      setTotal(data.total || 0);
    } catch { setError(true); }
    setLoading(false);
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);
  const totalPages = Math.ceil(total / limit);

  return (
    <AdminShell title="Activity Log" subtitle={`${total} event${total !== 1 ? "s" : ""} across all workspaces`}>
      {error ? (
        <div className="border border-error/20 bg-error/5 px-5 py-8 flex flex-col items-center gap-3">
          <IconAlertTriangle size={20} className="text-error" strokeWidth={1.5} />
          <span className="text-body-sm text-foreground-muted">Failed to load activity</span>
          <button onClick={fetchData} className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">Retry</button>
        </div>
      ) : (<>
      <div className="border border-border bg-surface">
        {loading ? (
          <div className="divide-y divide-border-subtle">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex items-start gap-3 px-5 py-4">
                <div className="w-7 h-7 bg-surface-raised animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-48 bg-surface-raised animate-pulse" />
                  <div className="h-2.5 w-32 bg-surface-raised/50 animate-pulse" />
                </div>
                <div className="h-3 w-20 bg-surface-raised animate-pulse shrink-0" />
              </div>
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="flex items-center justify-center py-10">
            <span className="text-label-sm text-foreground-dim font-mono">NO ACTIVITY LOGGED YET</span>
          </div>
        ) : (
          <div className="divide-y divide-border-subtle">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-4 hover:bg-surface-raised/50 transition-colors">
                {/* Icon */}
                <div className="w-7 h-7 flex items-center justify-center border border-border shrink-0 text-body-sm">
                  {log.icon || "—"}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="text-body-sm text-foreground">{log.title}</div>
                  {log.context && (
                    <div className="text-label-sm text-foreground-dim mt-0.5 truncate font-mono">{log.context}</div>
                  )}
                </div>

                {/* Meta badges */}
                <div className="flex items-center gap-2 shrink-0">
                  {log.dept && (
                    <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim uppercase">
                      {log.dept}
                    </span>
                  )}
                  <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border-subtle text-foreground-dim">
                    {log.workspace_name}
                  </span>
                  <span className="text-label-sm text-foreground-dim font-mono shrink-0">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <span className="text-label-sm text-foreground-dim font-mono">PAGE {page} OF {totalPages}</span>
          <div className="flex gap-px">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
              className="h-7 w-7 flex items-center justify-center border border-border text-foreground-muted hover:text-foreground disabled:opacity-30">
              <IconChevronLeft size={12} />
            </button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}
              className="h-7 w-7 flex items-center justify-center border border-border text-foreground-muted hover:text-foreground disabled:opacity-30">
              <IconChevronRight size={12} />
            </button>
          </div>
        </div>
      )}
      </>)}
    </AdminShell>
  );
}
