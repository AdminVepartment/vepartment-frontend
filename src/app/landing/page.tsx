"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";

/* ─── 3D Frame sequences ─────────────────────────────────────────────────── */
const HAS_FRAMES = Array.from({ length: 180 }, (_, i) => `/images/3d-shapes/has-building/build-${String(1 + i * 2).padStart(3, "0")}.png`);
const DEPT_FRAMES = Array.from({ length: 180 }, (_, i) => `/images/3d-shapes/domain-build/build-${String(1 + i * 2).padStart(4, "0")}.png`);
const SCALE_FRAMES = Array.from({ length: 90 }, (_, i) => `/images/3d-shapes/domain-scale/scale-${String(1 + i * 2).padStart(4, "0")}.png`);

/** Scroll-driven frame player — scrub through frames as you scroll */
function FramePlayer({ frames, className = "" }: { frames: string[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Progress: 0 when element enters viewport from bottom, 1 when it exits at top
      const start = vh;          // element bottom edge enters viewport
      const end = -rect.height;  // element top edge leaves viewport
      const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
      const f = Math.min(frames.length - 1, Math.floor(progress * frames.length));
      setFrame(f);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll(); // initial
    return () => window.removeEventListener("scroll", onScroll);
  }, [frames.length]);

  return (
    <div ref={ref} className={`relative ${className}`}>
      <Image src={frames[frame]} alt="" fill className="object-contain" unoptimized />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Tokens — dark landing
   ───────────────────────────────────────────────────────────────────────────── */
const T = {
  bg: "#0B0B0D", surface: "#101013", surface2: "#18181B", surface3: "#1E1E22",
  ink: "#E8E8EA", inkMuted: "#A8A8B0", inkDim: "#70707A", inkFaint: "#46464C",
  border: "#2A2A2F", borderSub: "#1E1E22", borderHi: "#3A3A40",
  emerald: "#2E8B57",
  layers: { F: "#8B94A8", S: "#7DA3C7", E: "#C9A862", M: "#6EB5A2", G: "#7DB59A", I: "#9B82BF" } as Record<string, string>,
};

/* ─── Primitives ──────────────────────────────────────────────────────────── */

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-2.5" style={{ font: '500 11px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: T.ink }}>
      <span className="w-4 h-px" style={{ background: T.ink }} />
      {children}
    </div>
  );
}

function Pill({ children, live }: { children: React.ReactNode; live?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2" style={{ padding: "5px 10px", border: `1px solid ${T.border}`, font: '500 11px/1 "IBM Plex Mono", monospace', letterSpacing: "0.08em", color: T.inkMuted }}>
      {live && <span className="w-1.5 h-1.5 shrink-0 animate-pulse" style={{ background: T.emerald }} />}
      {children}
    </div>
  );
}

function SectionHeader({ eyebrow, title, dek }: { eyebrow: string; title: React.ReactNode; dek?: string }) {
  return (
    <div className="mb-16">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-5 max-w-[720px] text-[28px] sm:text-[36px] lg:text-[44px]" style={{ fontFamily: '"IBM Plex Sans", sans-serif', fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.02em", color: T.ink, textWrap: "balance" }}>{title}</h2>
      {dek && <p className="mt-5 max-w-[760px]" style={{ font: '400 16px/1.55 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{dek}</p>}
    </div>
  );
}

/* ─── Ori Face SVG ────────────────────────────────────────────────────────── */

function OriFace({ expression = "default", size = 120 }: { expression?: string; size?: number }) {
  const diamond = <rect x="6.5" y="6.5" width="11" height="11" transform="rotate(45 12 12)" />;
  const faces: Record<string, React.ReactNode> = {
    default: (<><g strokeWidth={0.75}><line x1="9" y1="10.5" x2="11" y2="10" /><line x1="13" y1="10" x2="15" y2="10.5" /><line x1="10" y1="14" x2="12" y2="15" /><line x1="12" y1="15" x2="14" y2="14" /></g><rect x="9.5" y="11" width="1.5" height="1.5" fill="currentColor" stroke="none" /><rect x="13" y="11" width="1.5" height="1.5" fill="currentColor" stroke="none" /></>),
    confident: (<><g strokeWidth={0.75}><line x1="8.5" y1="10" x2="11" y2="10" /><line x1="13" y1="10" x2="15.5" y2="10" /><line x1="10.5" y1="14.5" x2="13.5" y2="14.5" /></g><rect x="9" y="11" width="2" height="1.5" fill="currentColor" stroke="none" /><rect x="13" y="11" width="2" height="1.5" fill="currentColor" stroke="none" /></>),
    calm: (<><g strokeWidth={0.75}><line x1="9" y1="10.5" x2="11" y2="10.5" /><line x1="13" y1="10.5" x2="15" y2="10.5" /><line x1="10" y1="14.5" x2="14" y2="14.5" /></g><rect x="9.5" y="11" width="1.5" height="2" fill="currentColor" stroke="none" /><rect x="13" y="11" width="1.5" height="2" fill="currentColor" stroke="none" /></>),
    excited: (<><g strokeWidth={0.75}><line x1="9" y1="10" x2="11" y2="9.5" /><line x1="13" y1="9.5" x2="15" y2="10" /><line x1="9" y1="14" x2="12" y2="15.5" /><line x1="12" y1="15.5" x2="15" y2="14" /></g><rect x="9.5" y="10.5" width="1.5" height="1.5" fill="currentColor" stroke="none" /><rect x="13" y="10.5" width="1.5" height="1.5" fill="currentColor" stroke="none" /></>),
    kiss: (<><g strokeWidth={0.75}><line x1="9" y1="10.5" x2="11" y2="10" /><line x1="13" y1="10" x2="15" y2="10.5" /><path d="M 11.2 14.2 Q 12 13.5 12.8 14.2 Q 13 15 12 15.5 Q 11 15 11.2 14.2 Z" /></g><rect x="9.5" y="11" width="1.5" height="1.5" fill="currentColor" stroke="none" /><rect x="13" y="11" width="1.5" height="1.5" fill="currentColor" stroke="none" /></>),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" width={size} height={size}>
      {diamond}{faces[expression] || faces.default}
    </svg>
  );
}

/* ─── Live Ticker ─────────────────────────────────────────────────────────── */

const TICKER_ITEMS = [
  { dept: "BRAND IDENTITY", layer: "STRATEGY", action: "Brand audit complete — consistency score 94%" },
  { dept: "MARKETING", layer: "EXECUTION", action: "Q2 content calendar drafted — 24 assets queued" },
  { dept: "SALES", layer: "GROWTH", action: "Segmented 847 leads by ICP score" },
  { dept: "SUSTAINABILITY", layer: "MONITORING", action: "Carbon footprint report generated — EU ready" },
  { dept: "PRODUCT", layer: "INNOVATION", action: "Feature brief v2.1 submitted for review" },
  { dept: "FINANCE", layer: "STRATEGY", action: "Monthly burn analysis updated — runway 18mo" },
];

function LiveTicker() {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI(n => (n + 1) % TICKER_ITEMS.length), 2800); return () => clearInterval(t); }, []);
  const item = TICKER_ITEMS[i];
  return (
    <div style={{ borderTop: `1px solid ${T.borderSub}`, borderBottom: `1px solid ${T.borderSub}`, background: "#09090B" }}>
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-[52px] items-center hidden md:grid" style={{ gridTemplateColumns: "160px 1fr 140px", font: '500 11px/1 "IBM Plex Mono", monospace' }}>
        <div className="flex items-center gap-2 h-full pr-4" style={{ borderRight: `1px solid ${T.borderSub}` }}>
          <span className="w-1.5 h-1.5 animate-pulse" style={{ background: T.emerald }} />
          <span style={{ color: T.inkMuted, letterSpacing: "0.12em" }}>LIVE FEED</span>
        </div>
        <div key={i} className="flex items-center gap-4 pl-5 overflow-hidden animate-[fadeSlide_0.4s_ease-out]">
          <span style={{ color: T.ink, letterSpacing: "0.1em" }}>{item.dept}</span>
          <span className="w-0.5 h-0.5" style={{ background: T.inkFaint }} />
          <span style={{ color: T.inkDim, letterSpacing: "0.1em" }}>{item.layer}</span>
          <span className="w-0.5 h-0.5" style={{ background: T.inkFaint }} />
          <span style={{ color: T.inkMuted, fontFamily: '"IBM Plex Sans", sans-serif', fontSize: 13, letterSpacing: 0 }}>{item.action}</span>
        </div>
        <div className="text-right" style={{ color: T.inkFaint, letterSpacing: "0.1em" }}>JUST NOW</div>
      </div>
      {/* Mobile ticker */}
      <div className="md:hidden px-4 py-3 flex items-center gap-3" style={{ font: '500 11px/1 "IBM Plex Mono", monospace' }}>
        <span className="w-1.5 h-1.5 animate-pulse shrink-0" style={{ background: T.emerald }} />
        <span style={{ color: T.ink, letterSpacing: "0.1em" }}>{item.dept}</span>
        <span style={{ color: T.inkDim, letterSpacing: "0.1em" }}>{item.layer}</span>
      </div>
    </div>
  );
}

/* ─── Product Preview ─────────────────────────────────────────────────────── */

function ProductPreview() {
  return (
    <div className="hidden lg:block" style={{ width: 792, height: 490, position: "relative", overflow: "hidden" }}>
      <div style={{ width: 1100, height: 680, transformOrigin: "top left", transform: "scale(0.72)", background: T.surface, border: `1px solid ${T.border}`, display: "grid", gridTemplateColumns: "200px 1fr", font: '400 13px/1.4 "IBM Plex Sans", sans-serif', color: T.ink }}>
        {/* Sidebar */}
        <aside style={{ background: "#09090B", borderRight: `1px solid ${T.border}`, display: "flex", flexDirection: "column" }}>
          <div className="flex items-center gap-2 px-4 py-3.5">
            <div className="w-[18px] h-[18px] grid place-items-center" style={{ background: T.ink, color: T.surface, font: '700 11px/1 sans-serif' }}>V</div>
            <span style={{ color: T.ink, fontSize: 12, fontWeight: 500 }}>acme</span>
            <span className="ml-auto" style={{ color: T.inkDim, font: '400 10px/1 "IBM Plex Mono", monospace' }}>v2.1</span>
          </div>
          <div className="py-1 pb-3">
            {["Dashboard", "Agents", "Approvals", "Knowledge"].map((l, j) => (
              <div key={l} className="flex items-center gap-2.5 px-4 py-1.5" style={{ color: j === 0 ? T.ink : T.inkMuted, background: j === 0 ? T.surface2 : "transparent", borderLeft: j === 0 ? `2px solid ${T.ink}` : "2px solid transparent", fontSize: 12 }}>
                <span className="w-2.5 h-2.5 shrink-0" style={{ border: "1px solid currentColor" }} />{l}
              </div>
            ))}
          </div>
          <div className="px-4 pt-3 pb-1.5" style={{ color: T.inkDim, font: '600 9px/1 "IBM Plex Sans", sans-serif', letterSpacing: "0.14em", textTransform: "uppercase" }}>Departments</div>
          <div className="flex-1">
            {[{ name: "Branding", open: true, color: "#C9A862" }, { name: "Marketing", open: false, color: "#7DA3C7" }, { name: "Sales", open: false, color: "#6EB5A2" }, { name: "Finance", open: false, color: "#8B94A8" }].map(d => (
              <div key={d.name}>
                <div className="flex items-center gap-2 px-4 py-1" style={{ color: d.open ? T.ink : T.inkMuted, fontSize: 11 }}>
                  <span className="w-1.5 h-1.5 shrink-0" style={{ background: d.color }} />
                  <span style={{ transform: d.open ? "rotate(90deg)" : "none", fontSize: 8, color: T.inkDim }}>▶</span>{d.name}
                </div>
                {d.open && <div style={{ paddingLeft: 34 }}>
                  {["Brand Identity", "Voice & Tone", "Campaigns"].map((sd, k) => (
                    <div key={sd} style={{ padding: "4px 16px 4px 10px", color: k === 0 ? T.ink : T.inkMuted, borderLeft: k === 0 ? `1px solid ${T.ink}` : `1px solid ${T.borderSub}`, fontSize: 11 }}>{sd}</div>
                  ))}
                </div>}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2.5 px-4 py-3" style={{ borderTop: `1px solid ${T.borderSub}` }}>
            <div className="w-5 h-5 grid place-items-center" style={{ border: `1px solid ${T.border}`, fontSize: 9, color: T.ink }}>OR</div>
            <span style={{ fontSize: 11, color: T.ink }}>operator@acme.co</span>
          </div>
        </aside>

        {/* Main area */}
        <div className="flex flex-col min-w-0">
          <header className="h-11 shrink-0 flex items-center gap-3.5 px-5" style={{ borderBottom: `1px solid ${T.border}`, font: '400 11px/1 "IBM Plex Mono", monospace', color: T.inkMuted }}>
            <span style={{ color: T.inkDim }}>acme</span><span style={{ color: T.inkFaint }}>/</span>
            <span style={{ color: T.inkDim }}>branding</span><span style={{ color: T.inkFaint }}>/</span>
            <span style={{ color: T.ink }}>brand-identity</span>
            <div className="flex-1" />
            <div className="flex items-center gap-2 px-2.5 py-1" style={{ border: `1px solid ${T.border}`, width: 180, color: T.inkDim }}>
              <span className="w-2 h-2" style={{ border: `1px solid ${T.inkDim}`, borderRadius: 99 }} />
              <span className="flex-1">search…</span><span style={{ color: T.inkFaint }}>⌘K</span>
            </div>
          </header>
          <div className="flex items-center gap-3.5 px-7 py-5 pb-4" style={{ borderBottom: `1px solid ${T.borderSub}` }}>
            <div className="w-7 h-7 grid place-items-center" style={{ background: "#C9A862", color: T.surface, font: '700 13px/1 sans-serif' }}>B</div>
            <div className="flex-1">
              <div style={{ fontSize: 16, fontWeight: 500, color: T.ink }}>Brand Identity</div>
              <div className="flex gap-2.5 items-center mt-1" style={{ font: '400 10px/1 "IBM Plex Mono", monospace', color: T.inkDim }}>
                <span>6 layers · operational</span><span className="w-0.5 h-0.5" style={{ background: T.inkFaint }} /><span>12 agents</span><span className="w-0.5 h-0.5" style={{ background: T.inkFaint }} /><span style={{ color: "#6EB5A2" }}>● health 98%</span>
              </div>
            </div>
            <div style={{ padding: "6px 12px", border: `1px solid ${T.border}`, fontSize: 11, color: T.inkMuted }}>Configure</div>
            <div style={{ padding: "6px 12px", background: T.ink, color: T.surface, fontSize: 11, fontWeight: 500 }}>Run brief</div>
          </div>
          <div className="flex" style={{ paddingLeft: 16, borderBottom: `1px solid ${T.border}` }}>
            {["Studio", "Chat", "Assets", "Calendar", "Dashboard", "Configure"].map((t, j) => (
              <div key={t} className="relative" style={{ padding: "11px 14px", color: j === 0 ? T.ink : T.inkDim, fontSize: 12, fontWeight: 500 }}>
                {t}{j === 0 && <span className="absolute left-3.5 right-3.5 -bottom-px h-0.5" style={{ background: T.ink }} />}
              </div>
            ))}
          </div>
          <div className="flex-1 min-h-0" style={{ display: "grid", gridTemplateColumns: "1fr 280px" }}>
            <div className="p-6 px-7 overflow-hidden">
              <div className="flex items-center gap-2.5 mb-4">
                <span className="w-1 h-1" style={{ background: "#C9A862" }} />
                <span style={{ font: '500 10px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: T.inkMuted }}>STRATEGY LAYER</span>
                <span style={{ color: T.inkFaint }}>›</span>
                <span style={{ font: '500 10px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: T.ink }}>POSITIONING</span>
              </div>
              <div style={{ fontSize: 18, fontWeight: 500, color: T.ink, marginBottom: 6 }}>Q2 brand positioning brief</div>
              <div style={{ fontSize: 12, color: T.inkMuted, marginBottom: 20 }}>Draft · last edited 4m ago by Positioning Lead</div>
              {[["Core promise", "Operational AI that runs like an organization — not like a chatbot."], ["Audience", "Mid-market ops teams deploying AI across multiple domains."], ["Proof points", "6-layer governance · BYOK · live health monitoring · audit trails."], ["Competitive edge", "Only platform with a patented Human Agency Scale."]].map(([label, text], j) => (
                <div key={j} className="flex gap-4 py-3" style={{ borderTop: `1px solid ${T.borderSub}` }}>
                  <div className="w-[110px] shrink-0 pt-0.5" style={{ font: '500 10px/1.4 "IBM Plex Mono", monospace', letterSpacing: "0.08em", color: T.inkDim }}>{label.toUpperCase()}</div>
                  <div className="flex-1" style={{ fontSize: 12, color: T.ink, lineHeight: 1.55 }}>{text}</div>
                </div>
              ))}
              <div className="flex items-center gap-3 mt-5 px-3.5 py-2.5" style={{ background: T.surface2, border: `1px solid ${T.borderSub}`, font: '400 10px/1 "IBM Plex Mono", monospace' }}>
                <span className="w-1.5 h-1.5 shrink-0 animate-pulse" style={{ background: T.emerald }} />
                <span style={{ color: T.ink }}>EXECUTION</span><span style={{ color: T.inkDim }}>Draft Agent · writing section 3/4</span>
                <span className="flex-1" /><span style={{ color: T.inkDim }}>L3 · approval required</span>
              </div>
            </div>
            {/* Ori chat rail */}
            <aside className="flex flex-col" style={{ borderLeft: `1px solid ${T.border}`, background: "#0D0D10" }}>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5" style={{ borderBottom: `1px solid ${T.borderSub}` }}>
                <div style={{ color: T.ink, width: 18, height: 18 }}><OriFace expression="calm" size={18} /></div>
                <span style={{ font: '500 11px/1.1 "IBM Plex Sans", sans-serif', color: T.ink }}>Ori</span>
                <span style={{ color: T.inkDim, font: '400 9px/1.2 "IBM Plex Mono", monospace' }}>COO · operations</span>
                <div className="flex-1" /><span className="w-1.5 h-1.5 animate-pulse" style={{ background: T.emerald }} />
              </div>
              <div className="flex-1 p-3.5 flex flex-col gap-3.5 overflow-hidden">
                <div className="flex gap-2 items-start"><div className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: T.inkMuted }}><OriFace expression="calm" size={14} /></div><div style={{ font: '400 11px/1.5 "IBM Plex Sans", sans-serif', color: T.ink }}>I&apos;ve routed the brief through Strategy. Draft Agent is on section 3 — I&apos;ll flag it for review when it&apos;s complete.</div></div>
                <div className="flex gap-2 items-start"><div className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: T.inkMuted }}><OriFace expression="calm" size={14} /></div><div style={{ font: '400 11px/1.5 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>Monitoring: tone consistency <span style={{ color: T.ink }}>91%</span>, 2 flags awaiting your review.</div></div>
                <div className="flex justify-end"><div style={{ background: T.surface2, border: `1px solid ${T.borderSub}`, padding: "6px 10px", font: '400 11px/1.5 "IBM Plex Sans", sans-serif', color: T.ink, maxWidth: "85%" }}>any conflict with the Q1 positioning?</div></div>
                <div className="flex gap-2 items-start"><div className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: T.inkMuted }}><OriFace expression="calm" size={14} /></div><div style={{ font: '400 11px/1.5 "IBM Plex Sans", sans-serif', color: T.ink }}>Checked. No contradiction. 3 overlapping concepts in the knowledge graph.</div></div>
              </div>
              <div className="p-3" style={{ borderTop: `1px solid ${T.border}` }}>
                <div className="flex items-center gap-2 px-3 py-2" style={{ background: T.surface2, border: `1px solid ${T.border}`, font: '400 11px/1.4 "IBM Plex Sans", sans-serif', color: T.inkDim }}>
                  <span className="flex-1">Ask Ori…</span><span style={{ color: T.inkFaint, fontSize: 10 }}>⏎</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Hero ────────────────────────────────────────────────────────────────── */

function Hero() {
  return (
    <>
      <section className="relative pt-[80px] sm:pt-[100px] lg:pt-[140px] pb-0 overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 grid lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] gap-14 items-center">
          <div>
            <div className="flex gap-2.5 mb-8">
              <Pill live>PLATFORM LIVE · v2.1</Pill>
              <Pill>HAS² · PATENT PENDING</Pill>
            </div>
            <h1 className="text-[36px] sm:text-[52px] lg:text-[68px]" style={{ margin: 0, fontFamily: '"IBM Plex Sans", sans-serif', fontWeight: 500, lineHeight: 0.98, letterSpacing: "-0.035em", color: T.ink, textWrap: "balance" }}>
              An operating system<br />
              <span style={{ color: T.inkDim }}>for AI‑native</span><br />
              organizations.
            </h1>
            <p className="mt-7 max-w-[440px]" style={{ font: '400 17px/1.55 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>
              Deploy governed AI departments with structured agents, a persistent knowledge graph, and human oversight at every level. Not a chatbot. Organizational infrastructure.
            </p>
            <div className="mt-9 flex flex-col sm:flex-row gap-3">
              <Link href="/join" className="inline-flex items-center gap-2.5 h-[52px] px-7" style={{ font: '500 15px/1 "IBM Plex Sans", sans-serif', background: T.ink, color: T.bg, border: `1px solid ${T.ink}` }}>Join the waitlist <span className="text-sm">→</span></Link>
              <Link href="/whitepaper" className="inline-flex items-center h-[52px] px-7" style={{ font: '500 15px/1 "IBM Plex Sans", sans-serif', color: T.ink, border: `1px solid ${T.border}` }}>Read the whitepaper</Link>
            </div>
            <div className="mt-10 pt-6 grid grid-cols-3 gap-4" style={{ borderTop: `1px solid ${T.borderSub}` }}>
              {[{ v: "6", l: "LAYERS" }, { v: "24", l: "GLOBAL AGENTS" }, { v: "L1–L5", l: "AGENCY" }].map((s, j) => (
                <div key={j}>
                  <div style={{ font: '500 22px/1 "IBM Plex Mono", monospace', color: T.ink, letterSpacing: "-0.02em" }}>{s.v}</div>
                  <div className="mt-1.5" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.12em" }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="hidden lg:flex absolute -top-5 -right-5 z-10 flex-col items-end gap-1.5" style={{ font: '500 9px/1 "IBM Plex Mono", monospace', letterSpacing: "0.12em", color: T.inkDim }}>
              <span>FIG. 01 — DOMAIN WORKSPACE · LIVE</span>
            </div>
            <ProductPreview />
            <div className="hidden lg:block absolute -right-1 top-[260px] pointer-events-none">
              <div className="flex items-center gap-2 px-2.5 py-1.5" style={{ background: T.bg, border: `1px solid ${T.border}`, font: '500 10px/1 "IBM Plex Mono", monospace', color: T.ink, letterSpacing: "0.1em" }}>
                <span className="w-1.5 h-1.5" style={{ background: "#C9A862" }} />ORI — OPERATIONS COO
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="mt-[88px]"><LiveTicker /></div>
    </>
  );
}

/* ─── Problem ─────────────────────────────────────────────────────────────── */

function Problem() {
  return (
    <section className="py-[72px] sm:py-[120px] lg:py-[180px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-10 lg:gap-20 items-start">
        <div>
          <Eyebrow>THE GAP</Eyebrow>
          <div className="mt-8 text-[72px] sm:text-[100px] lg:text-[148px]" style={{ fontFamily: '"IBM Plex Mono", monospace', fontWeight: 500, lineHeight: 0.88, letterSpacing: "-0.04em", color: T.ink }}>$4.6T</div>
          <div className="mt-3 pt-3.5" style={{ borderTop: `1px solid ${T.border}`, font: '500 11px/1.5 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.12em", maxWidth: 280 }}>INVESTED IN AI TOOLS GLOBALLY — 2024.</div>
        </div>
        <div className="pt-0 lg:pt-[60px]">
          <p className="text-[26px] sm:text-[34px] lg:text-[42px]" style={{ margin: 0, fontFamily: '"IBM Plex Sans", sans-serif', fontWeight: 500, lineHeight: 1.1, letterSpacing: "-0.02em", color: T.ink, textWrap: "balance" }}>
            Every AI tool gives you a chatbot. <span style={{ color: T.inkDim }}>None of them give you an organization.</span>
          </p>
          <p className="mt-7 max-w-[560px]" style={{ font: '400 17px/1.55 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>No departments. No hierarchy. No governance. No knowledge persistence. No human oversight model. Just prompts and prayers.</p>
          <div className="mt-9 grid grid-cols-1 sm:grid-cols-2" style={{ border: `1px solid ${T.border}` }}>
            {[["NO DEPARTMENTS", "Flat agent soup. No separation of concerns."], ["NO GOVERNANCE", "No audit trails, no human escalation model."], ["NO MEMORY", "Conversations evaporate. Context never compounds."], ["NO HIERARCHY", "Every agent fires directly. No supervision layer."]].map(([label, text], j) => (
              <div key={j} className="p-4 sm:p-5" style={{ borderRight: j % 2 === 0 ? `1px solid ${T.borderSub}` : "none", borderBottom: j < 2 ? `1px solid ${T.borderSub}` : "none" }}>
                <div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em", marginBottom: 8 }}>{label}</div>
                <div style={{ font: '400 13px/1.5 "IBM Plex Sans", sans-serif', color: T.ink }}>{text}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 pt-6" style={{ borderTop: `1px solid ${T.borderSub}`, font: '500 13px/1.5 "IBM Plex Mono", monospace', color: T.ink, letterSpacing: "0.08em" }}>VEPARTMENT IS THE ORGANIZATIONAL LAYER AI HAS BEEN MISSING.</div>
        </div>
      </div>
    </section>
  );
}

/* ─── HAS² Framework ──────────────────────────────────────────────────────── */

function HASGlyph() {
  return (
    <svg width={220} height={220} viewBox="0 0 220 220">
      <rect x="30" y="30" width="160" height="160" transform="rotate(45 110 110)" fill="none" stroke={T.borderHi} strokeWidth="1" />
      <rect x="55" y="55" width="110" height="110" transform="rotate(45 110 110)" fill="none" stroke={T.borderHi} strokeWidth="1" />
      <rect x="80" y="80" width="60" height="60" transform="rotate(45 110 110)" fill="none" stroke={T.ink} strokeWidth="1" />
      <rect x="105" y="105" width="10" height="10" fill={T.ink} />
      {[[110, 14], [206, 110], [110, 206], [14, 110]].map(([x, y], j) => <rect key={j} x={x - 3} y={y - 3} width="6" height="6" fill={T.ink} />)}
      <text x="110" y="9" textAnchor="middle" fill={T.inkDim} style={{ font: '500 9px "IBM Plex Mono", monospace', letterSpacing: "0.14em" }}>DEPT</text>
      <text x="218" y="113" textAnchor="end" fill={T.inkDim} style={{ font: '500 9px "IBM Plex Mono", monospace', letterSpacing: "0.14em" }}>DOMAIN</text>
      <text x="110" y="218" textAnchor="middle" fill={T.inkDim} style={{ font: '500 9px "IBM Plex Mono", monospace', letterSpacing: "0.14em" }}>LAYER</text>
      <text x="2" y="113" textAnchor="start" fill={T.inkDim} style={{ font: '500 9px "IBM Plex Mono", monospace', letterSpacing: "0.14em" }}>AGENT</text>
    </svg>
  );
}

function Framework() {
  return (
    <section id="framework" className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="POWERED BY HAS²" title={<>Hierarchical Agentic System.<br /><span style={{ color: T.inkDim }}>Human Agency Scale.</span></>} dek="HAS² is the framework that organizes AI agents into governed, hierarchical, human-controlled operations. Like Kubernetes organized containers, Vepartment organizes AI agents into departments." />
        <div className="grid lg:grid-cols-[360px_1fr]" style={{ border: `1px solid ${T.border}` }}>
          <div className="hidden lg:grid p-10 place-items-center relative min-h-[420px]" style={{ borderRight: `1px solid ${T.border}`, background: T.surface }}>
            <HASGlyph />
            <div className="absolute bottom-4 left-5" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.12em" }}>FIG. 02 — HAS²</div>
          </div>
          <div className="flex flex-col">
            {[{ id: "H", label: "HIERARCHY", title: "Departments, domains, layers.", text: "Every organization has a structure. So does every Vepartment instance — agents report through six layers, layers roll up to domains, domains to departments." },
              { id: "A", label: "AGENCY", title: "Humans stay in charge.", text: "Every action has an autonomy level from L1 (full agent) to L5 (full human). Anyone, any role, can pause or override anything. No explanation required." },
              { id: "S²", label: "SYSTEM × SCALE", title: "One framework, any domain.", text: "The same six layers run Brand, Marketing, Sales, Finance, and anything you build. Swap knowledge — not architecture — to reach a new domain." }
            ].map((row, j) => (
              <div key={row.id} className="grid sm:grid-cols-[80px_120px_1fr] p-7 px-8 items-start" style={{ borderTop: j === 0 ? "none" : `1px solid ${T.borderSub}` }}>
                <div style={{ font: '500 32px/1 "IBM Plex Mono", monospace', color: T.ink }}>{row.id}</div>
                <div className="pt-2 hidden sm:block" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>{row.label}</div>
                <div>
                  <div style={{ font: '500 18px/1.3 "IBM Plex Sans", sans-serif', color: T.ink }}>{row.title}</div>
                  <div className="mt-2" style={{ font: '400 14px/1.55 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{row.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── 6-Layer Architecture ────────────────────────────────────────────────── */

const LAYERS_DATA = [
  { code: "F", name: "Foundation", role: "Supervisor · Context · Governance", detail: "Always-on. Gates, routes, enforces policy, observes everything. No agent acts without Foundation's awareness." },
  { code: "S", name: "Strategy", role: "Research · Planning · Positioning", detail: "Plans. Generates briefs, positions, campaigns, forecasts. Consumes knowledge, emits intent." },
  { code: "E", name: "Execution", role: "Draft · Review · Refine · Deliver", detail: "Delivers. The draft-review-refine loop runs until quality threshold is met or a human is pulled in." },
  { code: "M", name: "Monitoring", role: "External signals · Internal health", detail: "Watches. Tracks metrics, catches drift, surfaces flags to Foundation when something's off." },
  { code: "G", name: "Growth", role: "Analytics · Insights · Benchmarks", detail: "Analyzes. Reads outcomes, compares to benchmarks, feeds insights back into Strategy." },
  { code: "I", name: "Innovation", role: "Domain · Department · Organisation", detail: "Evolves. Proposes new concepts, refines the knowledge graph, feeds Foundation to update policy." },
];

function Architecture() {
  const [hovered, setHovered] = useState("F");
  const active = LAYERS_DATA.find(l => l.code === hovered) || LAYERS_DATA[0];
  return (
    <section className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="FIG. 03 — THE SIX LAYERS" title="Every department runs the same stack." dek="Foundation wraps the system as a persistent supervisor. Strategy plans. Execution delivers through draft-review-refine. Monitoring watches. Growth analyzes. Innovation evolves." />
        <div className="grid lg:grid-cols-[1.2fr_1fr] gap-12 items-stretch">
          <div className="p-8 relative min-h-[540px]" style={{ border: `1px solid ${T.border}`, background: T.surface }}>
            <div onMouseEnter={() => setHovered("F")} className="p-6 relative min-h-[440px]" style={{ border: `1px solid ${hovered === "F" ? T.ink : T.borderHi}`, transition: "border-color .2s" }}>
              <div className="absolute top-[-1px] left-1/2 -translate-x-1/2 -translate-y-1/2 px-2.5 py-0.5" style={{ background: T.surface, font: '500 9px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: hovered === "F" ? T.ink : T.inkDim }}>WRAPS ALL LAYERS — ALWAYS ON</div>
              <div className="flex flex-col mt-4">
                {LAYERS_DATA.map(l => {
                  const color = T.layers[l.code];
                  const isActive = hovered === l.code;
                  return (
                    <div key={l.code} onMouseEnter={() => setHovered(l.code)} className="grid grid-cols-[56px_1fr_auto] items-center gap-4 px-4 py-3.5 cursor-pointer" style={{ borderBottom: l.code === "I" ? "none" : `1px solid ${T.borderSub}`, background: isActive ? `${color}10` : "transparent", transition: "background .2s" }}>
                      <div className="w-11 h-10 grid place-items-center" style={{ border: `1px solid ${isActive ? color : T.border}`, background: isActive ? `${color}20` : "transparent", color: isActive ? color : T.inkMuted, font: '600 16px/1 "IBM Plex Mono", monospace', transition: "all .2s" }}>{l.code}</div>
                      <div>
                        <div style={{ font: '500 15px/1.1 "IBM Plex Sans", sans-serif', color: T.ink }}>{l.name}</div>
                        <div className="mt-0.5" style={{ font: '400 11px/1.3 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.06em" }}>{l.role}</div>
                      </div>
                      <div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: isActive ? color : T.inkFaint, letterSpacing: "0.14em" }}>0{LAYERS_DATA.indexOf(l) + 1}</div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="mt-4 flex justify-between" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.1em" }}>
              <span>IN: KNOWLEDGE GRAPH · BRIEFS · SIGNALS</span><span>OUT: APPROVED WORK · METRICS · AUDIT</span>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <div key={active.code} className="flex flex-col gap-4 p-7 min-h-[220px]" style={{ border: `1px solid ${T.border}`, background: T.surface }}>
              <div className="flex items-center gap-3.5">
                <div className="w-[52px] h-[52px] grid place-items-center" style={{ border: `1px solid ${T.layers[active.code]}60`, background: `${T.layers[active.code]}15`, color: T.layers[active.code], font: '600 24px/1 "IBM Plex Mono", monospace' }}>{active.code}</div>
                <div>
                  <div style={{ font: '500 11px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>LAYER · 0{LAYERS_DATA.indexOf(active) + 1}</div>
                  <div className="mt-1.5" style={{ font: '500 20px/1.1 "IBM Plex Sans", sans-serif', color: T.ink }}>{active.name}</div>
                </div>
              </div>
              <div style={{ font: '500 11px/1.4 "IBM Plex Mono", monospace', color: T.inkMuted, letterSpacing: "0.05em" }}>{active.role.toUpperCase()}</div>
              <div style={{ font: '400 14px/1.6 "IBM Plex Sans", sans-serif', color: T.ink }}>{active.detail}</div>
            </div>
            <div className="grid grid-cols-2" style={{ border: `1px solid ${T.border}` }}>
              {[["WRAPS ALL", "Foundation gates, routes, enforces, observes."], ["EXEC LOOP", "Draft → Review → Refine → Deliver."], ["FEEDBACK", "Growth → Strategy. Innovation → Foundation."], ["KNOWLEDGE", "One graph drives routing and context."]].map(([label, text], j) => (
                <div key={j} className="p-4" style={{ borderRight: j % 2 === 0 ? `1px solid ${T.borderSub}` : "none", borderBottom: j < 2 ? `1px solid ${T.borderSub}` : "none" }}>
                  <div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em", marginBottom: 6 }}>{label}</div>
                  <div style={{ font: '400 12px/1.5 "IBM Plex Sans", sans-serif', color: T.ink }}>{text}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Agency Scale ────────────────────────────────────────────────────────── */

const AGENCY = [
  { level: "L1", name: "Full Agent", humanPct: 20, decides: "Agent", executes: "Agent", examples: ["Keyword sync", "Status updates", "Auto-responses"], task: "Daily keyword cluster sync across 6 brand domains", flow: ["Agent triggered by schedule", "Scans knowledge graph for drift", "Applies updates", "Logs to audit trail"], escalate: "Auto-escalates to L3 on cross-domain impact" },
  { level: "L2", name: "Agent Leads", humanPct: 40, decides: "Agent", executes: "Agent", examples: ["Routine reports", "Monitoring alerts", "Draft content"], task: "Publish Monday brand health report to the leadership channel", flow: ["Agent drafts report from live metrics", "Agent self-reviews vs. template", "Publishes to channel", "Flags anomalies for human attention"], escalate: "Escalates on low confidence (< 0.7)" },
  { level: "L3", name: "Co-pilot", humanPct: 60, decides: "Agent proposes · Human approves", executes: "Agent", examples: ["Briefs", "Content strategy", "Budget moves"], task: "Draft Q2 positioning brief for Brand Identity", flow: ["Agent drafts brief from knowledge graph", "Human reviews in approval queue", "Human approves / redlines", "Agent finalizes"], escalate: "Default for strategic work" },
  { level: "L4", name: "Human Leads", humanPct: 80, decides: "Human", executes: "Agent assists", examples: ["OKRs", "Brand direction", "Partnerships"], task: "Set annual brand OKRs for 2026", flow: ["Human sets direction", "Agent gathers benchmarks & context", "Human decides", "Agent documents & distributes"], escalate: "No auto-escalation — human-owned" },
  { level: "L5", name: "Full Human", humanPct: 100, decides: "Human", executes: "Human", examples: ["Vision", "Pivots", "Legal", "Funding"], task: "Sign the 2026 reseller agreement with Acme EU", flow: ["Human reads", "Human decides", "Human signs", "Agent only records the outcome"], escalate: "No agent involvement in decision" },
];

function AgencyScale() {
  const [idx, setIdx] = useState(2);
  const a = AGENCY[idx];
  return (
    <section className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="HUMAN AGENCY SCALE · INTERACTIVE" title="You decide how much control to keep." dek="Every action in the system has an agency level. Scale from full human control to full agent autonomy — per department, per domain, per task." />
        <div style={{ border: `1px solid ${T.border}`, background: T.surface }}>
          <div className="px-10 pt-9 pb-7" style={{ borderBottom: `1px solid ${T.borderSub}` }}>
            <div className="flex justify-between mb-4" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>
              <span>◂ FULL HUMAN · L5</span><span>L1 · FULL AGENT ▸</span>
            </div>
            <div className="relative h-9 select-none">
              <div className="absolute top-[17px] left-0 right-0 h-0.5" style={{ background: T.borderHi }} />
              <div className="absolute top-[17px] left-0 h-0.5" style={{ width: `${((4 - idx) / 4) * 100}%`, background: T.ink, transition: "width .25s ease" }} />
              {[0,1,2,3,4].map(j => {
                const left = ((4 - j) / 4) * 100;
                const isActive = j === idx;
                return (
                  <div key={j} onClick={() => setIdx(j)} className="absolute top-0 flex flex-col items-center cursor-pointer" style={{ left: `${left}%`, transform: "translateX(-50%)" }}>
                    <div style={{ width: isActive ? 18 : 10, height: isActive ? 18 : 10, background: isActive ? T.ink : T.surface, border: `2px solid ${isActive ? T.ink : T.borderHi}`, marginTop: isActive ? 9 : 13, transition: "all .2s" }} />
                    <div className="mt-1.5" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: isActive ? T.ink : T.inkDim, letterSpacing: "0.12em" }}>{AGENCY[j].level}</div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr_260px] min-h-[340px]">
            <div className="p-8" style={{ borderRight: `1px solid ${T.borderSub}` }}>
              <div className="inline-flex items-center gap-2.5 px-2.5 py-1" style={{ border: `1px solid ${T.border}`, font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkMuted, letterSpacing: "0.14em" }}>
                <span className="w-1.5 h-1.5" style={{ background: T.ink }} />LEVEL {a.level}
              </div>
              <div className="mt-5" style={{ font: '500 36px/1 "IBM Plex Sans", sans-serif', color: T.ink, letterSpacing: "-0.02em" }}>{a.name}</div>
              <div className="mt-6 flex flex-col gap-3.5">
                <div><div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>DECIDES</div><div className="mt-1" style={{ font: '400 14px/1.35 "IBM Plex Sans", sans-serif', color: T.ink }}>{a.decides}</div></div>
                <div><div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>EXECUTES</div><div className="mt-1" style={{ font: '400 14px/1.35 "IBM Plex Sans", sans-serif', color: T.ink }}>{a.executes}</div></div>
              </div>
              <div className="mt-7">
                <div className="flex justify-between mb-2" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.12em" }}>
                  <span>HUMAN {a.humanPct}%</span><span>AGENT {100 - a.humanPct}%</span>
                </div>
                <div className="flex h-1.5" style={{ background: T.borderSub }}>
                  <div style={{ width: `${a.humanPct}%`, background: T.ink, transition: "width .25s" }} />
                  <div style={{ width: `${100 - a.humanPct}%`, background: T.inkFaint, transition: "width .25s" }} />
                </div>
              </div>
            </div>
            <div className="p-8" style={{ borderRight: `1px solid ${T.borderSub}` }}>
              <div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>EXAMPLE TASK</div>
              <div className="mt-3" style={{ font: '500 18px/1.35 "IBM Plex Sans", sans-serif', color: T.ink }}>&ldquo;{a.task}&rdquo;</div>
              <div className="mt-7">
                <div className="mb-3.5" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>EXECUTION FLOW</div>
                {a.flow.map((step, j) => (
                  <div key={j} className="grid grid-cols-[36px_1fr] items-start gap-3 py-2.5" style={{ borderTop: j === 0 ? "none" : `1px solid ${T.borderSub}` }}>
                    <div className="w-6 h-6 grid place-items-center" style={{ border: `1px solid ${T.border}`, font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkMuted }}>{String(j + 1).padStart(2, "0")}</div>
                    <div className="pt-1" style={{ font: '400 13px/1.5 "IBM Plex Sans", sans-serif', color: T.ink }}>{step}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-8 flex flex-col gap-6">
              <div>
                <div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>COMMON AT THIS LEVEL</div>
                <div className="mt-3 flex flex-col gap-1.5">
                  {a.examples.map(e => (<div key={e} className="px-2.5 py-1.5" style={{ border: `1px solid ${T.borderSub}`, font: '400 12px/1.3 "IBM Plex Sans", sans-serif', color: T.ink }}>{e}</div>))}
                </div>
              </div>
              <div className="mt-auto">
                <div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>ESCALATION RULE</div>
                <div className="mt-2.5" style={{ font: '400 12px/1.5 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{a.escalate}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 px-5 py-4 flex gap-3.5 items-center" style={{ border: `1px solid ${T.border}` }}>
          <span className="px-2 py-1" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.ink, letterSpacing: "0.14em", border: `1px solid ${T.ink}` }}>UNIVERSAL OVERRIDE</span>
          <span style={{ font: '400 13px/1.5 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>Any human can pause, redirect, or stop any agent at any time. No explanation needed. No role required.</span>
        </div>
      </div>
    </section>
  );
}

/* ─── Ori Moment ──────────────────────────────────────────────────────────── */

const ORI_CHARS = [
  { id: "grandma", face: "kiss", name: "GRANDMA", label: "Warm · nagging", quote: "Fine, I'll check your workspace. AGAIN. It's not like I have other things to do.", color: "#C9A862" },
  { id: "cold", face: "confident", name: "COLD", label: "Military · efficient", quote: "Departments: 3. Agents: 12/15 active. Gaps: 2 critical. Action: complete Brand Identity brief.", color: "#8B94A8" },
  { id: "encouraging", face: "calm", name: "ENCOURAGING", label: "Coach · supportive", quote: "You've got 3 departments running — that's real momentum. Let me show you what's next.", color: "#6EB5A2" },
  { id: "chaotic", face: "excited", name: "CHAOTIC", label: "Unfiltered · sharp", quote: "Three departments, one shared concept, zero alignment. That's not a workspace — that's three companies pretending to be one.", color: "#9B82BF" },
  { id: "neutral", face: "default", name: "NEUTRAL", label: "Plain · factual", quote: "Workspace has 3 departments, 12 agents, 2 gaps requiring attention. Recommended next step: complete the Brand Identity brief.", color: "#7DA3C7" },
];

function OriMoment() {
  const [active, setActive] = useState("cold");
  const c = ORI_CHARS.find(x => x.id === active) || ORI_CHARS[1];
  return (
    <section className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="FIG. 04 — OPERATIONS AGENT" title={<>Meet Ori. <span style={{ color: T.inkDim }}>Your COO agent — same intelligence, your choice of voice.</span></>} dek="Ori runs the workspace: routing agents, coordinating domains, flagging what needs a human. Pick the personality that fits how you work — you can change it later." />
        <div className="grid lg:grid-cols-[320px_1fr] min-h-[280px]" style={{ border: `1px solid ${T.border}`, background: T.surface }}>
          <div className="hidden lg:grid place-items-center relative" style={{ borderRight: `1px solid ${T.border}`, color: c.color, background: `radial-gradient(circle at center, ${c.color}10, transparent 70%)`, transition: "color .2s" }}>
            <OriFace expression={c.face} size={200} />
            <div className="absolute bottom-4 left-5" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>EXPRESSION · {c.face.toUpperCase()}</div>
          </div>
          <div className="p-10 flex flex-col justify-center gap-5">
            <div className="inline-flex items-center gap-2.5" style={{ font: '500 11px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: T.inkMuted }}>
              <span className="w-1.5 h-1.5" style={{ background: c.color }} />ORI · {c.name}
            </div>
            <div style={{ font: '500 28px/1.3 "IBM Plex Sans", sans-serif', color: T.ink, letterSpacing: "-0.015em", textWrap: "balance" }}>&ldquo;{c.quote}&rdquo;</div>
            <div style={{ font: '400 13px/1.5 "IBM Plex Sans", sans-serif', color: T.inkDim }}>{c.label}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-5" style={{ border: `1px solid ${T.border}` }}>
          {ORI_CHARS.map((ch, j) => {
            const isActive = ch.id === active;
            return (
              <button key={ch.id} onClick={() => setActive(ch.id)} className="flex flex-col items-center gap-3 py-6 px-4 text-center" style={{ background: isActive ? T.surface : "transparent", borderRight: j < 4 ? `1px solid ${T.borderSub}` : "none", borderTop: isActive ? `2px solid ${ch.color}` : "2px solid transparent", transition: "background .15s" }}>
                <div style={{ color: isActive ? ch.color : T.inkMuted, transition: "color .2s" }}><OriFace expression={ch.face} size={56} /></div>
                <div style={{ font: '500 11px/1 "IBM Plex Mono", monospace', color: isActive ? ch.color : T.ink, letterSpacing: "0.12em" }}>{ch.name}</div>
                <div style={{ font: '400 11px/1.3 "IBM Plex Sans", sans-serif', color: T.inkDim }}>{ch.label}</div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ─── How It Works ────────────────────────────────────────────────────────── */

function HowItWorks() {
  const steps = [
    { n: "01", title: "Create workspace", desc: "Name your org. Set industry context. Connect your LLM key or use bundled access." },
    { n: "02", title: "Deploy departments", desc: "Pick pre-built templates or define your own. Each gets the full 6-layer agent stack." },
    { n: "03", title: "Load knowledge", desc: "Upload brand docs, data, guidelines. The graph structures it into concepts and keywords." },
    { n: "04", title: "Set agency levels", desc: "Choose what needs approval (L3+) vs autonomous (L1–2). Per department or per domain." },
    { n: "05", title: "Operate", desc: "Departments run. Monitor, approve what matters, watch the system improve through feedback loops." },
  ];
  return (
    <section className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="OPERATIONAL PATH" title="From signup to operating in under five minutes." dek="The framework handles the hierarchy. You handle the inputs." />
        <div className="grid grid-cols-1 md:grid-cols-5" style={{ border: `1px solid ${T.border}` }}>
          {steps.map((s, j) => (
            <div key={s.n} className="flex flex-col gap-3.5 p-7 min-h-[200px]" style={{ borderRight: j < 4 ? `1px solid ${T.borderSub}` : "none" }}>
              <div className="flex items-center justify-between">
                <div style={{ font: '500 28px/1 "IBM Plex Mono", monospace', color: T.ink }}>{s.n}</div>
                {j < 4 && <span className="hidden md:inline" style={{ color: T.inkFaint, fontSize: 14 }}>→</span>}
              </div>
              <div style={{ font: '500 15px/1.3 "IBM Plex Sans", sans-serif', color: T.ink }}>{s.title}</div>
              <div style={{ font: '400 13px/1.55 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{s.desc}</div>
            </div>
          ))}
        </div>
        <div className="mt-4 px-5 py-3.5 flex items-center gap-3.5" style={{ border: `1px solid ${T.border}`, font: '500 12px/1.3 "IBM Plex Mono", monospace' }}>
          <span className="w-1.5 h-1.5 animate-pulse" style={{ background: T.emerald }} />
          <span style={{ color: T.inkDim, letterSpacing: "0.1em" }}>AVG · SETUP TIME</span>
          <span style={{ color: T.ink, letterSpacing: "0.04em" }}>UNDER 5 MINUTES TO FIRST OPERATIONAL DEPARTMENT</span>
        </div>
      </div>
    </section>
  );
}

/* ─── Departments ─────────────────────────────────────────────────────────── */

function Departments() {
  const rows = [
    { name: "Branding", domains: 6, status: "LIVE", color: "#C9A862" },
    { name: "Marketing", domains: 5, status: "LIVE", color: "#7DA3C7" },
    { name: "Sales", domains: 4, status: "LIVE", color: "#6EB5A2" },
    { name: "Sustainability", domains: 3, status: "LIVE", color: "#7DB59A" },
    { name: "Product", domains: 4, status: "LIVE", color: "#9B82BF" },
    { name: "Finance", domains: 3, status: "LIVE", color: "#8B94A8" },
    { name: "HR", domains: 3, status: "SOON" }, { name: "Legal", domains: 2, status: "SOON" },
    { name: "Operations", domains: 4, status: "SOON" }, { name: "Customer Care", domains: 3, status: "SOON" },
    { name: "PR & Comms", domains: 3, status: "SOON" }, { name: "Research", domains: 4, status: "SOON" },
  ];
  return (
    <section id="departments" className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="DEPARTMENTS" title="Pre-built. Or build your own." dek="Every department runs the same HAS² framework. Agents are universal — what changes is the knowledge, concepts, and brief." />
        <div style={{ border: `1px solid ${T.border}` }}>
          {rows.map((r, j) => (
            <div key={r.name} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-6 px-5 py-3.5" style={{ borderTop: j === 0 ? "none" : `1px solid ${T.borderSub}`, borderLeft: r.color ? `2px solid ${r.color}40` : "2px solid transparent" }}>
              <div className="flex items-center gap-3.5">
                <span className="w-2 h-2 shrink-0" style={{ background: r.color || T.borderHi }} />{" "}
                <span style={{ font: '500 15px/1 "IBM Plex Sans", sans-serif', color: T.ink }}>{r.name}</span>
              </div>
              <span className="hidden sm:inline" style={{ font: '400 12px/1 "IBM Plex Mono", monospace', color: T.inkDim }}>{r.domains} domains</span>
              <span style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: r.status === "LIVE" ? T.emerald : T.inkFaint, letterSpacing: "0.14em" }}>{r.status}</span>
              <span style={{ color: T.inkFaint, fontSize: 12 }}>›</span>
            </div>
          ))}
        </div>
        <div className="mt-4" style={{ font: '400 12px/1 "IBM Plex Mono", monospace', color: T.inkFaint }}>+ custom departments via config · marketplace coming soon</div>
      </div>
    </section>
  );
}

/* ─── Why Now ─────────────────────────────────────────────────────────────── */

function WhyNow() {
  return (
    <section className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="WHY NOW" title="The window is 18 months." />
        <div className="grid grid-cols-1 md:grid-cols-3" style={{ border: `1px solid ${T.border}` }}>
          {[
            { stat: "−97%", label: "COMPUTE COST", period: "Over 24 months", desc: "What cost $1M two years ago costs $30K today. Running governed agent operations at organizational scale finally makes economic sense." },
            { stat: "Aug 2026", label: "EU AI ACT", period: "Governance deadline", desc: "Every AI deployment in Europe requires audit trails and human oversight. HAS² ships all of this by default — governance is the framework, not an add-on." },
            { stat: "0", label: "COMPETITORS", period: "In this category", desc: "AI companies sell engines. SaaS companies sell tools. Nobody sells the organizational infrastructure that sits between them. The category is wide open." },
          ].map((c, j) => (
            <div key={c.label} className="flex flex-col gap-5 p-8 min-h-[280px]" style={{ borderRight: j < 2 ? `1px solid ${T.borderSub}` : "none" }}>
              <div className="text-[36px] sm:text-[48px] lg:text-[64px]" style={{ fontFamily: '"IBM Plex Mono", monospace', fontWeight: 500, lineHeight: 0.95, color: T.ink, letterSpacing: "-0.03em" }}>{c.stat}</div>
              <div>
                <div style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>{c.label}</div>
                <div className="mt-1" style={{ font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkFaint, letterSpacing: "0.1em" }}>{c.period}</div>
              </div>
              <div style={{ font: '400 14px/1.6 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{c.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Pricing ─────────────────────────────────────────────────────────────── */

function Pricing() {
  const tiers = [
    { tier: "FREE", price: "$0", period: "", hl: false, note: "Try the full framework.", features: ["1 department", "6-layer agent stack", "Knowledge graph", "BYOK only", "Community support"], cta: "Start free", llm: "BYOK only" },
    { tier: "PRO", price: "$49", period: "/mo", hl: false, note: "For teams getting serious.", features: ["3 departments", "Full 6 layers per dept", "Agency level controls", "BYOK or bundled LLM", "Priority support"], cta: "Get started", llm: "BYOK or bundled" },
    { tier: "BUSINESS", price: "$199", period: "/mo", hl: true, note: "Full organizational operations.", features: ["Unlimited departments", "Custom domains & concepts", "Full governance & audit logs", "Cross-department intelligence", "Marketplace access"], cta: "Deploy now", llm: "BYOK or bundled" },
    { tier: "ENTERPRISE", price: "Custom", period: "", hl: false, note: "Dedicated infrastructure.", features: ["Everything in Business", "SSO & compliance", "SLA guarantee", "Dedicated support", "On-premise option"], cta: "Contact us", llm: "Your keys or ours" },
  ];
  return (
    <section id="pricing" className="py-[72px] sm:py-[100px] lg:py-[140px]" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <SectionHeader eyebrow="PRICING" title="Start free. Scale as you operate." dek="Bring your own API key for maximum control, or use our bundled LLM access for simplicity." />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" style={{ border: `1px solid ${T.border}` }}>
          {tiers.map((t, j) => (
            <div key={t.tier} className="flex flex-col gap-5 p-7 relative" style={{ borderRight: j < 3 ? `1px solid ${T.borderSub}` : "none", background: t.hl ? T.surface : "transparent", borderTop: t.hl ? `2px solid ${T.ink}` : "2px solid transparent" }}>
              {t.hl && <div className="absolute top-[-1px] right-5 px-2 py-0.5" style={{ background: T.ink, color: T.bg, font: '500 10px/1 "IBM Plex Mono", monospace', letterSpacing: "0.12em" }}>RECOMMENDED</div>}
              <div>
                <div style={{ font: '500 11px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>{t.tier}</div>
                <div className="mt-3.5 flex items-baseline gap-1">
                  <span style={{ font: '500 36px/1 "IBM Plex Mono", monospace', color: T.ink }}>{t.price}</span>
                  {t.period && <span style={{ font: '400 14px/1 "IBM Plex Mono", monospace', color: T.inkMuted }}>{t.period}</span>}
                </div>
                <div className="mt-2" style={{ font: '400 13px/1.5 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{t.note}</div>
              </div>
              <div className="self-start px-2 py-1" style={{ border: `1px solid ${T.borderSub}`, font: '500 10px/1 "IBM Plex Mono", monospace', color: T.inkMuted, letterSpacing: "0.1em" }}>⌨ {t.llm}</div>
              <ul className="flex-1 flex flex-col gap-2.5 list-none p-0 m-0">
                {t.features.map(f => (<li key={f} className="flex gap-2.5" style={{ font: '400 13px/1.5 "IBM Plex Sans", sans-serif', color: T.ink }}><span style={{ color: T.ink, fontSize: 11, marginTop: 5 }}>›</span>{f}</li>))}
              </ul>
              <Link href={t.tier === "ENTERPRISE" ? "mailto:info@vepartment.com" : "/join"} className="inline-flex items-center justify-center h-10 no-underline" style={{ background: t.hl ? T.ink : "transparent", color: t.hl ? T.bg : T.ink, border: `1px solid ${t.hl ? T.ink : T.border}`, font: '500 13px/1 "IBM Plex Sans", sans-serif' }}>{t.cta}</Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Whitepaper CTA ──────────────────────────────────────────────────────── */

function WhitepaperCTA() {
  return (
    <section className="py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="grid sm:grid-cols-[auto_1fr_auto] items-center gap-7 p-7 px-8" style={{ border: `1px solid ${T.border}`, background: T.surface }}>
          <div className="w-14 h-14 grid place-items-center text-2xl" style={{ border: `1px solid ${T.border}`, color: T.ink }}>📄</div>
          <div>
            <div style={{ font: '500 11px/1 "IBM Plex Mono", monospace', color: T.inkDim, letterSpacing: "0.14em" }}>WHITEPAPER</div>
            <div className="mt-2" style={{ font: '500 22px/1.2 "IBM Plex Sans", sans-serif', color: T.ink }}>The HAS² Framework</div>
            <div className="mt-1.5 max-w-[520px]" style={{ font: '400 13px/1.5 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>Hierarchical Agentic System, Human Agency Scale, 6-layer architecture, knowledge graph design, and the business case for governed AI operations.</div>
          </div>
          <div className="flex gap-2.5">
            <Link href="/whitepaper" className="inline-flex items-center gap-2.5 h-9 px-5 no-underline" style={{ background: T.ink, color: T.bg, border: `1px solid ${T.ink}`, font: '500 14px/1 "IBM Plex Sans", sans-serif' }}>Read online <span className="text-sm">→</span></Link>
            <a href="/Vepartment_Whitepaper.pdf" download className="inline-flex items-center gap-2 h-9 px-5 no-underline" style={{ border: `1px solid ${T.border}`, color: T.ink, font: '500 14px/1 "IBM Plex Sans", sans-serif' }}>↓ PDF</a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Final CTA ───────────────────────────────────────────────────────────── */

function FinalCTA() {
  return (
    <section className="relative py-[140px] text-center overflow-hidden" style={{ borderTop: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <Eyebrow>START TODAY</Eyebrow>
        <h2 className="mt-7 text-[36px] sm:text-[52px] lg:text-[72px]" style={{ fontFamily: '"IBM Plex Sans", sans-serif', fontWeight: 500, lineHeight: 0.98, letterSpacing: "-0.035em", color: T.ink, textWrap: "balance" }}>
          Your organization,<br /><span style={{ color: T.inkDim }}>fully operational.</span>
        </h2>
        <p className="mt-7 mx-auto max-w-[520px]" style={{ font: '400 17px/1.55 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>Deploy your first department for free. Scale to your entire operation when ready. Bring your own LLM or use ours.</p>
        <div className="mt-12 inline-flex gap-3">
          <Link href="/join" className="inline-flex items-center gap-2.5 h-[52px] px-10 no-underline" style={{ background: T.ink, color: T.bg, border: `1px solid ${T.ink}`, font: '500 15px/1 "IBM Plex Sans", sans-serif' }}>Join the waitlist <span className="text-sm">→</span></Link>
          <Link href="/dashboard" className="inline-flex items-center h-[52px] px-10 no-underline" style={{ border: `1px solid ${T.border}`, color: T.ink, font: '500 15px/1 "IBM Plex Sans", sans-serif' }}>View live demo</Link>
        </div>
      </div>
    </section>
  );
}

/* ─── Footer ──────────────────────────────────────────────────────────────── */

/* ─── 3D Visual Narrative ─────────────────────────────────────────────────── */

const NARRATIVE_SCENES = [
  {
    frames: HAS_FRAMES,
    step: "01",
    label: "GOVERNANCE",
    title: "The System",
    text: "Six governance layers compressed into a single operating block. 38 agents execute, monitor, coordinate, and govern — autonomously.",
    detail: "Foundation · Supervision · Execution · Monitoring · Growth · Intelligence",
    link: "#framework",
  },
  {
    frames: DEPT_FRAMES,
    step: "02",
    label: "STRUCTURE",
    title: "Departments",
    text: "Each department stacks four domains. The architecture repeats — every unit carries its own HAS² governance, scaling horizontally.",
    detail: "Brand · Marketing · Sales · Finance — each with 4 domains",
    link: "#departments",
  },
  {
    frames: SCALE_FRAMES,
    step: "03",
    label: "ELASTICITY",
    title: "Elastic Scale",
    text: "Add domains where demand grows, remove where it shrinks. The architecture adapts — no downtime, no redesign.",
    detail: "Zero downtime · Composable · Self-governing units",
    link: "",
  },
];

/** All frame URLs flattened for preloading */
const ALL_NARRATIVE_FRAMES = NARRATIVE_SCENES.flatMap(s => s.frames);

/** Preload images into a shared cache (runs once) */
const frameCache = new Map<string, HTMLImageElement>();
let preloadStarted = false;
function preloadAllFrames() {
  if (preloadStarted) return;
  preloadStarted = true;
  // Load in small batches to avoid choking the network
  let idx = 0;
  const BATCH = 12;
  function loadBatch() {
    const end = Math.min(idx + BATCH, ALL_NARRATIVE_FRAMES.length);
    for (let i = idx; i < end; i++) {
      const src = ALL_NARRATIVE_FRAMES[i];
      if (frameCache.has(src)) continue;
      const img = new window.Image();
      img.src = src;
      frameCache.set(src, img);
    }
    idx = end;
    if (idx < ALL_NARRATIVE_FRAMES.length) requestAnimationFrame(loadBatch);
  }
  loadBatch();
}

/** Step-based: each scroll gesture triggers one full scene animation.
 *  Section pins on screen, wheel/touch advances steps, animation auto-plays. */
function VisualNarrative() {
  const outerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepRef = useRef(0);           // current step: 0, 1, 2
  const animRef = useRef(0);           // animation progress 0→1 within step
  const rafRef = useRef(0);
  const lockedRef = useRef(false);     // true while animation is playing
  const pinnedRef = useRef(false);     // true while section is in viewport
  const [ui, setUi] = useState({ step: 0, animProgress: 0, textVisible: false });

  useEffect(() => { preloadAllFrames(); }, []);

  // Draw current frame on canvas
  const draw = useCallback((step: number, progress: number) => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    const scene = NARRATIVE_SCENES[step];
    if (!scene) return;
    const frameIdx = Math.min(scene.frames.length - 1, Math.floor(progress * scene.frames.length));
    const src = scene.frames[frameIdx];
    const img = frameCache.get(src);

    const rect = cvs.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(rect.width * dpr);
    const ch = Math.round(rect.height * dpr);
    if (cvs.width !== cw || cvs.height !== ch) {
      cvs.width = cw;
      cvs.height = ch;
    }

    ctx.clearRect(0, 0, cw, ch);
    if (img && img.complete && img.naturalWidth > 0) {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const scale = Math.min(cw / iw, ch / ih);
      const dw = iw * scale, dh = ih * scale;
      const dx = (cw - dw) / 2, dy = (ch - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }
  }, []);

  // Animate a step: forward (0→1) or reverse (1→0)
  const playStep = useCallback((step: number, reverse: boolean, onDone: () => void) => {
    lockedRef.current = true;
    cancelAnimationFrame(rafRef.current);
    const scene = NARRATIVE_SCENES[step];
    if (!scene) { lockedRef.current = false; onDone(); return; }
    const duration = reverse ? 2400 : 3000; // reverse is slightly faster
    const start = performance.now();
    const fromVal = reverse ? 1 : 0;
    const toVal = reverse ? 0 : 1;

    // Text: show when playing forward, hide when reversing
    if (!reverse) {
      setTimeout(() => setUi(prev => ({ ...prev, textVisible: true })), 300);
    } else {
      setUi(prev => ({ ...prev, textVisible: false }));
    }

    function tick(now: number) {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / duration);
      // Ease: ease-out forward, ease-in reverse
      const eased = reverse
        ? 1 - (1 - Math.pow(p, 2))     // ease-in: starts slow, accelerates
        : 1 - Math.pow(1 - p, 3);       // ease-out: starts fast, decelerates
      const val = fromVal + (toVal - fromVal) * eased;
      animRef.current = val;
      draw(step, val);
      setUi(prev => ({ ...prev, step, animProgress: val }));

      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        animRef.current = toVal;
        lockedRef.current = false;
        onDone();
      }
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [draw]);

  // Advance: play current step forward, then move to next
  const advance = useCallback(() => {
    if (lockedRef.current) return;
    const cur = stepRef.current;
    if (cur < NARRATIVE_SCENES.length - 1) {
      setUi(prev => ({ ...prev, textVisible: false }));
      stepRef.current = cur + 1;
      setTimeout(() => {
        playStep(cur + 1, false, () => {});
      }, 250);
    } else {
      // Last step done — unpin and let page scroll
      pinnedRef.current = false;
    }
  }, [playStep]);

  // Retreat: reverse current step, then show previous step's last frame
  const retreat = useCallback(() => {
    if (lockedRef.current) return;
    const cur = stepRef.current;
    if (cur > 0) {
      // Reverse current step animation (1→0)
      playStep(cur, true, () => {
        // Move to previous step, show its completed state
        stepRef.current = cur - 1;
        animRef.current = 1;
        draw(cur - 1, 1);
        setUi({ step: cur - 1, animProgress: 1, textVisible: true });
      });
    } else {
      // At step 0 — reverse it, then unpin
      playStep(0, true, () => {
        pinnedRef.current = false;
      });
    }
  }, [playStep, draw]);

  // Scroll/wheel handler — intercepts scroll while pinned
  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;

    let scrollAccum = 0;
    const SCROLL_THRESHOLD = 80; // px of scroll to trigger next step

    const onWheel = (e: WheelEvent) => {
      if (!pinnedRef.current) return;
      if (lockedRef.current) { e.preventDefault(); return; }

      const dir = e.deltaY > 0 ? 1 : -1;
      scrollAccum += Math.abs(e.deltaY);

      if (scrollAccum >= SCROLL_THRESHOLD) {
        scrollAccum = 0;
        if (dir > 0) {
          if (stepRef.current < NARRATIVE_SCENES.length - 1 || animRef.current < 1) {
            e.preventDefault();
            advance();
          }
          // Last step complete — don't prevent, let page scroll
        } else {
          e.preventDefault();
          retreat();
        }
      } else {
        e.preventDefault();
      }
    };

    // Touch support
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (!pinnedRef.current) return;
      touchStartY = e.touches[0].clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!pinnedRef.current || lockedRef.current) return;
      const dy = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(dy) < 40) return;
      if (dy > 0) advance(); else retreat();
    };

    // Intersection observer — pin when section enters viewport
    const obs = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio > 0.3) {
          if (!pinnedRef.current) {
            pinnedRef.current = true;
            scrollAccum = 0;
            // Auto-play first step on enter
            stepRef.current = 0;
            animRef.current = 0;
            setUi({ step: 0, animProgress: 0, textVisible: false });
            draw(0, 0);
            setTimeout(() => playStep(0, false, () => {}), 200);
          }
        }
      }
    }, { threshold: [0.3] });

    obs.observe(el);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      obs.disconnect();
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
      cancelAnimationFrame(rafRef.current);
    };
  }, [advance, retreat, draw, playStep]);

  const scene = NARRATIVE_SCENES[ui.step];

  return (
    <div ref={outerRef} id="visual-narrative" style={{ height: "100vh", borderTop: `1px solid ${T.borderSub}`, position: "relative" }}>
      <div className="flex items-center justify-center" style={{ height: "100vh", background: T.bg, zIndex: 5, position: "relative" }}>
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 w-full flex flex-col lg:flex-row items-center gap-6 lg:gap-12">

          {/* 3D canvas */}
          <div className="relative w-[45vw] sm:w-[38vw] lg:w-[36vw] max-w-[420px] shrink-0" style={{ aspectRatio: "1000 / 1200" }}>
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
          </div>

          {/* Text panel */}
          <div className="flex-1 min-w-0 max-w-[480px]">

            {/* Step rail */}
            <div className="flex gap-1 mb-8">
              {NARRATIVE_SCENES.map((s, i) => {
                const isActive = i === ui.step;
                const isPast = i < ui.step;
                const fill = isActive ? ui.animProgress : isPast ? 1 : 0;
                return (
                  <div key={i} className="flex-1 flex flex-col gap-2">
                    <div className="h-px w-full relative" style={{ background: T.borderHi }}>
                      <div className="absolute inset-y-0 left-0" style={{ width: `${fill * 100}%`, background: isActive ? T.ink : isPast ? T.inkDim : "transparent", transition: isActive ? "none" : "width 0.3s ease" }} />
                    </div>
                    <div className="flex items-center gap-2">
                      <span style={{ font: '600 10px/1 "IBM Plex Mono", monospace', letterSpacing: "0.12em", color: isActive ? T.ink : isPast ? T.inkDim : T.inkFaint }}>{s.step}</span>
                      <span style={{ font: '500 9px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: isActive ? T.inkMuted : T.inkFaint }}>{s.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Scene content */}
            <div style={{ opacity: ui.textVisible ? 1 : 0, transform: `translateY(${ui.textVisible ? 0 : 16}px)`, transition: "opacity 0.35s ease, transform 0.35s ease" }}>
              <div className="flex items-center gap-3 mb-4">
                <span style={{ font: '500 48px/1 "IBM Plex Mono", monospace', letterSpacing: "-0.04em", color: T.borderHi }}>{scene.step}</span>
                {scene.link ? (
                  <Link href={scene.link} className="no-underline hover:opacity-70 transition-opacity" style={{ font: '600 10px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: T.inkDim }}>
                    {scene.label} ↗
                  </Link>
                ) : (
                  <span style={{ font: '600 10px/1 "IBM Plex Mono", monospace', letterSpacing: "0.14em", color: T.inkDim }}>{scene.label}</span>
                )}
              </div>

              <h3 className="text-[28px] sm:text-[36px] lg:text-[44px]" style={{ fontWeight: 500, lineHeight: 1.05, letterSpacing: "-0.025em", color: T.ink }}>
                {scene.title}
              </h3>

              <p className="mt-4" style={{ font: '400 15px/1.65 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>
                {scene.text}
              </p>

              <div className="mt-5 flex flex-wrap gap-x-3 gap-y-1">
                {scene.detail.split(" · ").map((tag, i) => (
                  <span key={i} style={{ font: '400 11px/1.8 "IBM Plex Mono", monospace', letterSpacing: "0.04em", color: T.inkDim }}>{tag}</span>
                ))}
              </div>
            </div>

            {/* Scroll hint */}
            <div className="mt-8 flex items-center gap-2" style={{ opacity: !lockedRef.current && ui.step < 2 ? 0.5 : 0, transition: "opacity 0.3s ease" }}>
              <span style={{ font: '400 10px/1 "IBM Plex Mono", monospace', letterSpacing: "0.12em", color: T.inkFaint }}>SCROLL FOR NEXT</span>
              <span style={{ color: T.inkFaint, fontSize: 12 }}>↓</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer style={{ borderTop: `1px solid ${T.border}`, background: "#09090B" }}>
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <Image src="/images/vepartment-white.png" alt="Vepartment" width={22} height={22} />
            <div className="h-4 w-px" style={{ background: T.border }} />
            <span style={{ font: '400 12px/1 "IBM Plex Mono", monospace', color: T.inkDim }}>Milan, Italy</span>
          </div>
          <div className="flex flex-wrap gap-7">
            {[["Whitepaper", "/whitepaper"], ["Docs", "/dashboard?guide=open"], ["Privacy", "/privacy"], ["Terms", "/terms"]].map(([label, href]) => (
              <Link key={label} href={href} className="no-underline" style={{ font: '400 13px/1 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{label}</Link>
            ))}
          </div>
        </div>
        <div className="my-8 h-px" style={{ background: T.borderSub }} />
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex gap-2.5">
            {[["https://x.com/vepartment", "X"], ["https://www.instagram.com/vepartment/", "IG"], ["https://www.linkedin.com/company/vepartment/", "IN"], ["mailto:info@vepartment.com", "@"]].map(([href, label]) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="w-8 h-8 grid place-items-center no-underline" style={{ border: `1px solid ${T.border}`, color: T.inkDim, font: '500 10px/1 "IBM Plex Mono", monospace' }}>{label}</a>
            ))}
          </div>
          <div className="text-right" style={{ font: '400 11px/1.4 "IBM Plex Mono", monospace', color: T.inkFaint }}>
            © 2026 Vepartment S.r.l. · HAS² Patent Pending · USPTO<br />
            Via Mercadante 3, 20124 Milan · info@vepartment.com
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─── Nav ─────────────────────────────────────────────────────────────────── */

function Nav() {
  return (
    <nav className="fixed inset-x-0 top-0 z-50 h-14" style={{ background: "rgba(11,11,13,0.85)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", borderBottom: `1px solid ${T.borderSub}` }}>
      <div className="max-w-[1200px] h-full mx-auto px-4 sm:px-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 no-underline">
          <Image src="/images/vepartment-white.png" alt="Vepartment" width={22} height={22} />
          <span style={{ color: T.ink, font: '500 14px/1 "IBM Plex Sans", sans-serif' }}>Vepartment</span>
        </Link>
        <div className="hidden md:flex items-center gap-8">
          {[["Framework", "#framework"], ["Departments", "#departments"], ["Pricing", "#pricing"], ["Whitepaper", "/whitepaper"]].map(([label, href]) => (
            <Link key={label} href={href} className="no-underline" style={{ font: '400 13px/1 "IBM Plex Sans", sans-serif', color: T.inkMuted }}>{label}</Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <Link href="/landing-light" className="w-8 h-8 grid place-items-center no-underline" style={{ border: `1px solid ${T.border}`, color: T.inkDim }} title="Light mode">☀</Link>
          <Link href="/join" className="inline-flex items-center gap-2 px-4 py-2 no-underline" style={{ background: T.ink, color: T.bg, font: '500 13px/1 "IBM Plex Sans", sans-serif' }}>Join waitlist →</Link>
        </div>
      </div>
    </nav>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default function LandingDarkPage() {
  return (
    <div className="min-h-screen pt-14" style={{ background: T.bg, color: T.ink, overflowClipMargin: "content-box", overflowX: "clip" }}>
      {/* Background grid */}
      <div className="fixed inset-0 pointer-events-none z-0" style={{ backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.018) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.018) 1px, transparent 1px)`, backgroundSize: "120px 120px" }} />
      <div className="relative z-[1]">
        <Nav />
        <Hero />
        <Problem />
        <Framework />
        <VisualNarrative />
        <Architecture />
        <AgencyScale />
        <OriMoment />
        <HowItWorks />
        <Departments />
        <WhyNow />
        <Pricing />
        <WhitepaperCTA />
        <FinalCTA />
        <Footer />
      </div>
    </div>
  );
}
