"use client";

import { cn } from "@/lib/utils";
import "./logo-motion.css";

// ── Vepartment Logo Motion ──────────────────────────────────────────────────
// Animated logo with multiple variants for different contexts.
//
// Reveal variants (play once):
//   full     — 2.5s, enter + pulse + lock + wordmark
//   quick    — 1.2s, enter + lock + wordmark (no pulse)
//   icon     — 0.8s, mark only, no wordmark
//   stagger  — 3.0s, quadrants enter one at a time
//   scale    — 2.8s, quadrants scale-in stagger
//   diagonal — 2.6s, TL→BR sweep
//   reverse  — 3.0s, counter-clockwise from BR
//   converge — 2.6s, slide in from far corners
//
// Loop variants (infinite):
//   loop-cycle  — 2.0s, quadrants brighten in sequence
//   loop-breath — 2.4s, whole mark pulses
//   loop-trace  — 2.4s, high-contrast scanner
//   loop-snake  — 2.0s, bright pair rotates

type RevealVariant = "full" | "quick" | "icon" | "stagger" | "scale" | "diagonal" | "reverse" | "converge";
type LoopVariant = "loop-cycle" | "loop-breath" | "loop-trace" | "loop-snake";
type Variant = RevealVariant | LoopVariant;

interface LogoMotionProps {
  variant?: Variant;
  size?: number;
  label?: string;
  dark?: boolean;
  className?: string;
  playKey?: number;
}

const VEP_FG_LIGHT = "hsl(var(--foreground))";
const VEP_FG_DARK = "hsl(var(--background))";

function VepartmentMark({ size = 240, color }: { size: number; color: string }) {
  return (
    <svg
      className="vep-mark"
      viewBox="0 0 215.65 209.7"
      width={size}
      height={size * (209.7 / 215.65)}
      xmlns="http://www.w3.org/2000/svg"
      fill={color}
      aria-hidden="true"
    >
      <polygon className="vep-mark__chevron" points="73.95 0 47.48 47.94 21 0 0 0 47.48 85.96 94.96 0 73.95 0" />
      <path className="vep-mark__square" d="M145.41,17.46h49.03v49.04h-49.03V17.46ZM128.39,83.51h83.08V.44h-83.08v83.08Z" />
      <g className="vep-mark__dots">
        <path d="M18.6,119.31c-8.66,0-15.7,7.04-15.7,15.69s7.04,15.69,15.7,15.69,15.69-7.04,15.69-15.69-7.04-15.69-15.69-15.69Z" />
        <path d="M76.36,119.31c-8.65,0-15.69,7.04-15.69,15.69s7.04,15.69,15.69,15.69,15.7-7.04,15.7-15.69-7.04-15.69-15.7-15.69Z" />
        <path d="M18.59,176.35c-8.65,0-15.69,7.04-15.69,15.69s7.04,15.69,15.69,15.69,15.7-7.04,15.7-15.69-7.04-15.69-15.7-15.69Z" />
        <path d="M76.36,176.35c-8.65,0-15.69,7.04-15.69,15.69s7.04,15.69,15.69,15.69,15.7-7.04,15.7-15.69-7.04-15.69-15.7-15.69Z" />
      </g>
      <path className="vep-mark__ring" d="M143.01,163.98c0,14.84,12.07,26.92,26.92,26.92s26.92-12.07,26.92-26.92-12.07-26.92-26.92-26.92-26.92,12.07-26.92,26.92M124.21,163.98c0-25.21,20.51-45.73,45.73-45.73s45.72,20.51,45.72,45.73-20.51,45.72-45.72,45.72-45.73-20.51-45.73-45.72" />
    </svg>
  );
}

export function LogoMotion({
  variant = "full",
  size = 240,
  label = "VEPARTMENT",
  dark = false,
  className,
  playKey = 0,
}: LogoMotionProps) {
  const showWordmark = variant !== "icon";
  const fg = dark ? VEP_FG_DARK : VEP_FG_LIGHT;

  return (
    <div
      key={playKey}
      className={cn(
        `vep-reveal vep-reveal--${variant}`,
        dark && "vep-reveal--on-light",
        className,
      )}
      style={{ "--mark-size": `${size}px`, "--vep-fg": fg } as React.CSSProperties}
    >
      <VepartmentMark size={size} color={fg} />
      {showWordmark && (
        <div className="vep-reveal__wordmark" aria-label={label}>{label}</div>
      )}
    </div>
  );
}
