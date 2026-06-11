"use client";

import { useEffect, useState, useCallback } from "react";
import { AdminShell } from "../admin-shell";
import {
  IconSearch,
  IconLoader,
  IconCheckCircle,
  IconXCircle,
  IconShieldCheck,
  IconChevronLeft,
  IconChevronRight,
  IconX,
  IconTrash,
  IconKey,
  IconShield,
  IconEdit,
  IconZap,
  IconDollar,
  IconCpu,
  IconMessage,
  IconActivity,
  IconAlertTriangle,
  IconUserX,
  IconBadgeCheck,
} from "@/components/icons";
import { cn } from "@/lib/utils";

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  company: string;
  role: string;
  provider: string;
  email_verified: boolean;
  is_platform_admin: boolean;
  workspace: { name: string; slug: string } | null;
  created_at: string;
}

interface UserDetail {
  user: {
    id: string;
    email: string;
    full_name: string;
    company: string;
    role: string;
    provider: string;
    email_verified: boolean;
    is_platform_admin: boolean;
    avatar_url: string | null;
    created_at: string;
    updated_at: string;
  };
  workspace: { id: string; name: string; slug: string; plan: string } | null;
  usage: {
    executions: number;
    total_tokens: number;
    total_cost: number;
    avg_quality: number;
    avg_latency: number;
    error_count: number;
    conversations: number;
    messages: number;
    activities: number;
  };
  daily_usage: { date: string; executions: number; tokens: number; cost: number }[];
  recent_executions: {
    id: string;
    agent_aid: string;
    model: string;
    tokens_used: number;
    cost: number;
    latency_ms: number;
    quality_score: number | null;
    status: string;
    created_at: string;
  }[];
}

type ActionStatus = "idle" | "loading" | "success" | "error";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const limit = 25;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ full_name: "", company: "", email: "", role: "" });
  const [actionStatus, setActionStatus] = useState<ActionStatus>("idle");
  const [actionMsg, setActionMsg] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");

  const fetchUsers = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set("search", search);
    fetch(`/api/admin/users?${params}`)
      .then((r) => r.json())
      .then((data) => { setUsers(data.items || []); setTotal(data.total || 0); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const fetchDetail = useCallback((id: string) => {
    setDetailLoading(true);
    setDetail(null);
    setEditMode(false);
    setConfirmDelete(false);
    setDeleteInput("");
    setNewPassword("");
    setActionStatus("idle");
    setActionMsg("");
    fetch(`/api/admin/users/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setDetail(data);
        setEditForm({
          full_name: data.user.full_name || "",
          company: data.user.company || "",
          email: data.user.email || "",
          role: data.user.role || "member",
        });
      })
      .catch(console.error)
      .finally(() => setDetailLoading(false));
  }, []);

  const selectUser = (id: string) => { setSelectedId(id); fetchDetail(id); };
  const closePanel = () => { setSelectedId(null); setDetail(null); setEditMode(false); setConfirmDelete(false); };

  const doAction = async (body: Record<string, unknown>) => {
    if (!selectedId) return;
    setActionStatus("loading");
    setActionMsg("");
    try {
      const res = await fetch(`/api/admin/users/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setActionStatus("success");
      setActionMsg(`Updated: ${data.updated?.join(", ") || "OK"}`);
      fetchDetail(selectedId);
      fetchUsers();
    } catch (err) {
      setActionStatus("error");
      setActionMsg(err instanceof Error ? err.message : "Action failed");
    }
  };

  const toggleAdmin = () => { if (detail) doAction({ is_platform_admin: !detail.user.is_platform_admin }); };
  const verifyEmail = () => doAction({ action: "verify_email" });
  const disableUser = () => doAction({ action: "disable" });
  const saveEdit = () => doAction(editForm);
  const resetPassword = () => {
    if (!newPassword || newPassword.length < 8) {
      setActionStatus("error"); setActionMsg("Password must be at least 8 characters"); return;
    }
    doAction({ action: "reset_password", new_password: newPassword });
    setNewPassword("");
  };

  const deleteUser = async () => {
    if (!selectedId || !detail || deleteInput !== detail.user.email) return;
    setActionStatus("loading");
    try {
      const res = await fetch(`/api/admin/users/${selectedId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      closePanel();
      fetchUsers();
    } catch (err) {
      setActionStatus("error");
      setActionMsg(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const totalPages = Math.ceil(total / limit);

  const searchAction = (
    <div className="relative">
      <IconSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-foreground-dim" />
      <input
        type="text"
        placeholder="Search email, name..."
        value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        className="w-48 h-7 bg-background border border-border text-body-sm text-foreground pl-7 pr-3 placeholder:text-foreground-dim focus:outline-none focus:border-foreground/30"
      />
    </div>
  );

  return (
    <AdminShell
      title="Users"
      subtitle={`${total} registered user${total !== 1 ? "s" : ""}`}
      actions={searchAction}
    >
      <div className="flex gap-6">
        {/* ── User table ────────────────────────────────────────── */}
        <div className={cn("flex-1 min-w-0", selectedId && "hidden lg:block")}>
          <div className="border border-border bg-surface overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-surface-raised/50">
                  {["EMAIL", "NAME", "WORKSPACE", "ROLE", "PROVIDER", "STATUS", "CREATED"].map((h) => (
                    <th key={h} className="text-label-sm text-foreground-dim uppercase tracking-widest px-5 py-3 font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {loading ? (
                  [...Array(6)].map((_, i) => (
                    <tr key={i}>
                      {[...Array(7)].map((_, j) => (
                        <td key={j} className="px-5 py-4"><div className="h-3 w-20 bg-surface-raised animate-pulse" /></td>
                      ))}
                    </tr>
                  ))
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-label-sm text-foreground-dim font-mono">
                      NO USERS FOUND
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr
                      key={u.id}
                      onClick={() => selectUser(u.id)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        selectedId === u.id ? "bg-surface-raised" : "hover:bg-surface-raised/50"
                      )}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <span className="text-data-sm text-foreground">{u.email}</span>
                          {u.is_platform_admin && <IconShieldCheck size={11} className="text-primary" />}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-body-sm text-foreground-muted">{u.full_name || "—"}</td>
                      <td className="px-5 py-4 text-data-sm text-foreground-muted">{u.workspace?.name || "—"}</td>
                      <td className="px-5 py-4">
                        <span className={cn(
                          "text-[8px] font-mono px-1.5 py-0.5 border uppercase",
                          u.role === "owner" ? "border-primary/30 text-primary" : "border-border text-foreground-dim"
                        )}>{u.role}</span>
                      </td>
                      <td className="px-5 py-4 text-label-sm text-foreground-dim">{u.provider}</td>
                      <td className="px-5 py-4">
                        {u.email_verified
                          ? <IconCheckCircle size={13} className="text-success" />
                          : <IconXCircle size={13} className="text-error" />}
                      </td>
                      <td className="px-5 py-4 text-label-sm text-foreground-dim font-mono">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <span className="text-label-sm text-foreground-dim font-mono">
                PAGE {page} OF {totalPages}
              </span>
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
        </div>

        {/* ── Detail panel ──────────────────────────────────────── */}
        {selectedId && (
          <div className="w-full lg:w-[400px] shrink-0 border border-border bg-surface overflow-y-auto max-h-[calc(100vh-theme(spacing.14)-theme(spacing.16))]">
            {/* Panel header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-border sticky top-0 bg-surface z-10">
              <span className="text-os-title-sm text-foreground-dim">USER DETAIL</span>
              <button onClick={closePanel} className="text-foreground-dim hover:text-foreground">
                <IconX size={12} />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex items-center justify-center py-10">
                <IconLoader size={14} className="animate-spin text-foreground-dim" />
              </div>
            ) : detail ? (
              <div className="divide-y divide-border-subtle">
                {/* Status banner */}
                {actionStatus !== "idle" && (
                  <div className={cn(
                    "px-5 py-2 text-label-sm font-mono",
                    actionStatus === "loading" && "text-foreground-muted",
                    actionStatus === "success" && "text-success bg-success/5",
                    actionStatus === "error" && "text-error bg-error/5",
                  )}>
                    {actionStatus === "loading" ? "PROCESSING..." : actionMsg}
                  </div>
                )}

                {/* ── Profile ─────────────────────────────────────── */}
                <div className="px-5 py-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-os-title-sm text-foreground-dim">PROFILE</span>
                    <button
                      onClick={() => setEditMode(!editMode)}
                      className={cn(
                        "h-7 flex items-center gap-1 px-2.5 text-[9px] font-mono uppercase border transition-colors",
                        editMode
                          ? "border-foreground/20 bg-surface-raised text-foreground"
                          : "border-transparent text-foreground-dim hover:text-foreground"
                      )}
                    >
                      <IconEdit size={11} /> {editMode ? "Cancel" : "Edit"}
                    </button>
                  </div>

                  {editMode ? (
                    <div className="space-y-3">
                      <FieldInput label="NAME" value={editForm.full_name} onChange={(v) => setEditForm({ ...editForm, full_name: v })} />
                      <FieldInput label="EMAIL" value={editForm.email} onChange={(v) => setEditForm({ ...editForm, email: v })} />
                      <FieldInput label="COMPANY" value={editForm.company} onChange={(v) => setEditForm({ ...editForm, company: v })} />
                      <div>
                        <label className="text-label-sm text-foreground-dim uppercase tracking-widest block mb-1">ROLE</label>
                        <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                          className="w-full h-8 bg-background border border-border text-data-sm text-foreground px-3 focus:outline-none focus:border-foreground/30">
                          <option value="member">member</option>
                          <option value="admin">admin</option>
                          <option value="owner">owner</option>
                        </select>
                      </div>
                      <button onClick={saveEdit} disabled={actionStatus === "loading"}
                        className="w-full h-8 border border-primary text-primary bg-primary/5 hover:bg-primary/10 text-[9px] font-mono uppercase tracking-wider disabled:opacity-30">
                        Save Changes
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <InfoRow label="Email" value={detail.user.email} mono />
                      <InfoRow label="Name" value={detail.user.full_name || "—"} />
                      <InfoRow label="Company" value={detail.user.company || "—"} />
                      <InfoRow label="Role" value={detail.user.role} />
                      <InfoRow label="Provider" value={detail.user.provider} />
                      <InfoRow label="Verified" value={detail.user.email_verified ? "Yes" : "No"} />
                      <InfoRow label="Admin" value={detail.user.is_platform_admin ? "Yes" : "No"} />
                      <InfoRow label="Workspace" value={detail.workspace ? `${detail.workspace.name} (${detail.workspace.plan})` : "None"} />
                      <InfoRow label="Created" value={new Date(detail.user.created_at).toLocaleString()} />
                    </div>
                  )}
                </div>

                {/* ── Actions ─────────────────────────────────────── */}
                <div className="px-5 py-4 space-y-3">
                  <span className="text-os-title-sm text-foreground-dim">ACTIONS</span>
                  <div className="grid grid-cols-2 gap-2">
                    <ActionBtn icon={<IconShield size={11} />}
                      label={detail.user.is_platform_admin ? "Revoke Admin" : "Grant Admin"}
                      onClick={toggleAdmin} variant={detail.user.is_platform_admin ? "warning" : "default"}
                      disabled={actionStatus === "loading"} />
                    <ActionBtn icon={<IconBadgeCheck size={11} />} label="Force Verify"
                      onClick={verifyEmail} disabled={detail.user.email_verified || actionStatus === "loading"} />
                    <ActionBtn icon={<IconUserX size={11} />} label="Disable"
                      onClick={disableUser} variant="danger" disabled={actionStatus === "loading"} />
                  </div>
                  {/* Password reset */}
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <IconKey size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-foreground-dim" />
                      <input type="password" placeholder="New password (min 8)" value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full h-8 bg-background border border-border text-data-sm text-foreground pl-7 pr-3 placeholder:text-foreground-dim focus:outline-none focus:border-foreground/30" />
                    </div>
                    <button onClick={resetPassword} disabled={!newPassword || actionStatus === "loading"}
                      className="h-8 px-3 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground disabled:opacity-30">
                      Reset
                    </button>
                  </div>
                </div>

                {/* ── Usage stats ──────────────────────────────────── */}
                <div className="px-5 py-4">
                  <span className="text-os-title-sm text-foreground-dim block mb-3">USAGE</span>
                  <div className="grid grid-cols-3 gap-px border border-border bg-border">
                    <UsageStat icon={<IconCpu size={11} />} label="Execs" value={detail.usage.executions.toLocaleString()} />
                    <UsageStat icon={<IconZap size={11} />} label="Tokens" value={detail.usage.total_tokens.toLocaleString()} />
                    <UsageStat icon={<IconDollar size={11} />} label="Cost" value={`$${detail.usage.total_cost}`} />
                    <UsageStat icon={<IconMessage size={11} />} label="Convos" value={String(detail.usage.conversations)} />
                    <UsageStat icon={<IconActivity size={11} />} label="Quality" value={`${detail.usage.avg_quality}/100`} />
                    <UsageStat icon={<IconAlertTriangle size={11} />} label="Errors" value={String(detail.usage.error_count)} />
                  </div>
                </div>

                {/* ── Daily usage bar chart ────────────────────────── */}
                {detail.daily_usage.length > 0 && (
                  <div className="px-5 py-4">
                    <span className="text-os-title-sm text-foreground-dim block mb-3">DAILY USAGE (30D)</span>
                    <div className="flex items-end gap-px h-12 bg-background border border-border p-1">
                      {(() => {
                        const max = Math.max(...detail.daily_usage.map((d) => d.tokens), 1);
                        return detail.daily_usage.map((d) => (
                          <div key={d.date} className="flex-1 bg-primary/30 hover:bg-primary/60 transition-colors"
                            style={{ height: `${Math.max((d.tokens / max) * 100, 4)}%` }}
                            title={`${d.date}: ${d.tokens.toLocaleString()} tok`} />
                        ));
                      })()}
                    </div>
                  </div>
                )}

                {/* ── Recent executions ────────────────────────────── */}
                {detail.recent_executions.length > 0 && (
                  <div className="px-5 py-4">
                    <span className="text-os-title-sm text-foreground-dim block mb-3">RECENT EXECUTIONS</span>
                    <div className="divide-y divide-border-subtle border border-border">
                      {detail.recent_executions.slice(0, 5).map((ex) => (
                        <div key={ex.id} className="flex items-center gap-2 px-3 py-2">
                          <span className={cn("w-1.5 h-1.5 rounded-full shrink-0",
                            ex.status === "success" || ex.status === "completed" ? "bg-success" : ex.status === "error" || ex.status === "failed" ? "bg-error" : "bg-warning")} />
                          <span className="text-data-sm text-foreground flex-1 truncate">{ex.agent_aid || "—"}</span>
                          <span className="text-label-sm text-foreground-dim">{ex.tokens_used.toLocaleString()}</span>
                          <div className="w-px h-3 bg-border" />
                          <span className="text-label-sm text-foreground-dim">{ex.latency_ms}ms</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── Conversations ─────────────────────────────────── */}
                <ConversationsSection userId={selectedId!} />

                {/* ── Danger zone ──────────────────────────────────── */}
                <div className="px-5 py-4">
                  <span className="text-os-title-sm text-error block mb-3">DANGER ZONE</span>
                  {!confirmDelete ? (
                    <button onClick={() => setConfirmDelete(true)}
                      className="h-8 flex items-center gap-1.5 px-3 border border-error/30 text-error text-[9px] font-mono uppercase hover:bg-error/5 transition-colors">
                      <IconTrash size={11} /> Delete User
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-body-sm text-foreground-muted">
                        Type <span className="text-data-sm text-error font-mono">{detail.user.email}</span> to confirm.
                      </p>
                      <input type="text" value={deleteInput} onChange={(e) => setDeleteInput(e.target.value)}
                        placeholder="Type email to confirm"
                        className="w-full h-8 bg-background border border-error/30 text-data-sm text-foreground px-3 placeholder:text-foreground-dim focus:outline-none focus:border-error" />
                      <div className="flex gap-2">
                        <button onClick={deleteUser} disabled={deleteInput !== detail.user.email || actionStatus === "loading"}
                          className="flex-1 h-8 border border-error text-error text-[9px] font-mono uppercase hover:bg-error/10 disabled:opacity-30">
                          Confirm Delete
                        </button>
                        <button onClick={() => { setConfirmDelete(false); setDeleteInput(""); }}
                          className="h-8 px-4 border border-border text-[9px] font-mono uppercase text-foreground-muted hover:text-foreground">
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-10">
                <span className="text-label-sm text-foreground-dim font-mono">FAILED TO LOAD</span>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}

/* ── Subcomponents ─────────────────────────────────────────────────────────── */

function FieldInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-label-sm text-foreground-dim uppercase tracking-widest block mb-1">{label}</label>
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)}
        className="w-full h-8 bg-background border border-border text-data-sm text-foreground px-3 focus:outline-none focus:border-foreground/30" />
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between py-0.5">
      <span className="text-label-sm text-foreground-dim">{label}</span>
      <span className={cn("text-body-sm text-foreground", mono && "font-mono text-data-sm")}>{value}</span>
    </div>
  );
}

function UsageStat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-surface px-3 py-2">
      <div className="flex items-center gap-1 text-foreground-dim mb-0.5">{icon}<span className="text-label-sm uppercase tracking-widest">{label}</span></div>
      <span className="text-data-sm font-mono text-foreground">{value}</span>
    </div>
  );
}

function ActionBtn({ icon, label, onClick, variant = "default", disabled }: {
  icon: React.ReactNode; label: string; onClick: () => void; variant?: "default" | "warning" | "danger"; disabled?: boolean;
}) {
  return (
    <button onClick={onClick} disabled={disabled}
      className={cn(
        "h-8 flex items-center justify-center gap-1.5 text-[9px] font-mono uppercase border transition-colors disabled:opacity-30",
        variant === "default" && "border-border text-foreground-muted hover:text-foreground hover:bg-surface-raised",
        variant === "warning" && "border-warning/30 text-warning hover:bg-warning/5",
        variant === "danger" && "border-error/30 text-error hover:bg-error/5",
      )}>
      {icon} {label}
    </button>
  );
}

function ConversationsSection({ userId }: { userId: string }) {
  const [convos, setConvos] = useState<{
    id: string; title: string; department: string; domain: string; message_count: number;
    recent_messages: { role: string; content: string; agent_aid: string }[];
    updated_at: string;
  }[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/admin/users/${userId}/conversations?limit=10`)
      .then((r) => r.json())
      .then((data) => setConvos(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  return (
    <div className="px-5 py-4">
      <span className="text-os-title-sm text-foreground-dim block mb-3">CONVERSATIONS ({convos.length})</span>
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-8 bg-surface-raised animate-pulse" />)}
        </div>
      ) : convos.length === 0 ? (
        <span className="text-label-sm text-foreground-dim font-mono">NO CONVERSATIONS</span>
      ) : (
        <div className="divide-y divide-border-subtle border border-border">
          {convos.map((c) => (
            <div key={c.id}>
              <button onClick={() => setExpanded(expanded === c.id ? null : c.id)}
                className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface-raised/50 transition-colors text-left">
                <span className="text-body-sm text-foreground flex-1 truncate">{c.title}</span>
                {c.department && <span className="text-[8px] font-mono px-1 py-0 border border-border text-foreground-dim">{c.department}</span>}
                <span className="text-label-sm text-foreground-dim font-mono">{c.message_count} msg</span>
              </button>
              {expanded === c.id && c.recent_messages.length > 0 && (
                <div className="px-3 pb-2 space-y-1 bg-background mx-2 mb-2 border border-border-subtle">
                  {c.recent_messages.map((m, i) => (
                    <div key={i} className="flex gap-2 py-1">
                      <span className={cn("text-[8px] font-mono px-1 py-0 border shrink-0",
                        m.role === "assistant" ? "border-primary/30 text-primary" : "border-border text-foreground-dim"
                      )}>{m.role === "assistant" ? m.agent_aid || "AI" : "USER"}</span>
                      <span className="text-label-sm text-foreground-muted truncate">{m.content}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
