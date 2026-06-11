"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { IconPlus, IconTrash, IconSend, IconLoader, IconEdit, IconCheck, IconX } from "@/components/icons";
import { Logo } from "@/components/ui/logo";
import Link from "next/link";

// ── Types ────────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  ts: number;
}

interface Session {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

// ── Storage ──────────────────────────────────────────────────────────────────

const STORAGE_KEY = "vepartment_dev_chat_sessions";
const ACTIVE_KEY  = "vepartment_dev_chat_active";

function loadSessions(): Session[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveSessions(sessions: Session[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function newSession(): Session {
  return {
    id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: "New session",
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

// ── Formatting ───────────────────────────────────────────────────────────────

function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function fmtDate(ts: number) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d}d ago`;
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function DevChatPage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const stored = loadSessions();
    const lastActive = localStorage.getItem(ACTIVE_KEY);
    if (stored.length > 0) {
      setSessions(stored);
      setActiveId(lastActive && stored.find((s) => s.id === lastActive) ? lastActive : stored[0].id);
    } else {
      const first = newSession();
      setSessions([first]);
      setActiveId(first.id);
      saveSessions([first]);
    }
  }, []);

  // Persist active session id
  useEffect(() => {
    if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
  }, [activeId]);

  const activeSession = sessions.find((s) => s.id === activeId) ?? null;

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [activeSession?.messages, scrollToBottom]);
  useEffect(() => { inputRef.current?.focus(); }, [activeId]);

  function updateSession(id: string, patch: Partial<Session>) {
    setSessions((prev) => {
      const updated = prev.map((s) => s.id === id ? { ...s, ...patch, updatedAt: Date.now() } : s);
      saveSessions(updated);
      return updated;
    });
  }

  function createSession() {
    const s = newSession();
    setSessions((prev) => {
      const next = [s, ...prev];
      saveSessions(next);
      return next;
    });
    setActiveId(s.id);
  }

  function deleteSession(id: string) {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (next.length === 0) {
        const fresh = newSession();
        saveSessions([fresh]);
        setActiveId(fresh.id);
        return [fresh];
      }
      saveSessions(next);
      if (activeId === id) setActiveId(next[0].id);
      return next;
    });
  }

  function startRename(session: Session) {
    setEditingId(session.id);
    setEditTitle(session.title);
  }

  function commitRename() {
    if (editingId && editTitle.trim()) {
      updateSession(editingId, { title: editTitle.trim() });
    }
    setEditingId(null);
  }

  async function send() {
    const text = input.trim();
    if (!text || loading || !activeSession) return;

    const userMsg: Message = { id: `u_${Date.now()}`, role: "user", content: text, ts: Date.now() };

    const updatedMessages = [...activeSession.messages, userMsg];
    const autoTitle = activeSession.messages.length === 0
      ? text.slice(0, 48) + (text.length > 48 ? "…" : "")
      : activeSession.title;

    updateSession(activeSession.id, { messages: updatedMessages, title: autoTitle });
    setInput("");
    setLoading(true);

    try {
      // Route through domain chat API (default domain)
      const res = await fetch("/api/chat/brand-identity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, conversation_id: activeSession.id }),
      });

      const ndjson = await res.text();
      const lines = ndjson.split("\n").filter(Boolean);
      let replyContent = "";
      for (const line of lines) {
        try {
          const ev = JSON.parse(line);
          if (ev.type === "TEXT" && ev.data?.text) replyContent += ev.data.text;
          else if (ev.type === "RESPONSE" && ev.data?.text) replyContent = ev.data.text;
          else if (ev.__foundationResult) replyContent = ev.__foundationResult.response ?? replyContent;
        } catch { /* skip */ }
      }
      if (!replyContent) replyContent = "No response.";

      const assistantMsg: Message = { id: `a_${Date.now()}`, role: "assistant", content: replyContent, ts: Date.now() };
      updateSession(activeSession.id, { messages: [...updatedMessages, assistantMsg] });
    } catch {
      const errMsg: Message = { id: `e_${Date.now()}`, role: "assistant", content: "⚠ Connection error. Check your API configuration.", ts: Date.now() };
      updateSession(activeSession.id, { messages: [...updatedMessages, errMsg] });
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 h-12 border-b border-border shrink-0">
        <div className="flex items-center gap-3">
          <Logo size={20} withText />
          <span className="text-foreground-dim text-[10px] tracking-[0.12em] uppercase border-l border-border pl-3">
            Dev Chat
          </span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/dev/sessions" className="text-[9px] text-foreground-dim hover:text-foreground tracking-[0.1em] uppercase transition-colors">
            → Claude Code History
          </Link>
          <span className="text-[9px] text-foreground-dim tracking-[0.1em] uppercase">
            Local · Dev chat
          </span>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-56 shrink-0 border-r border-border flex flex-col bg-surface">
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
            <span className="text-[9px] uppercase tracking-[0.12em] text-foreground-dim">Sessions</span>
            <button
              onClick={createSession}
              className="w-5 h-5 flex items-center justify-center text-foreground-dim hover:text-foreground transition-colors"
              title="New session"
            >
              <IconPlus size={12} strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-1">
            {sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => setActiveId(s.id)}
                className={cn(
                  "group flex items-start gap-2 px-3 py-2 cursor-pointer transition-colors",
                  s.id === activeId
                    ? "bg-surface-raised border-l-2 border-l-primary"
                    : "hover:bg-surface-raised border-l-2 border-l-transparent"
                )}
              >
                <div className="flex-1 min-w-0">
                  {editingId === s.id ? (
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        autoFocus
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") setEditingId(null); }}
                        className="flex-1 min-w-0 bg-background border border-primary/50 px-1 text-[11px] text-foreground outline-none"
                      />
                      <button onClick={commitRename} className="text-primary hover:text-primary/80"><IconCheck size={10} strokeWidth={2} /></button>
                      <button onClick={() => setEditingId(null)} className="text-foreground-dim hover:text-foreground"><IconX size={10} strokeWidth={2} /></button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-foreground leading-tight truncate">{s.title}</p>
                  )}
                  <p className="text-[9px] text-foreground-dim mt-0.5">
                    {s.messages.length} msg · {fmtDate(s.updatedAt)}
                  </p>
                </div>

                {editingId !== s.id && (
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-0.5">
                    <button
                      onClick={(e) => { e.stopPropagation(); startRename(s); }}
                      className="w-4 h-4 flex items-center justify-center text-foreground-dim hover:text-foreground"
                      title="Rename"
                    >
                      <IconEdit size={9} strokeWidth={1.5} />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                      className="w-4 h-4 flex items-center justify-center text-foreground-dim hover:text-error"
                      title="Delete"
                    >
                      <IconTrash size={9} strokeWidth={1.5} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </aside>

        {/* Chat area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
            {activeSession && activeSession.messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-foreground-dim">
                <p className="text-[11px] tracking-[0.1em] uppercase">Start a new conversation</p>
                <p className="text-[10px] text-foreground-dim">Shift+Enter for new line · Enter to send</p>
              </div>
            )}

            {activeSession?.messages.map((msg) => (
              <div key={msg.id} className={cn("flex gap-3", msg.role === "user" ? "justify-end" : "justify-start")}>
                {msg.role === "assistant" && (
                  <div className="w-5 h-5 shrink-0 flex items-center justify-center border border-primary/30 bg-primary/5 mt-1 text-[9px] text-primary font-bold">
                    AI
                  </div>
                )}
                <div className={cn(
                  "max-w-[75%] px-4 py-2.5 text-[12px] leading-relaxed whitespace-pre-wrap",
                  msg.role === "user"
                    ? "bg-surface-raised border border-border text-foreground"
                    : "bg-background border border-border-subtle text-foreground"
                )}>
                  {msg.content}
                  <span className="block text-[9px] text-foreground-dim mt-1.5 tracking-[0.06em]">
                    {fmtTime(msg.ts)}
                  </span>
                </div>
                {msg.role === "user" && (
                  <div className="w-5 h-5 shrink-0 flex items-center justify-center border border-border bg-surface-raised mt-1 text-[9px] text-foreground-muted font-bold">
                    ME
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex gap-3 justify-start">
                <div className="w-5 h-5 shrink-0 flex items-center justify-center border border-primary/30 bg-primary/5 mt-1 text-[9px] text-primary font-bold">
                  AI
                </div>
                <div className="bg-background border border-border-subtle px-4 py-2.5">
                  <IconLoader size={12} strokeWidth={1.5} className="text-foreground-dim animate-spin" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-border px-4 py-3 shrink-0 flex gap-3 items-end bg-surface">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              rows={1}
              placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
              className="flex-1 bg-background border border-border px-3 py-2 text-[12px] text-foreground placeholder:text-foreground-dim focus:outline-none focus:border-primary disabled:opacity-50 resize-none overflow-hidden"
              style={{ minHeight: 36, maxHeight: 140 }}
              onInput={(e) => {
                const el = e.currentTarget;
                el.style.height = "auto";
                el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
              }}
            />
            <button
              onClick={send}
              disabled={loading || !input.trim()}
              className={cn(
                "w-9 h-9 flex items-center justify-center shrink-0 transition-colors border",
                input.trim() && !loading
                  ? "border-primary text-primary hover:bg-primary/10"
                  : "border-border text-foreground-dim opacity-40 cursor-not-allowed"
              )}
            >
              <IconSend size={14} strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
