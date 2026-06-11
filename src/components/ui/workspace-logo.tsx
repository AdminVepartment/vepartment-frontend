"use client";

import { cn } from "@/lib/utils";

interface WorkspaceLogoProps {
  name: string;
  logoUrl?: string | null;
  size?: number;
  className?: string;
}

/**
 * Shows workspace logo if uploaded, otherwise shows initials.
 * Uses img tag instead of next/image to support data URLs.
 */
export function WorkspaceLogo({ name, logoUrl, size = 24, className }: WorkspaceLogoProps) {
  const initials = name
    .split(" ")
    .map(w => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "W";

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        width={size}
        height={size}
        className={cn("shrink-0 object-contain", className)}
      />
    );
  }

  return (
    <div
      className={cn("flex items-center justify-center shrink-0 border border-border bg-surface-raised font-mono text-foreground-muted", className)}
      style={{ width: size, height: size, fontSize: size * 0.35 }}
    >
      {initials}
    </div>
  );
}
