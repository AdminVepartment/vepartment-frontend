"use client";

import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

const T = {
  bg: "#0B0B0D",
  ink: "#E8E8EA",
  inkMuted: "#A8A8B0",
  inkDim: "#70707A",
  cyan: "#00C8FF",
  border: "#2A2A2F",
};

const LAYER_INFO = [
  { key: "F", name: "Foundation", desc: "LLM routing, model access, cost control", color: "#8B94A8" },
  { key: "S", name: "Specialist", desc: "Domain agents, tool access, knowledge", color: "#7DA3C7" },
  { key: "E", name: "Executive", desc: "Cross-domain coordination, priorities", color: "#C9A862" },
  { key: "M", name: "Monitor", desc: "Health, drift detection, quality scoring", color: "#6EB5A2" },
  { key: "G", name: "Governance", desc: "Approval gates, audit trails, compliance", color: "#7DB59A" },
  { key: "I", name: "Interface", desc: "Dashboards, chat, human interaction", color: "#00C8FF" },
];

const LOGO_FRAMES = Array.from({ length: 90 }, (_, i) => `/images/3d-shapes/logo-split/split-${String(1 + i * 2).padStart(3, "0")}.png`);
const BUILD_FRAMES = Array.from({ length: 180 }, (_, i) => `/images/3d-shapes/has-building/build-${String(1 + i * 2).padStart(3, "0")}.png`);
const DOMAIN_FRAMES = Array.from({ length: 180 }, (_, i) => `/images/3d-shapes/domain-build/build-${String(1 + i * 2).padStart(4, "0")}.png`);
const SCALE_FRAMES = Array.from({ length: 90 }, (_, i) => `/images/3d-shapes/domain-scale/scale-${String(1 + i * 2).padStart(4, "0")}.png`);

const DOMAIN_INFO = [
  { key: "01", name: "Brand Identity", desc: "Identity, positioning, visual systems", color: "#B0B4BC" },
  { key: "02", name: "Marketing", desc: "Campaigns, content, audience targeting", color: "#B0B4BC" },
  { key: "03", name: "Sales", desc: "Pipeline, outreach, deal intelligence", color: "#B0B4BC" },
  { key: "04", name: "Product", desc: "Roadmaps, specs, feature lifecycle", color: "#B0B4BC" },
];

/* ═══════════════════════════════════════════════════════════════════════════
   SINGLE SCROLL CONTROLLER — drives everything from one scroll position
   ═══════════════════════════════════════════════════════════════════════════ */

export default function Landing3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [currentStep, setCurrentStep] = useState(0); // 0=logo, 1-4=HAS, 5-6=domains, 7=cta
  const [animFrame, setAnimFrame] = useState(0);
  const [domainFrame, setDomainFrame] = useState(0);
  const [scaleFrame, setScaleFrame] = useState(0);
  const isAnimating = useRef(false);

  const TOTAL_STEPS = 8; // 0=logo, 1-4=HAS building, 5=department build, 6=scale, 7=CTA

  // Step frame ranges (HAS building frames for steps 1-4)
  const STEP_FRAMES: [number, number][] = [
    [0, 0],       // 0: logo (no building frames)
    [0, 29],      // 1: cube
    [30, 89],     // 2: explode + agents
    [90, 119],    // 3: agents fade, clean floors
    [120, 179],   // 4: merge back
    [0, 0],       // 5: department build (uses domainFrame)
    [0, 0],       // 6: scale (uses scaleFrame)
    [0, 0],       // 7: cta
  ];

  // Animate frames when step changes
  useEffect(() => {
    if (currentStep === 0 || currentStep === TOTAL_STEPS - 1) return;

    // Scale step (6) — plays all 90 frames
    if (currentStep === 6) {
      let frame = 0;
      isAnimating.current = true;

      const interval = setInterval(() => {
        frame++;
        if (frame > 89) {
          clearInterval(interval);
          isAnimating.current = false;
          return;
        }
        setScaleFrame(frame);
      }, 33);

      setScaleFrame(0);
      return () => { clearInterval(interval); isAnimating.current = false; };
    }

    // Department build step (5) — plays all 180 frames
    if (currentStep === 5) {
      let frame = 0;
      isAnimating.current = true;

      const interval = setInterval(() => {
        frame++;
        if (frame > 179) {
          clearInterval(interval);
          isAnimating.current = false;
          return;
        }
        setDomainFrame(frame);
      }, 33);

      setDomainFrame(0);
      return () => { clearInterval(interval); isAnimating.current = false; };
    }

    // HAS building steps (1-4)
    const [start, end] = STEP_FRAMES[currentStep];
    let frame = start;
    isAnimating.current = true;

    const interval = setInterval(() => {
      frame++;
      if (frame > end) {
        clearInterval(interval);
        isAnimating.current = false;
        return;
      }
      setAnimFrame(frame);
    }, 33); // ~30fps

    setAnimFrame(start);
    return () => { clearInterval(interval); isAnimating.current = false; };
  }, [currentStep]);

  // Wheel/scroll → snap to next/prev step
  useEffect(() => {
    let lastScroll = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = Date.now();
      if (now - lastScroll < 800) return; // debounce
      if (isAnimating.current) return; // wait for animation
      lastScroll = now;

      if (e.deltaY > 0 && currentStep < TOTAL_STEPS - 1) {
        setCurrentStep(s => s + 1);
      } else if (e.deltaY < 0 && currentStep > 0) {
        setCurrentStep(s => s - 1);
      }
    };

    // Touch support
    let touchStart = 0;
    const onTouchStart = (e: TouchEvent) => { touchStart = e.touches[0].clientY; };
    const onTouchEnd = (e: TouchEvent) => {
      const diff = touchStart - e.changedTouches[0].clientY;
      if (isAnimating.current) return;
      if (Math.abs(diff) < 50) return;
      if (diff > 0 && currentStep < TOTAL_STEPS - 1) setCurrentStep(s => s + 1);
      if (diff < 0 && currentStep > 0) setCurrentStep(s => s - 1);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [currentStep]);

  // Map step to scroll-like values for existing UI logic
  const scrollPct = [0, 0.12, 0.25, 0.37, 0.5, 0.65, 0.8, 0.95][currentStep];

  // Logo
  const logoFrame = currentStep === 0 ? 0 : 64;
  const logoVisible = currentStep === 0;
  const logoOpacity = currentStep === 0 ? 1 : 0;

  // HAS Building frame from animation
  const buildFrame = Math.min(179, Math.max(0, animFrame));
  const step = currentStep;

  const buildVisible = currentStep >= 1 && currentStep <= 4;
  const buildOpacity = buildVisible ? 1 : 0;

  // Layer labels visible during step 3 — stagger by frame
  const layerThresholds = [105, 100, 97, 94, 92, 90]; // frame numbers

  // Department build section
  const domainBuildFrame = Math.min(179, Math.max(0, domainFrame));
  const domainVisible = currentStep === 5;
  const domainOpacity = domainVisible ? 1 : 0;

  // Department labels visible — stagger as each dept completes
  const deptThresholds = [50, 100, 140, 160]; // frame numbers matching dept build times

  // Scale section
  const scaleBuildFrame = Math.min(89, Math.max(0, scaleFrame));
  const scaleVisible = currentStep === 6;
  const scaleOpacity = scaleVisible ? 1 : 0;

  // CTA
  const ctaVisible = currentStep === TOTAL_STEPS - 1;
  const ctaOpacity = ctaVisible ? 1 : 0;

  // Wordmark
  const wordmarkVisible = currentStep === 0;

  return (
    <div style={{ background: T.bg, fontFamily: '"IBM Plex Sans", sans-serif' }}>
      {/* Nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 px-6 sm:px-8 h-14 flex items-center" style={{ background: "rgba(11,11,13,0.85)", backdropFilter: "blur(12px)", borderBottom: `1px solid ${T.border}` }}>
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-[22px] h-[22px] grid place-items-center" style={{ background: T.ink, color: T.bg, fontWeight: 700, fontSize: 12 }}>V</div>
          <span style={{ fontWeight: 600, fontSize: 14, color: T.ink }}>Vepartment</span>
        </Link>
        <div className="flex-1" />
        <Link href="/auth" className="px-4 py-1.5 text-[13px] font-medium" style={{ background: T.cyan, color: T.bg }}>Get started</Link>
      </nav>

      {/* Full screen — step-based, no scroll */}
      <div ref={containerRef} className="h-screen overflow-hidden">
        <div className="h-screen flex items-center justify-center">

          {/* === LOGO LAYER === */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-200"
            style={{ opacity: logoOpacity, pointerEvents: logoVisible ? "auto" : "none" }}
          >
            <div className="relative w-[80vw] max-w-[650px] aspect-[7/4]">
              <Image src={LOGO_FRAMES[logoFrame]} alt="Vepartment" fill className="object-contain" priority unoptimized />
            </div>

            {/* Scroll hint */}
            {scrollPct < 0.03 && (
              <div className="absolute bottom-10 flex flex-col items-center gap-2">
                <span style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 10, letterSpacing: "0.15em", color: T.inkDim }}>SCROLL TO EXPLORE</span>
                <div className="w-px h-6 animate-pulse" style={{ background: `linear-gradient(to bottom, ${T.cyan}, transparent)` }} />
              </div>
            )}

            {/* Wordmark */}
            <div
              className="mt-4 transition-all duration-500"
              style={{
                opacity: wordmarkVisible ? 1 : 0,
                transform: wordmarkVisible ? "translateY(0)" : "translateY(10px)",
                fontFamily: '"IBM Plex Mono", monospace', fontSize: 14, fontWeight: 600, letterSpacing: "0.25em", color: T.ink,
              }}
            >
              VEPARTMENT
            </div>
          </div>

          {/* === BUILDING LAYER — 4 STEPS === */}
          <div
            className="absolute inset-0 flex items-center justify-center transition-opacity duration-300"
            style={{ opacity: buildOpacity, pointerEvents: buildVisible ? "auto" : "none" }}
          >
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 w-full flex flex-row items-center gap-3 sm:gap-6 lg:gap-10">

              {/* Diagram */}
              <div className="relative w-[40vw] sm:w-[45vw] lg:w-1/2 max-w-[480px] aspect-square shrink-0">
                <Image src={BUILD_FRAMES[buildFrame]} alt="HAS Architecture" fill className="object-contain" unoptimized />
              </div>

              {/* Right panel — changes per step */}
              <div className="flex-1 min-w-0 max-w-[400px]">

                {/* STEP 1: The System */}
                <div className="transition-all duration-500" style={{
                  opacity: step === 1 ? 1 : 0,
                  transform: step === 1 ? "translateY(0)" : "translateY(20px)",
                  position: step === 1 ? "relative" : "absolute",
                  pointerEvents: step === 1 ? "auto" : "none",
                }}>
                  <div className="inline-flex items-center gap-2.5 mb-3" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: T.cyan }}>
                    <span className="w-4 h-px" style={{ background: T.cyan }} />STEP 01
                  </div>
                  <h2 className="text-[22px] sm:text-[32px] lg:text-[40px]" style={{ fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.02em", color: T.ink }}>
                    The System
                  </h2>
                  <p className="mt-3 text-[13px] sm:text-[15px]" style={{ lineHeight: 1.5, color: T.inkMuted }}>
                    One unified architecture. Six governance layers compressed into a single operating block.
                  </p>
                </div>

                {/* STEP 2: 38 Agents */}
                <div className="transition-all duration-500" style={{
                  opacity: step === 2 ? 1 : 0,
                  transform: step === 2 ? "translateY(0)" : "translateY(20px)",
                  position: step === 2 ? "relative" : "absolute",
                  pointerEvents: step === 2 ? "auto" : "none",
                }}>
                  <div className="inline-flex items-center gap-2.5 mb-3" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: T.cyan }}>
                    <span className="w-4 h-px" style={{ background: T.cyan }} />STEP 02
                  </div>
                  <h2 className="text-[22px] sm:text-[32px] lg:text-[40px]" style={{ fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.02em", color: T.ink }}>
                    38 Agents
                  </h2>
                  <p className="mt-3 text-[13px] sm:text-[15px]" style={{ lineHeight: 1.5, color: T.inkMuted }}>
                    Each layer runs specialized AI agents. They execute, monitor, coordinate, and govern — autonomously.
                  </p>
                </div>

                {/* STEP 3: Six Layers */}
                <div className="transition-all duration-500" style={{
                  opacity: step === 3 ? 1 : 0,
                  transform: step === 3 ? "translateY(0)" : "translateY(20px)",
                  position: step === 3 ? "relative" : "absolute",
                  pointerEvents: step === 3 ? "auto" : "none",
                }}>
                  <div className="inline-flex items-center gap-2.5 mb-3" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: T.cyan }}>
                    <span className="w-4 h-px" style={{ background: T.cyan }} />STEP 03
                  </div>
                  <h2 className="text-[22px] sm:text-[32px] lg:text-[40px] mb-4" style={{ fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.02em", color: T.ink }}>
                    Six Layers
                  </h2>
                  <div className="space-y-0.5">
                    {LAYER_INFO.map((layer, i) => {
                      const t = layerThresholds[i];
                      const visible = animFrame > t;
                      return (
                        <div key={layer.key} className="flex items-center gap-2 sm:gap-3 py-1 sm:py-1.5 transition-all duration-400" style={{
                          opacity: visible ? 1 : 0,
                          transform: visible ? "translateX(0)" : "translateX(16px)",
                        }}>
                          <div className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 grid place-items-center" style={{
                            background: layer.color,
                            fontFamily: '"IBM Plex Mono", monospace', fontSize: 9, fontWeight: 700, color: "#0D0D0F",
                          }}>{layer.key}</div>
                          <span className="text-[11px] sm:text-[13px]" style={{ fontWeight: 500, color: T.ink }}>{layer.name}</span>
                          <span className="text-[9px] sm:text-[10px] hidden sm:inline" style={{ color: T.inkDim }}>{layer.desc}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* STEP 4: One Architecture */}
                <div className="transition-all duration-500" style={{
                  opacity: step === 4 ? 1 : 0,
                  transform: step === 4 ? "translateY(0)" : "translateY(20px)",
                  position: step === 4 ? "relative" : "absolute",
                  pointerEvents: step === 4 ? "auto" : "none",
                }}>
                  <div className="inline-flex items-center gap-2.5 mb-3" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: T.cyan }}>
                    <span className="w-4 h-px" style={{ background: T.cyan }} />STEP 04
                  </div>
                  <h2 className="text-[22px] sm:text-[32px] lg:text-[40px]" style={{ fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.02em", color: T.ink }}>
                    One Architecture
                  </h2>
                  <p className="mt-3 text-[13px] sm:text-[15px]" style={{ lineHeight: 1.5, color: T.inkMuted }}>
                    Everything converges. Six layers. 38 agents. One patent-pending system that runs like an organization.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* === DEPARTMENT BUILD — STEP 5 === */}
          <div
            className="absolute inset-0 flex items-center justify-center transition-opacity duration-300"
            style={{ opacity: domainOpacity, pointerEvents: domainVisible ? "auto" : "none" }}
          >
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 w-full flex flex-row items-center gap-3 sm:gap-6 lg:gap-10">

              {/* Department animation */}
              <div className="relative w-[40vw] sm:w-[45vw] lg:w-1/2 max-w-[480px] aspect-square shrink-0">
                <Image src={DOMAIN_FRAMES[domainBuildFrame]} alt="Department Build" fill className="object-contain" unoptimized />
              </div>

              {/* Right panel */}
              <div className="flex-1 min-w-0 max-w-[400px]">
                <div className="inline-flex items-center gap-2.5 mb-3" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: T.cyan }}>
                  <span className="w-4 h-px" style={{ background: T.cyan }} />STEP 05
                </div>
                <h2 className="text-[22px] sm:text-[32px] lg:text-[40px]" style={{ fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.02em", color: T.ink }}>
                  Departments
                </h2>
                <p className="mt-3 mb-5 text-[13px] sm:text-[15px]" style={{ lineHeight: 1.5, color: T.inkMuted }}>
                  Each department stacks four domains. The architecture repeats — every unit carries its own HAS² governance, scaling horizontally.
                </p>

                {/* Domain labels — stagger in as blocks appear */}
                <div className="space-y-0.5">
                  {DOMAIN_INFO.map((dept, i) => {
                    const t = deptThresholds[i];
                    const visible = domainFrame > t;
                    return (
                      <div key={dept.key} className="flex items-center gap-2 sm:gap-3 py-1 sm:py-1.5 transition-all duration-400" style={{
                        opacity: visible ? 1 : 0,
                        transform: visible ? "translateX(0)" : "translateX(16px)",
                      }}>
                        <div className="w-5 h-5 sm:w-6 sm:h-6 shrink-0 grid place-items-center" style={{
                          background: dept.color,
                          fontFamily: '"IBM Plex Mono", monospace', fontSize: 8, fontWeight: 700, color: "#0D0D0F",
                        }}>{dept.key}</div>
                        <span className="text-[11px] sm:text-[13px]" style={{ fontWeight: 500, color: T.ink }}>{dept.name}</span>
                        <span className="text-[9px] sm:text-[10px] hidden sm:inline" style={{ color: T.inkDim }}>{dept.desc}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* === SCALE LAYER — STEP 6 === */}
          <div
            className="absolute inset-0 flex items-center justify-center transition-opacity duration-300"
            style={{ opacity: scaleOpacity, pointerEvents: scaleVisible ? "auto" : "none" }}
          >
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 w-full flex flex-row items-center gap-3 sm:gap-6 lg:gap-10">

              {/* Scale animation */}
              <div className="relative w-[40vw] sm:w-[45vw] lg:w-1/2 max-w-[480px] aspect-square shrink-0">
                <Image src={SCALE_FRAMES[scaleBuildFrame]} alt="Scale" fill className="object-contain" unoptimized />
              </div>

              {/* Right panel */}
              <div className="flex-1 min-w-0 max-w-[400px]">
                <div className="inline-flex items-center gap-2.5 mb-3" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 11, letterSpacing: "0.14em", color: T.cyan }}>
                  <span className="w-4 h-px" style={{ background: T.cyan }} />STEP 06
                </div>
                <h2 className="text-[22px] sm:text-[32px] lg:text-[40px]" style={{ fontWeight: 500, lineHeight: 1.08, letterSpacing: "-0.02em", color: T.ink }}>
                  Elastic Scale
                </h2>
                <p className="mt-3 text-[13px] sm:text-[15px]" style={{ lineHeight: 1.5, color: T.inkMuted }}>
                  Departments scale independently. Add domains where demand grows, remove where it shrinks. The architecture adapts — no downtime, no redesign.
                </p>
              </div>
            </div>
          </div>

          {/* === CTA LAYER === */}
          <div
            className="absolute inset-0 flex items-center justify-center transition-opacity duration-500"
            style={{ opacity: ctaOpacity, pointerEvents: ctaVisible ? "auto" : "none" }}
          >
            <div className="text-center">
              <Link href="/auth" className="inline-flex items-center gap-2 px-8 py-3.5 font-semibold text-[15px] transition-all hover:brightness-110" style={{ background: T.cyan, color: T.bg }}>
                Get started free &rarr;
              </Link>
              <div className="mt-6" style={{ fontFamily: '"IBM Plex Mono", monospace', fontSize: 10, letterSpacing: "0.12em", color: T.inkDim }}>
                PATENT PENDING &middot; HAS&sup2; FRAMEWORK
              </div>
            </div>
          </div>
          {/* Step indicator dots */}
          <div className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 flex flex-col gap-3 z-20">
            {Array.from({ length: TOTAL_STEPS }, (_, s) => s).map((s) => (
              <button
                key={s}
                onClick={() => setCurrentStep(s)}
                className="w-2 h-2 rounded-full transition-all duration-300"
                style={{
                  background: currentStep === s ? T.cyan : T.inkDim,
                  transform: currentStep === s ? "scale(1.5)" : "scale(1)",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
