"use client";

import { useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { AdminShell } from "../admin-shell";
import { IconTrash, IconRefresh, IconMail, IconDownload } from "@/components/icons";

interface WaitlistEntry {
  _id: string;
  email: string;
  name: string;
  source: string;
  ip: string;
  created_at: string;
}

export default function AdminWaitlistPage() {
  const [entries, setEntries] = useState<WaitlistEntry[]>([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/waitlist");
      const data = await res.json();
      setEntries(data.entries || []);
      setCount(data.count || 0);
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  async function handleDelete(id: string) {
    setDeleting(id);
    try {
      await fetch("/api/admin/waitlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setEntries((prev) => prev.filter((e) => e._id !== id));
      setCount((prev) => prev - 1);
    } catch {
      /* silent */
    } finally {
      setDeleting(null);
    }
  }

  function handleExport() {
    const csv = [
      "name,email,source,ip,joined",
      ...entries.map(
        (e) =>
          `"${(e.name || "").replace(/"/g, '""')}",${e.email},${e.source},${e.ip},${new Date(e.created_at).toISOString()}`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const actions = (
    <div className="flex gap-2">
      <button
        onClick={handleExport}
        disabled={entries.length === 0}
        className={cn(
          "flex items-center gap-2 px-3 py-2 text-os-title-sm",
          "border border-border bg-surface text-foreground-muted",
          "hover:text-foreground hover:border-foreground-dim transition-colors",
          "disabled:opacity-30 disabled:pointer-events-none"
        )}
      >
        <IconDownload size={14} />
        EXPORT CSV
      </button>
      <button
        onClick={fetchEntries}
        className={cn(
          "flex items-center gap-2 px-3 py-2 text-os-title-sm",
          "border border-border bg-surface text-foreground-muted",
          "hover:text-foreground hover:border-foreground-dim transition-colors"
        )}
      >
        <IconRefresh size={14} className={loading ? "animate-spin" : ""} />
        REFRESH
      </button>
    </div>
  );

  return (
    <AdminShell
      title="Waitlist"
      subtitle={`${count} ${count === 1 ? "person" : "people"} on the waitlist`}
      actions={actions}
    >

      {/* Stats bar */}
      <div className="flex gap-4">
        {[
          { label: "TOTAL", value: count },
          {
            label: "TODAY",
            value: entries.filter(
              (e) =>
                new Date(e.created_at).toDateString() ===
                new Date().toDateString()
            ).length,
          },
          {
            label: "THIS WEEK",
            value: entries.filter(
              (e) =>
                Date.now() - new Date(e.created_at).getTime() <
                7 * 24 * 60 * 60 * 1000
            ).length,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex-1 border border-border bg-surface p-4"
          >
            <div className="text-os-title-sm text-foreground-dim">
              {stat.label}
            </div>
            <div className="text-data-lg text-foreground mt-2 font-mono">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="border border-border bg-surface">
        {/* Table header */}
        <div className="grid grid-cols-[140px_1fr_100px_120px_140px_48px] gap-4 px-4 py-3 border-b border-border">
          <div className="text-os-title-sm text-foreground-dim">NAME</div>
          <div className="text-os-title-sm text-foreground-dim">EMAIL</div>
          <div className="text-os-title-sm text-foreground-dim">SOURCE</div>
          <div className="text-os-title-sm text-foreground-dim">IP</div>
          <div className="text-os-title-sm text-foreground-dim">JOINED</div>
          <div />
        </div>

        {/* Loading */}
        {loading && entries.length === 0 && (
          <div className="px-4 py-12 text-center text-body-sm text-foreground-dim">
            Loading...
          </div>
        )}

        {/* Empty */}
        {!loading && entries.length === 0 && (
          <div className="px-4 py-12 text-center">
            <IconMail size={24} className="mx-auto text-foreground-dim mb-3" />
            <div className="text-body-sm text-foreground-dim">
              No waitlist entries yet
            </div>
          </div>
        )}

        {/* Rows */}
        {entries.map((entry) => (
          <div
            key={entry._id}
            className={cn(
              "grid grid-cols-[140px_1fr_100px_120px_140px_48px] gap-4 px-4 py-3",
              "border-b border-border-subtle last:border-b-0",
              "hover:bg-surface-raised transition-colors"
            )}
          >
            <div className="text-body-sm text-foreground truncate">
              {entry.name || <span className="text-foreground-dim">—</span>}
            </div>
            <div className="text-body-sm text-foreground truncate">
              {entry.email}
            </div>
            <div className="text-label-md text-foreground-muted">
              {entry.source}
            </div>
            <div className="text-label-md text-foreground-dim font-mono">
              {entry.ip}
            </div>
            <div className="text-label-md text-foreground-dim">
              {new Date(entry.created_at).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })}{" "}
              {new Date(entry.created_at).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
            <button
              onClick={() => handleDelete(entry._id)}
              disabled={deleting === entry._id}
              className={cn(
                "flex items-center justify-center w-8 h-8",
                "text-foreground-dim hover:text-error transition-colors",
                "disabled:opacity-30"
              )}
            >
              <IconTrash size={14} />
            </button>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
