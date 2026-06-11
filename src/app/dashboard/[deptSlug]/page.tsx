"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import * as Icons from "@/components/icons";
import {
  IconLayers, IconBot, IconPlus, IconArrowUpRight,
  IconAlertCircle, IconWorkflow, IconTarget,
  IconActivity, IconTrendingUp, IconLightbulb, IconLock,
  IconArchive, IconNetwork, IconZap, IconInfo,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { useDashboard } from "@/app/dashboard/dashboard-context";
import { useActivity } from "@/lib/activity-store";
import { useNotifications } from "@/lib/notification-store";
import { DOMAIN_PRESETS, getRecommended, isUnlocked, getMissingDeps } from "@/lib/builder/domain-presets";
import { LAYER_META, LAYER_ORDER, type LayerSlug } from "@/lib/knowledge/layers";
import { DomainHierarchyModal } from "@/components/dashboard/domain-hierarchy-modal";
import type { ComponentType, CSSProperties } from "react";

type AnyIcon = ComponentType<{ size?: number; strokeWidth?: number | string; className?: string; style?: CSSProperties }>;

const LAYER_ICON: Record<LayerSlug, AnyIcon> = {
  foundation: IconLayers,
  strategy:   IconTarget,
  execution:  IconWorkflow,
  monitoring: IconActivity,
  growth:     IconTrendingUp,
  innovation: IconLightbulb,
};

// ── Domain card ───────────────────────────────────────────────────────────────

function DomainCard({
  domain,
  deptSlug,
  deptColor,
  agents,
}: {
  domain: { id: string; name: string; slug: string; status: string };
  deptSlug: string;
  deptColor: string;
  agents: { id: string; domain_id: string; name: string; layer: string; status: string; has_level: number }[];
}) {
  const preset      = DOMAIN_PRESETS.find(p =>
    p.code.toLowerCase() === domain.slug ||
    p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === domain.slug
  );
  const domAgents   = agents.filter(a => a.domain_id === domain.id);
  const activeLayers: LayerSlug[] = preset
    ? (preset.layers as LayerSlug[])
    : [...new Set(domAgents.map(a => a.layer as LayerSlug))].filter(l => LAYER_ORDER.includes(l));

  const DomIcon = preset?.icon
    ? ((Icons as Record<string, AnyIcon>)[preset.icon] ?? IconLayers)
    : IconLayers;

  return (
    <div
      className="bg-surface border border-border flex flex-col"
      style={{ borderTopColor: deptColor, borderTopWidth: 2 }}
    >
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-border-subtle">
        <div className="flex items-start gap-3">
          <div
            className="w-8 h-8 flex items-center justify-center border shrink-0 mt-0.5"
            style={{ borderColor: `${preset?.color ?? deptColor}50`, color: preset?.color ?? deptColor }}
          >
            <DomIcon size={15} strokeWidth={1.5} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-module-sm font-semibold text-foreground mb-0.5">{domain.name}</p>
            {preset && (
              <p className="text-label-sm text-foreground-dim font-mono">
                {preset.code} · L{preset.level} · {domAgents.length} agents
              </p>
            )}
          </div>
          <Link
            href={`/dashboard/${deptSlug}/${domain.slug}`}
            className="flex items-center gap-1 border border-border px-2.5 py-1.5 shrink-0 text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
          >
            <span className="text-label-sm">Open</span>
            <IconArrowUpRight size={11} />
          </Link>
        </div>

        {/* Concept outputs */}
        {preset && preset.concepts.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-3">
            {preset.concepts.slice(0, 3).map(c => (
              <span key={c} className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim uppercase tracking-wide">
                {c.split("-").map(w => w[0]).join("")}
              </span>
            ))}
            {preset.concepts.length > 3 && (
              <span className="text-[8px] font-mono text-foreground-dim">+{preset.concepts.length - 3}</span>
            )}
          </div>
        )}
      </div>

      {/* Layer / agent breakdown */}
      <div className="flex-1">
        <div className="flex items-center gap-2 px-5 py-2 border-b border-border-subtle bg-surface-raised">
          <IconBot size={10} className="text-foreground-muted" />
          <span className="text-os-title-sm text-foreground-muted">LAYERS</span>
          <span className="text-label-sm text-foreground-muted ml-auto font-mono">
            {domAgents.length} agent{domAgents.length !== 1 ? "s" : ""}
          </span>
        </div>

        {activeLayers.map(layer => {
          const meta       = LAYER_META[layer];
          const LayerIcon  = LAYER_ICON[layer];
          const layerAgents = domAgents.filter(a => a.layer === layer);
          const hasAgents  = layerAgents.length > 0;

          return (
            <div key={layer} className={cn("flex items-center px-5 py-2.5 border-b border-border-subtle last:border-0", !hasAgents && "opacity-35")}>
              <div className="flex items-center gap-1.5 w-[84px] shrink-0">
                {hasAgents ? (
                  <LayerIcon size={11} strokeWidth={1.5} style={{ color: meta.color }} className="shrink-0" />
                ) : (
                  <IconLock size={10} className="text-foreground-dim shrink-0" />
                )}
                <span className="text-[9px] font-mono tracking-[0.05em] uppercase" style={{ color: hasAgents ? meta.color : undefined }}>
                  {meta.short}
                </span>
              </div>
              <div className="w-px h-3.5 bg-border/50 shrink-0 mr-3" />
              {hasAgents ? (
                <Link
                  href={`/dashboard/${deptSlug}/${domain.slug}?layer=${layer}`}
                  className="flex items-center gap-2 flex-1 min-w-0 hover:text-foreground group"
                >
                  <div className="w-5 h-5 flex items-center justify-center border border-border shrink-0 group-hover:border-foreground-muted transition-colors">
                    <IconBot size={10} strokeWidth={1.5} className="text-foreground-muted" />
                  </div>
                  <span className="text-body-sm text-foreground truncate">
                    {layerAgents[0].name}
                    {layerAgents.length > 1 && <span className="text-foreground-dim"> +{layerAgents.length - 1}</span>}
                  </span>
                </Link>
              ) : (
                <div className="flex items-center gap-2 flex-1 min-w-0 opacity-40">
                  <div className="w-5 h-5 border border-dashed border-border shrink-0" />
                  <div className="h-2 w-24 bg-border" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

import { IconOriConfident } from "@/components/icons/vepartment";
import { OriMascot } from "@/components/voa/OriMascot";

// ── Dept welcome modal (inline) ─────────────────────────────────────────────

const BRANDING_STEPS = [
  { tag: "Ori", title: "We\u2019re inside Branding now.", body: "This is where your brand lives. I manage the agents here \u2014 they all work from one shared brief." },
  { tag: "Department", title: "What Branding covers.", body: "Positioning, voice, visual language, governance. Everything that defines how your brand looks, sounds, and behaves." },
  { tag: "Brand Identity", title: "Your first domain.", body: "Brand name, audience, values, tone, differentiator. I\u2019ll walk you through it \u2014 takes about 5 minutes." },
];

function DeptWelcomeModal({ deptSlug, deptName, deptColor, firstDomain, open, onClose }: {
  deptSlug: string; deptName: string; deptColor: string;
  firstDomain: { name: string; slug: string } | null;
  open: boolean; onClose: () => void;
}) {
  const [step, setStep] = useState(0);
  const [navigating, setNavigating] = useState(false);

  // Reset step when reopened
  useEffect(() => { if (open) setStep(0); }, [open]);

  if (!open && !navigating) return null;

  const steps = deptSlug === "branding" ? BRANDING_STEPS : [
    { tag: "Ori", title: `We\u2019re inside ${deptName}.`, body: "I\u2019ll help you configure this department." },
  ];
  const current = steps[step];
  const isLast = step === steps.length - 1;
  const ctaHref = firstDomain ? `/dashboard/${deptSlug}/${firstDomain.slug}/setup` : `/dashboard/${deptSlug}`;
  const ctaLabel = firstDomain ? `Start ${firstDomain.name}` : "Explore";

  function goToDomain() {
    onClose();
    setNavigating(true);
    window.location.href = ctaHref;
  }

  // ── Loading transition ──────────────────────────────────────────────────
  if (navigating) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center">
        <div className="absolute inset-0 bg-background/95" />
        <motion.div
          className="relative flex flex-col items-center gap-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <motion.div
            animate={{ y: [0, -8, 0], scale: [1, 1.05, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          >
            <OriMascot size={48} expression="confident" thinking className="text-primary" />
          </motion.div>
          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em]" style={{ color: deptColor }}>
              Loading {firstDomain?.name ?? deptName}
            </span>
            <div className="w-32 h-px bg-border overflow-hidden">
              <motion.div
                className="h-full bg-primary"
                initial={{ x: "-100%" }}
                animate={{ x: "100%" }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              />
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-background/90" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-[480px] mx-4 border border-border bg-surface"
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="h-0.5" style={{ backgroundColor: deptColor }} />
        <button onClick={onClose} className="absolute top-4 right-4 text-foreground-dim hover:text-foreground transition-colors z-10">
          <Icons.IconX size={11} />
        </button>

        <div className="flex flex-col items-center pt-8 pb-2">
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}>
            <OriMascot size={64} expression="confident" className="text-primary" />
          </motion.div>
        </div>

        <div className="px-8 pb-2 text-center overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="text-[8px] font-mono uppercase tracking-[0.14em] mb-3 block" style={{ color: deptColor }}>
                {current.tag} · {step + 1}/{steps.length}
              </span>
              <h2 className="text-[15px] font-medium text-foreground mb-2">{current.title}</h2>
              <p className="text-[11px] text-foreground-dim leading-[1.6] max-w-[340px] mx-auto">{current.body}</p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between px-8 py-5 mt-2">
          <div className="flex items-center gap-1.5">
            {steps.map((_, i) => (
              <button key={i} onClick={() => setStep(i)} className={cn("w-1.5 h-1.5 transition-colors", i === step ? "bg-primary" : "bg-border hover:bg-foreground-dim")} />
            ))}
          </div>
          {isLast ? (
            <button onClick={goToDomain} className="flex items-center gap-2 px-5 py-2 bg-primary text-primary-foreground text-[10px] font-medium hover:opacity-90 transition-opacity">
              {ctaLabel} <Icons.IconArrowUpRight size={10} />
            </button>
          ) : (
            <button onClick={() => setStep(step + 1)} className="flex items-center gap-2 px-5 py-2 border border-border text-[10px] font-mono text-foreground-muted hover:text-foreground hover:border-foreground-dim transition-colors">
              Next <Icons.IconArrowUpRight size={9} />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

// ── Next Domains Panel — recommended domains to deploy ─────────────────────

function NextDomainsPanel({
  deployedCodes,
  deptCode,
  deptSlug,
  deptColor,
  onAddDomain,
}: {
  deployedCodes: string[];
  deptCode?: string;
  deptSlug: string;
  deptColor: string;
  onAddDomain: () => void;
}) {
  // Get all presets for this department that aren't deployed yet
  const deptPresets = DOMAIN_PRESETS.filter(p =>
    deptCode ? p.departmentCode === deptCode : true
  );
  const undeployed = deptPresets.filter(p => !deployedCodes.includes(p.code.toUpperCase()));

  if (undeployed.length === 0) return null;

  const recommended = getRecommended(deployedCodes).filter(p =>
    deptCode ? p.departmentCode === deptCode : true
  );
  const locked = undeployed.filter(p => !isUnlocked(p, deployedCodes));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-os-title-sm text-foreground-dim">WHAT&apos;S NEXT</p>
        <span className="text-[9px] font-mono text-foreground-dim">
          {undeployed.length} domain{undeployed.length !== 1 ? "s" : ""} available
        </span>
      </div>

      {/* Recommended (unlocked) domains */}
      {recommended.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {recommended.map((preset) => {
            const AllIcons = Icons as Record<string, AnyIcon>;
            const PresetIcon = AllIcons[preset.icon] ?? IconLayers;

            return (
              <button
                key={preset.code}
                type="button"
                onClick={onAddDomain}
                className="bg-surface border border-dashed border-border hover:border-foreground-muted transition-colors text-left group"
              >
                <div className="h-[2px]" style={{ backgroundColor: preset.color, opacity: 0.5 }} />
                <div className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 flex items-center justify-center border shrink-0 mt-0.5 group-hover:border-foreground-muted transition-colors"
                      style={{ borderColor: `${preset.color}50`, color: preset.color }}
                    >
                      <PresetIcon size={15} strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[13px] font-medium text-foreground">{preset.name}</span>
                        <span className="text-[8px] font-mono px-1.5 py-0.5 border border-success/30 text-success bg-success/5">
                          READY
                        </span>
                      </div>
                      <p className="text-[11px] text-foreground-dim leading-relaxed line-clamp-2">
                        {preset.description}
                      </p>
                      {preset.unlocks.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-2">
                          <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">Unlocks:</span>
                          {preset.unlocks.slice(0, 2).map(u => (
                            <span key={u} className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim">{u}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 w-6 h-6 grid place-items-center border border-border text-foreground-dim group-hover:border-primary group-hover:text-primary transition-colors">
                      <IconPlus size={10} strokeWidth={2} />
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Locked domains (need prerequisites) */}
      {locked.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {locked.map((preset) => {
            const missing = getMissingDeps(preset, deployedCodes);
            return (
              <div
                key={preset.code}
                className="bg-surface/50 border border-border opacity-50 cursor-not-allowed"
              >
                <div className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 flex items-center justify-center border border-border shrink-0 mt-0.5">
                      <IconLock size={12} strokeWidth={1.5} className="text-foreground-dim" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[13px] font-medium text-foreground-dim">{preset.name}</span>
                        <span className="text-[8px] font-mono px-1.5 py-0.5 border border-border text-foreground-dim">
                          L{preset.level}
                        </span>
                      </div>
                      <p className="text-[11px] text-foreground-dim leading-relaxed line-clamp-1">
                        {preset.description}
                      </p>
                      {missing.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-2">
                          <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider">Needs:</span>
                          {missing.map(m => (
                            <span key={m.code} className="text-[8px] font-mono px-1.5 py-0.5 border border-warning/30 text-warning">{m.name}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DepartmentPage() {
  const params = useParams<{ deptSlug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { departments, domains, agents } = useDashboard();
  const { entries: allActivity, refresh: refreshActivity } = useActivity();
  const { unreadCount } = useNotifications();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);

  // Auto-show on first visit, or when ?reset-welcome=true
  useEffect(() => {
    const lsKey = `vp-welcome-dept-${params.deptSlug}`;
    if (searchParams.get("reset-welcome") === "true") {
      localStorage.removeItem(lsKey);
    }
    if (!localStorage.getItem(lsKey)) {
      setShowWelcome(true);
    }
  }, [params.deptSlug, searchParams]);

  const dept        = departments.find(d => d.slug === params.deptSlug);
  const deptDomains = dept ? domains.filter(d => d.department_id === dept.id) : [];
  const active      = deptDomains.filter(d => d.status === "active");
  const deptAgents  = dept
    ? agents.filter(a => deptDomains.some(d => d.id === a.domain_id))
    : [];
  const deptActivity = allActivity.filter(e =>
    dept ? e.dept?.toLowerCase() === dept.name.toLowerCase() : false
  );

  // Deployed codes: domain slugs are stored as lowercase preset codes by deploy-domain route
  const deployedCodes = domains.map(d => d.slug.toUpperCase());

  // Dept color — use a preset match or fallback
  const deptPreset   = DOMAIN_PRESETS.find(p => dept && (
    p.department.toLowerCase() === dept.name.toLowerCase()
  ));
  const deptColor    = dept?.color ?? deptPreset?.color ?? "#00C8FF";

  // Department code for pre-filtering the DomainHierarchyModal
  const deptCode = deptPreset?.departmentCode ?? undefined;

  // Dept icon — pick from DEPT_META-style lookup
  const DEPT_ICON_MAP: Record<string, AnyIcon> = {
    marketing:       Icons.IconMarketing,
    branding:        Icons.IconBranding,
    sales:           Icons.IconSales,
    operations:      Icons.IconSettings,
    people:          Icons.IconUsers,
    product:         Icons.IconBox,
    "customer success": Icons.IconHeart,
  };
  const DeptIcon: AnyIcon = dept
    ? DEPT_ICON_MAP[dept.name.toLowerCase()] ?? IconLayers
    : IconLayers;

  // ── Not found ──────────────────────────────────────────────────────────────

  if (!dept) {
    return (
      <div className="flex h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <DashboardHeader breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: params.deptSlug }]} />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center space-y-3">
              <IconAlertCircle size={24} className="text-foreground-dim mx-auto" />
              <p className="text-body-md text-foreground-muted">Department not found</p>
              <p className="text-body-sm text-foreground-dim font-mono">{params.deptSlug}</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // ── First-time flag ─────────────────────────────────────────────────────────
  const isFirstTime = deptAgents.length === 0;
  const firstDomain = active[0] ?? null;

  return (
    <div className="flex bg-background text-foreground h-screen overflow-hidden w-full">
      <DashboardSidebar />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: dept.name },
        ]} />

        <main className="flex-1 overflow-auto bg-background">
          <div className="px-4 py-6 lg:px-10 lg:py-8 space-y-6">

            {/* ── 1. Department header ──────────────────────────────────────── */}
            <div
              className="bg-surface border border-border px-4 py-5 md:px-8 md:py-6"
              style={{ borderTopColor: deptColor, borderTopWidth: 3 }}
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-12 h-12 flex items-center justify-center border border-border shrink-0">
                    <DeptIcon size={26} strokeWidth={1.5} className="text-foreground-muted" />
                  </div>
                  <div>
                    <div className="flex items-center gap-3 mb-1.5">
                      <h1 className="text-module-lg font-semibold text-foreground">{dept.name}</h1>
                      <span className="text-os-title-sm text-foreground-dim border border-border px-1.5 py-0.5">
                        {dept.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5">
                        <IconLayers size={11} className="text-foreground-muted" />
                        <span className="text-label-sm text-foreground-muted font-mono">{deptDomains.length} domain{deptDomains.length !== 1 ? "s" : ""}</span>
                      </div>
                      <div className="w-px h-3 bg-border" />
                      <div className="flex items-center gap-1.5">
                        <IconBot size={11} className="text-foreground-muted" />
                        <span className="text-label-sm text-foreground-muted font-mono">{deptAgents.length} agent{deptAgents.length !== 1 ? "s" : ""}</span>
                      </div>
                      <div className="w-px h-3 bg-border" />
                      <div className="flex items-center gap-1.5">
                        <IconActivity size={11} className="text-foreground-muted" />
                        <span className="text-label-sm text-foreground-muted font-mono">{deptActivity.length} event{deptActivity.length !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setShowWelcome(true)}
                    className="flex items-center gap-2 h-8 px-4 border border-border text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
                  >
                    <IconInfo size={11} />
                    <span className="text-label-sm">Guide</span>
                  </button>
                  <Link
                    href={`/dashboard/knowledge/clusters?dept=${deptCode ?? ""}`}
                    className="flex items-center gap-2 h-8 px-4 border border-border text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
                  >
                    <IconNetwork size={11} />
                    <span className="text-label-sm">Knowledge Map</span>
                  </Link>
                  <Link
                    href={`/dashboard/activity`}
                    className="flex items-center gap-2 h-8 px-4 border border-border text-foreground-muted hover:text-foreground hover:border-foreground-muted transition-colors"
                  >
                    <IconActivity size={11} />
                    <span className="text-label-sm">Activity</span>
                    {deptActivity.length > 0 && (
                      <span className="text-[8px] font-mono text-foreground-dim border border-border px-1 py-px">{deptActivity.length}</span>
                    )}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-2 h-8 px-4 border border-primary text-primary hover:bg-primary/5 transition-colors"
                  >
                    <IconPlus size={11} />
                    <span className="text-label-sm">Add Domain</span>
                  </button>
                </div>
              </div>
            </div>

            {/* ── 2. Supervisor chat ────────────────────────────────────────── */}
            <ChatPanel
              department={dept.name}
              supervisorName={`${dept.name} Supervisor`}
              Icon={DeptIcon}
              placeholder={`Ask ${dept.name} Supervisor...`}
              emptyPrompt={`Ask anything about the ${dept.name} department\nor cross-domain coordination.`}
            />

            {/* ── 3. Operational panels ─────────────────────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-start">

              {/* Recent Activity */}
              <div className="bg-surface border border-border flex flex-col col-span-2 lg:col-span-2">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-subtle shrink-0">
                  <p className="text-os-title-sm text-foreground-muted">RECENT ACTIVITY</p>
                  <Link
                    href="/dashboard/activity"
                    className="flex items-center gap-1 text-label-sm text-foreground-dim font-mono hover:text-foreground transition-colors"
                  >
                    {deptActivity.length > 0 && <span>{deptActivity.length}</span>}
                    <IconArrowUpRight size={9} />
                  </Link>
                </div>
                {deptActivity.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-4 py-8 gap-1.5">
                    <IconActivity size={14} className="text-foreground-dim" />
                    <span className="text-label-sm text-foreground-dim font-mono">No activity yet</span>
                    <span className="text-[9px] font-mono text-foreground-dim/60">Deploy a domain to get started</span>
                  </div>
                ) : (
                  deptActivity.slice(0, 6).map((entry, i) => (
                    <div key={entry.id} className={cn("flex items-start gap-2.5 px-4 py-2.5", i < Math.min(deptActivity.length - 1, 5) && "border-b border-border-subtle")}>
                      <div className="w-1 h-1 rounded-full bg-foreground-dim/60 shrink-0 mt-2" />
                      <div className="flex-1 min-w-0">
                        <span className="text-body-sm text-foreground truncate block">{entry.title}</span>
                        {entry.context && <span className="text-label-sm text-foreground-dim truncate block">{entry.context}</span>}
                      </div>
                      <span className="text-label-sm text-foreground-dim font-mono shrink-0">{entry.time}</span>
                    </div>
                  ))
                )}
              </div>

              {/* Agents */}
              <Link
                href={`/dashboard/agent?dept=${dept.slug}`}
                className="bg-surface border border-border flex flex-col hover:border-foreground-muted/30 transition-colors"
              >
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-subtle shrink-0">
                  <p className="text-os-title-sm text-foreground-muted">AGENTS</p>
                  <IconArrowUpRight size={11} className="text-foreground-dim" />
                </div>
                {deptAgents.length === 0 ? (
                  <div className="flex items-center justify-center px-4 py-8 flex-1">
                    <div className="text-center">
                      <IconBot size={16} className="text-foreground-dim mx-auto mb-2" />
                      <span className="text-label-sm text-foreground-dim font-mono block">No agents yet</span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col">
                    {/* Per-domain agent counts */}
                    {active.slice(0, 4).map((dom, i) => {
                      const domAgents = deptAgents.filter(a => a.domain_id === dom.id);
                      if (domAgents.length === 0) return null;
                      return (
                        <div key={dom.id} className={cn("flex items-center justify-between px-4 py-2.5 gap-3", i < active.length - 1 && "border-b border-border-subtle")}>
                          <span className="text-body-sm text-foreground-muted truncate">{dom.name}</span>
                          <span className="text-label-sm text-foreground-dim font-mono shrink-0">{domAgents.length}</span>
                        </div>
                      );
                    })}
                    <div className="flex items-center justify-between px-4 py-2.5 border-t border-border-subtle bg-surface-raised">
                      <span className="text-os-title-sm text-foreground-dim">TOTAL</span>
                      <span className="text-data-sm text-foreground font-mono">{deptAgents.length}</span>
                    </div>
                  </div>
                )}
              </Link>

              {/* Knowledge */}
              <Link
                href={`/dashboard/knowledge/clusters?dept=${deptCode ?? ""}`}
                className="bg-surface border border-border flex flex-col hover:border-foreground-muted/30 transition-colors"
              >
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-subtle shrink-0">
                  <p className="text-os-title-sm text-foreground-muted">KNOWLEDGE</p>
                  <IconArrowUpRight size={11} className="text-foreground-dim" />
                </div>
                <div className="flex items-center justify-center px-4 py-8 flex-1">
                  <div className="text-center">
                    <IconArchive size={16} className="text-foreground-dim mx-auto mb-2" />
                    <span className="text-data-sm text-foreground block font-mono">{active.length}</span>
                    <span className="text-[8px] font-mono text-foreground-dim uppercase">active domains</span>
                    <div className="mt-3 flex flex-col gap-1">
                      {active.slice(0, 2).map(dom => (
                        <span key={dom.id} className="text-[8px] font-mono text-foreground-dim px-2 py-0.5 border border-border-subtle">{dom.name}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </Link>
            </div>

            {/* ── What's Next — moved up for visibility ─────────────────────── */}
            <NextDomainsPanel
              deployedCodes={deployedCodes}
              deptCode={deptCode}
              deptSlug={dept.slug}
              deptColor={deptColor}
              onAddDomain={() => setShowAddModal(true)}
            />

            {/* ── 4. Active domains ─────────────────────────────────────────── */}
            {active.length > 0 && (
              <div className="space-y-3">
                <p className="text-os-title-sm text-foreground-dim">ACTIVE DOMAINS</p>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {active.map(dom => (
                    <DomainCard
                      key={dom.id}
                      domain={dom}
                      deptSlug={dept.slug}
                      deptColor={deptColor}
                      agents={agents}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* ── Empty state ───────────────────────────────────────────────── */}
            {active.length === 0 && (
              <div className="border border-dashed border-border px-6 py-10 flex flex-col items-center gap-3">
                <IconZap size={20} className="text-foreground-dim" />
                <div className="text-center">
                  <p className="text-body-md text-foreground-muted">No active domains yet</p>
                  <p className="text-body-sm text-foreground-dim">Use "Add Domain" in the header to get started.</p>
                </div>
              </div>
            )}

          </div>
        </main>
      </div>

      {showAddModal && (
        <DomainHierarchyModal
          deployedCodes={deployedCodes}
          onClose={() => setShowAddModal(false)}
          onDeployed={() => {
            router.refresh();
            refreshActivity();
            setShowAddModal(false);
          }}
          initialDept={deptCode}
        />
      )}

      {/* ── Inline welcome modal — department intro ──────────────────── */}
      <DeptWelcomeModal
        deptSlug={dept.slug}
        deptName={dept.name}
        deptColor={deptColor}
        firstDomain={firstDomain}
        open={showWelcome}
        onClose={() => {
          setShowWelcome(false);
          localStorage.setItem(`vp-welcome-dept-${dept.slug}`, "1");
        }}
      />
    </div>
  );
}
