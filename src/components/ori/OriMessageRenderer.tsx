"use client";

import React from "react";
import { cn } from "@/lib/utils";

// ── Inline renderer: **bold**, *italic*, `code` ────────────────────────────

function renderInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    const italicMatch = remaining.match(/(?<!\*)\*([^*]+?)\*(?!\*)/);
    const codeMatch = remaining.match(/`([^`]+)`/);

    const boldIdx = boldMatch?.index ?? Infinity;
    const italicIdx = italicMatch?.index ?? Infinity;
    const codeIdx = codeMatch?.index ?? Infinity;

    const minIdx = Math.min(boldIdx, italicIdx, codeIdx);
    if (minIdx === Infinity) { parts.push(remaining); break; }

    if (minIdx === boldIdx && boldMatch) {
      parts.push(remaining.slice(0, boldIdx));
      parts.push(<strong key={key++} className="text-foreground font-medium">{boldMatch[1]}</strong>);
      remaining = remaining.slice(boldIdx + boldMatch[0].length);
    } else if (minIdx === codeIdx && codeMatch) {
      parts.push(remaining.slice(0, codeIdx));
      parts.push(<code key={key++} className="text-[11px] font-mono text-primary/70 bg-primary/5 px-1 py-px">{codeMatch[1]}</code>);
      remaining = remaining.slice(codeIdx + codeMatch[0].length);
    } else if (minIdx === italicIdx && italicMatch) {
      parts.push(remaining.slice(0, italicIdx));
      parts.push(<em key={key++} className="text-foreground-muted italic">{italicMatch[1]}</em>);
      remaining = remaining.slice(italicIdx + italicMatch[0].length);
    }
  }

  return <>{parts}</>;
}

// ── Ori Message Renderer — clean markdown for COO output ────────────────────

export function OriMessageRenderer({ content }: { content: string }) {
  if (!content || !content.trim()) {
    return <p className="text-[12px] text-foreground-dim italic">No response.</p>;
  }

  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) { elements.push(<div key={i} className="h-1.5" />); continue; }

    // --- / === divider lines
    if (/^[-=]{3,}$/.test(trimmed)) {
      elements.push(<div key={i} className="h-px bg-border-subtle my-3" />);
      continue;
    }

    // ### Header (with optional emoji prefix like ### check Strengths)
    if (/^###\s/.test(trimmed)) {
      const text = trimmed.replace(/^###\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1");
      const isSuccess = /^[✓✅]/.test(text);
      const isWarning = /^[⚠⚠️]/.test(text);
      const isError = /^[❌✗]/.test(text);
      const color = isSuccess ? "bg-success" : isWarning ? "bg-warning" : isError ? "bg-error" : "bg-primary";
      const textColor = isSuccess ? "text-success" : isWarning ? "text-warning" : isError ? "text-error" : "text-foreground";
      const cleanText = text.replace(/^[✓✅⚠⚠️❌✗]\s*/, "");
      elements.push(
        <div key={i} className="mt-4 mb-1.5 first:mt-0 flex items-center gap-2">
          <div className={cn("w-0.5 h-4 shrink-0", color)} />
          <p className={cn("text-[10px] font-mono uppercase tracking-[0.08em]", textColor)}>{cleanText}</p>
        </div>
      );
      continue;
    }

    // ## Header
    if (/^##\s/.test(trimmed)) {
      const text = trimmed.replace(/^##\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1");
      elements.push(
        <div key={i} className="mt-5 mb-2 first:mt-0 flex items-center gap-2">
          <div className="w-0.5 h-5 bg-primary shrink-0" />
          <p className="text-[11px] font-mono text-primary uppercase tracking-[0.08em]">{text}</p>
        </div>
      );
      continue;
    }

    // # Header
    if (/^#\s/.test(trimmed)) {
      const text = trimmed.replace(/^#\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1");
      elements.push(<p key={i} className="text-[16px] text-foreground font-medium mt-4 mb-2 first:mt-0">{text}</p>);
      continue;
    }

    // Key: Value lines (Status: Active, Agents: 6, etc.)
    if (/^[A-Z][A-Za-z\s]{0,25}:\s+.+/.test(trimmed) && !trimmed.startsWith("http")) {
      const colonIdx = trimmed.indexOf(":");
      const label = trimmed.slice(0, colonIdx).trim();
      const value = trimmed.slice(colonIdx + 1).trim();
      if (label.length <= 25 && !label.includes(" ")) {
        elements.push(
          <div key={i} className="flex items-baseline gap-2 py-0.5">
            <span className="text-[9px] font-mono text-foreground-dim uppercase tracking-[0.06em] shrink-0 w-20">{label}</span>
            <span className="text-[12px] text-foreground leading-relaxed">{renderInline(value)}</span>
          </div>
        );
        continue;
      }
    }

    // Numbered list
    if (/^\d+\.\s/.test(trimmed)) {
      const num = trimmed.match(/^(\d+)/)?.[1];
      const rest = trimmed.replace(/^\d+\.\s*/, "");
      const isTitle = /\*\*/.test(rest) || /\(/.test(rest);
      elements.push(
        <div key={i} className={cn("flex gap-2.5", isTitle ? "mt-4 first:mt-0" : "mt-1 first:mt-0")}>
          <span className={cn("text-[10px] font-mono text-primary shrink-0 w-4 text-right", isTitle ? "mt-[3px] font-bold" : "mt-[2px]")}>{num}.</span>
          <span className={cn(isTitle ? "text-[13px] text-foreground font-medium" : "text-[12px] text-foreground-muted", "leading-relaxed")}>{renderInline(rest)}</span>
        </div>
      );
      continue;
    }

    // Bullet
    if (/^[-•◆*▸]\s/.test(trimmed) && !/^-{2,}/.test(trimmed)) {
      const text = trimmed.replace(/^[-•◆*▸]\s*/, "");
      elements.push(
        <div key={i} className="flex gap-2.5 pl-1 py-0.5">
          <div className="w-1 h-1 bg-primary/50 shrink-0 mt-[7px]" />
          <span className="text-[12px] text-foreground-muted leading-relaxed">{renderInline(text)}</span>
        </div>
      );
      continue;
    }

    // Table row |col|col|
    if (/^\|.+\|$/.test(trimmed)) {
      if (/^\|[\s\-:]+\|$/.test(trimmed)) continue;
      const cells = trimmed.split("|").filter(Boolean).map(c => c.trim());
      const nextLine = lines[i + 1]?.trim() ?? "";
      const isHeader = /^\|[\s\-:]+\|$/.test(nextLine);
      elements.push(
        <div key={i} className={cn("flex gap-3 py-1.5", isHeader ? "border-b border-border-subtle mt-2" : "border-b border-border-subtle/30")}>
          {cells.map((cell, ci) => (
            <span key={ci} className={cn(
              "flex-1 min-w-0",
              isHeader ? "text-[9px] font-mono text-foreground-dim uppercase tracking-[0.08em]" : ci === 0 ? "text-[11px] text-foreground font-medium" : "text-[11px] text-foreground-muted",
            )}>{renderInline(cell)}</span>
          ))}
        </div>
      );
      continue;
    }

    // Status lines
    if (/^[✅✓]\s/.test(trimmed)) {
      elements.push(<div key={i} className="flex items-start gap-2 py-0.5"><div className="w-[5px] h-[5px] bg-success shrink-0 mt-[6px]" /><span className="text-[12px] text-foreground-muted leading-relaxed">{renderInline(trimmed.replace(/^[✅✓]\s*/, ""))}</span></div>);
      continue;
    }
    if (/^[⚠️⚠]\s/.test(trimmed)) {
      elements.push(<div key={i} className="flex items-start gap-2 py-0.5"><div className="w-[5px] h-[5px] bg-warning shrink-0 mt-[6px]" /><span className="text-[12px] text-foreground-muted leading-relaxed">{renderInline(trimmed.replace(/^[⚠️⚠]\s*/, ""))}</span></div>);
      continue;
    }
    if (/^[❌✗]\s/.test(trimmed)) {
      elements.push(<div key={i} className="flex items-start gap-2 py-0.5"><div className="w-[5px] h-[5px] bg-error shrink-0 mt-[6px]" /><span className="text-[12px] text-foreground-muted leading-relaxed">{renderInline(trimmed.replace(/^[❌✗]\s*/, ""))}</span></div>);
      continue;
    }

    // Callout lines
    if (/^(Assessment|Next step|Next action|Why|Note|Important|Recommendation)s?:/i.test(trimmed)) {
      elements.push(
        <div key={i} className="mt-2 border-l-2 border-primary/30 pl-3 py-1">
          <span className="text-[12px] text-foreground leading-relaxed">{renderInline(trimmed)}</span>
        </div>
      );
      continue;
    }

    // Plain text
    elements.push(<p key={i} className="text-[12px] text-foreground-muted leading-relaxed">{renderInline(trimmed)}</p>);
  }

  return <div className="space-y-0">{elements}</div>;
}
