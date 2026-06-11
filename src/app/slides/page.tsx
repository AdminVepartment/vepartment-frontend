"use client";

import { useState, useCallback, useEffect } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

// ── Slide Data ───────────────────────────────────────────────────────────────

interface Slide {
  id: string;
  content: React.ReactNode;
}

// ── Animated shapes ──────────────────────────────────────────────────────────

function FloatingShape({ shape, color, size, x, y, delay, duration, opacity, rotate }: {
  shape: "square" | "triangle" | "circle" | "diamond" | "line";
  color: string; size: number; x: string; y: string; delay: string;
  duration?: string; opacity?: number; rotate?: number;
}) {
  const style: React.CSSProperties = {
    left: x, top: y, animationDelay: delay, color,
    animationDuration: duration ?? "3s",
    opacity: opacity ?? 0.15,
    transform: rotate ? `rotate(${rotate}deg)` : undefined,
  };
  const cls = "absolute animate-float pointer-events-none";
  switch (shape) {
    case "square": return <svg width={size} height={size} viewBox="0 0 10 10" className={cls} style={style}><rect x="1" y="1" width="8" height="8" fill="currentColor" /></svg>;
    case "triangle": return <svg width={size} height={size} viewBox="0 0 10 10" className={cls} style={style}><polygon points="5,1 9,9 1,9" fill="currentColor" /></svg>;
    case "circle": return <svg width={size} height={size} viewBox="0 0 10 10" className={cls} style={style}><circle cx="5" cy="5" r="4" fill="currentColor" /></svg>;
    case "diamond": return <svg width={size} height={size} viewBox="0 0 10 10" className={cls} style={style}><polygon points="5,0 10,5 5,10 0,5" fill="currentColor" /></svg>;
    case "line": return <svg width={size * 3} height={2} className={cls} style={style}><line x1="0" y1="1" x2={size * 3} y2="1" stroke="currentColor" strokeWidth="1" /></svg>;
  }
}

// Reusable ambient background — scattered shapes across the slide
function AmbientShapes() {
  return (
    <>
      <FloatingShape shape="square" color="#00C8FF" size={8} x="8%" y="12%" delay="0s" duration="4s" opacity={0.08} />
      <FloatingShape shape="triangle" color="#8C90A0" size={6} x="92%" y="8%" delay="1s" duration="5s" opacity={0.06} rotate={15} />
      <FloatingShape shape="circle" color="#7B9EB8" size={5} x="85%" y="88%" delay="2s" duration="3.5s" opacity={0.07} />
      <FloatingShape shape="diamond" color="#B89560" size={7} x="5%" y="85%" delay="0.5s" duration="4.5s" opacity={0.06} rotate={-10} />
      <FloatingShape shape="line" color="#2A2A2E" size={20} x="20%" y="50%" delay="1.5s" duration="6s" opacity={0.1} rotate={45} />
      <FloatingShape shape="square" color="#5FA89A" size={4} x="50%" y="5%" delay="2.5s" duration="5s" opacity={0.05} rotate={30} />
      <FloatingShape shape="triangle" color="#9E87B5" size={5} x="45%" y="92%" delay="0.8s" duration="4s" opacity={0.06} rotate={-20} />
    </>
  );
}

// ── Slides ───────────────────────────────────────────────────────────────────

const SLIDES: Slide[] = [
  // 1. Title
  {
    id: "title",
    content: (
      <div className="flex flex-col items-center justify-center h-full px-8 text-center relative">
        <AmbientShapes />
        <FloatingShape shape="square" color="#00C8FF" size={24} x="15%" y="18%" delay="0s" duration="4s" opacity={0.2} />
        <FloatingShape shape="triangle" color="#8C90A0" size={18} x="82%" y="12%" delay="0.5s" duration="5s" opacity={0.15} rotate={10} />
        <FloatingShape shape="diamond" color="#B89560" size={16} x="8%" y="72%" delay="1s" duration="3.5s" opacity={0.18} />
        <FloatingShape shape="circle" color="#7B9EB8" size={20} x="88%" y="68%" delay="1.5s" duration="4.5s" opacity={0.15} />
        <FloatingShape shape="line" color="#00C8FF" size={30} x="30%" y="30%" delay="2s" duration="6s" opacity={0.08} rotate={-30} />
        <FloatingShape shape="square" color="#9E87B5" size={10} x="70%" y="45%" delay="0.8s" duration="5.5s" opacity={0.1} rotate={45} />

        <Image src="/images/vepartment-white.png" alt="V" width={48} height={48} priority className="mb-6 animate-fade-in-slow" />
        <h1 className="text-[32px] font-medium tracking-tight text-foreground animate-slide-up" style={{ animationDelay: "0.2s" }}>
          Vepartment
        </h1>
        <p className="text-[13px] font-mono text-primary tracking-[0.14em] uppercase mt-2 animate-slide-up" style={{ animationDelay: "0.4s" }}>
          AI-Native Infrastructure
        </p>
        <div className="w-12 h-px bg-primary/30 mt-6 animate-slide-up" style={{ animationDelay: "0.6s" }} />
        <p className="text-[11px] text-foreground-dim mt-4 animate-slide-up" style={{ animationDelay: "0.8s" }}>
          Aly Taghipour Changiz · Founder
        </p>
      </div>
    ),
  },

  // 2. The Problem
  {
    id: "problem",
    content: (
      <div className="flex flex-col justify-center h-full px-8 relative">
        <AmbientShapes />
        <FloatingShape shape="square" color="#EF4444" size={14} x="85%" y="22%" delay="0s" duration="3s" opacity={0.2} />
        <FloatingShape shape="square" color="#EF4444" size={11} x="75%" y="35%" delay="0.3s" duration="4s" opacity={0.15} rotate={15} />
        <FloatingShape shape="square" color="#EF4444" size={8} x="92%" y="48%" delay="0.6s" duration="3.5s" opacity={0.12} rotate={30} />
        <FloatingShape shape="triangle" color="#EF4444" size={10} x="80%" y="60%" delay="1s" duration="5s" opacity={0.08} rotate={-10} />

        <p className="text-[10px] font-mono text-error uppercase tracking-[0.14em] mb-4 animate-slide-up">The Problem</p>
        <h2 className="text-[26px] font-medium text-foreground leading-[1.3] mb-8 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          AI has engines.<br />
          It has no<br />
          <span className="text-error">organization.</span>
        </h2>
        <div className="space-y-4">
          {[
            "No departments, no hierarchy",
            "No governance or oversight",
            "No persistent knowledge",
            "No human control at scale",
          ].map((t, i) => (
            <div key={t} className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
              <div className="w-[5px] h-[5px] bg-error/60 shrink-0" />
              <span className="text-[14px] text-foreground-muted">{t}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },

  // 3. The Insight
  {
    id: "insight",
    content: (
      <div className="flex flex-col justify-center h-full px-8 relative">
        <AmbientShapes />
        <FloatingShape shape="diamond" color="#00C8FF" size={22} x="80%" y="18%" delay="0s" duration="4s" opacity={0.2} />
        <FloatingShape shape="circle" color="#00C8FF" size={12} x="15%" y="30%" delay="1s" duration="5s" opacity={0.1} />
        <FloatingShape shape="line" color="#00C8FF" size={25} x="60%" y="75%" delay="0.5s" duration="6s" opacity={0.08} rotate={-15} />

        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-4 animate-slide-up">The Insight</p>
        <h2 className="text-[24px] font-medium text-foreground leading-[1.3] mb-6 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          Every company that deploys AI agents needs an{" "}
          <span className="text-primary">organizational layer</span>
        </h2>
        <div className="border-l-2 border-primary/40 pl-4 animate-slide-up" style={{ animationDelay: "0.3s" }}>
          <p className="text-[14px] text-foreground-muted leading-relaxed italic">
            &ldquo;Kubernetes organized containers.<br />
            Terraform organized infrastructure.<br />
            <span className="text-primary not-italic font-medium">Vepartment organizes AI agents.&rdquo;</span>
          </p>
        </div>
      </div>
    ),
  },

  // 4. What We Built
  {
    id: "solution",
    content: (
      <div className="flex flex-col justify-center h-full px-8 relative">
        <AmbientShapes />
        <FloatingShape shape="circle" color="#7B9EB8" size={18} x="88%" y="28%" delay="0s" duration="4s" opacity={0.18} />
        <FloatingShape shape="triangle" color="#5FA89A" size={16} x="8%" y="78%" delay="0.5s" duration="5s" opacity={0.15} rotate={-15} />
        <FloatingShape shape="square" color="#B89560" size={10} x="90%" y="75%" delay="1.2s" duration="3.5s" opacity={0.1} rotate={20} />
        <FloatingShape shape="diamond" color="#00C8FF" size={8} x="12%" y="15%" delay="1.8s" duration="4.5s" opacity={0.08} />

        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-4 animate-slide-up">The Solution</p>
        <h2 className="text-[22px] font-medium text-foreground leading-[1.3] mb-8 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          Deploy governed AI departments with one config
        </h2>

        <div className="space-y-3">
          {[
            { icon: "□", label: "Departments", desc: "AI teams with roles & hierarchy", color: "#00C8FF" },
            { icon: "◇", label: "Agents", desc: "38 agents across 6 layers", color: "#B89560" },
            { icon: "○", label: "Knowledge", desc: "Persistent graph per domain", color: "#7B9EB8" },
            { icon: "△", label: "Governance", desc: "Human approval at every level", color: "#5FA89A" },
          ].map((item, i) => (
            <div key={item.label} className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: `${0.3 + i * 0.1}s` }}>
              <div className="w-8 h-8 flex items-center justify-center border shrink-0" style={{ borderColor: `${item.color}50`, color: item.color }}>
                <span className="text-[14px]">{item.icon}</span>
              </div>
              <div>
                <p className="text-[13px] text-foreground font-medium">{item.label}</p>
                <p className="text-[11px] text-foreground-dim">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },

  // 5. HAS² Framework
  {
    id: "has2",
    content: (
      <div className="flex flex-col justify-center h-full px-8 relative">
        <AmbientShapes />
        <FloatingShape shape="square" color="#8C90A0" size={8} x="90%" y="15%" delay="0s" duration="4s" opacity={0.12} />
        <FloatingShape shape="circle" color="#7B9EB8" size={6} x="88%" y="35%" delay="0.4s" duration="3.5s" opacity={0.1} />
        <FloatingShape shape="diamond" color="#B89560" size={7} x="92%" y="52%" delay="0.8s" duration="4.5s" opacity={0.1} />
        <FloatingShape shape="triangle" color="#5FA89A" size={6} x="86%" y="68%" delay="1.2s" duration="5s" opacity={0.1} />
        <FloatingShape shape="square" color="#7BA680" size={5} x="90%" y="80%" delay="1.6s" duration="3.8s" opacity={0.08} />
        <FloatingShape shape="circle" color="#9E87B5" size={6} x="88%" y="90%" delay="2s" duration="4.2s" opacity={0.08} />
        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-4 animate-slide-up">The Framework</p>

        <div className="flex items-center gap-3 mb-6 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          <div className="w-10 h-10 border border-primary/40 bg-primary/5 flex items-center justify-center">
            <span className="font-mono text-[14px] text-primary font-bold">H²</span>
          </div>
          <div>
            <p className="text-[16px] text-foreground font-medium">HAS²</p>
            <p className="text-[10px] text-foreground-dim">Hierarchical Agentic System + Human Agency Scale</p>
          </div>
        </div>

        <div className="space-y-2">
          {[
            { code: "L1", name: "Foundation", color: "#8C90A0", desc: "Rules & context" },
            { code: "L2", name: "Strategy", color: "#7B9EB8", desc: "Planning & goals" },
            { code: "L3", name: "Execution", color: "#B89560", desc: "Create & deliver" },
            { code: "L4", name: "Monitoring", color: "#5FA89A", desc: "Quality & compliance" },
            { code: "L5", name: "Growth", color: "#7BA680", desc: "Optimize & scale" },
            { code: "L6", name: "Innovation", color: "#9E87B5", desc: "Discover & adapt" },
          ].map((layer, i) => (
            <div key={layer.code} className="flex items-center gap-3 animate-slide-up" style={{ animationDelay: `${0.25 + i * 0.08}s` }}>
              <div className="w-2 h-2 shrink-0" style={{ backgroundColor: layer.color }} />
              <span className="text-[10px] font-mono w-6 shrink-0" style={{ color: layer.color }}>{layer.code}</span>
              <span className="text-[13px] text-foreground font-medium flex-1">{layer.name}</span>
              <span className="text-[10px] text-foreground-dim">{layer.desc}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },

  // 6. Single Domain — Layers as living system
  {
    id: "domain-layers",
    content: (
      <div className="flex flex-col justify-center h-full px-6 relative">
        <AmbientShapes />
        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-3 animate-slide-up">One Domain</p>
        <p className="text-[14px] text-foreground-muted mb-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
          Each layer builds on the one below.<br />Data flows up. Control flows down.
        </p>

        {/* Animated layer stack */}
        <div className="relative mx-auto w-full max-w-[300px]">
          {[
            { code: "L6", name: "Innovation", color: "#9E87B5", desc: "Discover new opportunities", icon: "◇" },
            { code: "L5", name: "Growth", color: "#7BA680", desc: "Optimize & scale", icon: "△" },
            { code: "L4", name: "Monitoring", color: "#5FA89A", desc: "Review quality", icon: "○" },
            { code: "L3", name: "Execution", color: "#B89560", desc: "Create & deliver", icon: "◇" },
            { code: "L2", name: "Strategy", color: "#7B9EB8", desc: "Plan & target", icon: "△" },
            { code: "L1", name: "Foundation", color: "#8C90A0", desc: "Rules & knowledge", icon: "□" },
          ].reverse().map((layer, i) => (
            <div
              key={layer.code}
              className="flex items-center gap-3 py-2.5 border-b border-border-subtle/30 animate-slide-up"
              style={{ animationDelay: `${0.2 + i * 0.1}s` }}
            >
              {/* Layer indicator */}
              <div className="w-10 flex flex-col items-center gap-1 shrink-0">
                <span className="text-[16px]" style={{ color: layer.color }}>{layer.icon}</span>
                <span className="text-[7px] font-mono" style={{ color: layer.color }}>{layer.code}</span>
              </div>
              {/* Bar */}
              <div className="flex-1 relative h-7 overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 animate-bar-fill"
                  style={{
                    backgroundColor: `${layer.color}15`,
                    borderLeft: `2px solid ${layer.color}`,
                    animationDelay: `${0.5 + i * 0.15}s`,
                  }}
                />
                <div className="relative z-10 flex items-center h-full px-2">
                  <span className="text-[11px] text-foreground font-medium">{layer.name}</span>
                  <span className="text-[9px] text-foreground-dim ml-auto">{layer.desc}</span>
                </div>
              </div>
            </div>
          ))}

          {/* Flow arrows */}
          <div className="absolute -right-6 top-0 bottom-0 flex flex-col items-center justify-center gap-1 animate-slide-up" style={{ animationDelay: "1s" }}>
            <span className="text-[7px] font-mono text-primary/40 rotate-90 whitespace-nowrap">DATA ↑</span>
          </div>
          <div className="absolute -left-6 top-0 bottom-0 flex flex-col items-center justify-center gap-1 animate-slide-up" style={{ animationDelay: "1.2s" }}>
            <span className="text-[7px] font-mono text-warning/40 rotate-90 whitespace-nowrap">CONTROL ↓</span>
          </div>
        </div>

        {/* Human at top */}
        <div className="flex items-center justify-center gap-2 mt-4 animate-slide-up" style={{ animationDelay: "1.4s" }}>
          <div className="w-6 h-6 border border-primary/40 flex items-center justify-center">
            <span className="text-[8px] font-mono text-primary">H</span>
          </div>
          <span className="text-[10px] text-primary/60 font-mono">Human approves at every layer</span>
        </div>
      </div>
    ),
  },

  // 7. Organization expands — domains multiply
  {
    id: "expansion",
    content: (
      <div className="flex flex-col justify-center h-full px-6 relative">
        <AmbientShapes />
        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-3 animate-slide-up">Continuous Expansion</p>
        <p className="text-[14px] text-foreground-muted mb-6 animate-slide-up" style={{ animationDelay: "0.1s" }}>
          Start with one domain. Each layer unlocks the next.
          The system grows itself.
        </p>

        {/* Expansion diagram */}
        <div className="space-y-4">
          {/* Stage 1: One domain */}
          <div className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-[0.1em] mb-2">Stage 1 — Launch</p>
            <div className="flex items-center gap-2">
              <div className="border border-primary/40 bg-primary/5 px-3 py-2 flex items-center gap-2 flex-1">
                <span className="text-[12px] text-primary">□</span>
                <span className="text-[11px] text-foreground">Brand Identity</span>
                <div className="ml-auto flex gap-1">
                  {["#8C90A0", "#7B9EB8"].map(c => <div key={c} className="w-1.5 h-1.5" style={{ backgroundColor: c }} />)}
                </div>
              </div>
            </div>
            <p className="text-[9px] text-foreground-dim/50 mt-1 ml-1">Foundation + Strategy active</p>
          </div>

          {/* Stage 2: Layers activate */}
          <div className="animate-slide-up" style={{ animationDelay: "0.4s" }}>
            <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-[0.1em] mb-2">Stage 2 — Layers unlock</p>
            <div className="flex items-center gap-2">
              <div className="border border-primary/40 bg-primary/5 px-3 py-2 flex items-center gap-2 flex-1">
                <span className="text-[12px] text-primary">□</span>
                <span className="text-[11px] text-foreground">Brand Identity</span>
                <div className="ml-auto flex gap-1">
                  {["#8C90A0", "#7B9EB8", "#B89560", "#5FA89A"].map(c => <div key={c} className="w-1.5 h-1.5" style={{ backgroundColor: c }} />)}
                </div>
              </div>
            </div>
            <p className="text-[9px] text-foreground-dim/50 mt-1 ml-1">Foundation → Strategy → Execution → Monitoring</p>
          </div>

          {/* Stage 3: Growth finds opportunities */}
          <div className="animate-slide-up" style={{ animationDelay: "0.6s" }}>
            <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-[0.1em] mb-2">Stage 3 — Growth discovers gaps</p>
            <div className="flex items-center gap-2">
              <div className="border border-primary/40 bg-primary/5 px-3 py-2 flex items-center gap-2 flex-1">
                <span className="text-[12px] text-primary">□</span>
                <span className="text-[11px] text-foreground">Brand Identity</span>
                <div className="ml-auto flex gap-1">
                  {["#8C90A0", "#7B9EB8", "#B89560", "#5FA89A", "#7BA680"].map(c => <div key={c} className="w-1.5 h-1.5" style={{ backgroundColor: c }} />)}
                </div>
              </div>
            </div>
            <div className="border-l-2 border-[#7BA680]/30 ml-4 mt-1 pl-3 py-1">
              <p className="text-[9px] text-[#7BA680]/70 italic">&ldquo;Brand voice is strong but no visual system exists&rdquo;</p>
            </div>
          </div>

          {/* Stage 4: Innovation recommends new domain */}
          <div className="animate-slide-up" style={{ animationDelay: "0.8s" }}>
            <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-[0.1em] mb-2">Stage 4 — Innovation expands</p>
            <div className="flex gap-2">
              <div className="border border-primary/40 bg-primary/5 px-3 py-2 flex items-center gap-2 flex-1">
                <span className="text-[12px] text-primary">□</span>
                <span className="text-[10px] text-foreground">Brand Identity</span>
                <div className="ml-auto flex gap-1">
                  {["#8C90A0", "#7B9EB8", "#B89560", "#5FA89A", "#7BA680", "#9E87B5"].map(c => <div key={c} className="w-1 h-1" style={{ backgroundColor: c }} />)}
                </div>
              </div>
              <div className="border border-[#9E87B5]/40 bg-[#9E87B5]/5 px-3 py-2 flex items-center gap-2 animate-dot-pulse">
                <span className="text-[12px] text-[#9E87B5]">◇</span>
                <span className="text-[10px] text-foreground">Visual Systems</span>
                <span className="text-[7px] font-mono text-[#9E87B5]">NEW</span>
              </div>
            </div>
            <p className="text-[9px] text-foreground-dim/50 mt-1 ml-1">Innovation layer recommends → deploys new domain automatically</p>
          </div>
        </div>
      </div>
    ),
  },

  // 8. The full picture — org view
  {
    id: "org-view",
    content: (
      <div className="flex flex-col justify-center h-full px-6 relative">
        <AmbientShapes />
        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-3 animate-slide-up">The Full Picture</p>
        <p className="text-[14px] text-foreground-muted mb-5 animate-slide-up" style={{ animationDelay: "0.1s" }}>
          One framework. Any department. Any business.
        </p>

        {/* Org diagram */}
        <div className="space-y-3">
          {/* Workspace */}
          <div className="border border-border bg-surface px-3 py-2 animate-slide-up" style={{ animationDelay: "0.2s" }}>
            <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">Workspace</span>
            <span className="text-[11px] text-foreground ml-2">Your Organization</span>
          </div>

          {/* Departments */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { name: "Branding", color: "#00C8FF", domains: ["Brand Identity", "Visual Systems"], delay: "0.3s" },
              { name: "Marketing", color: "#00E676", domains: ["Social", "Content", "SEO"], delay: "0.45s" },
              { name: "Product", color: "#0284C7", domains: ["Strategy", "UX Research"], delay: "0.6s" },
              { name: "Sales", color: "#059669", domains: ["Outreach", "Pipeline"], delay: "0.75s" },
            ].map(dept => (
              <div
                key={dept.name}
                className="border bg-surface animate-slide-up"
                style={{ borderColor: `${dept.color}30`, animationDelay: dept.delay }}
              >
                <div className="px-2.5 py-1.5 border-b" style={{ borderColor: `${dept.color}20` }}>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5" style={{ backgroundColor: dept.color }} />
                    <span className="text-[10px] text-foreground font-medium">{dept.name}</span>
                  </div>
                </div>
                <div className="px-2.5 py-1.5 space-y-1">
                  {dept.domains.map(d => (
                    <div key={d} className="flex items-center gap-1.5">
                      <div className="w-1 h-1 bg-foreground-dim/20" />
                      <span className="text-[8px] text-foreground-dim">{d}</span>
                      {/* Mini layer dots */}
                      <div className="ml-auto flex gap-px">
                        {["#8C90A0", "#7B9EB8", "#B89560", "#5FA89A", "#7BA680", "#9E87B5"].map(c => (
                          <div key={c} className="w-[3px] h-[3px]" style={{ backgroundColor: c, opacity: 0.4 }} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom label */}
          <div className="flex items-center justify-center gap-3 pt-2 animate-slide-up" style={{ animationDelay: "0.9s" }}>
            <div className="h-px flex-1 bg-border" />
            <span className="text-[8px] font-mono text-foreground-dim/40 uppercase tracking-wider">Same 6 layers in every domain</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          {/* Layer legend */}
          <div className="flex items-center justify-center gap-2 animate-slide-up" style={{ animationDelay: "1s" }}>
            {[
              { c: "#8C90A0", n: "F" }, { c: "#7B9EB8", n: "S" }, { c: "#B89560", n: "E" },
              { c: "#5FA89A", n: "M" }, { c: "#7BA680", n: "G" }, { c: "#9E87B5", n: "I" },
            ].map(l => (
              <div key={l.n} className="flex items-center gap-1">
                <div className="w-2 h-2" style={{ backgroundColor: l.c }} />
                <span className="text-[7px] font-mono" style={{ color: l.c }}>{l.n}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },

  // 9. The Invention
  {
    id: "invention",
    content: (
      <div className="flex flex-col justify-center h-full px-8 relative">
        <AmbientShapes />
        <FloatingShape shape="diamond" color="#00C8FF" size={26} x="82%" y="12%" delay="0s" duration="4s" opacity={0.22} />
        <FloatingShape shape="triangle" color="#B89560" size={20} x="88%" y="62%" delay="0.8s" duration="5s" opacity={0.15} rotate={15} />
        <FloatingShape shape="circle" color="#5FA89A" size={12} x="10%" y="40%" delay="1.5s" duration="3.5s" opacity={0.1} />
        <FloatingShape shape="line" color="#00C8FF" size={20} x="5%" y="55%" delay="2s" duration="6s" opacity={0.06} rotate={90} />

        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-4 animate-slide-up">The Invention</p>
        <h2 className="text-[22px] font-medium text-foreground leading-[1.3] mb-6 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          Three things no one else has
        </h2>

        <div className="space-y-5">
          {[
            { n: "1", title: "Agent hierarchy", desc: "6 layers that mirror how real organizations work. Not flat — structured." },
            { n: "2", title: "Human agency scale", desc: "L1–L5 control. Every agent decision is auditable, overridable, governed." },
            { n: "3", title: "Config-driven deploy", desc: "One JSON file deploys an entire AI department. No code. Just config." },
          ].map((item, i) => (
            <div key={item.n} className="animate-slide-up" style={{ animationDelay: `${0.25 + i * 0.15}s` }}>
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 border border-primary/40 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[12px] font-mono text-primary font-bold">{item.n}</span>
                </div>
                <div>
                  <p className="text-[14px] text-foreground font-medium">{item.title}</p>
                  <p className="text-[11px] text-foreground-muted leading-relaxed mt-1">{item.desc}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },

  // 7. LLM Agnostic
  {
    id: "agnostic",
    content: (
      <div className="flex flex-col justify-center h-full px-8 relative">
        <AmbientShapes />
        <FloatingShape shape="circle" color="#7BA680" size={18} x="82%" y="22%" delay="0s" duration="4s" opacity={0.18} />
        <FloatingShape shape="square" color="#00C8FF" size={10} x="12%" y="60%" delay="0.8s" duration="5s" opacity={0.1} rotate={15} />
        <FloatingShape shape="diamond" color="#9E87B5" size={12} x="75%" y="80%" delay="1.5s" duration="3.5s" opacity={0.08} />

        <p className="text-[10px] font-mono text-primary uppercase tracking-[0.14em] mb-4 animate-slide-up">Key Property</p>
        <h2 className="text-[24px] font-medium text-foreground leading-[1.3] mb-6 animate-slide-up" style={{ animationDelay: "0.15s" }}>
          Runs on <span className="text-primary">any</span> LLM
        </h2>
        <p className="text-[14px] text-foreground-muted leading-relaxed mb-8 animate-slide-up" style={{ animationDelay: "0.25s" }}>
          We don&apos;t compete with AI companies.<br />
          We&apos;re the infrastructure layer they&apos;re missing.
        </p>

        <div className="grid grid-cols-3 gap-2 animate-slide-up" style={{ animationDelay: "0.35s" }}>
          {["Anthropic", "OpenAI", "Google", "Cohere", "Mistral", "Open Source"].map(p => (
            <div key={p} className="border border-border bg-surface px-2 py-2.5 text-center">
              <span className="text-[10px] font-mono text-foreground-dim">{p}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },

  // 8. CTA
  {
    id: "cta",
    content: (
      <div className="flex flex-col items-center justify-center h-full px-8 text-center relative">
        <AmbientShapes />
        <FloatingShape shape="square" color="#00C8FF" size={20} x="8%" y="18%" delay="0s" duration="4s" opacity={0.2} />
        <FloatingShape shape="triangle" color="#5FA89A" size={16} x="88%" y="22%" delay="0.5s" duration="5s" opacity={0.15} rotate={-10} />
        <FloatingShape shape="diamond" color="#B89560" size={22} x="12%" y="72%" delay="1s" duration="3.5s" opacity={0.18} />
        <FloatingShape shape="circle" color="#9E87B5" size={14} x="82%" y="68%" delay="1.5s" duration="4.5s" opacity={0.12} />
        <FloatingShape shape="line" color="#00C8FF" size={30} x="40%" y="15%" delay="2s" duration="6s" opacity={0.06} rotate={-45} />
        <FloatingShape shape="square" color="#8C90A0" size={8} x="55%" y="82%" delay="2.5s" duration="4s" opacity={0.08} rotate={30} />

        <Image src="/images/vepartment-white.png" alt="V" width={40} height={40} className="mb-6 animate-fade-in-slow" />
        <h2 className="text-[24px] font-medium text-foreground mb-3 animate-slide-up" style={{ animationDelay: "0.2s" }}>
          The OS for AI-native organizations
        </h2>
        <p className="text-[12px] text-foreground-muted mb-8 animate-slide-up" style={{ animationDelay: "0.35s" }}>
          Patent pending · HAS² Framework · Seed Round 2026
        </p>

        <div className="space-y-3 w-full max-w-[240px] animate-slide-up" style={{ animationDelay: "0.5s" }}>
          <a href="https://vepartment.com" target="_blank" rel="noopener noreferrer"
            className="block w-full py-3 border border-primary text-primary font-mono text-[10px] uppercase tracking-[0.12em] text-center">
            vepartment.com
          </a>
          <a href="https://vepartment.com/aly" target="_blank" rel="noopener noreferrer"
            className="block w-full py-3 border border-border text-foreground-muted font-mono text-[10px] uppercase tracking-[0.12em] text-center">
            Contact — Aly Taghipour Changiz
          </a>
        </div>

        <p className="text-[9px] font-mono text-foreground-dim/30 mt-8 animate-slide-up" style={{ animationDelay: "0.65s" }}>
          aly@vepartment.com · Milan, Italy
        </p>
      </div>
    ),
  },
];

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SlidesPage() {
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState<"next" | "prev">("next");
  const [animKey, setAnimKey] = useState(0);
  const total = SLIDES.length;

  const go = useCallback((dir: "next" | "prev") => {
    setDirection(dir);
    setCurrent(prev => {
      if (dir === "next") return prev < total - 1 ? prev + 1 : prev;
      return prev > 0 ? prev - 1 : prev;
    });
    setAnimKey(k => k + 1);
  }, [total]);

  // Touch swipe
  const [touchStart, setTouchStart] = useState(0);
  const handleTouchStart = (e: React.TouchEvent) => setTouchStart(e.touches[0].clientX);
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStart - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) go(diff > 0 ? "next" : "prev");
  };

  // Keyboard
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go("next");
      if (e.key === "ArrowLeft") go("prev");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [go]);

  // Tap left/right halves
  const handleClick = (e: React.MouseEvent) => {
    const x = e.clientX / window.innerWidth;
    go(x > 0.5 ? "next" : "prev");
  };

  return (
    <div
      className="h-dvh bg-[#0D0D0F] text-[#F0F0F2] flex flex-col overflow-hidden select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onClick={handleClick}
    >
      {/* Slide content */}
      <div
        key={animKey}
        className={cn(
          "flex-1 overflow-hidden relative",
          direction === "next" ? "animate-slide-left" : "animate-slide-right",
        )}
      >
        {SLIDES[current].content}
      </div>

      {/* Progress bar */}
      <div className="shrink-0 px-5 py-4 flex items-center gap-3">
        <div className="flex gap-1.5 flex-1">
          {SLIDES.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-[2px] flex-1 transition-all duration-500",
                i <= current ? "bg-primary" : "bg-[#2A2A2E]",
              )}
            />
          ))}
        </div>
        <span className="text-[9px] font-mono text-[#71717A] tabular-nums shrink-0">
          {current + 1}/{total}
        </span>
      </div>
    </div>
  );
}
