"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  IconCheck, IconLoader, IconX, IconRefresh,
  IconMic2, IconPerson, IconCompass, IconTarget, IconMessageCircle,
  IconDrama, IconUsers, IconScanEye, IconBriefcase, IconFootprints,
  IconPalette, IconType, IconCamera, IconShapes, IconSquareStack,
  IconFeather, IconBookMarked, IconGem, IconSliders, IconQuote,
  IconList, IconRadar, IconLightbulb, IconShield, IconScale,
  IconLayers, IconServer, IconCrosshair, IconMap, IconHeart,
  IconActivity, IconBarChart, IconTrendingUp, IconStar, IconSparkles,
  IconBrain, IconBookOpen, IconGlobe, IconZap, IconFlag,
  IconCircleDot, IconHash, IconUserCheck,
  IconFileText, IconArrowRight, IconMail, IconPencil, IconSave,
  IconCrownIcon, IconSword, IconGlasses, IconWandIcon,
  IconHeartHandshake, IconSmile, IconFlame, IconMountain,
  IconBaby, IconBrush, IconWine, IconCoffee,
} from "@/components/icons";
import type { ComponentType } from "react";
import type { ConceptState } from "@/lib/domain-v2/orchestrator";
import type { Section, SectionFormat } from "@/lib/domain-v2/prompt-builder";
import { logoSrc } from "@/components/ui/brand-logo";

// ── Icon mappings ───────────────────────────────────────────────────────────

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string }>;

const CONCEPT_ICONS: Record<string, AnyIcon> = {
  // Foundation
  "brand-voice": IconMic2,
  "brand-persona": IconPerson,
  "brand-archetype": IconCompass,
  "brand-purpose": IconLightbulb,
  "brand-values": IconHeart,
  "brand-identity": IconStar,
  "brand-prism": IconRadar,

  // Positioning & Messaging
  "brand-positioning-strategy": IconTarget,
  "brand-messaging": IconMessageCircle,
  "brand-storytelling": IconDrama,
  "brand-platform": IconLayers,
  "golden-circle": IconCircleDot,

  // Audience
  "audience-profile": IconUsers,
  "audience-insight": IconScanEye,
  "jobs-to-be-done": IconBriefcase,
  "audience-empathy": IconFootprints,
  "audience-persona": IconUserCheck,

  // Visual
  "color-system": IconPalette,
  "typography-system": IconType,
  "photography-style": IconCamera,
  "iconography-system": IconShapes,
  "visual-identity": IconSparkles,
  "logo-system": IconStar,
  "illustration-style": IconFeather,
  "motion-identity": IconActivity,
  "layout-system": IconSquareStack,
  "design-system-brand": IconLayers,
  "brand-collateral": IconBookOpen,

  // Content
  "brand-content-pillars": IconSquareStack,
  "content-format-system": IconList,
  "editorial-standards": IconFeather,
  "brand-voice-ai": IconBrain,

  // Brand Book & Guidelines
  "brand-book": IconBookMarked,
  "brand-guidelines": IconShield,

  // Strategy frameworks
  "brand-strategy-frameworks": IconMap,
  "brand-wheel": IconRadar,
  "employer-brand": IconUsers,
  "internal-brand": IconFlag,
  "sonic-identity": IconMic2,
  "naming-system": IconHash,

  // Monitoring
  "brand-equity": IconTrendingUp,
  "brand-health": IconActivity,
  "brand-perception": IconGlobe,
  "brand-competitive-intelligence": IconCrosshair,
  "brand-roi": IconBarChart,
  "brand-experience-quality": IconStar,
};

const SECTION_ICONS: Record<string, AnyIcon> = {
  // Voice
  "Voice Spectrum": IconSliders,
  "Tone Attributes": IconMic2,
  "Vocabulary": IconBookOpen,
  "Writing Examples": IconFeather,
  "Sentence Structure": IconList,
  "Voice Guidelines": IconMic2,

  // Persona & Archetype
  "Brand Archetype": IconCompass,
  "Brand Personality Spectrum": IconSliders,
  "Personality Radar": IconRadar,
  "Personality Dimensions": IconRadar,
  "Primary Archetype": IconCompass,
  "Archetype Traits": IconStar,

  // Purpose & Values
  "Golden Circle": IconCircleDot,
  "Purpose Statement": IconLightbulb,
  "Core Values": IconHeart,
  "Mission": IconFlag,
  "Vision": IconGlobe,

  // Positioning
  "Category": IconTarget,
  "Category Definition": IconTarget,
  "Competitive Positioning": IconMap,
  "Not This": IconX,
  "Positioning Statement": IconCrosshair,
  "Key Differentiators": IconGem,
  "Value Proposition": IconZap,

  // Messaging
  "Tagline": IconQuote,
  "Elevator Pitch": IconMessageCircle,
  "Message Hierarchy": IconLayers,
  "Core Messages": IconMessageCircle,
  "Proof Points": IconBarChart,

  // Story
  "Brand Narrative Arc": IconActivity,
  "Origin Narrative": IconDrama,
  "Origin Story": IconDrama,
  "Brand Story": IconDrama,

  // Audience
  "Primary Persona": IconUserCheck,
  "Primary Segment": IconUsers,
  "Key Segments": IconUsers,
  "Empathy Map": IconHeart,
  "Demographics": IconHash,
  "Psychographics": IconBrain,
  "Behavioral Patterns": IconActivity,
  "Pain Points": IconZap,
  "Goals": IconTarget,
  "Frustrations": IconX,

  // Visual
  "Color Palette": IconPalette,
  "Primary Colors": IconPalette,
  "Typography Scale": IconType,
  "Photography Direction": IconCamera,
  "Icon Style": IconShapes,
  "Design Principles": IconLayers,
  "Layout System": IconSquareStack,
  "Visual Mood": IconSparkles,

  // Content
  "Content Pillars": IconSquareStack,
  "Content Formats": IconList,
  "Editorial Standards": IconFeather,
  "Channel Strategy": IconGlobe,
  "Content Calendar": IconActivity,

  // Brand Book
  "Brand Guidelines": IconShield,
  "Usage Rules": IconScale,
  "Brand Assets": IconBookMarked,

  // General / fallback patterns
  "Summary": IconFileText,
  "Overview": IconGlobe,
  "Insights": IconScanEye,
  "Recommendations": IconLightbulb,
  "Analysis": IconBarChart,
  "Trends": IconTrendingUp,
  "Opportunities": IconSparkles,
  "Risks": IconShield,
  "Next Steps": IconArrowRight,
  "Action Items": IconZap,
};


interface CanvasCardProps {
  concept: ConceptState;
  stepColor: string;
  index: number;
  onRetry?: (conceptId: string) => void;
  onApprove?: (conceptId: string, notes?: string) => void;
  onEditSection?: (conceptId: string, sectionIndex: number, newBody: string) => void;
  onRegenerate?: (conceptId: string, direction?: string) => void;
  isApproved?: boolean;
}

// ── Section renderers ───────────────────────────────────────────────────────

function HeroSection({ section }: { section: Section }) {
  return (
    <div className="py-6 px-6 flex items-center justify-center">
      <p className="text-[20px] font-medium text-foreground text-center leading-snug tracking-tight max-w-[480px]">
        {section.body}
      </p>
    </div>
  );
}

function QuoteSection({ section }: { section: Section }) {
  return (
    <div className="py-4 px-5">
      <div className="border-l-2 border-foreground-muted pl-4">
        <p className="text-[13px] text-foreground leading-[1.75] italic">
          {section.body}
        </p>
      </div>
    </div>
  );
}

function ScoresSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const scores = (section.data?.scores as Array<{ label: string; value: number; description?: string }>) ?? [];
  return (
    <div className="py-4 px-5 space-y-3">
      {scores.map((s, i) => (
        <div key={i}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12px] text-foreground font-medium">{s.label}</span>
            <span className="text-[11px] font-mono text-foreground-muted tabular-nums">{s.value / 10}/10</span>
          </div>
          <div className="h-1.5 bg-border w-full">
            <div
              className="h-full transition-all duration-700"
              style={{ width: `${s.value}%`, backgroundColor: stepColor }}
            />
          </div>
          {s.description && (
            <p className="text-[10px] text-foreground-dim mt-1">{s.description}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function TagsSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const tags = (section.data?.tags as Array<{ label: string; strength?: number }>) ?? [];
  return (
    <div className="py-4 px-5 flex flex-wrap gap-2">
      {tags.map((tag, i) => (
        <div
          key={i}
          className="flex items-center gap-2 px-3 py-1.5 border border-border"
        >
          {tag.strength !== undefined && tag.strength > 0 && (
            <div className="flex gap-px">
              {Array.from({ length: 5 }).map((_, j) => (
                <div
                  key={j}
                  className="w-1 h-3"
                  style={{
                    backgroundColor: j < Math.ceil(tag.strength! / 2) ? stepColor : "#303035",
                  }}
                />
              ))}
            </div>
          )}
          {tag.strength === 0 && (
            <IconX size={10} strokeWidth={1.5} className="text-error" />
          )}
          <span className="text-[11px] font-mono text-foreground">{tag.label}</span>
        </div>
      ))}
    </div>
  );
}

function DoDontSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const doItems = (section.data?.do as string[]) ?? [];
  const dontItems = (section.data?.dont as string[]) ?? [];
  return (
    <div className="py-4 px-5">
      <div className="grid grid-cols-2 gap-px bg-border">
        {/* DO column */}
        <div className="bg-surface p-3.5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-4 h-4 grid place-items-center" style={{ backgroundColor: stepColor }}>
              <IconCheck size={8} strokeWidth={3} className="text-background" />
            </div>
            <span className="text-[10px] font-mono text-foreground-muted uppercase tracking-wider">Use</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {doItems.map((item, i) => (
              <span key={i} className="text-[11px] font-mono px-2 py-0.5 bg-background border border-border text-foreground">
                {item}
              </span>
            ))}
          </div>
        </div>
        {/* DON'T column */}
        <div className="bg-surface p-3.5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-4 h-4 bg-error/20 grid place-items-center">
              <IconX size={8} strokeWidth={3} className="text-error" />
            </div>
            <span className="text-[10px] font-mono text-foreground-muted uppercase tracking-wider">Avoid</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {dontItems.map((item, i) => (
              <span key={i} className="text-[11px] font-mono px-2 py-0.5 bg-background border border-border text-foreground-dim line-through decoration-error/30">
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ComparisonSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const items = (section.data?.items as Array<{ good: string; bad: string }>) ?? [];
  return (
    <div className="py-4 px-5 space-y-3">
      {items.map((item, i) => (
        <div key={i} className="grid grid-cols-2 gap-3">
          <div className="border border-border bg-background px-3 py-2.5">
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-3 h-3 grid place-items-center" style={{ backgroundColor: stepColor }}>
                <IconCheck size={7} strokeWidth={3} className="text-background" />
              </div>
              <span className="text-[9px] font-mono text-foreground-dim uppercase">Good</span>
            </div>
            <p className="text-[12px] text-foreground leading-relaxed">{item.good}</p>
          </div>
          <div className="border border-border bg-background px-3 py-2.5">
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-3 h-3 bg-error/20 grid place-items-center">
                <IconX size={7} strokeWidth={3} className="text-error" />
              </div>
              <span className="text-[9px] font-mono text-foreground-dim uppercase">Avoid</span>
            </div>
            <p className="text-[12px] text-foreground-dim leading-relaxed line-through decoration-error/20">{item.bad}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ListSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const items = (section.data?.items as string[]) ?? [];
  return (
    <div className="py-4 px-5 space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-start gap-3">
          <div className="w-5 h-5 shrink-0 grid place-items-center border border-border mt-0.5">
            <span className="text-[9px] font-mono font-bold" style={{ color: stepColor }}>{i + 1}</span>
          </div>
          <p className="text-[13px] text-foreground leading-relaxed">{item}</p>
        </div>
      ))}
    </div>
  );
}

function PillarsSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const items = (section.data?.items as Array<{ label: string; value: string; description?: string }>) ?? [];
  return (
    <div className="py-4 px-5">
      <div className="grid gap-px bg-border" style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 4)}, 1fr)` }}>
        {items.map((item, i) => (
          <div key={i} className="bg-surface px-3.5 py-3.5">
            <div className="h-1 w-6 mb-3" style={{ backgroundColor: stepColor, opacity: 1 - i * 0.15 }} />
            <div className="text-[10px] font-mono text-foreground-dim uppercase tracking-wider mb-1">{item.label}</div>
            <div className="text-[14px] font-medium text-foreground mb-1">{item.value}</div>
            {item.description && (
              <p className="text-[10px] text-foreground-dim leading-relaxed">{item.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function TextSection({ section }: { section: Section }) {
  return (
    <div className="py-4 px-5">
      <div className="text-[13px] text-foreground leading-[1.75] whitespace-pre-wrap">
        {section.body}
      </div>
    </div>
  );
}

// ── Archetype Wheel — 12 Jungian archetypes with icons ──────────────────────

const ARCHETYPE_ICONS: Record<string, AnyIcon> = {
  innocent: IconBaby,
  sage: IconGlasses,
  explorer: IconMountain,
  outlaw: IconFlame,
  magician: IconWandIcon,
  hero: IconSword,
  lover: IconWine,
  jester: IconSmile,
  everyman: IconCoffee,
  caregiver: IconHeartHandshake,
  ruler: IconCrownIcon,
  creator: IconBrush,
};

const QUADRANT_META: Record<string, { label: string; icon: AnyIcon }> = {
  order: { label: "Stability", icon: IconShield },
  freedom: { label: "Independence", icon: IconCompass },
  ego: { label: "Mastery", icon: IconCrownIcon },
  belonging: { label: "Connection", icon: IconHeart },
};

function ArchetypeWheelSection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const archetypes = (section.data.archetypes as Array<{ id: string; label: string; quadrant: string; score: number; motto?: string }>) ?? [];
  if (!archetypes.length) return <TextSection section={section} />;
  const primary = section.data.primary as string;
  const secondary = section.data.secondary as string;

  const quadrants = ["order", "ego", "freedom", "belonging"];

  return (
    <div className="py-5 px-5">
      <div className="grid grid-cols-4 gap-px bg-border">
        {quadrants.map(q => {
          const qMeta = QUADRANT_META[q];
          const QIcon = qMeta.icon;
          const qArchetypes = archetypes.filter(a => a.quadrant === q);
          return (
            <div key={q} className="bg-surface">
              {/* Quadrant header with icon */}
              <div className="px-3 py-2.5 border-b border-border-subtle flex items-center gap-2">
                <QIcon size={10} strokeWidth={1.5} className="text-foreground-dim" />
                <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-widest">{qMeta.label}</span>
              </div>
              <div className="p-2 space-y-1">
                {qArchetypes.map(a => {
                  const isPrimary = a.id === primary;
                  const isSecondary = a.id === secondary;
                  const isSelected = isPrimary || isSecondary;
                  const ArchIcon = ARCHETYPE_ICONS[a.id];

                  return (
                    <div
                      key={a.id}
                      className={cn(
                        "px-2.5 py-2.5 transition-all",
                        isSelected ? "border bg-background" : "opacity-30",
                      )}
                      style={isSelected ? { borderColor: stepColor } : undefined}
                    >
                      <div className="flex items-center gap-2.5">
                        {/* Archetype icon */}
                        <div
                          className={cn("w-6 h-6 shrink-0 grid place-items-center", isSelected ? "border" : "border border-border")}
                          style={isSelected ? { borderColor: stepColor, color: stepColor } : undefined}
                        >
                          {ArchIcon ? (
                            <ArchIcon size={12} strokeWidth={1.5} className={isSelected ? "" : "text-foreground-dim"} />
                          ) : (
                            <span className="text-[8px] font-mono">{a.label.charAt(0)}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className={cn(
                              "text-[11px] font-medium",
                              isSelected ? "text-foreground" : "text-foreground-dim",
                            )}>
                              {a.label}
                            </span>
                            {isPrimary && (
                              <span className="text-[7px] font-mono px-1.5 py-px" style={{ color: stepColor, backgroundColor: `${stepColor}15` }}>PRIMARY</span>
                            )}
                            {isSecondary && (
                              <span className="text-[7px] font-mono px-1.5 py-px text-foreground-dim bg-surface-raised">2ND</span>
                            )}
                          </div>
                          {/* Motto — only for selected */}
                          {isSelected && a.motto && (
                            <p className="text-[9px] text-foreground-dim italic mt-0.5 truncate">"{a.motto}"</p>
                          )}
                        </div>
                      </div>
                      {/* Score bar */}
                      {isSelected && (
                        <div className="mt-2 flex items-center gap-2 ml-[34px]">
                          <div className="flex-1 h-1.5 bg-border">
                            <div className="h-full transition-all" style={{ width: `${a.score}%`, backgroundColor: stepColor, opacity: isPrimary ? 1 : 0.6 }} />
                          </div>
                          <span className="text-[9px] font-mono tabular-nums" style={{ color: stepColor }}>{a.score}%</span>
                        </div>
                      )}
                      {/* Just label for non-selected */}
                      {!isSelected && (
                        <div className="mt-1 ml-[34px]">
                          <div className="h-1 bg-border w-full">
                            <div className="h-full bg-foreground-dim/20" style={{ width: `${a.score}%` }} />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Spectrum — range between two poles ──────────────────────────────────────

function SpectrumSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const spectrums = (section.data?.spectrums as Array<{ left: string; right: string; value: number }>) ?? [];
  return (
    <div className="py-4 px-5 space-y-4">
      {spectrums.map((s, i) => (
        <div key={i}>
          <div className="flex items-center justify-between mb-2">
            <span className={cn("text-[10px] font-mono", s.value < 50 ? "text-foreground" : "text-foreground-dim")}>{s.left}</span>
            <span className={cn("text-[10px] font-mono", s.value >= 50 ? "text-foreground" : "text-foreground-dim")}>{s.right}</span>
          </div>
          <div className="relative h-2 bg-border">
            {/* Center line */}
            <div className="absolute left-1/2 top-0 w-px h-full bg-foreground-dim/20" />
            {/* Marker */}
            <div
              className="absolute top-[-2px] w-3 h-3 -translate-x-1/2 transition-all duration-500"
              style={{ left: `${s.value}%`, backgroundColor: stepColor }}
            />
            {/* Fill from center to value */}
            <div
              className="absolute top-0 h-full"
              style={{
                left: s.value >= 50 ? "50%" : `${s.value}%`,
                width: `${Math.abs(s.value - 50)}%`,
                backgroundColor: stepColor,
                opacity: 0.2,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Radar — spider chart for multi-dimension scoring ────────────────────────

function RadarSection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const dimensions = (section.data.dimensions as Array<{ label: string; value: number }>) ?? [];
  const n = dimensions.length;
  if (n < 3) return <TextSection section={section} />;

  const size = 200;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 36;
  const angleStep = (Math.PI * 2) / n;

  function point(i: number, pct: number) {
    const angle = angleStep * i - Math.PI / 2;
    return { x: cx + r * pct * Math.cos(angle), y: cy + r * pct * Math.sin(angle) };
  }

  const rings = [0.25, 0.5, 0.75, 1.0];
  const dataPoints = dimensions.map((d, i) => point(i, d.value / 100));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";

  return (
    <div className="py-4 px-5 flex items-start gap-6">
      <svg width={size} height={size} className="shrink-0">
        {/* Grid rings */}
        {rings.map(pct => {
          const pts = dimensions.map((_, i) => point(i, pct));
          const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";
          return <path key={pct} d={path} fill="none" stroke="hsl(var(--border))" strokeWidth={0.5} opacity={0.5} />;
        })}
        {/* Axis lines */}
        {dimensions.map((_, i) => {
          const p = point(i, 1);
          return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="hsl(var(--border))" strokeWidth={0.5} opacity={0.3} />;
        })}
        {/* Data fill */}
        <path d={dataPath} fill={stepColor} opacity={0.1} />
        <path d={dataPath} fill="none" stroke={stepColor} strokeWidth={1.5} opacity={0.7} />
        {/* Data points */}
        {dataPoints.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={3} fill={stepColor} stroke="hsl(var(--background))" strokeWidth={1.5} />
        ))}
        {/* Labels */}
        {dimensions.map((d, i) => {
          const lp = point(i, 1.22);
          return (
            <text key={i} x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle"
              style={{ font: "500 9px/1 var(--font-mono)", fill: "hsl(var(--foreground-muted))" }}>
              {d.label}
            </text>
          );
        })}
      </svg>
      {/* Score list */}
      <div className="flex-1 space-y-2 pt-2">
        {dimensions.map((d, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-2 h-2 shrink-0" style={{ backgroundColor: stepColor }} />
            <span className="text-[11px] text-foreground flex-1">{d.label}</span>
            <span className="text-[11px] font-mono text-foreground-muted tabular-nums">{d.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Golden Circle — Why/How/What (diamond concentric rings) ─────────────────

function GoldenCircleSection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const { why, how, what } = section.data as { why: string; how: string; what: string };

  // Concentric diamonds (rotated squares) — Vepartment geometry
  const layers = [
    { label: "WHAT", size: 180, opacity: 0.15 },
    { label: "HOW", size: 120, opacity: 0.35 },
    { label: "WHY", size: 60, opacity: 1 },
  ];

  return (
    <div className="py-6 px-5">
      {/* Diamond visualization */}
      <div className="relative flex items-center justify-center" style={{ height: 200 }}>
        <svg width={200} height={200} viewBox="0 0 200 200" className="absolute">
          {layers.map((l, i) => (
            <rect
              key={l.label}
              x={100 - l.size / 2} y={100 - l.size / 2}
              width={l.size} height={l.size}
              fill="none"
              stroke={stepColor}
              strokeWidth={i === 2 ? 2 : 1}
              opacity={l.opacity}
              transform="rotate(45, 100, 100)"
            />
          ))}
          {/* Fill innermost */}
          <rect x={70} y={70} width={60} height={60} fill={stepColor} opacity={0.08} transform="rotate(45, 100, 100)" />
          {/* Connecting lines from center outward */}
          <line x1={100} y1={100} x2={100} y2={10} stroke={stepColor} strokeWidth={0.5} opacity={0.2} />
          <line x1={100} y1={100} x2={190} y2={100} stroke={stepColor} strokeWidth={0.5} opacity={0.2} />
          <line x1={100} y1={100} x2={100} y2={190} stroke={stepColor} strokeWidth={0.5} opacity={0.2} />
          <line x1={100} y1={100} x2={10} y2={100} stroke={stepColor} strokeWidth={0.5} opacity={0.2} />
        </svg>
        {/* Center label */}
        <div className="relative z-10 flex flex-col items-center">
          <IconLightbulb size={14} strokeWidth={1.5} style={{ color: stepColor }} />
          <span className="text-[9px] font-mono font-bold mt-1" style={{ color: stepColor }}>WHY</span>
        </div>
      </div>

      {/* Detail cards — stacked from core outward */}
      <div className="space-y-px mt-4">
        {[
          { label: "WHY", icon: IconLightbulb, text: why, desc: "The belief that drives everything", opacity: 1 },
          { label: "HOW", icon: IconCompass, text: how, desc: "The approach that makes it real", opacity: 0.7 },
          { label: "WHAT", icon: IconTarget, text: what, desc: "The tangible thing you deliver", opacity: 0.5 },
        ].map((ring, i) => {
          const RingIcon = ring.icon;
          return (
            <div key={ring.label} className="flex border border-border bg-surface">
              {/* Left accent that narrows from WHY to WHAT */}
              <div className="shrink-0 grid place-items-center px-3 border-r border-border" style={{ backgroundColor: `${stepColor}${i === 0 ? "15" : i === 1 ? "08" : "04"}` }}>
                <div className="flex flex-col items-center gap-1">
                  <RingIcon size={14} strokeWidth={1.5} style={{ color: stepColor, opacity: ring.opacity }} />
                  <span className="text-[8px] font-mono font-bold" style={{ color: stepColor, opacity: ring.opacity }}>{ring.label}</span>
                </div>
              </div>
              <div className="flex-1 px-4 py-3">
                <p className="text-[9px] font-mono text-foreground-dim mb-1">{ring.desc}</p>
                <p className={cn("text-foreground leading-relaxed", i === 0 ? "text-[14px] font-medium" : "text-[12px]")}>{ring.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Positioning Map — 2x2 competitive matrix ────────────────────────────────

function PositioningMapSection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const { xAxis, yAxis, brands } = section.data as {
    xAxis: { label: string; left: string; right: string };
    yAxis: { label: string; bottom: string; top: string };
    brands: Array<{ name: string; x: number; y: number; highlight?: boolean; type?: "direct" | "indirect"; domain?: string }>;
  };

  const highlighted = brands.find(b => b.highlight);
  const directCompetitors = brands.filter(b => !b.highlight && b.type === "direct");
  const indirectCompetitors = brands.filter(b => !b.highlight && b.type !== "direct");
  const allCompetitors = brands.filter(b => !b.highlight);

  return (
    <div className="py-4 px-3">
      {/* Chart area — uses CSS grid for the 2x2 + axes */}
      <div className="relative border border-border" style={{ aspectRatio: "4/3" }}>
        {/* Quadrant tints */}
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
          <div className="bg-surface/40" />
          <div style={{ backgroundColor: `${stepColor}06` }} />
          <div className="bg-background-deep/60" />
          <div className="bg-surface/20" />
        </div>

        {/* Center cross — dashed */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px border-l border-dashed border-border" />
        <div className="absolute top-1/2 left-0 right-0 h-px border-t border-dashed border-border" />

        {/* Axis labels at edges */}
        <div className="absolute top-1 left-1/2 -translate-x-1/2 text-[7px] font-mono text-foreground-dim">↑ {yAxis.top}</div>
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-[7px] font-mono text-foreground-dim">↓ {yAxis.bottom}</div>
        <div className="absolute left-2 top-1/2 -translate-y-1/2 text-[7px] font-mono text-foreground-dim">← {xAxis.left}</div>
        <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[7px] font-mono text-foreground-dim">{xAxis.right} →</div>

        {/* Indirect competitors — smaller, dimmer */}
        {indirectCompetitors.map((b, i) => {
          const logoUrl = b.domain ? logoSrc(b.domain, 32) : null;
          return (
            <div
              key={`i-${i}`}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 opacity-40"
              style={{ left: `${b.x}%`, top: `${100 - b.y}%` }}
            >
              <div className="w-5 h-5 shrink-0 overflow-hidden border border-border bg-background">
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="w-full h-full object-contain" />
                ) : (
                  <span className="w-full h-full grid place-items-center text-[7px] font-mono text-foreground-dim">{b.name.charAt(0)}</span>
                )}
              </div>
              <span className="text-[6px] font-mono leading-none whitespace-nowrap text-foreground-dim">
                {b.name}
              </span>
            </div>
          );
        })}

        {/* Direct competitors — full opacity, slightly larger */}
        {directCompetitors.map((b, i) => {
          const logoUrl = b.domain ? logoSrc(b.domain, 32) : null;
          return (
            <div
              key={`d-${i}`}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5"
              style={{ left: `${b.x}%`, top: `${100 - b.y}%` }}
            >
              <div className="w-6 h-6 shrink-0 overflow-hidden border border-foreground-dim bg-background">
                {logoUrl ? (
                  <img src={logoUrl} alt="" className="w-full h-full object-contain" />
                ) : (
                  <span className="w-full h-full grid place-items-center text-[8px] font-mono text-foreground-muted">{b.name.charAt(0)}</span>
                )}
              </div>
              <span className="text-[6px] font-mono leading-none whitespace-nowrap text-foreground-muted">
                {b.name}
              </span>
            </div>
          );
        })}

        {/* Your brand — largest, with subtle glow */}
        {highlighted && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1"
            style={{ left: `${highlighted.x}%`, top: `${100 - highlighted.y}%` }}
          >
            {/* Subtle outer glow */}
            <div className="absolute w-11 h-11 top-1/2 left-1/2 -mt-[22px] -ml-[22px] border border-foreground/10" />
            {/* Logo */}
            <div className="w-8 h-8 border border-foreground overflow-hidden relative z-10 bg-background">
              {highlighted.domain ? (
                <img src={logoSrc(highlighted.domain, 64)} alt="" className="w-full h-full object-contain" />
              ) : (
                <span className="w-full h-full grid place-items-center text-[10px] font-mono font-bold text-foreground">{highlighted.name.charAt(0)}</span>
              )}
            </div>
            <span className="text-[7px] font-mono font-medium relative z-10 text-foreground">
              {highlighted.name}
            </span>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-2.5 px-1">
        <div className="flex items-center gap-1.5">
          <div className="w-4 h-4 border border-foreground grid place-items-center bg-background">
            <div className="w-1.5 h-1.5 bg-foreground" />
          </div>
          <span className="text-[7px] font-mono text-foreground">You</span>
        </div>
        {directCompetitors.length > 0 && (
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 border border-foreground-dim bg-background" />
            <span className="text-[7px] font-mono text-foreground-muted">Direct</span>
          </div>
        )}
        {indirectCompetitors.length > 0 && (
          <div className="flex items-center gap-1.5">
            <div className="w-4 h-4 border border-border bg-background opacity-40" />
            <span className="text-[7px] font-mono text-foreground-dim">Indirect</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Message Hierarchy — cascade levels ───────────────────────────────────────

function HierarchySection({ section, stepColor }: { section: Section; stepColor: string }) {
  const levels = (section.data?.levels as Array<{ level: string; message: string; context: string }>) ?? [];
  return (
    <div className="py-4 px-5 space-y-0">
      {levels.map((lvl, i) => (
        <div key={i} className="flex border-b border-border-subtle last:border-b-0">
          {/* Level indicator — gets wider as importance decreases */}
          <div
            className="shrink-0 flex items-start pt-4 pr-3"
            style={{ width: 80 + i * 20 }}
          >
            <div className="w-full h-1" style={{ backgroundColor: stepColor, opacity: 1 - i * 0.2 }} />
          </div>
          <div className="flex-1 py-3.5">
            <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1">{lvl.level}</div>
            <p className={cn(
              "text-foreground leading-relaxed",
              i === 0 ? "text-[15px] font-medium" : i === 1 ? "text-[13px]" : "text-[12px] text-foreground-muted",
            )}>
              {lvl.message}
            </p>
            <p className="text-[9px] font-mono text-foreground-dim mt-1.5">{lvl.context}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Persona Card — visual profile ───────────────────────────────────────────

function PersonaCardSection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const d = section.data as {
    name: string; role: string; company: string; age: string;
    goals: string[]; frustrations: string[];
    quote: string;
    traits: Array<{ label: string; value: number }>;
  };

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Generate persona portrait on mount
  useEffect(() => {
    const cacheKey = `persona-img-${d.name}-${d.role}`;
    const cached = typeof window !== "undefined" ? localStorage.getItem(cacheKey) : null;
    if (cached) { setImageUrl(cached); return; }

    setImageLoading(true);
    fetch("/api/studio/persona-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: d.name, role: d.role, age: d.age, company: d.company, traits: d.traits }),
    })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => {
        if (data.image) {
          setImageUrl(data.image);
          try { localStorage.setItem(cacheKey, data.image); } catch { /* quota */ }
        }
      })
      .catch(() => setImageError(true))
      .finally(() => setImageLoading(false));
  }, [d.name, d.role, d.age, d.company, d.traits]);

  return (
    <div className="py-4 px-5">
      <div className="border border-border bg-background">
        {/* Profile header with generated portrait */}
        <div className="flex items-start gap-4 px-4 py-4 border-b border-border">
          {/* Portrait */}
          <div className="w-16 h-16 border border-border shrink-0 bg-surface overflow-hidden">
            {imageUrl ? (
              <img src={imageUrl} alt={d.name} className="w-full h-full object-cover" />
            ) : imageLoading ? (
              <div className="w-full h-full animate-shimmer" />
            ) : (
              <div className="w-full h-full grid place-items-center" style={{ color: stepColor }}>
                <span className="text-[22px] font-mono font-bold">{d.name.charAt(0)}</span>
              </div>
            )}
          </div>
          <div className="flex-1 pt-0.5">
            <div className="text-[14px] font-medium text-foreground">{d.name}</div>
            <div className="text-[11px] text-foreground-muted mt-0.5">{d.role}</div>
            <div className="text-[10px] font-mono text-foreground-dim mt-1">{d.company} · Age {d.age}</div>
            {imageLoading && (
              <div className="flex items-center gap-1.5 mt-2">
                <IconLoader size={8} strokeWidth={1.5} className="animate-spin text-foreground-dim" />
                <span className="text-[8px] font-mono text-foreground-dim">Generating portrait...</span>
              </div>
            )}
          </div>
        </div>

        {/* Quote */}
        <div className="px-4 py-3 border-b border-border bg-surface">
          <p className="text-[12px] text-foreground italic leading-relaxed">"{d.quote}"</p>
        </div>

        {/* Traits bar chart */}
        <div className="px-4 py-3 border-b border-border space-y-2">
          {d.traits.map((t, i) => (
            <div key={i} className="flex items-center gap-3">
              <span className="text-[10px] font-mono text-foreground-dim w-24 shrink-0">{t.label}</span>
              <div className="flex-1 h-1.5 bg-border">
                <div className="h-full" style={{ width: `${t.value}%`, backgroundColor: stepColor }} />
              </div>
              <span className="text-[9px] font-mono text-foreground-dim tabular-nums w-8 text-right">{t.value}%</span>
            </div>
          ))}
        </div>

        {/* Goals & Frustrations side-by-side */}
        <div className="grid grid-cols-2 gap-px bg-border">
          <div className="bg-surface px-4 py-3">
            <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-2">Goals</div>
            {d.goals.map((g, i) => (
              <div key={i} className="flex items-start gap-2 mb-1.5">
                <div className="w-1.5 h-1.5 shrink-0 mt-1" style={{ backgroundColor: stepColor }} />
                <span className="text-[11px] text-foreground leading-relaxed">{g}</span>
              </div>
            ))}
          </div>
          <div className="bg-surface px-4 py-3">
            <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-2">Frustrations</div>
            {d.frustrations.map((f, i) => (
              <div key={i} className="flex items-start gap-2 mb-1.5">
                <div className="w-1.5 h-1.5 shrink-0 mt-1 bg-error/60" />
                <span className="text-[11px] text-foreground-muted leading-relaxed">{f}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Empathy Map — 4 quadrants ───────────────────────────────────────────────

function EmpathyMapSection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const d = section.data as { thinks: string[]; feels: string[]; says: string[]; does: string[] };
  const quads = [
    { label: "THINKS", icon: "◈", items: d.thinks, color: "#3B82F6" },
    { label: "FEELS", icon: "◇", items: d.feels, color: "#F59E0B" },
    { label: "SAYS", icon: "▷", items: d.says, color: "#22C55E" },
    { label: "DOES", icon: "□", items: d.does, color: "#8B5CF6" },
  ];

  return (
    <div className="py-4 px-5">
      <div className="grid grid-cols-2 gap-px bg-border">
        {quads.map(q => (
          <div key={q.label} className="bg-surface px-4 py-3.5">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-[12px]" style={{ color: q.color }}>{q.icon}</span>
              <span className="text-[9px] font-mono uppercase tracking-widest" style={{ color: q.color }}>{q.label}</span>
            </div>
            <div className="space-y-2">
              {q.items.map((item, i) => (
                <p key={i} className="text-[11px] text-foreground leading-relaxed">{item}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Story Arc — narrative stages with intensity ─────────────────────────────

function StoryArcSection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const stages = (section.data.stages as Array<{ label: string; text: string; intensity: number }>) ?? [];
  if (stages.length === 0) return <TextSection section={section} />;
  const n = stages.length;

  return (
    <div className="py-5 px-5">
      {/* Arc visualization */}
      <svg width="100%" height={80} viewBox={`0 0 ${n * 100} 80`} className="mb-4" preserveAspectRatio="none">
        {/* Arc path */}
        <path
          d={stages.map((s, i) => {
            const x = i * 100 + 50;
            const y = 75 - (s.intensity / 100) * 65;
            return `${i === 0 ? "M" : "L"}${x},${y}`;
          }).join(" ")}
          fill="none"
          stroke={stepColor}
          strokeWidth={2}
          opacity={0.6}
        />
        {/* Fill below arc */}
        <path
          d={
            stages.map((s, i) => {
              const x = i * 100 + 50;
              const y = 75 - (s.intensity / 100) * 65;
              return `${i === 0 ? "M" : "L"}${x},${y}`;
            }).join(" ") +
            ` L${(n - 1) * 100 + 50},75 L50,75 Z`
          }
          fill={stepColor}
          opacity={0.06}
        />
        {/* Stage dots */}
        {stages.map((s, i) => {
          const x = i * 100 + 50;
          const y = 75 - (s.intensity / 100) * 65;
          return <rect key={i} x={x - 3} y={y - 3} width={6} height={6} fill={stepColor} />;
        })}
      </svg>

      {/* Stage cards */}
      <div className="flex gap-px bg-border">
        {stages.map((s, i) => (
          <div key={i} className="flex-1 bg-surface px-3 py-3">
            <div className="text-[8px] font-mono uppercase tracking-wider mb-1.5" style={{ color: stepColor, opacity: 0.5 + (s.intensity / 200) }}>
              {i + 1}. {s.label}
            </div>
            <p className="text-[10px] text-foreground leading-relaxed">{s.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Value Stack — stacked differentiators with contrast ─────────────────────

function ValueStackSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const items = (section.data?.items as Array<{ label: string; against: string; icon?: string }>) ?? [];
  return (
    <div className="py-4 px-5 space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex items-stretch border border-border">
          {/* Our approach */}
          <div className="flex-1 flex items-center gap-3 px-4 py-3 bg-surface">
            <div className="w-5 h-5 shrink-0 grid place-items-center" style={{ backgroundColor: stepColor }}>
              <IconCheck size={9} strokeWidth={3} className="text-background" />
            </div>
            <span className="text-[12px] font-medium text-foreground">{item.label}</span>
          </div>
          {/* Separator */}
          <div className="w-px bg-border shrink-0" />
          <div className="px-3 grid place-items-center bg-background">
            <span className="text-[9px] font-mono text-foreground-dim">not</span>
          </div>
          <div className="w-px bg-border shrink-0" />
          {/* What we're not */}
          <div className="flex-1 flex items-center gap-3 px-4 py-3 bg-background">
            <div className="w-5 h-5 shrink-0 border border-border grid place-items-center">
              <IconX size={9} strokeWidth={2} className="text-foreground-dim" />
            </div>
            <span className="text-[12px] text-foreground-dim">{item.against}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Timeline — horizontal milestones ────────────────────────────────────────

function TimelineSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const events = (section.data?.events as Array<{ label: string; date: string; text: string; type?: string }>) ?? [];
  const typeColors: Record<string, string> = { insight: "#3B82F6", build: "#22C55E", launch: stepColor };

  return (
    <div className="py-5 px-5">
      {/* Timeline line */}
      <div className="relative">
        <div className="absolute top-3 left-3 right-3 h-px bg-border" />
        <div className="flex justify-between relative">
          {events.map((e, i) => {
            const c = typeColors[e.type ?? ""] ?? "#71717A";
            return (
              <div key={i} className="flex flex-col items-center" style={{ width: `${100 / events.length}%` }}>
                {/* Dot */}
                <div className="w-6 h-6 border-2 bg-background grid place-items-center shrink-0 relative z-10" style={{ borderColor: c }}>
                  <div className="w-2 h-2" style={{ backgroundColor: c }} />
                </div>
                {/* Date */}
                <span className="text-[8px] font-mono mt-1.5 mb-1" style={{ color: c }}>{e.date}</span>
                {/* Label */}
                <span className="text-[9px] font-mono text-foreground-muted text-center font-medium">{e.label}</span>
                {/* Description */}
                <p className="text-[9px] text-foreground-dim text-center mt-1 leading-relaxed px-1">{e.text}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Channel Matrix — message × channel grid ─────────────────────────────────

function ChannelMatrixSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const channels = (section.data?.channels as Array<{ name: string; icon?: string; message: string; tone: string; cta: string }>) ?? [];
  const iconMap: Record<string, AnyIcon> = {
    globe: IconGlobe, users: IconUsers, briefcase: IconBriefcase,
    mail: IconMail, book: IconBookOpen,
  };

  return (
    <div className="py-4 px-5 space-y-2">
      {channels.map((ch, i) => {
        const ChIcon = ch.icon ? iconMap[ch.icon] : null;
        return (
          <div key={i} className="border border-border bg-background">
            {/* Channel header */}
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-border-subtle">
              <div className="w-5 h-5 grid place-items-center border border-border shrink-0">
                {ChIcon ? <ChIcon size={11} strokeWidth={1.5} className="text-foreground-dim" /> : <IconGlobe size={11} strokeWidth={1.5} className="text-foreground-dim" />}
              </div>
              <span className="text-[11px] font-mono text-foreground font-medium flex-1">{ch.name}</span>
              <span className="text-[9px] font-mono text-foreground-dim">{ch.tone}</span>
              <span className="text-[9px] font-mono px-2 py-0.5 border" style={{ borderColor: `${stepColor}50`, color: stepColor }}>{ch.cta}</span>
            </div>
            {/* Message */}
            <div className="px-3.5 py-2.5">
              <p className="text-[12px] text-foreground-muted leading-relaxed">{ch.message}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Jobs To Be Done — 3-layer functional/emotional/social ───────────────────

function JobsLayersSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const jobs = (section.data?.jobs as Array<{
    type: string;
    items: Array<{ job: string; importance: number; satisfaction: number }>;
  }>) ?? [];

  const layerMeta: Record<string, { label: string; color: string; icon: AnyIcon }> = {
    functional: { label: "Functional", color: "#3B82F6", icon: IconBriefcase },
    emotional: { label: "Emotional", color: "#F59E0B", icon: IconHeart },
    social: { label: "Social", color: "#8B5CF6", icon: IconUsers },
  };

  return (
    <div className="py-4 px-5 space-y-4">
      {jobs.map((layer, li) => {
        const meta = layerMeta[layer.type] ?? { label: layer.type, color: "#71717A", icon: IconTarget };
        const LayerIcon = meta.icon;
        return (
          <div key={li} className="border border-border">
            {/* Layer header */}
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-border" style={{ backgroundColor: `${meta.color}08` }}>
              <div className="shrink-0" style={{ color: meta.color }}><LayerIcon size={12} strokeWidth={1.5} /></div>
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider" style={{ color: meta.color }}>{meta.label} Jobs</span>
            </div>
            {/* Job rows */}
            {layer.items.map((item, i) => {
              const gap = item.importance - item.satisfaction;
              return (
                <div key={i} className="flex items-center gap-3 px-3.5 py-2.5 border-b border-border-subtle last:border-b-0">
                  <p className="text-[11px] text-foreground flex-1 leading-relaxed">{item.job}</p>
                  {/* Importance vs satisfaction mini chart */}
                  <div className="shrink-0 w-20 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[7px] font-mono text-foreground-dim w-6">IMP</span>
                      <div className="flex-1 h-1 bg-border">
                        <div className="h-full" style={{ width: `${item.importance}%`, backgroundColor: meta.color }} />
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[7px] font-mono text-foreground-dim w-6">SAT</span>
                      <div className="flex-1 h-1 bg-border">
                        <div className="h-full bg-foreground-dim" style={{ width: `${item.satisfaction}%`, opacity: 0.4 }} />
                      </div>
                    </div>
                  </div>
                  {/* Gap indicator */}
                  <div className="shrink-0 w-8 text-right">
                    <span className={cn("text-[9px] font-mono font-bold", gap > 50 ? "text-error" : gap > 30 ? "text-warning" : "text-foreground-dim")}>
                      {gap > 0 ? `+${gap}` : gap}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
      {/* Gap legend */}
      <div className="flex items-center gap-4 text-[8px] font-mono text-foreground-dim">
        <span>IMP = Importance</span>
        <span>SAT = Current satisfaction</span>
        <span>Gap = Opportunity size</span>
      </div>
    </div>
  );
}

// ── Brand Summary — overview scorecard ──────────────────────────────────────

function BrandSummarySection({ section, stepColor }: { section: Section; stepColor: string }) {
  if (!section.data) return <TextSection section={section} />;
  const d = section.data as {
    name: string; tagline: string; archetype: string; category: string; audience: string;
    scores: Array<{ label: string; value: number }>;
    keyWords: string[];
  };

  // Mini radar
  const n = d.scores.length;
  const sz = 120;
  const cx = sz / 2, cy = sz / 2, r = sz / 2 - 20;
  const step = (Math.PI * 2) / n;
  const pt = (i: number, pct: number) => ({
    x: cx + r * pct * Math.cos(step * i - Math.PI / 2),
    y: cy + r * pct * Math.sin(step * i - Math.PI / 2),
  });
  const dataPath = d.scores.map((s, i) => pt(i, s.value / 100)).map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";

  return (
    <div className="py-5 px-5">
      <div className="border border-border bg-background">
        <div className="flex">
          {/* Left: radar */}
          <div className="shrink-0 p-4 border-r border-border grid place-items-center">
            <svg width={sz} height={sz}>
              {[0.5, 1].map(pct => {
                const pts = d.scores.map((_, i) => pt(i, pct));
                const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";
                return <path key={pct} d={path} fill="none" stroke="hsl(var(--border))" strokeWidth={0.5} />;
              })}
              <path d={dataPath} fill={stepColor} opacity={0.1} />
              <path d={dataPath} fill="none" stroke={stepColor} strokeWidth={1.5} opacity={0.7} />
              {d.scores.map((s, i) => {
                const p = pt(i, s.value / 100);
                return <circle key={i} cx={p.x} cy={p.y} r={2.5} fill={stepColor} />;
              })}
              {d.scores.map((s, i) => {
                const lp = pt(i, 1.3);
                return (
                  <text key={i} x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle"
                    style={{ font: "500 7px/1 var(--font-mono)", fill: "hsl(var(--foreground-dim))" }}>
                    {s.label}
                  </text>
                );
              })}
            </svg>
          </div>

          {/* Right: stats */}
          <div className="flex-1 p-4 space-y-3">
            <div>
              <span className="text-[18px] font-medium text-foreground">{d.name}</span>
              <p className="text-[11px] text-foreground-muted italic mt-0.5">"{d.tagline}"</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">Archetype</span>
                <p className="text-[12px] text-foreground font-medium mt-0.5">{d.archetype}</p>
              </div>
              <div>
                <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">Category</span>
                <p className="text-[12px] text-foreground font-medium mt-0.5">{d.category}</p>
              </div>
              <div>
                <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">Audience</span>
                <p className="text-[12px] text-foreground font-medium mt-0.5">{d.audience}</p>
              </div>
            </div>
            {/* Score bars */}
            <div className="space-y-1.5">
              {d.scores.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-[9px] font-mono text-foreground-dim w-16 shrink-0">{s.label}</span>
                  <div className="flex-1 h-1.5 bg-border">
                    <div className="h-full" style={{ width: `${s.value}%`, backgroundColor: stepColor }} />
                  </div>
                  <span className="text-[9px] font-mono tabular-nums text-foreground-muted w-6 text-right">{s.value}</span>
                </div>
              ))}
            </div>
            {/* Keywords */}
            <div className="flex flex-wrap gap-1.5">
              {d.keyWords.map((w, i) => (
                <span key={i} className="text-[8px] font-mono px-2 py-0.5 border border-border text-foreground-dim">{w}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Color Palette — swatches + 60/30/10 bar + UI mockup ───────────────────

function ColorPaletteSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const colors = (section.data?.colors as Array<{ hex: string; name: string; role: string; usage: string }>) ?? [];
  if (colors.length === 0) return <TextSection section={section} />;

  const primary = colors[0]?.hex ?? "#1A1A2E";
  const secondary = colors[1]?.hex ?? "#F0F0F2";
  const accent = colors[2]?.hex ?? "#00C8FF";

  return (
    <div className="py-5 px-5 space-y-4">
      {/* 60/30/10 proportion bar */}
      <div>
        <p className="text-[9px] font-mono text-foreground-dim mb-1.5 uppercase tracking-wider">60 / 30 / 10 Color Rule</p>
        <div className="flex h-10 border border-border overflow-hidden">
          <div className="flex items-center justify-center" style={{ width: "60%", backgroundColor: primary }}>
            <span className="text-[8px] font-mono font-bold mix-blend-difference text-white">60%</span>
          </div>
          <div className="flex items-center justify-center" style={{ width: "30%", backgroundColor: secondary }}>
            <span className="text-[8px] font-mono font-bold mix-blend-difference text-white">30%</span>
          </div>
          <div className="flex items-center justify-center" style={{ width: "10%", backgroundColor: accent }}>
            <span className="text-[7px] font-mono font-bold mix-blend-difference text-white">10</span>
          </div>
        </div>
      </div>

      {/* Swatches */}
      <div className="flex gap-2">
        {colors.map((c, i) => (
          <div key={i} className="flex-1 border border-border">
            <div className="h-14" style={{ backgroundColor: c.hex }} />
            <div className="px-2.5 py-2 bg-surface">
              <p className="text-[10px] font-mono text-foreground font-medium">{c.hex}</p>
              <p className="text-[9px] font-mono text-foreground-muted">{c.name}</p>
              <p className="text-[8px] font-mono text-foreground-dim mt-0.5">{c.role}</p>
              <p className="text-[7px] font-mono text-foreground-dim/50">{c.usage}</p>
            </div>
          </div>
        ))}
      </div>

      {/* UI mockup showing colors in context */}
      <div>
        <p className="text-[9px] font-mono text-foreground-dim mb-1.5 uppercase tracking-wider">Preview — UI Context</p>
        <div className="border border-border h-32 overflow-hidden" style={{ backgroundColor: primary }}>
          <div className="h-6 flex items-center px-3 gap-2" style={{ backgroundColor: secondary }}>
            <div className="w-8 h-2" style={{ backgroundColor: accent }} />
            <div className="flex-1" />
            <div className="w-4 h-2" style={{ backgroundColor: `${accent}60` }} />
            <div className="w-4 h-2" style={{ backgroundColor: `${accent}60` }} />
          </div>
          <div className="flex gap-2 p-3">
            <div className="w-16 space-y-1.5" style={{ backgroundColor: secondary, padding: 4 }}>
              {[1,2,3,4].map(n => <div key={n} className="h-1.5" style={{ backgroundColor: `${primary}80`, width: `${60+n*8}%` }} />)}
            </div>
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24" style={{ backgroundColor: secondary }} />
              <div className="h-1.5 w-full" style={{ backgroundColor: `${secondary}40` }} />
              <div className="h-1.5 w-3/4" style={{ backgroundColor: `${secondary}40` }} />
              <div className="flex gap-1.5 mt-1">
                <div className="h-4 w-14 flex items-center justify-center" style={{ backgroundColor: accent }}>
                  <div className="h-1 w-8" style={{ backgroundColor: primary }} />
                </div>
                <div className="h-4 w-14 border" style={{ borderColor: `${secondary}60` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Typography Preview — font samples + type scale ────────────────────────

function TypographyPreviewSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const d = section.data as {
    heading?: { font: string; category: string; weights: string };
    body?: { font: string; category: string; weights: string };
    mono?: { font: string; category: string; weights: string };
    scale?: Array<{ level: string; size: string; weight: string; usage: string }>;
  } | undefined;
  if (!d) return <TextSection section={section} />;

  const headingFont = d.heading?.font ?? "system-ui";
  const bodyFont = d.body?.font ?? "system-ui";

  return (
    <div className="py-5 px-5 space-y-4">
      {/* Font cards */}
      <div className="grid grid-cols-3 gap-px bg-border">
        {[
          { label: "HEADING", font: d.heading },
          { label: "BODY", font: d.body },
          { label: "MONO", font: d.mono },
        ].map((f, i) => (
          <div key={i} className="bg-surface px-3 py-3">
            <p className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider mb-2">{f.label}</p>
            <p className="text-[16px] text-foreground font-medium">{f.font?.font ?? "—"}</p>
            <p className="text-[9px] font-mono text-foreground-dim mt-1">{f.font?.category ?? ""}</p>
            <p className="text-[8px] font-mono text-foreground-dim/50">{f.font?.weights ?? ""}</p>
          </div>
        ))}
      </div>

      {/* Sample text */}
      <div className="border border-border bg-surface-raised p-4 space-y-3">
        <div>
          <p className="text-[8px] font-mono text-foreground-dim/50 mb-1">HEADING SAMPLE</p>
          <p className="text-[22px] text-foreground leading-tight" style={{ fontFamily: `${headingFont}, system-ui, sans-serif` }}>Build something modular</p>
          <p className="text-[16px] text-foreground-muted leading-snug mt-1" style={{ fontFamily: `${headingFont}, system-ui, sans-serif` }}>The future of virtual departments</p>
        </div>
        <div className="h-px bg-border" />
        <div>
          <p className="text-[8px] font-mono text-foreground-dim/50 mb-1">BODY SAMPLE</p>
          <p className="text-[13px] text-foreground-muted leading-relaxed" style={{ fontFamily: `${bodyFont}, system-ui, sans-serif` }}>
            Every organisation has departments. We made them deployable. Modular AI agents replace manual coordination, giving your team back the hours they lose to process overhead.
          </p>
        </div>
      </div>

      {/* Type scale */}
      {d.scale && d.scale.length > 0 && (
        <div>
          <p className="text-[8px] font-mono text-foreground-dim/50 mb-2">TYPE SCALE</p>
          <div className="space-y-1">
            {d.scale.map((s, i) => (
              <div key={i} className="flex items-baseline gap-3">
                <span className="text-[8px] font-mono text-foreground-dim w-12 shrink-0">{s.level}</span>
                <span className="text-foreground-muted truncate" style={{ fontSize: Math.min(parseInt(s.size) || 14, 32), fontWeight: parseInt(s.weight) || 400 }}>
                  The quick brown fox
                </span>
                <span className="text-[7px] font-mono text-foreground-dim/40 shrink-0 ml-auto">{s.size}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Photography Mood — mood swatches + subject tags ───────────────────────

const MOOD_VISUALS: Record<string, string> = {
  "natural light": "#F5F0E8",
  "studio/clean": "#F8F8F8",
  "documentary": "#4A4A4A",
  "dark/moody": "#1A1A2E",
  "warm tones": "#D4A574",
  "cool/tech": "#1A2744",
};

function PhotographyMoodSection({ section, stepColor }: { section: Section; stepColor: string }) {
  const moods = (section.data?.moods as Array<{ label: string; active: boolean; description: string }>) ?? [];
  const subjects = (section.data?.subjects as Array<{ label: string; active: boolean }>) ?? [];
  if (moods.length === 0) return <TextSection section={section} />;

  return (
    <div className="py-5 px-5 space-y-4">
      {/* Mood swatches */}
      <div>
        <p className="text-[9px] font-mono text-foreground-dim mb-2 uppercase tracking-wider">Mood Direction</p>
        <div className="grid grid-cols-3 gap-1.5">
          {moods.map((m, i) => {
            const bgColor = MOOD_VISUALS[m.label.toLowerCase()] ?? (m.active ? stepColor : "#2A2A2E");
            return (
              <div key={i} className={cn("border overflow-hidden", m.active ? "border-foreground/30" : "border-border opacity-30")}>
                <div className="h-14" style={{ backgroundColor: bgColor }} />
                <div className="px-2.5 py-2 bg-surface">
                  <p className={cn("text-[9px] font-mono", m.active ? "text-foreground font-medium" : "text-foreground-dim")}>{m.label}</p>
                  <p className="text-[7px] font-mono text-foreground-dim/50">{m.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Subjects */}
      {subjects.length > 0 && (
        <div>
          <p className="text-[8px] font-mono text-foreground-dim/50 mb-1.5 uppercase tracking-wider">Subjects</p>
          <div className="flex flex-wrap gap-1.5">
            {subjects.map((s, i) => (
              <span key={i} className={cn(
                "text-[9px] font-mono px-2.5 py-1 border",
                s.active ? "border-foreground/20 text-foreground bg-surface" : "border-border text-foreground-dim/40",
              )}>
                {s.active ? "✓ " : ""}{s.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Section router ──────────────────────────────────────────────────────────

function SectionContent({ section, stepColor }: { section: Section; stepColor: string }) {
  const format: SectionFormat = section.format ?? "text";
  switch (format) {
    case "hero": return <HeroSection section={section} />;
    case "quote": return <QuoteSection section={section} />;
    case "scores": return <ScoresSection section={section} stepColor={stepColor} />;
    case "tags": return <TagsSection section={section} stepColor={stepColor} />;
    case "do-dont": return <DoDontSection section={section} stepColor={stepColor} />;
    case "comparison": return <ComparisonSection section={section} stepColor={stepColor} />;
    case "list": return <ListSection section={section} stepColor={stepColor} />;
    case "pillars": return <PillarsSection section={section} stepColor={stepColor} />;
    case "archetype-wheel": return <ArchetypeWheelSection section={section} stepColor={stepColor} />;
    case "spectrum": return <SpectrumSection section={section} stepColor={stepColor} />;
    case "radar": return <RadarSection section={section} stepColor={stepColor} />;
    case "golden-circle": return <GoldenCircleSection section={section} stepColor={stepColor} />;
    case "positioning-map": return <PositioningMapSection section={section} stepColor={stepColor} />;
    case "hierarchy": return <HierarchySection section={section} stepColor={stepColor} />;
    case "persona-card": return <PersonaCardSection section={section} stepColor={stepColor} />;
    case "empathy-map": return <EmpathyMapSection section={section} stepColor={stepColor} />;
    case "story-arc": return <StoryArcSection section={section} stepColor={stepColor} />;
    case "value-stack": return <ValueStackSection section={section} stepColor={stepColor} />;
    case "timeline": return <TimelineSection section={section} stepColor={stepColor} />;
    case "channel-matrix": return <ChannelMatrixSection section={section} stepColor={stepColor} />;
    case "jobs-layers": return <JobsLayersSection section={section} stepColor={stepColor} />;
    case "brand-summary": return <BrandSummarySection section={section} stepColor={stepColor} />;
    case "color-palette": return <ColorPaletteSection section={section} stepColor={stepColor} />;
    case "typography-preview": return <TypographyPreviewSection section={section} stepColor={stepColor} />;
    case "photography-mood": return <PhotographyMoodSection section={section} stepColor={stepColor} />;
    default: return <TextSection section={section} />;
  }
}

// ── Main card ───────────────────────────────────────────────────────────────

export function CanvasCard({ concept, stepColor, index, onRetry, onApprove, onEditSection, onRegenerate, isApproved }: CanvasCardProps) {
  const CIcon = CONCEPT_ICONS[concept.id];
  const [editingSection, setEditingSection] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState("");

  // ── Pending — queued, clearly inactive but visible ────────────────────────
  if (concept.status === "pending") {
    return (
      <div className="border border-border bg-background/50 px-5 py-4 opacity-50">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 shrink-0 border border-border grid place-items-center text-foreground-dim">
            {CIcon ? <CIcon size={11} strokeWidth={1.5} /> : <span className="text-[9px] font-mono">{index + 1}</span>}
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[12px] font-medium text-foreground-dim">{concept.label}</span>
            {concept.description && (
              <p className="text-[10px] text-foreground-dim/60 mt-0.5">{concept.description}</p>
            )}
          </div>
          <span className="text-[8px] font-mono text-foreground-dim/40 uppercase tracking-wider shrink-0">Queued</span>
        </div>
        {concept.keywords && concept.keywords.length > 0 && (
          <div className="ml-9 mt-2.5 flex flex-wrap gap-1">
            {concept.keywords.map(kw => (
              <span key={kw} className="text-[8px] font-mono px-1.5 py-px border border-border-subtle text-foreground-dim/40">
                {kw}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ── Generating — active, prominent accent border + pulsing ────────────────
  if (concept.status === "generating") {
    return (
      <div
        className="border-2 bg-surface animate-card-in"
        style={{ borderColor: `${stepColor}60` }}
      >
        {/* Strong accent bar */}
        <div className="h-[3px]" style={{ backgroundColor: stepColor }} />

        {/* Header with filled badge */}
        <div className="px-5 py-4">
          <div className="flex items-center gap-3 mb-1.5">
            <div
              className="w-7 h-7 shrink-0 grid place-items-center animate-pulse"
              style={{ backgroundColor: `${stepColor}20`, border: `1.5px solid ${stepColor}`, color: stepColor }}
            >
              {CIcon ? <CIcon size={13} strokeWidth={1.5} /> : <div className="w-2.5 h-2.5" style={{ backgroundColor: stepColor }} />}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[14px] font-medium text-foreground">{concept.label}</span>
              {concept.description && (
                <p className="text-[11px] text-foreground-muted mt-0.5">{concept.description}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0 px-2.5 py-1 border" style={{ borderColor: `${stepColor}40`, backgroundColor: `${stepColor}08` }}>
              <IconLoader size={11} strokeWidth={1.5} className="animate-spin" style={{ color: stepColor }} />
              <span className="text-[9px] font-mono font-medium" style={{ color: stepColor }}>Generating</span>
            </div>
          </div>

          {/* Keywords being processed */}
          {concept.keywords && concept.keywords.length > 0 && (
            <div className="mt-4 ml-10">
              <div className="flex flex-wrap gap-1.5">
                {concept.keywords.map((kw, ki) => (
                  <span
                    key={kw}
                    className="animate-keyword-pop flex items-center gap-1.5 text-[9px] font-mono px-2 py-1 border"
                    style={{ animationDelay: `${ki * 150}ms`, borderColor: `${stepColor}30`, backgroundColor: `${stepColor}06` }}
                  >
                    <span className="w-1.5 h-1.5 shrink-0 animate-pulse" style={{ backgroundColor: stepColor }} />
                    <span className="text-foreground-muted">{kw}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Shimmer skeleton — tinted with step color */}
          <div className="mt-5 ml-10 space-y-5">
            <div>
              <div className="h-2 w-28 animate-shimmer mb-3" />
              <div className="space-y-2.5">
                <div className="h-2.5 animate-shimmer" style={{ width: "92%", animationDelay: "0.1s" }} />
                <div className="h-2.5 animate-shimmer" style={{ width: "78%", animationDelay: "0.2s" }} />
                <div className="h-2.5 animate-shimmer" style={{ width: "85%", animationDelay: "0.3s" }} />
              </div>
            </div>
            <div className="border-t border-border pt-5">
              <div className="h-2 w-36 animate-shimmer mb-3" />
              <div className="space-y-2.5">
                <div className="h-2.5 animate-shimmer" style={{ width: "88%", animationDelay: "0.15s" }} />
                <div className="h-2.5 animate-shimmer" style={{ width: "65%", animationDelay: "0.25s" }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Error — red accent, clear retry signal ────────────────────────────────
  if (concept.status === "error") {
    return (
      <div className="border-2 border-error/30 bg-error/[0.03]">
        <div className="h-[3px] bg-error/60" />
        <div className="px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 shrink-0 grid place-items-center bg-error/10 border border-error/30">
              <svg width="12" height="12" viewBox="0 0 12 12">
                <polygon points="6,0 12,12 0,12" fill="none" stroke="#EF4444" strokeWidth="1.5" />
              </svg>
            </div>
            <div className="flex-1">
              <span className="text-[14px] font-medium text-foreground">{concept.label}</span>
              <p className="text-[11px] text-error font-mono mt-1">{concept.error ?? "Generation failed"}</p>
            </div>
            {onRetry && (
              <button
                onClick={() => onRetry(concept.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-error/30 text-error hover:bg-error/10 transition-colors shrink-0"
              >
                <IconRefresh size={10} strokeWidth={1.5} />
                <span className="text-[10px] font-mono font-medium">Retry</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Complete — strong visual sections with tinted headers ──────────────────
  return (
    <div className="border border-border bg-surface animate-card-in">
      {/* Prominent accent bar */}
      <div className="h-[3px]" style={{ backgroundColor: stepColor }} />

      {/* Card header — filled badge, strong contrast */}
      <div className="px-5 pt-4 pb-3" style={{ backgroundColor: `${stepColor}06` }}>
        <div className="flex items-center gap-3">
          {/* Filled icon badge */}
          <div className="w-7 h-7 shrink-0 grid place-items-center" style={{ backgroundColor: stepColor }}>
            {CIcon ? <CIcon size={13} strokeWidth={1.5} className="text-background" /> : <IconCheck size={11} strokeWidth={2.5} className="text-background" />}
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-medium text-foreground">{concept.label}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {concept.sections.length > 1 && (
              <span className="text-[9px] font-mono text-foreground-muted">{concept.sections.length} sections</span>
            )}
            {concept.generatedAt && (
              <span className="text-[9px] font-mono text-foreground-dim tabular-nums">{formatRelativeTime(concept.generatedAt)}</span>
            )}
            {!isApproved && onRetry && (
              <button
                onClick={() => onRetry(concept.id)}
                className="flex items-center gap-1 px-2 py-1 text-[9px] font-mono text-foreground-dim hover:text-foreground border border-border hover:border-foreground-muted transition-colors"
              >
                <IconRefresh size={9} strokeWidth={1.5} />
                Regenerate
              </button>
            )}
            {isApproved ? (
              <span className="flex items-center gap-1 px-2 py-1 border border-success/30 text-success bg-success/5">
                <IconCheck size={10} strokeWidth={2} />
                <span className="text-[9px] font-mono font-medium">Approved</span>
              </span>
            ) : onApprove ? (
              <button
                onClick={() => onApprove(concept.id)}
                className="flex items-center gap-1.5 px-2.5 py-1 border border-primary/30 text-primary hover:bg-primary/10 transition-colors"
              >
                <IconCheck size={10} strokeWidth={2} />
                <span className="text-[9px] font-mono font-medium">Approve</span>
              </button>
            ) : null}
          </div>
        </div>
        {concept.description && (
          <p className="text-[11px] text-foreground-muted ml-10 mt-1">{concept.description}</p>
        )}
        {/* Keywords */}
        {concept.keywords && concept.keywords.length > 0 && (
          <div className="ml-10 mt-2.5 flex flex-wrap gap-1">
            {concept.keywords.map(kw => (
              <span key={kw} className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim bg-background/50">
                <span style={{ color: stepColor }}>/</span> {kw}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Sections — each with a tinted header strip */}
      {concept.sections.map((section, i) => {
        const SIcon = SECTION_ICONS[section.title];
        const isEditing = editingSection === i;
        const canEdit = onEditSection && !isApproved && concept.status === "complete";
        return (
          <div key={i} className="border-t border-border">
            {section.title !== "Output" && (
              <div className="px-5 py-2.5 border-b border-border-subtle" style={{ backgroundColor: `${stepColor}04` }}>
                <div className="flex items-center gap-2.5">
                  {/* Section icon with step-color tint */}
                  <div
                    className="w-5 h-5 shrink-0 grid place-items-center"
                    style={{ backgroundColor: `${stepColor}15`, color: stepColor }}
                  >
                    {SIcon ? (
                      <SIcon size={10} strokeWidth={1.5} />
                    ) : (
                      <div className="w-1.5 h-1.5" style={{ backgroundColor: stepColor }} />
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-foreground-muted uppercase tracking-[0.08em] font-medium">
                    {section.title}
                  </span>
                  {/* Edit + format controls */}
                  <div className="ml-auto flex items-center gap-2">
                    {section.format && section.format !== "text" && (
                      <span className="text-[8px] font-mono px-1.5 py-px border border-border-subtle text-foreground-dim uppercase">
                        {section.format}
                      </span>
                    )}
                    {canEdit && !isEditing && (
                      <button
                        onClick={() => { setEditingSection(i); setEditDraft(section.body); }}
                        className="flex items-center gap-1 px-1.5 py-0.5 text-[8px] font-mono text-foreground-dim hover:text-foreground transition-colors"
                      >
                        <IconPencil size={9} strokeWidth={1.5} />
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
            {isEditing ? (
              <div className="px-5 py-4">
                <textarea
                  value={editDraft}
                  onChange={e => setEditDraft(e.target.value)}
                  className="w-full bg-background border border-border px-3 py-2.5 text-[12px] text-foreground font-mono leading-relaxed focus:outline-none focus:border-primary/50 transition-colors resize-y min-h-[120px]"
                  rows={Math.max(4, editDraft.split("\n").length)}
                />
                <div className="flex items-center justify-end gap-2 mt-3">
                  <button
                    onClick={() => setEditingSection(null)}
                    className="flex items-center gap-1 px-2.5 py-1 text-[9px] font-mono text-foreground-dim hover:text-foreground border border-border transition-colors"
                  >
                    <IconX size={9} strokeWidth={1.5} />
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      onEditSection!(concept.id, i, editDraft);
                      setEditingSection(null);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 text-[9px] font-mono text-primary border border-primary/30 hover:bg-primary/10 transition-colors"
                  >
                    <IconSave size={9} strokeWidth={1.5} />
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <SectionContent section={section} stepColor={stepColor} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function formatRelativeTime(ts: number): string {
  const diff = Date.now() - ts;
  // For very recent items, show relative time (won't go stale quickly)
  if (diff < 10_000) return "just now";
  // Otherwise use stable absolute time that doesn't go stale
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
