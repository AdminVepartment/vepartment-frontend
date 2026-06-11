"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { IconLoader, IconMessage, IconClock, IconRefresh } from "@/components/icons";
import { Logo } from "@/components/ui/logo";
import Link from "next/link";

// ── Types ────────────────────────────────────────────────────────────────────

interface SessionMeta {
  id: string;
  title: string;
  messageCount: number;
  firstTimestamp: string;
  modifiedAt: string;
  sizeBytes: number;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) +
    " " + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function DevSessionsPage() {
  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [search, setSearch] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  async function loadSessions() {
    setLoadingSessions(true);
    try {
      const res = await fetch("/api/dev/sessions");
      const data = await res.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch {
      setSessions([]);
    } finally {
      setLoadingSessions(false);
    }
  }

  useEffect(() => { loadSessions(); }, []);

  async function openSession(id: string) {
    if (activeId === id) return;
    setActiveId(id);
    setMessages([]);
    setLoadingMessages(true);
    try {
      const res = await fetch(`/api/dev/sessions/${id}`);
      const data = await res.json();
      setMessages(data.messages || []);
    } catch {
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }

  const filtered = sessions.filter((s) =>
    s.title.toLowerCase().includes(search.toLowerCase())
  );

  const activeSession = sessions.find((s) => s.id === activeId);

  return (
    <div className="min-h-screen bg-background flex flex-col" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 h-12 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <Logo size={20} withText />
          <span className="text-foreground-dim text-[10px] tracking-[0.12em] uppercase border-l border-border pl-3">
            Dev Sessions
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/dev/chat" className="text-[9px] text-foreground-dim hover:text-foreground tracking-[0.1em] uppercase transition-colors">
            → Dev Chat
          </Link>
          <button
            onClick={loadSessions}
            className="flex items-center gap-1.5 text-[9px] text-foreground-dim hover:text-foreground tracking-[0.1em] uppercase transition-colors"
          >
            <IconRefresh size={10} strokeWidth={1.5} />
            Refresh
          </button>
          <span className="text-[9px] text-foreground-dim tracking-[0.1em] uppercase">
            Claude Code · Local history
          </span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-72 shrink-0 border-r border-border flex flex-col bg-surface">
          {/* Search */}
          <div className="px-3 py-2.5 border-b border-border">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sessions..."
              className="w-full bg-background border border-border px-2.5 py-1.5 text-[11px] text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center justify-between px-3 py-2 border-b border-border">
            <span className="text-[9px] uppercase tracking-[0.12em] text-foreground-dim">
              {filtered.length} session{filtered.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingSessions ? (
              <div className="flex items-center justify-center h-24">
                <IconLoader size={14} strokeWidth={1.5} className="text-foreground-dim animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-24 gap-1 text-foreground-dim">
                <p className="text-[10px]">No sessions found</p>
              </div>
            ) : (
              filtered.map((s) => (
                <button
                  key={s.id}
                  onClick={() => openSession(s.id)}
                  className={cn(
                    "w-full text-left px-3 py-3 border-b border-border transition-colors",
                    s.id === activeId
                      ? "bg-surface-raised border-l-2 border-l-primary"
                      : "hover:bg-surface-raised border-l-2 border-l-transparent"
                  )}
                >
                  <p className="text-[11px] text-foreground leading-snug line-clamp-2 mb-1.5">
                    {s.title}
                  </p>
                  <div className="flex items-center gap-3 text-[9px] text-foreground-dim">
                    <span className="flex items-center gap-1">
                      <IconMessage size={9} strokeWidth={1.5} />
                      {s.messageCount}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconClock size={9} strokeWidth={1.5} />
                      {fmtDate(s.modifiedAt)}
                    </span>
                    <span>{fmtSize(s.sizeBytes)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Message view */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Session header */}
          {activeSession && (
            <div className="flex items-center justify-between px-5 py-3 border-b border-border bg-surface shrink-0">
              <div>
                <p className="text-[11px] text-foreground leading-snug">{activeSession.title}</p>
                <p className="text-[9px] text-foreground-dim mt-0.5">
                  {activeSession.messageCount} messages · {fmtDate(activeSession.modifiedAt)} · {fmtSize(activeSession.sizeBytes)}
                </p>
              </div>
              <span className="text-[9px] text-foreground-dim font-mono tracking-[0.06em]">
                {activeSession.id.slice(0, 8)}
              </span>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {!activeId && (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-foreground-dim">
                <p className="text-[11px] tracking-[0.1em] uppercase">Select a session</p>
                <p className="text-[10px]">Your Claude Code conversations are stored here</p>
              </div>
            )}

            {loadingMessages && (
              <div className="flex items-center justify-center h-32">
                <IconLoader size={16} strokeWidth={1.5} className="text-foreground-dim animate-spin" />
              </div>
            )}

            {!loadingMessages && messages.map((msg) => (
              <div key={msg.id} className={cn("flex gap-3", msg.role === "user" ? "justify-end" : "justify-start")}>
                {msg.role === "assistant" && (
                  <div className="w-6 h-6 shrink-0 flex items-center justify-center border border-primary/30 bg-primary/5 mt-1 text-[9px] text-primary font-bold tracking-tight">
                    CC
                  </div>
                )}

                <div className={cn(
                  "max-w-[78%] px-4 py-3 text-[12px] leading-relaxed",
                  msg.role === "user"
                    ? "bg-surface-raised border border-border text-foreground"
                    : "bg-background border border-border-subtle text-foreground"
                )}>
                  <pre className="whitespace-pre-wrap font-[inherit] text-[12px] leading-relaxed">
                    {msg.content}
                  </pre>
                  {msg.timestamp && (
                    <span className="block text-[9px] text-foreground-dim mt-2 tracking-[0.06em]">
                      {fmtDate(msg.timestamp)}
                    </span>
                  )}
                </div>

                {msg.role === "user" && (
                  <div className="w-6 h-6 shrink-0 flex items-center justify-center border border-border bg-surface-raised mt-1 text-[9px] text-foreground-muted font-bold">
                    ME
                  </div>
                )}
              </div>
            ))}

            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>
    </div>
  );
}
