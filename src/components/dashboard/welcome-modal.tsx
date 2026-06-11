"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { IconArrowRight, IconX } from "@/components/icons";

// ── Types ───────────────────────────────────────────────────────────────

interface WelcomeStep {
  tag: string;
  title: string;
  body: string;
  accent?: string;
}

interface WelcomeModalProps {
  storageKey: string;
  steps: WelcomeStep[];
  cta: { label: string; href: string };
  force?: boolean;
}

// ── Ori morphing face ───────────────────────────────────────────────────

interface FaceState {
  lb: [number, number, number, number];
  rb: [number, number, number, number];
  le: [number, number, number, number];
  re: [number, number, number, number];
  m1: [number, number, number, number];
  m2: [number, number, number, number];
}

const FACES: FaceState[] = [
  { lb: [9,9.5,11,10], rb: [13,10.5,15,10.5], le: [9.5,10.5,1.5,1.5], re: [13,11,1.5,1.5], m1: [11,13.5,13,13.5], m2: [11,15.5,13,15.5] },
  { lb: [9,10.5,11,10.5], rb: [13,10,15,9.5], le: [9.5,11,1.5,1.5], re: [13,10.5,1.5,1.5], m1: [10.5,14.5,13.5,14], m2: [10.5,14.5,13.5,14] },
  { lb: [9,10,11,9.5], rb: [13,9.5,15,10], le: [9.5,10.5,1.5,1.5], re: [13,10.5,1.5,1.5], m1: [10,14,12,14.8], m2: [12,14.8,14,14] },
  { lb: [9,10,11,9.8], rb: [13,9.8,15,10], le: [9.5,10.5,1.5,1.5], re: [13,10.5,1.5,1.5], m1: [10.5,14,12,14.5], m2: [12,14.5,13.5,14] },
];

function OriAnimated({ size = 80 }: { size?: number }) {
  const [idx, setIdx] = useState(0);
  const ref = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    ref.current = setInterval(() => setIdx(i => (i + 1) % FACES.length), 2200);
    return () => clearInterval(ref.current);
  }, []);

  const f = FACES[idx];
  const t = "all 1.2s cubic-bezier(0.4, 0, 0.1, 1)";

  return (
    <motion.div
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={0.55} className="text-primary">
        <rect x="6.5" y="6.5" width="11" height="11" transform="rotate(45 12 12)" />
        <line x1={f.lb[0]} y1={f.lb[1]} x2={f.lb[2]} y2={f.lb[3]} style={{ transition: t }} />
        <line x1={f.rb[0]} y1={f.rb[1]} x2={f.rb[2]} y2={f.rb[3]} style={{ transition: t }} />
        <rect x={f.le[0]} y={f.le[1]} width={f.le[2]} height={f.le[3]} fill="currentColor" stroke="none" style={{ transition: t }} />
        <rect x={f.re[0]} y={f.re[1]} width={f.re[2]} height={f.re[3]} fill="currentColor" stroke="none" style={{ transition: t }} />
        <line x1={f.m1[0]} y1={f.m1[1]} x2={f.m1[2]} y2={f.m1[3]} style={{ transition: t }} />
        <line x1={f.m2[0]} y1={f.m2[1]} x2={f.m2[2]} y2={f.m2[3]} style={{ transition: t }} />
      </svg>
    </motion.div>
  );
}

// ── Component ───────────────────────────────────────────────────────────

export function WelcomeModal({ storageKey, steps, cta, force }: WelcomeModalProps) {
  const lsKey = `vp-welcome-${storageKey}`;
  const [dismissed, setDismissed] = useState(false);
  const [step, setStep] = useState(0);

  // Determine visibility synchronously on every render
  if (typeof window === "undefined") return null;
  if (dismissed) return null;

  const params = new URLSearchParams(window.location.search);
  const forceShow = force || params.get("force_welcome") === "1";
  if (!forceShow && localStorage.getItem(lsKey)) return null;

  function dismiss() {
    localStorage.setItem(lsKey, "1");
    setDismissed(true);
  }

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const accent = current.accent ?? "hsl(var(--primary))";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center" style={{ pointerEvents: "auto" }}>
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0 bg-background/90"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        onClick={dismiss}
      />

      {/* Card */}
      <motion.div
        className="relative w-full max-w-[480px] mx-4 border border-border bg-surface"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* Accent bar */}
        <div className="h-0.5" style={{ backgroundColor: accent }} />

        {/* Close */}
        <button
          onClick={dismiss}
          aria-label="Close"
          className="absolute top-4 right-4 text-foreground-dim hover:text-foreground transition-colors z-10"
        >
          <IconX size={11} />
        </button>

        {/* Ori */}
        <div className="flex flex-col items-center pt-8 pb-2">
          <OriAnimated size={80} />
        </div>

        {/* Text */}
        <div className="px-8 pb-2 text-center overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="text-[8px] font-mono uppercase tracking-[0.14em] mb-3 block" style={{ color: accent }}>
                {current.tag} · {step + 1}/{steps.length}
              </span>

              <h2 className="text-[15px] font-medium text-foreground mb-2">
                {current.title}
              </h2>

              <p className="text-[11px] text-foreground-dim leading-[1.6] max-w-[340px] mx-auto">
                {current.body}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-8 py-5 mt-2">
          <div className="flex items-center gap-1.5">
            {steps.map((_, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={cn(
                  "w-1.5 h-1.5 transition-colors",
                  i === step ? "bg-primary" : "bg-border hover:bg-foreground-dim"
                )}
              />
            ))}
          </div>

          {isLast ? (
            <button
              onClick={() => { dismiss(); window.location.href = cta.href; }}
              className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground text-[10px] font-medium hover:opacity-90 transition-opacity"
            >
              {cta.label}
              <IconArrowRight size={10} />
            </button>
          ) : (
            <button
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-2 px-5 py-2 border border-border text-[10px] font-mono text-foreground-muted hover:text-foreground hover:border-foreground-dim transition-colors"
            >
              Next
              <IconArrowRight size={9} />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
