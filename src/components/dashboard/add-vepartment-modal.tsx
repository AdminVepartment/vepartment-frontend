"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import * as Icons from "@/components/icons";
import {
  IconX, IconArrowRight, IconCheck, IconLoader, IconLock,
  IconChevronRight, IconLayers, IconLayoutGrid, IconAlertCircle,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DOMAIN_PRESETS } from "@/lib/builder/domain-presets";
import type { DomainPreset } from "@/lib/builder/domain-presets";
import { useActivity } from "@/lib/activity-store";
import { useNotifications } from "@/lib/notification-store";
import type { ComponentType, CSSProperties } from "react";

type AnyIcon = ComponentType<{ size?: number; className?: string; style?: CSSProperties }>;

// ── Dept metadata ─────────────────────────────────────────────────────────────

const DEPT_META: Record<string, { color: string; icon: string }> = {
  OPS: { color: "#00C8FF", icon: "IconSettings" },
  MKT: { color: "#7B9EB8", icon: "IconMarketing" },
  SLS: { color: "#7BA680", icon: "IconSales" },
  BRD: { color: "#9E87B5", icon: "IconBranding" },
  PPL: { color: "#8C90A0", icon: "IconUsers" },
  PRD: { color: "#5FA89A", icon: "IconBox" },
  CSX: { color: "#B89560", icon: "IconHeart" },
};

// ── Dependency helpers ────────────────────────────────────────────────────────

/** Returns all missing required codes (direct + transitive) for a preset, given installed set */
function getMissingChain(preset: DomainPreset, installed: Set<string>): string[] {
  const missing = new Set<string>();
  const visited = new Set<string>();

  function walk(code: string) {
    if (visited.has(code)) return;
    visited.add(code);
    const p = DOMAIN_PRESETS.find(x => x.code === code);
    if (!p) return;
    for (const req of p.requires) {
      if (!installed.has(req)) {
        missing.add(req);
        walk(req); // recurse for transitive deps
      }
    }
  }

  for (const req of preset.requires) {
    if (!installed.has(req)) {
      missing.add(req);
      walk(req);
    }
  }

  return Array.from(missing);
}

/** Returns direct missing requires only */
function getDirectMissing(preset: DomainPreset, installed: Set<string>): DomainPreset[] {
  return preset.requires
    .filter(code => !installed.has(code))
    .map(code => DOMAIN_PRESETS.find(p => p.code === code))
    .filter((p): p is DomainPreset => !!p);
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface AddVepartmentModalProps {
  deployedCodes: string[];
  onClose: () => void;
  onDeployed: () => void;
  /** Pre-select a dept code (e.g. "BRD") to skip the dept grid and go straight to domains */
  initialDept?: string;
}

// ── Modal ─────────────────────────────────────────────────────────────────────

export function AddVepartmentModal({ deployedCodes, onClose, onDeployed, initialDept }: AddVepartmentModalProps) {
  const { log: logActivity }     = useActivity();
  const { add: addNotification } = useNotifications();

  const [selectedDept, setSelectedDept]       = useState<string | null>(initialDept ?? null);
  const [installing, setInstalling]           = useState<string | null>(null);
  const [installed, setInstalled]             = useState<Set<string>>(() => new Set(deployedCodes));
  const [error, setError]                     = useState<string | null>(null);
  const [highlightedDep, setHighlightedDep]   = useState<string | null>(null);

  // ── Group presets by department ─────────────────────────────────────────────

  const deptGroups = useMemo(() => {
    const map = new Map<string, {
      code: string; name: string; color: string; icon: string;
      presets: DomainPreset[];
    }>();
    for (const p of DOMAIN_PRESETS) {
      if (!map.has(p.departmentCode)) {
        const meta = DEPT_META[p.departmentCode] ?? { color: "#8C90A0", icon: "IconLayers" };
        map.set(p.departmentCode, { code: p.departmentCode, name: p.department, color: meta.color, icon: meta.icon, presets: [] });
      }
      map.get(p.departmentCode)!.presets.push(p);
    }
    // Sort presets within each dept by level then priority
    for (const g of map.values()) {
      g.presets.sort((a, b) => a.level - b.level || a.priority - b.priority);
    }
    return Array.from(map.values());
  }, []);

  const activeDept = selectedDept ? deptGroups.find(d => d.code === selectedDept) ?? null : null;

  // ── How many domains are available (unlocked + not installed) per dept ───────

  function availableCount(deptCode: string) {
    const g = deptGroups.find(d => d.code === deptCode);
    if (!g) return 0;
    return g.presets.filter(p => !installed.has(p.code) && getMissingChain(p, installed).length === 0).length;
  }

  // ── Navigate to the dept that contains a dependency ──────────────────────────

  function gotoDepFor(depCode: string) {
    const dep = DOMAIN_PRESETS.find(p => p.code === depCode);
    if (dep) {
      setSelectedDept(dep.departmentCode);
      setHighlightedDep(depCode);
      setTimeout(() => setHighlightedDep(null), 2000);
    }
  }

  // ── Deploy ───────────────────────────────────────────────────────────────────

  async function handleInstall(preset: DomainPreset, deptName: string, deptColor: string) {
    // Hard block: enforce deps
    const missingChain = getMissingChain(preset, installed);
    if (missingChain.length > 0 || installed.has(preset.code) || installing) return;

    setInstalling(preset.code);
    setError(null);

    try {
      const res = await fetch("/api/ori/deploy-domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain_code:      preset.code,
          domain_name:      preset.name,
          description:      preset.description,
          department:       deptName,
          department_color: deptColor,
          icon:             preset.icon,
          color:            preset.color,
          agents: preset.agents.map((a, i) => ({
            code:             `${preset.code}-${a.layer.slice(0, 1).toUpperCase()}${i + 1}`,
            name:             a.name,
            layer:            a.layer,
            description:      a.description,
            has_level:        a.has_level,
            agent_base:       a.agent_base,
            model:            "gpt-4o",
            routing_keywords: a.routing_keywords ?? [],
            keywords:         a.keywords ?? [],
            concepts:         a.concepts ?? [],
          })),
          concepts: preset.concepts,
          knowledge: [],
        }),
      });
      const data = await res.json();
      if (data.success) {
        setInstalled(prev => new Set([...prev, preset.code]));

        logActivity({
          icon: "deploy",
          title: `${preset.name} deployed`,
          dept: deptName,
          context: `${preset.code} · L${preset.level} · ${preset.agents.length} agent${preset.agents.length !== 1 ? "s" : ""} initialised`,
        });
        addNotification({
          category: "system",
          priority: "success",
          title: `${preset.name} is live`,
          body: `${preset.agents.length} agent${preset.agents.length !== 1 ? "s" : ""} initialised in ${deptName}. Concepts: ${preset.concepts.slice(0, 2).join(", ")}${preset.concepts.length > 2 ? ` +${preset.concepts.length - 2} more` : ""}.`,
          dept: deptName,
          domain: preset.code,
          actionLabel: "View domain",
          actionHref: `/dashboard/${deptName.toLowerCase().replace(/\s+/g, "-")}/${preset.code.toLowerCase()}`,
        });

        onDeployed();
      } else {
        setError(data.message ?? "Deploy failed");
      }
    } catch {
      setError("Network error — try again");
    } finally {
      setInstalling(null);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-background/80" onClick={onClose} />

      <div className="relative w-full sm:w-[500px] max-h-[82vh] flex flex-col bg-surface border border-border">

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-2">
            {activeDept && (
              <button
                type="button"
                onClick={() => { setSelectedDept(null); setHighlightedDep(null); }}
                className="text-foreground-dim hover:text-foreground transition-colors"
              >
                <Icons.IconArrowLeft size={12} />
              </button>
            )}
            <span className="text-os-title-sm text-foreground-muted uppercase tracking-widest">
              {activeDept ? activeDept.name : "Add Vepartment"}
            </span>
            {activeDept && (
              <div className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: activeDept.color }} />
            )}
          </div>
          <button type="button" onClick={onClose} className="text-foreground-dim hover:text-foreground transition-colors">
            <IconX size={12} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto">

          {/* ── Step 1: dept grid ─────────────────────────────────────────── */}
          {!activeDept && (
            <div className="p-4 space-y-3">
              <p className="text-body-sm text-foreground-muted">
                Choose a department to see available domains.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {deptGroups.map(dept => {
                  const DeptIcon = ((Icons as Record<string, AnyIcon>)[dept.icon] ?? IconLayers);
                  const active   = dept.presets.filter(p => installed.has(p.code)).length;
                  const avail    = availableCount(dept.code);
                  const total    = dept.presets.length;

                  return (
                    <button
                      key={dept.code}
                      type="button"
                      onClick={() => setSelectedDept(dept.code)}
                      className="flex items-center gap-3 p-3 border border-border hover:border-foreground-dim transition-colors text-left group bg-background"
                    >
                      <div
                        className="w-8 h-8 flex items-center justify-center border shrink-0"
                        style={{ borderColor: `${dept.color}50`, backgroundColor: `${dept.color}10`, color: dept.color }}
                      >
                        <DeptIcon size={14} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-body-sm text-foreground font-medium truncate">{dept.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-label-sm text-foreground-dim font-mono">{active}/{total} active</span>
                          {avail > 0 && (
                            <span className="text-[9px] font-mono text-primary border border-primary/30 px-1 py-px">
                              {avail} ready
                            </span>
                          )}
                        </div>
                      </div>
                      <IconChevronRight size={11} className="text-foreground-dim shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Step 2: domain list ───────────────────────────────────────── */}
          {activeDept && (
            <div className="divide-y divide-border-subtle">
              {activeDept.presets.map(preset => {
                const PIcon         = ((Icons as Record<string, AnyIcon>)[preset.icon] ?? IconLayers);
                const isInstalled   = installed.has(preset.code);
                const isInstalling  = installing === preset.code;
                const directMissing = getDirectMissing(preset, installed);
                const chainMissing  = getMissingChain(preset, installed);
                const isLocked      = chainMissing.length > 0;
                const isHighlighted = highlightedDep === preset.code;

                // Cross-dept missing deps (deps in a different department)
                const crossDeptMissing = directMissing.filter(d => d.departmentCode !== activeDept.code);
                const sameDeptMissing  = directMissing.filter(d => d.departmentCode === activeDept.code);

                return (
                  <div
                    key={preset.code}
                    className={cn(
                      "px-4 py-3 transition-all",
                      isHighlighted && "bg-primary/5 border-l-2 border-primary",
                      isInstalled && "opacity-50",
                      isLocked && !isInstalled && "opacity-60",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {/* Level badge */}
                      <div className="flex flex-col items-center gap-1 shrink-0 mt-0.5">
                        <div
                          className="w-8 h-8 flex items-center justify-center border"
                          style={{
                            borderColor: isLocked ? "#2A2A2E" : `${preset.color}50`,
                            backgroundColor: isLocked ? "transparent" : `${preset.color}08`,
                            color: isLocked ? "#71717A" : preset.color,
                          }}
                        >
                          {isLocked ? <IconLock size={11} /> : <PIcon size={13} />}
                        </div>
                        <span className="text-[8px] font-mono text-foreground-dim">L{preset.level}</span>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={cn(
                            "text-body-sm font-medium",
                            isLocked ? "text-foreground-dim" : "text-foreground",
                          )}>
                            {preset.name}
                          </span>
                          <span className="text-[9px] font-mono text-foreground-dim">{preset.code}</span>
                        </div>

                        <p className="text-label-sm text-foreground-dim mt-0.5 line-clamp-1">
                          {preset.description.split("—")[0].trim()}
                        </p>

                        {/* ── Dependency chain warning ──────────────────────── */}
                        {isLocked && (
                          <div className="mt-2 space-y-1">
                            {/* Same-dept deps first */}
                            {sameDeptMissing.map(dep => (
                              <div key={dep.code} className="flex items-center gap-1.5">
                                <IconAlertCircle size={9} className="text-warning shrink-0" />
                                <span className="text-[9px] font-mono text-warning">
                                  Deploy <span className="font-semibold">{dep.name}</span> ({dep.code}) first
                                </span>
                              </div>
                            ))}
                            {/* Cross-dept deps */}
                            {crossDeptMissing.map(dep => {
                              const depMeta = DEPT_META[dep.departmentCode] ?? { color: "#8C90A0" };
                              return (
                                <div key={dep.code} className="flex items-center gap-1.5">
                                  <IconAlertCircle size={9} className="text-warning shrink-0" />
                                  <span className="text-[9px] font-mono text-warning">
                                    Requires <span className="font-semibold">{dep.name}</span>
                                  </span>
                                  <span
                                    className="text-[9px] font-mono px-1 py-px border cursor-pointer hover:opacity-80 transition-opacity"
                                    style={{ color: depMeta.color, borderColor: `${depMeta.color}50` }}
                                    onClick={() => gotoDepFor(dep.code)}
                                  >
                                    {dep.department} →
                                  </span>
                                </div>
                              );
                            })}
                            {/* Transitive deps beyond direct */}
                            {chainMissing.length > directMissing.length && (
                              <p className="text-[9px] font-mono text-foreground-dim">
                                +{chainMissing.length - directMissing.length} more upstream required
                              </p>
                            )}
                          </div>
                        )}

                        {/* ── Concepts this unlocks ─────────────────────────── */}
                        {!isLocked && !isInstalled && preset.concepts.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {preset.concepts.slice(0, 3).map(c => (
                              <span
                                key={c}
                                className="text-[8px] font-mono px-1 py-px border border-border text-foreground-dim uppercase tracking-wide"
                              >
                                {c.split("-").map(w => w[0]).join("")}
                              </span>
                            ))}
                            {preset.concepts.length > 3 && (
                              <span className="text-[8px] font-mono text-foreground-dim">
                                +{preset.concepts.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Action */}
                      <div className="shrink-0 mt-0.5">
                        {isInstalled ? (
                          <div className="flex items-center gap-1 text-success">
                            <IconCheck size={12} />
                            <span className="text-label-sm font-mono">Active</span>
                          </div>
                        ) : isLocked ? (
                          <div className="flex items-center gap-1 text-foreground-dim">
                            <IconLock size={12} />
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleInstall(preset, activeDept.name, activeDept.color)}
                            disabled={!!installing}
                            className={cn(
                              "flex items-center gap-1.5 px-3 py-1.5 border text-body-sm transition-colors",
                              installing
                                ? "border-border text-foreground-dim cursor-not-allowed"
                                : "border-primary text-primary hover:bg-primary/5",
                            )}
                          >
                            {isInstalling ? (
                              <><IconLoader size={11} className="animate-spin" /> Adding...</>
                            ) : (
                              <>Add <IconArrowRight size={10} /></>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-border px-4 py-3 flex items-center justify-between gap-3">
          {error ? (
            <p className="text-label-sm text-error font-mono flex-1">{error}</p>
          ) : (
            <p className="text-label-sm text-foreground-dim flex-1">
              {activeDept
                ? `${activeDept.presets.filter(p => installed.has(p.code)).length}/${activeDept.presets.length} domains active`
                : `${installed.size} domains active across all departments`}
            </p>
          )}
          <Link
            href="/dashboard/marketplace"
            onClick={onClose}
            className="flex items-center gap-1.5 text-body-sm text-foreground-muted hover:text-primary transition-colors shrink-0"
          >
            <IconLayoutGrid size={12} />
            Full Marketplace
            <IconArrowRight size={11} />
          </Link>
        </div>

      </div>
    </div>
  );
}
