"use client";

import { useEffect, useCallback } from "react";
import { IconX } from "@/components/icons";

interface OverlayPanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function OverlayPanel({ open, onClose, title, children }: OverlayPanelProps) {
  const handleEscape = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  }, [onClose]);

  useEffect(() => {
    if (open) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [open, handleEscape]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/60"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="relative w-full max-w-[640px] h-full bg-surface border-l border-border flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between h-12 px-5 border-b border-border">
          <span className="text-os-title-md text-foreground-muted">{title}</span>
          <button
            onClick={onClose}
            className="w-7 h-7 grid place-items-center text-foreground-dim hover:text-foreground hover:bg-surface-raised transition-colors"
          >
            <IconX size={14} strokeWidth={1.5} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
