"use client";

import { useState, useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  IconLoader, IconMessageSquare, IconTrash, IconPlus,
  IconChevronLeft, IconChevronRight, IconClock,
} from "@/components/icons";

interface Conversation {
  id: string;
  title: string;
  message_count: number;
  updated_at: string;
}

interface RunwayHistoryProps {
  domainSlug: string;
  domainColor: string;
  activeConvId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
}

export function RunwayHistory({
  domainSlug, domainColor, activeConvId,
  onSelectConversation, onNewConversation,
}: RunwayHistoryProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [minimized, setMinimized] = useState(false);

  // Auto-minimize on small screens
  useEffect(() => {
    if (window.innerWidth < 1280) setMinimized(true);
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch(`/api/chat/${domainSlug}`);
      if (res.ok) {
        const data = await res.json();
        setConversations(Array.isArray(data) ? data : []);
      }
    } catch { /* */ }
    finally { setLoading(false); }
  }, [domainSlug]);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  // Refresh when active conversation changes
  useEffect(() => { loadConversations(); }, [activeConvId, loadConversations]);

  async function deleteConversation(convId: string) {
    try {
      await fetch(`/api/chat/${domainSlug}?conversation_id=${convId}`, { method: "DELETE" });
      setConversations(prev => prev.filter(c => c.id !== convId));
      if (activeConvId === convId) onNewConversation();
    } catch { /* */ }
  }

  function timeAgo(dateStr: string): string {
    const ms = Date.now() - new Date(dateStr).getTime();
    const min = Math.floor(ms / 60000);
    if (min < 1) return "now";
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const days = Math.floor(hr / 24);
    return `${days}d`;
  }

  // ── Minimized rail ──
  if (minimized) {
    return (
      <aside className="hidden xl:flex w-10 border-l border-border bg-background flex-col items-center shrink-0">
        <button
          onClick={() => setMinimized(false)}
          className="w-10 h-10 grid place-items-center text-foreground-dim hover:text-foreground transition-colors border-b border-border"
          title="Show history"
        >
          <IconChevronLeft size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => { setMinimized(false); }}
          className="w-10 h-10 grid place-items-center text-foreground-dim hover:text-foreground-muted transition-colors"
          title="Chat history"
        >
          <IconClock size={14} strokeWidth={1.5} />
        </button>
        {conversations.length > 0 && (
          <span className="text-[9px] font-mono text-foreground-dim mt-1">{conversations.length}</span>
        )}
      </aside>
    );
  }

  return (
    <aside className="hidden xl:flex w-[260px] border-l border-border bg-background flex-col shrink-0">
      {/* Header */}
      <div className="flex items-center h-11 border-b border-border shrink-0">
        <button
          onClick={() => setMinimized(true)}
          className="w-11 h-11 grid place-items-center text-foreground-muted hover:text-foreground transition-colors shrink-0 border-r border-border"
          title="Minimize"
        >
          <IconChevronRight size={14} strokeWidth={1.5} />
        </button>
        <div className="flex-1 px-3">
          <span className="text-[11px] font-medium text-foreground">History</span>
          {conversations.length > 0 && (
            <span className="ml-1.5 text-[9px] font-mono text-foreground-dim">{conversations.length}</span>
          )}
        </div>
        <button
          onClick={onNewConversation}
          className="h-7 px-2.5 mr-2.5 flex items-center gap-1 text-foreground-muted hover:text-foreground border border-border hover:border-foreground-muted transition-colors text-[10px] font-mono"
          title="New conversation"
        >
          <IconPlus size={10} strokeWidth={1.5} />
          New
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <IconLoader size={14} strokeWidth={1.5} className="text-foreground-dim animate-spin" />
          </div>
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-4">
            <IconMessageSquare size={16} strokeWidth={1.5} className="text-foreground-dim mb-2" />
            <p className="text-[11px] text-foreground-dim text-center">
              No conversations yet. Start chatting in Runway to build execution history.
            </p>
          </div>
        ) : (
          <div className="py-1">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectConversation(conv.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelectConversation(conv.id); }}
                className={cn(
                  "w-full text-left px-4 py-3 transition-colors border-b border-border-subtle group cursor-pointer",
                  activeConvId === conv.id
                    ? "bg-surface-raised"
                    : "hover:bg-surface",
                )}
              >
                <div className="flex items-start gap-2">
                  <div
                    className="w-[5px] h-[5px] shrink-0 mt-1.5"
                    style={{ backgroundColor: activeConvId === conv.id ? domainColor : "#71717A" }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className={cn(
                      "text-[11px] truncate",
                      activeConvId === conv.id ? "text-foreground font-medium" : "text-foreground-muted",
                    )}>
                      {conv.title || "New conversation"}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] font-mono text-foreground-dim">
                        {conv.message_count} msg{conv.message_count !== 1 ? "s" : ""}
                      </span>
                      <span className="text-[9px] font-mono text-foreground-dim">
                        {timeAgo(conv.updated_at)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                    className="hidden group-hover:block p-1 text-foreground-dim hover:text-error transition-colors shrink-0"
                    title="Delete"
                  >
                    <IconTrash size={10} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
