"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentType } from "react";
import {
  IconHome, IconLayers, IconPlus, IconBell, IconSettings,
  IconChevronRight, IconChevronDown, IconBookOpen, IconLayoutGrid,
  IconMarketing, IconBranding, IconSustainability, IconSales, IconWrench,
  IconNetwork, IconX, IconTrash, IconLoader, IconSettings2,
  IconEye, IconEyeOff, IconGauge, IconUsers, IconBox, IconHeart,
  IconWorkflow, IconCheck, IconBranding as IconBrandProfile, IconFileText,
  IconDatabase, IconShare, IconThumbsUp, IconChevronsLeft, IconLogOut,
} from "@/components/icons";
import { signOut } from "next-auth/react";
import { AddVepartmentModal } from "@/components/dashboard/add-vepartment-modal";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/app/dashboard/dashboard-context";
import { useActivity } from "@/lib/activity-store";
import { useNotifications } from "@/lib/notification-store";
import { WorkspaceLogo } from "@/components/ui/workspace-logo";

// ── Icon mapping ──────────────────────────────────────────────────────────────

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string }>;

const DEPT_ICON_MAP: Record<string, AnyIcon> = {
  marketing:         IconMarketing,
  branding:          IconBranding,
  sustainability:    IconSustainability,
  sales:             IconSales,
  operations:        IconGauge,
  people:            IconUsers,
  product:           IconBox,
  "customer-success":IconHeart,
};

// ── Nav config ────────────────────────────────────────────────────────────────

const NAV = [
  { href: "/dashboard",             icon: IconHome,       label: "Dashboard" },
  { href: "/dashboard/approvals",   icon: IconThumbsUp,   label: "Approvals" },
];

const SYSTEM_NAV = [
  { href: "/dashboard/knowledge",       icon: IconBookOpen,   label: "Knowledge" },
  { href: "/dashboard/knowledge-graph", icon: IconNetwork,    label: "Knowledge Graph" },
  { href: "/dashboard/builder",         icon: IconWrench,     label: "Builder" },
  { href: "/dashboard/settings",        icon: IconSettings,   label: "Settings" },
];

// ── Vepartments Manage Modal ──────────────────────────────────────────────────

type DeptStatus = "active" | "standby" | "archived";

interface ManagedDept {
  id: string;
  name: string;
  slug: string;
  color: string;
  status: string;
}

interface VepartmentsManageModalProps {
  departments: ManagedDept[];
  deployedCodes: string[];
  onClose: () => void;
  onChanged: () => void;
}

function VepartmentsManageModal({ departments, deployedCodes, onClose, onChanged }: VepartmentsManageModalProps) {
  const { log: logActivity }     = useActivity();
  const { add: addNotification } = useNotifications();

  // Local status overrides (optimistic)
  const [statusMap, setStatusMap]         = useState<Record<string, DeptStatus>>(() =>
    Object.fromEntries(departments.map(d => [d.slug, d.status as DeptStatus]))
  );
  const [busy, setBusy]                   = useState<string | null>(null);
  // Delete flow: null → "confirm" → "typing" → done
  const [deleteTarget, setDeleteTarget]   = useState<string | null>(null);
  const [deleteInput, setDeleteInput]     = useState("");
  const [permanentlyDeleted, setPerm]     = useState<Set<string>>(new Set());
  const [error, setError]                 = useState<string | null>(null);
  const [showAdd, setShowAdd]             = useState(false);

  // ── Status toggle (active ↔ standby ↔ archived) ───────────────────────────

  const handleStatus = useCallback(async (slug: string, next: DeptStatus) => {
    if (busy) return;
    const dept = departments.find(d => d.slug === slug);
    if (!dept) return;
    setBusy(slug);
    setError(null);
    const prev = statusMap[slug];
    setStatusMap(m => ({ ...m, [slug]: next })); // optimistic
    try {
      const res = await fetch(`/api/departments/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        // Log the specific action
        if (next === "archived") {
          logActivity({
            icon: "hide",
            title: `${dept.name} hidden`,
            dept: dept.name,
            context: "Department hidden from sidebar",
          });
          addNotification({
            category: "system",
            priority: "warning",
            title: `${dept.name} hidden`,
            body: "Department is archived and hidden from the sidebar. You can restore it any time.",
            dept: dept.name,
          });
        } else if (prev === "archived") {
          logActivity({
            icon: "restore",
            title: `${dept.name} restored`,
            dept: dept.name,
            context: "Department restored and visible in sidebar",
          });
          addNotification({
            category: "system",
            priority: "success",
            title: `${dept.name} restored`,
            body: "Department is visible in the sidebar again.",
            dept: dept.name,
          });
        } else if (next === "active") {
          logActivity({
            icon: "activate",
            title: `${dept.name} activated`,
            dept: dept.name,
            context: "Department set to active",
          });
          addNotification({
            category: "system",
            priority: "success",
            title: `${dept.name} is active`,
            body: "Department status set to active.",
            dept: dept.name,
          });
        } else if (next === "standby") {
          logActivity({
            icon: "standby",
            title: `${dept.name} set to standby`,
            dept: dept.name,
            context: "Department deactivated — agents paused",
          });
          addNotification({
            category: "system",
            priority: "info",
            title: `${dept.name} on standby`,
            body: "Department deactivated. Agents are paused.",
            dept: dept.name,
          });
        }
        onChanged();
      } else {
        setStatusMap(m => ({ ...m, [slug]: prev })); // rollback
        const d = await res.json();
        setError(d.error ?? "Update failed");
      }
    } catch {
      setStatusMap(m => ({ ...m, [slug]: prev }));
      setError("Network error");
    } finally {
      setBusy(null);
    }
  }, [busy, statusMap, departments, onChanged, logActivity, addNotification]);

  // ── Delete (requires typing dept name) ───────────────────────────────────

  const handleDelete = useCallback(async (slug: string, name: string) => {
    if (deleteInput.trim().toLowerCase() !== name.toLowerCase()) return;
    setBusy(slug);
    setError(null);
    try {
      const res = await fetch(`/api/departments/${slug}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        logActivity({
          icon: "delete",
          title: `${name} deleted`,
          dept: name,
          context: data.message ?? "Department and all data permanently removed",
        });
        addNotification({
          category: "system",
          priority: "error",
          title: `${name} permanently deleted`,
          body: data.message ?? "All domains, agents, and knowledge entries have been removed.",
          dept: name,
        });
        setPerm(prev => new Set([...prev, slug]));
        setDeleteTarget(null);
        setDeleteInput("");
        onChanged();
      } else {
        setError(data.error ?? "Delete failed");
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(null);
    }
  }, [deleteInput, onChanged, logActivity, addNotification]);

  if (showAdd) {
    return (
      <AddVepartmentModal
        deployedCodes={deployedCodes}
        onClose={() => setShowAdd(false)}
        onDeployed={() => { onChanged(); setShowAdd(false); }}
      />
    );
  }

  const visible = departments.filter(d => !permanentlyDeleted.has(d.slug));

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-background/80" onClick={onClose} />

      <div className="relative w-full sm:w-[420px] bg-surface border border-border flex flex-col max-h-[75vh]">

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <span className="text-os-title-sm text-foreground-muted uppercase tracking-widest">Manage Vepartments</span>
          <button type="button" onClick={onClose} aria-label="Close panel" className="text-foreground-dim hover:text-foreground transition-colors">
            <IconX size={12} />
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-auto divide-y divide-border-subtle">
          {visible.length === 0 && (
            <div className="px-4 py-8 text-center">
              <p className="text-body-sm text-foreground-dim">No departments yet.</p>
            </div>
          )}

          {visible.map(dept => {
            const status     = statusMap[dept.slug] ?? dept.status;
            const isActive   = status === "active";
            const isArchived = status === "archived";
            const isBusy     = busy === dept.slug;
            const isDelete   = deleteTarget === dept.slug;

            return (
              <div key={dept.id}>
                {/* Main row */}
                <div className={cn("flex items-center gap-3 px-4 py-3 transition-opacity", isArchived && "opacity-40")}>
                  {/* Color + name */}
                  <div className="w-2 h-2 shrink-0 mt-px" style={{ backgroundColor: dept.color }} />
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-body-sm font-medium", isArchived ? "text-foreground-dim line-through" : "text-foreground")}>
                      {dept.name}
                    </p>
                    <p className="text-label-sm text-foreground-dim font-mono">{dept.slug}</p>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center gap-1.5 shrink-0">

                    {/* Active / Standby toggle */}
                    {!isArchived && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        disabled={isBusy}
                        onClick={() => handleStatus(dept.slug, isActive ? "standby" : "active")}
                        className={cn(
                          "relative inline-flex items-center w-9 h-5 shrink-0 transition-colors duration-200",
                          isActive ? "bg-success" : "bg-border",
                          isBusy && "opacity-50 cursor-not-allowed",
                        )}
                        title={isActive ? "Active — click to deactivate" : "Standby — click to activate"}
                      >
                        <span
                          className={cn(
                            "absolute w-3.5 h-3.5 bg-background transition-transform duration-200",
                            isActive ? "translate-x-[18px]" : "translate-x-[3px]",
                          )}
                        />
                        {isBusy && (
                          <IconLoader size={9} className="absolute inset-0 m-auto animate-spin text-background z-10" />
                        )}
                      </button>
                    )}

                    {/* Hide / Restore (archive toggle) */}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatus(dept.slug, isArchived ? "standby" : "archived")}
                      title={isArchived ? "Restore" : "Hide from sidebar"}
                      className="text-foreground-dim hover:text-foreground transition-colors px-1"
                    >
                      {isArchived
                        ? <IconEye size={13} />
                        : <IconEyeOff size={13} />
                      }
                    </button>

                    {/* Delete trigger */}
                    <button
                      type="button"
                      onClick={() => { setDeleteTarget(isDelete ? null : dept.slug); setDeleteInput(""); setError(null); }}
                      className={cn(
                        "text-foreground-dim hover:text-error transition-colors px-1",
                        isDelete && "text-error",
                      )}
                      title="Delete permanently"
                    >
                      <IconTrash size={13} />
                    </button>
                  </div>
                </div>

                {/* Delete confirmation panel */}
                {isDelete && (
                  <div className="mx-4 mb-3 border border-error/30 bg-error/5 p-3 space-y-2">
                    <p className="text-label-sm text-error font-mono">
                      This permanently deletes all domains, agents, and knowledge in <span className="font-semibold">{dept.name}</span>. Type the department name to confirm.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={deleteInput}
                        onChange={e => setDeleteInput(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && handleDelete(dept.slug, dept.name)}
                        placeholder={dept.name}
                        className="flex-1 bg-background border border-border px-2 py-1.5 text-body-sm text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-error transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => handleDelete(dept.slug, dept.name)}
                        disabled={deleteInput.trim().toLowerCase() !== dept.name.toLowerCase() || !!busy}
                        className="px-3 py-1.5 border border-error text-error text-body-sm hover:bg-error/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        {busy === dept.slug ? <IconLoader size={11} className="animate-spin" /> : "Delete"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border px-4 py-3 flex items-center justify-between gap-3">
          {error
            ? <p className="text-label-sm text-error font-mono flex-1 truncate">{error}</p>
            : <p className="text-label-sm text-foreground-dim flex-1">{visible.filter(d => !permanentlyDeleted.has(d.slug) && (statusMap[d.slug] ?? d.status) === "active").length} active</p>
          }
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-primary text-primary text-body-sm hover:bg-primary/5 transition-colors shrink-0"
          >
            <IconPlus size={11} />
            Add Vepartment
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Full sidebar content ──────────────────────────────────────────────────────

function SidebarContent({ onNavigate, onClose, onCollapse }: { onNavigate?: () => void; onClose?: () => void; onCollapse?: () => void }) {
  const { user, workspace, departments, domains } = useDashboard();
  const pathname   = usePathname();
  const router     = useRouter();
  // Auto-expand first department with domains
  const [expandedDept, setExpandedDept]     = useState<string | null>(() => {
    const firstWithDomains = departments.find(d => d.status === "active" && domains.some(dom => dom.department_id === d.id));
    return firstWithDomains?.slug ?? null;
  });
  const [showAddModal, setShowAddModal]     = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);

  const deployedCodes = domains.map(d => d.slug.toUpperCase());

  const userInitials = user.fullName
    .split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "U";

  const activeDepts   = departments.filter(d => d.status === "active");
  const inactiveDepts = departments.filter(d => d.status !== "active");

  const currentDeptSlug = departments.find(d =>
    pathname.startsWith(`/dashboard/${d.slug}`)
  )?.slug || null;

  return (
    <>
      {/* Workspace header */}
      <div className="flex items-center gap-2.5 px-5 h-14 border-b border-border shrink-0">
        <WorkspaceLogo name={workspace.name} logoUrl={workspace.logo_url} size={24} />
        <p className="text-body-sm text-foreground font-medium flex-1 truncate">{workspace.name}</p>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close sidebar" className="text-foreground-dim hover:text-foreground transition-colors shrink-0">
            <IconX size={13} />
          </button>
        ) : onCollapse ? (
          <button type="button" onClick={onCollapse} aria-label="Collapse sidebar" title="Collapse sidebar" className="text-foreground-dim hover:text-foreground transition-colors shrink-0">
            <IconChevronsLeft size={13} />
          </button>
        ) : (
          <IconChevronRight size={13} className="text-foreground-dim shrink-0" />
        )}
      </div>

      {/* Main nav */}
      <nav className="px-3 pt-4 pb-3 space-y-px border-b border-border">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 px-3 py-2 transition-colors",
                active
                  ? "bg-surface-raised text-foreground"
                  : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50",
              )}
            >
              <Icon size={14} strokeWidth={1.5} className="shrink-0" />
              <span className={cn("text-body-sm flex-1", active && "font-medium")}>{label}</span>
            </Link>
          );
        })}

        {/* System */}
        <div className="border-t border-border-subtle mt-2 pt-2">
          <p className="text-os-title-sm text-foreground-dim px-3 mb-1">SYSTEM</p>
          {SYSTEM_NAV.map(({ href, icon: Icon, label }) => {
            const active = pathname.startsWith(href);
            return (
              <Link key={href} href={href} onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 transition-colors",
                  active
                    ? "bg-surface-raised text-foreground"
                    : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50",
                )}
              >
                <Icon size={14} strokeWidth={1.5} className="shrink-0" />
                <span className={cn("text-body-sm flex-1", active && "font-medium")}>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Vepartments */}
      <div className="flex-1 px-3 pt-4 overflow-auto">
        <div className="flex items-center justify-between px-3 mb-3">
          <p className="text-os-title-sm text-foreground-dim">DEPARTMENTS</p>
          <button
            type="button"
            onClick={() => setShowManageModal(true)}
            className="text-foreground-dim hover:text-foreground transition-colors"
            title="Manage vepartments"
          >
            <IconSettings2 size={11} />
          </button>
        </div>

        {activeDepts.map(dept => {
          const Icon = DEPT_ICON_MAP[dept.slug] || IconLayers;
          const isCurrent  = currentDeptSlug === dept.slug;
          const isExpanded = expandedDept === dept.slug || isCurrent;
          const deptDomains = domains.filter(d => d.department_id === dept.id);

          return (
            <div key={dept.id}>
              <Link href={`/dashboard/${dept.slug}`} onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2.5 mb-px transition-colors",
                  isCurrent
                    ? "bg-surface-raised text-foreground"
                    : "text-foreground-muted hover:text-foreground hover:bg-surface-raised/50",
                )}
              >
                <Icon size={14} strokeWidth={1.5} className="shrink-0" />
                <span className="text-body-sm font-medium flex-1">{dept.name}</span>
                {deptDomains.length > 0 ? (
                  <button
                    onClick={e => { e.preventDefault(); e.stopPropagation(); setExpandedDept(isExpanded ? null : dept.slug); }}
                    className="shrink-0 text-foreground-dim hover:text-foreground"
                  >
                    <IconChevronDown size={11} className={cn("transition-transform", isExpanded && "rotate-180")} />
                  </button>
                ) : (
                  <div className="w-1.5 h-1.5 rounded-full bg-success shrink-0" />
                )}
              </Link>

              {isExpanded && deptDomains.length > 0 && (
                <div className="ml-3 pl-3 border-l border-border-subtle mb-1">
                  {deptDomains.map(dom => {
                    const domActive = pathname.includes(dom.slug);
                    return (
                      <Link key={dom.id} href={`/dashboard/${dept.slug}/${dom.slug}`} onClick={onNavigate}
                        className={cn(
                          "flex items-center gap-2 px-2 py-1.5 transition-colors",
                          domActive ? "text-foreground" : "text-foreground-muted hover:text-foreground",
                        )}
                      >
                        <IconLayers size={11} strokeWidth={1.5} className="shrink-0" />
                        <span className="text-body-sm truncate">{dom.name}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {inactiveDepts.length > 0 && (
          <div className="mt-2 px-3 py-1">
            <span className="text-label-sm text-foreground-dim">Not activated —</span>
            {inactiveDepts.map(dept => {
              const Icon = DEPT_ICON_MAP[dept.slug] || IconLayers;
              return (
                <div key={dept.id} className="flex items-center gap-1.5 py-1 opacity-40">
                  <Icon size={12} strokeWidth={1.5} className="text-foreground-dim" />
                  <span className="text-label-sm text-foreground-dim">{dept.name}</span>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-3 py-2.5 mt-1 w-full text-foreground-dim hover:text-foreground hover:bg-surface-raised transition-colors border border-dashed border-border"
        >
          <IconPlus size={12} className="shrink-0" />
          <span className="text-label-sm">Add new vepartment</span>
        </button>
      </div>

      {showAddModal && (
        <AddVepartmentModal
          deployedCodes={deployedCodes}
          onClose={() => setShowAddModal(false)}
          onDeployed={() => { router.refresh(); }}
        />
      )}

      {showManageModal && (
        <VepartmentsManageModal
          departments={[...activeDepts, ...inactiveDepts]}
          deployedCodes={deployedCodes}
          onClose={() => setShowManageModal(false)}
          onChanged={() => { router.refresh(); }}
        />
      )}

      {/* Footer */}
      <div className="shrink-0 border-t border-border px-4 py-3 flex items-center gap-2.5">
        <div className="w-5 h-5 flex items-center justify-center bg-surface-raised border border-border text-[9px] font-mono text-foreground-muted shrink-0">
          {userInitials}
        </div>
        <span className="text-label-sm text-foreground-muted truncate flex-1">{user.fullName}</span>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/auth" })}
          title="Sign out"
          className="text-foreground-dim hover:text-error transition-colors shrink-0"
        >
          <IconLogOut size={13} />
        </button>
      </div>
    </>
  );
}

// ── Mini sidebar (icon-only, for tablet/mobile) ───────────────────────────────

function MiniSidebar({ onExpand }: { onExpand: () => void }) {
  const { workspace, departments } = useDashboard();
  const pathname = usePathname();

  const MINI_NAV = [
    { href: "/dashboard",             icon: IconHome,       label: "Home",        active: pathname === "/dashboard" },
    { href: "/dashboard/approvals",   icon: IconThumbsUp,   label: "Approvals",   active: pathname.startsWith("/dashboard/approvals") },
    { href: "/dashboard/knowledge",   icon: IconBookOpen,   label: "Knowledge",   active: pathname.startsWith("/dashboard/knowledge") },
    { href: "/dashboard/settings",    icon: IconSettings,   label: "Settings",    active: pathname.startsWith("/dashboard/settings") },
  ];

  const activeDepts = departments.filter(d => d.status === "active");

  return (
    <aside className="w-12 shrink-0 flex flex-col bg-surface border-r border-border h-screen overflow-y-auto">
      {/* Logo */}
      <button
        type="button"
        onClick={onExpand}
        className="flex items-center justify-center h-14 border-b border-border shrink-0 hover:bg-surface-raised transition-colors"
      >
        <WorkspaceLogo name={workspace.name} logoUrl={workspace.logo_url} size={22} />
      </button>

      {/* Nav icons */}
      <nav className="flex flex-col items-center py-3 gap-px border-b border-border">
        {MINI_NAV.map(({ href, icon: Icon, label, active }) => (
          <Link
            key={href}
            href={href}
            title={label}
            className={cn(
              "w-9 h-9 flex items-center justify-center transition-colors",
              active
                ? "bg-surface-raised text-foreground"
                : "text-foreground-dim hover:text-foreground hover:bg-surface-raised/50",
            )}
          >
            <Icon size={14} strokeWidth={1.5} />
          </Link>
        ))}
      </nav>

      {/* Department dots */}
      <div className="flex flex-col items-center py-3 gap-2 flex-1">
        {activeDepts.map(dept => {
          const Icon = DEPT_ICON_MAP[dept.slug] || IconLayers;
          const isCurrent = pathname.startsWith(`/dashboard/${dept.slug}`);
          return (
            <Link
              key={dept.id}
              href={`/dashboard/${dept.slug}`}
              title={dept.name}
              className={cn(
                "w-9 h-9 flex items-center justify-center transition-colors",
                isCurrent
                  ? "bg-surface-raised text-foreground"
                  : "text-foreground-dim hover:text-foreground hover:bg-surface-raised/50",
              )}
            >
              <Icon size={14} strokeWidth={1.5} />
            </Link>
          );
        })}
      </div>

      {/* Expand button */}
      <button
        type="button"
        onClick={onExpand}
        title="Expand sidebar"
        className="w-9 h-9 mx-auto mb-3 flex items-center justify-center text-foreground-dim hover:text-foreground hover:bg-surface-raised transition-colors border border-border"
      >
        <IconChevronRight size={12} />
      </button>

      {/* Footer spacer */}
      <div className="shrink-0 border-t border-border py-2" />
    </aside>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

interface DashboardSidebarProps {
  defaultCollapsed?: boolean;
}

export function DashboardSidebar({ defaultCollapsed = false }: DashboardSidebarProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      {/* ── Desktop: full sidebar ──────────────────────────────────────────── */}
      {!collapsed ? (
        <aside className="w-[200px] shrink-0 hidden lg:flex flex-col bg-surface border-r border-border h-screen overflow-y-auto">
          <SidebarContent onCollapse={() => setCollapsed(true)} />
        </aside>
      ) : (
        <div className="hidden lg:block">
          <MiniSidebar onExpand={() => setCollapsed(false)} />
        </div>
      )}

      {/* ── Mobile/tablet: mini icon sidebar ──────────────────────────────── */}
      <div className="lg:hidden">
        <MiniSidebar onExpand={() => setExpanded(true)} />
      </div>

      {/* ── Mobile/tablet: expanded slide-over ────────────────────────────── */}
      {expanded && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-background/80"
            onClick={() => setExpanded(false)}
          />
          {/* Full sidebar panel */}
          <aside className="absolute left-0 top-0 bottom-0 w-[220px] flex flex-col bg-surface border-r border-border overflow-y-auto">
            <SidebarContent
              onNavigate={() => setExpanded(false)}
              onClose={() => setExpanded(false)}
            />
          </aside>
        </div>
      )}
    </>
  );
}
