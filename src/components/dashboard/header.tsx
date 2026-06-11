"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconSearch, IconSun, IconMoon, IconBot, IconBookOpen, IconTarget, IconLayers, IconMenu, IconLogOut, IconSettings } from "@/components/icons";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";
import { useDashboard } from "@/app/dashboard/dashboard-context";
import { useTheme } from "@/lib/theme-store";
import { useNotifications } from "@/lib/notification-store";
import { NotificationCenter, NotificationBell } from "@/components/notifications/NotificationCenter";
import { WorkspaceLogo } from "@/components/ui/workspace-logo";
import { UsageBadge } from "@/components/dashboard/usage-badge";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Breadcrumb {
  label: string;
  href?: string;
}

interface DashboardHeaderProps {
  breadcrumbs?: Breadcrumb[];
  onMenuToggle?: () => void;
}

// ── Date helper ───────────────────────────────────────────────────────────────

function useFormattedDate() {
  const [date, setDate] = useState("");
  useEffect(() => {
    setDate(new Date().toLocaleDateString("en-US", {
      weekday: "long", year: "numeric", month: "long", day: "numeric",
    }));
  }, []);
  return date;
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DashboardHeader({ breadcrumbs, onMenuToggle }: DashboardHeaderProps) {
  const { user, workspace } = useDashboard();
  const { resolved: currentTheme, toggle: toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const formattedDate = useFormattedDate();

  // Close user menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setShowUserMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const userInitials = user.fullName
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "U";

  return (
    <>
      {/* Mobile header */}
      <header className="lg:hidden h-14 shrink-0 flex items-center gap-3 px-4 border-b border-border bg-surface">
        {onMenuToggle && (
          <button onClick={onMenuToggle} aria-label="Open menu" className="w-8 h-8 flex items-center justify-center text-foreground-dim hover:text-foreground transition-colors -ml-1">
            <IconMenu size={16} strokeWidth={1.5} />
          </button>
        )}
        <WorkspaceLogo name={workspace.name} logoUrl={workspace.logo_url} size={22} />
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <div className="flex items-center gap-1 flex-1 min-w-0 overflow-hidden">
            {breadcrumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-1 shrink-0">
                {i > 0 && <span className="text-label-sm text-foreground-dim">/</span>}
                {crumb.href ? (
                  <Link href={crumb.href} className="text-label-sm text-foreground-dim font-mono hover:text-foreground-muted transition-colors">{crumb.label}</Link>
                ) : (
                  <span className="text-label-sm text-foreground font-mono font-medium">{crumb.label}</span>
                )}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-body-sm text-foreground font-medium flex-1">{workspace.name}</span>
        )}
        <UsageBadge />
        <button onClick={toggleTheme} className="w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors">
          {currentTheme === "dark" ? <IconSun size={13} /> : <IconMoon size={13} />}
        </button>
        <NotificationBell unreadCount={unreadCount} onClick={() => setShowNotifications(true)} />
        <UserMenu
          userInitials={userInitials}
          userName={user.fullName}
          open={showUserMenu}
          onToggle={() => setShowUserMenu(v => !v)}
          containerRef={userMenuRef}
        />
      </header>

      {/* Desktop header */}
      <header className="hidden lg:flex h-14 shrink-0 items-center gap-4 px-10 border-b border-border bg-surface">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <div className="flex items-center gap-2 flex-1">
            {breadcrumbs.map((crumb, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 && <span className="text-label-sm text-foreground-dim">/</span>}
                {crumb.href ? (
                  <Link href={crumb.href} className="text-label-sm text-foreground-dim font-mono hover:text-foreground-muted transition-colors">{crumb.label}</Link>
                ) : (
                  <span className="text-label-sm text-foreground font-mono font-medium">{crumb.label}</span>
                )}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-label-sm text-foreground-dim font-mono flex-1">{formattedDate}</span>
        )}
        <SearchBox />
        <UsageBadge />
        <button onClick={toggleTheme} aria-label={currentTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"} className="w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted transition-colors" title={currentTheme === "dark" ? "Switch to light" : "Switch to dark"}>
          {currentTheme === "dark" ? <IconSun size={13} /> : <IconMoon size={13} />}
        </button>
        <NotificationBell unreadCount={unreadCount} onClick={() => setShowNotifications(true)} />
        <UserMenu
          userInitials={userInitials}
          userName={user.fullName}
          open={showUserMenu}
          onToggle={() => setShowUserMenu(v => !v)}
          containerRef={userMenuRef}
        />
      </header>

      {/* Notification panel */}
      <NotificationCenter open={showNotifications} onClose={() => setShowNotifications(false)} />
    </>
  );
}

// ── User Menu ────────────────────────────────────────────────────────────────

function UserMenu({
  userInitials,
  userName,
  open,
  onToggle,
  containerRef,
}: {
  userInitials: string;
  userName: string;
  open: boolean;
  onToggle: () => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="w-6 h-6 flex items-center justify-center bg-surface-raised border border-border text-[9px] font-mono text-foreground-muted hover:text-foreground transition-colors"
      >
        {userInitials}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 w-48 border border-border bg-surface z-50">
          <div className="px-3 py-2.5 border-b border-border-subtle">
            <p className="text-body-sm text-foreground font-medium truncate">{userName}</p>
          </div>
          <Link
            href="/dashboard/settings"
            onClick={onToggle}
            className="flex items-center gap-2.5 px-3 py-2 text-body-sm text-foreground-muted hover:text-foreground hover:bg-surface-raised transition-colors w-full"
          >
            <IconSettings size={13} strokeWidth={1.5} />
            Settings
          </Link>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/auth" })}
            className="flex items-center gap-2.5 px-3 py-2 text-body-sm text-foreground-muted hover:text-error hover:bg-surface-raised transition-colors w-full border-t border-border-subtle"
          >
            <IconLogOut size={13} strokeWidth={1.5} />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

// ── Search Box ──────────────────────────────────────────────────────────────

interface SearchResult { type: string; id: string; title: string; subtitle: string; href?: string }

const SEARCH_ICONS: Record<string, typeof IconSearch> = {
  domain: IconTarget,
  agent: IconBot,
  knowledge: IconBookOpen,
  asset: IconLayers,
};

function SearchBox() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const search = useCallback(async (q: string) => {
    if (q.length < 2) { setResults([]); return; }
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.results ?? []);
        setOpen(true);
      }
    } catch { /* ignore */ }
  }, []);

  const handleChange = (val: string) => {
    setQuery(val);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(val), 300);
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={containerRef} className="relative w-48">
      <IconSearch size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-foreground-dim z-10" />
      <input
        aria-label="Search"
        value={query}
        onChange={e => handleChange(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        className="w-full h-7 bg-background border border-border pl-7 pr-3 text-xs font-mono placeholder:text-foreground-dim focus:outline-none focus:border-foreground-muted"
        placeholder="Search…"
      />
      {open && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 border border-border bg-surface shadow-lg z-50 max-h-64 overflow-y-auto">
          {results.map(r => {
            const Icon = SEARCH_ICONS[r.type] ?? IconSearch;
            return (
              <button
                key={`${r.type}-${r.id}`}
                onClick={() => { setOpen(false); setQuery(""); router.push(r.href ?? `/dashboard/knowledge`); }}
                className="w-full text-left px-3 py-2 hover:bg-surface-raised transition-colors flex items-center gap-2.5 border-b border-border-subtle last:border-0"
              >
                <Icon size={11} className="text-foreground-dim shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] text-foreground truncate">{r.title}</p>
                  <p className="text-[9px] font-mono text-foreground-dim">{r.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
