"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, useSpring } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  IconChevronLeft, IconChevronRight,
  IconMessageSquare, IconPalette, IconUsers, IconCompass, IconTarget,
  IconFingerprint, IconMegaphone, IconFileText, IconPackage, IconSearch,
  IconActivity, IconShieldCheck, IconGauge, IconLightbulb, IconAlertTriangle,
  IconCrown, IconEye, IconThumbsUp, IconCheckSquare, IconWand, IconCheck,
} from "@/components/icons";
import { IconOriConfident, IconOriCurious, IconOriThinking, IconOriExcited, IconOriCalm, IconOriDetermined, IconOriWatching } from "@/components/icons/vepartment";

// ══════════════════════════════════════════════════════════════════════════
// ICON REGISTRY — maps string names to components
// ══════════════════════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════════════════════════
// CONFIG
// ══════════════════════════════════════════════════════════════════════════

export interface DomainStory {
  domain: string;
  color: string;
  acts: {
    why: { text: string; desc?: string; chaosIcons: string[]; orderIcons: { icon: string; label: string }[] };
    impact: { text: string; desc?: string; hub: string; spokes: { icon: string; color: string; label: string }[]; inputs: { icon: string; color: string; label: string }[] };
    journey: { text: string; desc?: string; milestones: { icon: string; label: string }[] };
    responsibility: { text: string; desc?: string; owns: { icon: string; label: string }[]; doesNot: { icon: string; label: string }[] };
    intelligence: { text: string; desc?: string; orbitIcons: { icon: string; label: string }[] };
    partnership: { text: string; desc?: string; userIcons: { icon: string; label: string }[]; agentIcons: { icon: string; label: string }[] };
    beginning: { text: string; desc?: string };
  };
}

const ORI = [IconOriConfident, IconOriCurious, IconOriThinking, IconOriDetermined, IconOriExcited, IconOriCalm, IconOriWatching];

// ══════════════════════════════════════════════════════════════════════════
// TYPEWRITER
// ══════════════════════════════════════════════════════════════════════════

function useTypewriter(text: string, speed = 28) {
  const [out, setOut] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => {
    setOut(""); setDone(false); let i = 0;
    const iv = setInterval(() => { i++; setOut(text.slice(0, i)); if (i >= text.length) { clearInterval(iv); setDone(true); } }, speed);
    return () => clearInterval(iv);
  }, [text, speed]);
  return { out, done };
}

// ══════════════════════════════════════════════════════════════════════════
// FLOATING PARTICLES — canvas-based organic background
// ══════════════════════════════════════════════════════════════════════════

function Particles({ color, count = 30 }: { color: string; count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      canvas.width = canvas.offsetWidth * dpr;
      canvas.height = canvas.offsetHeight * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.offsetWidth,
      y: Math.random() * canvas.offsetHeight,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      size: 1 + Math.random() * 2,
      opacity: 0.03 + Math.random() * 0.08,
    }));

    let raf: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
      for (const p of particles) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.offsetWidth;
        if (p.x > canvas.offsetWidth) p.x = 0;
        if (p.y < 0) p.y = canvas.offsetHeight;
        if (p.y > canvas.offsetHeight) p.y = 0;

        ctx.fillStyle = color;
        ctx.globalAlpha = p.opacity;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }

      ctx.globalAlpha = 0.02;
      ctx.strokeStyle = color;
      ctx.lineWidth = 0.5;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [color, count]);

  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none" />;
}

// ══════════════════════════════════════════════════════════════════════════
// ICON GLOW — reusable icon with subtle colored glow behind it
// ══════════════════════════════════════════════════════════════════════════


// ══════════════════════════════════════════════════════════════════════════
// ORI FACE — animated with spring physics
// ══════════════════════════════════════════════════════════════════════════

function OriFace({ expression: Expr, speaking }: { expression: typeof IconOriConfident; speaking: boolean }) {
  const y = useMotionValue(0);
  const springY = useSpring(y, { stiffness: 100, damping: 12 });
  const rotate = useTransform(springY, [-5, 5], [-1, 1]);

  useEffect(() => {
    let frame: number;
    const animate = () => {
      y.set(Math.sin(Date.now() / 800) * 4);
      frame = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(frame);
  }, [y]);

  return (
    <motion.div style={{ y: springY, rotate }} className="relative">
      <Expr size={240} strokeWidth={0.35} className="text-primary" />
      {speaking && (
        <motion.div
          className="absolute -inset-3 border rotate-45"
          style={{ borderColor: "hsl(var(--primary))" }}
          animate={{ scale: [1, 1.15, 1], opacity: [0.1, 0.25, 0.1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
    </motion.div>
  );
}

// ══════════════════════════════════════════════════════════════════════════
// SCENE TRANSITIONS
// ══════════════════════════════════════════════════════════════════════════

const sceneVariants = {
  enter: { opacity: 0, y: 20 },
  center: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
};

// ══════════════════════════════════════════════════════════════════════════
// ENGINE
// ══════════════════════════════════════════════════════════════════════════

export function DomainStoryEngine({ story, onComplete }: { story: DomainStory; onComplete: () => void }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const texts = useMemo(() => [
    story.acts.why.text, story.acts.impact.text, story.acts.journey.text,
    story.acts.responsibility.text, story.acts.intelligence.text,
    story.acts.partnership.text, story.acts.beginning.text,
  ], [story]);

  const descs = useMemo(() => [
    story.acts.why.desc, story.acts.impact.desc, story.acts.journey.desc,
    story.acts.responsibility.desc, story.acts.intelligence.desc,
    story.acts.partnership.desc, story.acts.beginning.desc,
  ], [story]);

  const OriIcon = ORI[idx] ?? IconOriConfident;
  const isLast = idx === texts.length - 1;
  const currentDesc = descs[idx];
  const { out, done: typed } = useTypewriter(texts[idx]);

  useEffect(() => {
    if (!typed || paused || isLast) return;
    const t = setTimeout(() => setIdx(i => i + 1), 6000);
    return () => clearTimeout(t);
  }, [typed, paused, isLast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") { e.preventDefault(); setPaused(p => !p); }
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "Escape") onComplete();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const go = useCallback((dir: number) => {
    const n = idx + dir;
    if (n >= 0 && n < texts.length) setIdx(n);
    if (n >= texts.length) onComplete();
  }, [idx, texts.length, onComplete]);

  return (
    <div className="fixed inset-0 bg-background text-foreground flex flex-col overflow-hidden z-50">
      <Particles color={story.color} />

      {/* Nav */}
      <motion.div className="shrink-0 flex items-center justify-between px-8 pt-6 z-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <div className="w-16" />
        <div className="flex items-center gap-3">
          <button onClick={() => go(-1)} className={cn("transition-colors", idx > 0 ? "text-foreground-dim hover:text-foreground" : "text-foreground-dim/35")}>
            <IconChevronLeft size={14} />
          </button>
          <div className="flex gap-1.5">
            {texts.map((_, i) => (
              <motion.button
                key={i}
                onClick={() => setIdx(i)}
                className="h-1"
                animate={{ width: i === idx ? 20 : 8, backgroundColor: i === idx ? "hsl(var(--foreground))" : i < idx ? "hsl(var(--foreground-dim))" : "hsl(var(--border))" }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
              />
            ))}
          </div>
          <button onClick={() => go(1)} className="text-foreground-dim hover:text-foreground transition-colors">
            <IconChevronRight size={14} />
          </button>
        </div>
        <button onClick={onComplete} className="text-[9px] font-mono text-foreground-dim/40 hover:text-foreground-dim transition-colors">skip</button>
      </motion.div>

      {/* Ori — fixed position, never moves */}
      <motion.div
        className="fixed left-[calc(50%-280px)] top-[38%] -translate-y-1/2 z-10"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        >
          <OriFace expression={OriIcon} speaking={!typed} />
        </motion.div>
      </motion.div>

      {/* Text — fixed position, right of Ori */}
      <div className="fixed left-1/2 top-[38%] -translate-y-1/2 z-10 pl-8 max-w-md">
        <AnimatePresence mode="wait">
          <motion.div
            key={idx}
            variants={sceneVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-[26px] text-foreground font-medium leading-snug mb-3 min-h-[68px]">
              {out}{!typed && <motion.span className="inline-block w-px h-6 bg-primary ml-0.5 align-middle" animate={{ opacity: [1, 0] }} transition={{ duration: 0.6, repeat: Infinity }} />}
            </p>

            {currentDesc && typed && (
              <motion.p
                className="text-[13px] text-foreground-dim/50 mb-4"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                {currentDesc}
              </motion.p>
            )}

            {/* Mini visual per scene */}
            {typed && (
              <motion.div
                className="mb-4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
              >
                {idx === 0 && <MiniScattered />}
                {idx === 1 && <MiniHub />}
                {idx === 2 && <MiniSteps />}
                {idx === 3 && <MiniSplit />}
                {idx === 4 && <MiniPulse />}
                {idx === 5 && <MiniGate />}
                {idx === 6 && <MiniDiamond />}
              </motion.div>
            )}

            <div className="flex items-center gap-4 mt-4">
              <button onClick={() => setPaused(p => !p)} className="text-[8px] font-mono text-foreground-dim/40 hover:text-foreground-dim/50 transition-colors">{paused ? "▶" : "❚❚"}</button>
              {typed && (
                <motion.button onClick={() => isLast ? onComplete() : go(1)} className="flex items-center gap-1 text-[11px] font-mono text-foreground-muted hover:text-foreground transition-colors" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {isLast ? "begin" : "next"} <IconChevronRight size={10} />
                </motion.button>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// ── Scene visuals — icons + labels, animated ────────────────────────────

const ease16 = [0.16, 1, 0.3, 1] as const;

// S1: chaos icons → diamond (identity found)
function MiniScattered() {
  const chaos = [
    { Icon: IconMessageSquare, label: "Voice?" },
    { Icon: IconTarget, label: "Audience?" },
    { Icon: IconCompass, label: "Direction?" },
    { Icon: IconPalette, label: "Style?" },
  ];
  return (
    <div className="flex items-center gap-8">
      <div className="grid grid-cols-2 gap-2">
        {chaos.map(({ Icon, label }, i) => (
          <motion.div
            key={label}
            className="flex items-center gap-1.5"
            initial={{ opacity: 0, x: [6, -4, 8, -6][i], y: [3, -5, -2, 4][i] }}
            animate={{ opacity: 0.5, x: 0, y: 0 }}
            transition={{ delay: i * 0.2, duration: 0.7, ease: ease16 }}
          >
            <Icon size={14} strokeWidth={1.5} className="text-error/60" />
            <span className="text-[10px] font-mono text-error/60">{label}</span>
          </motion.div>
        ))}
      </div>
      <motion.div
        className="text-foreground-dim/35"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.9, duration: 0.3 }}
      >
        <IconChevronRight size={16} />
      </motion.div>
      <motion.div
        className="flex flex-col items-center gap-1.5"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.1, duration: 0.6, ease: ease16 }}
      >
        <div className="w-8 h-8 rotate-45 border-2 border-primary/40 grid place-items-center">
          <IconFingerprint size={14} className="-rotate-45 text-primary/90" />
        </div>
        <span className="text-[10px] font-mono text-primary/80">Identity</span>
      </motion.div>
    </div>
  );
}

// S2: Brand Identity hub → feeds 4 domains
function MiniHub() {
  const feeds = [
    { Icon: IconPalette, label: "Visual", color: "#06B6D4" },
    { Icon: IconMegaphone, label: "Marketing", color: "#22C55E" },
    { Icon: IconFileText, label: "Content", color: "#F59E0B" },
    { Icon: IconPackage, label: "Product", color: "#3B82F6" },
  ];
  return (
    <div className="flex items-center gap-4">
      <motion.div
        className="flex flex-col items-center shrink-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, ease: ease16 }}
      >
        <div className="w-7 h-7 rotate-45 border border-primary/50 bg-primary/10 grid place-items-center">
          <IconFingerprint size={12} className="-rotate-45 text-primary/90" />
        </div>
      </motion.div>
      <div className="flex flex-col gap-1.5">
        {feeds.map(({ Icon, label, color }, i) => (
          <motion.div
            key={label}
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 + i * 0.15, duration: 0.5, ease: ease16 }}
          >
            <div className="w-5 h-px" style={{ backgroundColor: `${color}30` }} />
            <Icon size={13} strokeWidth={1.5} style={{ color: `${color}70` }} />
            <span className="text-[10px] font-mono" style={{ color: `${color}60` }}>{label}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// S3: milestones → unlocks next domains
function MiniSteps() {
  const steps = [
    { Icon: IconFileText, label: "Brief" },
    { Icon: IconMessageSquare, label: "Voice" },
    { Icon: IconCompass, label: "Position" },
    { Icon: IconUsers, label: "Persona" },
    { Icon: IconFingerprint, label: "System" },
  ];
  const unlocks = ["Social", "Content", "Sales"];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-1">
        {steps.map(({ Icon, label }, i) => (
          <motion.div
            key={label}
            className="flex items-center"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 + i * 0.18, duration: 0.4, ease: ease16 }}
          >
            <div className="flex flex-col items-center gap-0.5">
              <Icon size={14} strokeWidth={1.5} className={i === steps.length - 1 ? "text-primary/90" : "text-foreground-dim/50"} />
              <span className={cn("text-[8px] font-mono", i === steps.length - 1 ? "text-primary/80" : "text-foreground-dim/50")}>{label}</span>
            </div>
            {i < steps.length - 1 && (
              <motion.div
                className="w-4 h-px bg-foreground-dim/20 mx-0.5"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.4 + i * 0.18, duration: 0.3 }}
              />
            )}
          </motion.div>
        ))}
      </div>
      <motion.div
        className="flex items-center gap-2 ml-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.3, duration: 0.4 }}
      >
        <span className="text-[8px] font-mono text-foreground-dim/40">unlocks →</span>
        {unlocks.map((u, i) => (
          <motion.span
            key={u}
            className="text-[9px] font-mono text-primary/90 border border-primary/35 px-1.5 py-0.5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.5 + i * 0.12, duration: 0.3 }}
          >{u}</motion.span>
        ))}
      </motion.div>
    </div>
  );
}

// S4: yours vs other — icon grids
function MiniSplit() {
  const owns = [
    { Icon: IconMessageSquare, label: "Voice" },
    { Icon: IconCompass, label: "Position" },
    { Icon: IconUsers, label: "Personas" },
  ];
  const other = [
    { Icon: IconPalette, label: "Visuals" },
    { Icon: IconMegaphone, label: "Campaigns" },
  ];
  return (
    <div className="flex items-start gap-6">
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: ease16 }}
      >
        <span className="text-[8px] font-mono text-primary/70 block mb-2">This domain</span>
        <div className="flex flex-col gap-1.5">
          {owns.map(({ Icon, label }, i) => (
            <motion.div
              key={label}
              className="flex items-center gap-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 + i * 0.12, duration: 0.3 }}
            >
              <Icon size={13} strokeWidth={1.5} className="text-primary/80" />
              <span className="text-[10px] font-mono text-primary/70">{label}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
      <motion.div
        className="w-px h-14 bg-foreground-dim/20 mt-4"
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ delay: 0.5, duration: 0.4 }}
      />
      <motion.div
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2, duration: 0.5, ease: ease16 }}
      >
        <span className="text-[8px] font-mono text-foreground-dim/40 block mb-2">Other domains</span>
        <div className="flex flex-col gap-1.5">
          {other.map(({ Icon, label }, i) => (
            <motion.div
              key={label}
              className="flex items-center gap-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 + i * 0.12, duration: 0.3 }}
            >
              <Icon size={13} strokeWidth={1.5} className="text-foreground-dim/40" />
              <span className="text-[10px] font-mono text-foreground-dim/35">{label}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

// S5: monitoring checks — icons + status
function MiniPulse() {
  const checks = [
    { Icon: IconActivity, label: "Voice drift", status: "checking" },
    { Icon: IconShieldCheck, label: "Guidelines", status: "checking" },
    { Icon: IconGauge, label: "Brand health", status: "checking" },
    { Icon: IconCheck, label: "All aligned", status: "done" },
  ];
  return (
    <div className="flex flex-col gap-1.5">
      {checks.map(({ Icon, label, status }, i) => (
        <motion.div
          key={label}
          className="flex items-center gap-2"
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 + i * 0.35, duration: 0.4, ease: ease16 }}
        >
          <Icon size={13} strokeWidth={1.5} className={status === "done" ? "text-success/80" : "text-primary/90"} />
          <span className={cn("text-[10px] font-mono", status === "done" ? "text-success/70" : "text-foreground-dim/50")}>{label}</span>
        </motion.div>
      ))}
    </div>
  );
}

// S6: You → approval gate → Domain
function MiniGate() {
  return (
    <div className="flex items-center gap-3">
      <motion.div
        className="flex items-center gap-1.5"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: ease16 }}
      >
        <IconCrown size={14} strokeWidth={1.5} className="text-foreground/60" />
        <span className="text-[10px] font-mono text-foreground/50">You</span>
      </motion.div>
      <motion.div
        className="w-4 h-px bg-foreground-dim/20"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.4, duration: 0.3 }}
      />
      <motion.div
        className="flex items-center gap-1.5 border border-primary/35 px-2 py-1"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6, duration: 0.4, ease: ease16 }}
      >
        <IconThumbsUp size={12} strokeWidth={1.5} className="text-primary/80" />
        <span className="text-[9px] font-mono text-primary/70">approve</span>
      </motion.div>
      <motion.div
        className="w-4 h-px bg-foreground-dim/20"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ delay: 0.8, duration: 0.3 }}
      />
      <motion.div
        className="flex items-center gap-1.5"
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1, duration: 0.5, ease: ease16 }}
      >
        <IconWand size={14} strokeWidth={1.5} className="text-primary/70" />
        <span className="text-[10px] font-mono text-primary/90">Domain acts</span>
      </motion.div>
    </div>
  );
}

// S7: brief fields with icons
function MiniDiamond() {
  const fields = [
    { Icon: IconFileText, label: "Brief" },
    { Icon: IconUsers, label: "Audience" },
    { Icon: IconTarget, label: "Differ." },
    { Icon: IconLightbulb, label: "Values" },
    { Icon: IconMessageSquare, label: "Tone" },
  ];
  return (
    <div className="flex items-center gap-3">
      {fields.map(({ Icon, label }, i) => (
        <motion.div
          key={label}
          className="flex flex-col items-center gap-1"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 + i * 0.14, duration: 0.4, ease: ease16 }}
        >
          <div className="w-7 h-7 border border-primary/30 grid place-items-center">
            <Icon size={13} strokeWidth={1.5} className="text-primary/70" />
          </div>
          <span className="text-[7px] font-mono text-foreground-dim/50">{label}</span>
        </motion.div>
      ))}
    </div>
  );
}

