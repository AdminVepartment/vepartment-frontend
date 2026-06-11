"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/logo";
import { IconLoader, IconCheck, IconArrowRight } from "@/components/icons";

// ── Department Catalog ──────────────────────────────────────────────────────

interface DeptOption {
  slug: string;
  name: string;
  color: string;
  description: string;
  defaultDomain: { name: string; slug: string };
  available: boolean;
}

const DEPARTMENTS: DeptOption[] = [
  {
    slug: "branding", name: "Branding", color: "#00C8FF",
    description: "Brand identity, voice, positioning, visual system, persona, messaging",
    defaultDomain: { name: "Brand Identity", slug: "brand-identity" },
    available: true,
  },
  {
    slug: "marketing", name: "Marketing", color: "#00E676",
    description: "Social media, content strategy, campaigns, SEO, audience growth",
    defaultDomain: { name: "Social & Messaging", slug: "social-messaging" },
    available: false,
  },
  {
    slug: "product", name: "Product", color: "#0284C7",
    description: "Product research, roadmap, specs, UX, feature delivery",
    defaultDomain: { name: "Product Strategy", slug: "product-strategy" },
    available: false,
  },
  {
    slug: "sales", name: "Sales", color: "#059669",
    description: "Pipeline management, outreach, enablement, forecasting",
    defaultDomain: { name: "Sales Outreach", slug: "sales-outreach" },
    available: false,
  },
];

// ── Component ───────────────────────────────────────────────────────────────

export default function OnboardingPage() {
  const router = useRouter();
  const { data: session, update } = useSession();

  const [step, setStep] = useState<"workspace" | "department">(
    session?.user?.workspace_id ? "department" : "workspace"
  );
  const [workspaceName, setWorkspaceName] = useState("");
  const [selectedDept, setSelectedDept] = useState<string | null>("branding");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Step 1: Create workspace
  async function handleCreateWorkspace() {
    if (!workspaceName.trim()) { setError("Workspace name is required."); return; }
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_workspace", name: workspaceName.trim() }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Failed"); setLoading(false); return; }

      // Refresh session to get workspace_id in JWT
      await update();
      setStep("department");
    } catch {
      setError("Connection failed.");
    }
    setLoading(false);
  }

  // Step 2: Deploy department + domain
  async function handleDeployDepartment() {
    const dept = DEPARTMENTS.find(d => d.slug === selectedDept);
    if (!dept) { setError("Select a department."); return; }
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_department",
          name: dept.name,
          slug: dept.slug,
          color: dept.color,
          domainName: dept.defaultDomain.name,
          domainSlug: dept.defaultDomain.slug,
        }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error ?? "Failed"); setLoading(false); return; }

      // Navigate directly to brand brief setup — the critical next step
      router.push("/dashboard/branding/brand-identity/setup");
      router.refresh();
    } catch {
      setError("Connection failed.");
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">

      {/* Top bar */}
      <div className="flex items-center justify-between px-6 h-14 border-b border-border shrink-0">
        <Link href="/"><Logo size={24} withText /></Link>
        <span className="font-mono text-[9px] text-foreground-dim tracking-[0.1em] uppercase">
          Setup · Step {step === "workspace" ? "1" : "2"} of 2
        </span>
      </div>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[500px] space-y-6">

          {/* ── Step 1: Workspace ──────────────────────────────── */}
          {step === "workspace" && (
            <>
              <div>
                <h1 className="text-module-lg text-foreground">Name your workspace</h1>
                <p className="text-body-sm text-foreground-muted mt-1">
                  This is your organization&apos;s home. You can change it later.
                </p>
              </div>

              <input
                type="text"
                value={workspaceName}
                onChange={e => setWorkspaceName(e.target.value)}
                placeholder="e.g. Vepartment, Acme Corp, My Brand"
                className="w-full bg-background border border-border px-4 py-3 text-body-sm text-foreground focus:border-primary focus:outline-none"
                onKeyDown={e => e.key === "Enter" && handleCreateWorkspace()}
                autoFocus
              />

              {error && (
                <div className="border border-error/30 bg-error/5 px-3 py-2">
                  <p className="text-[11px] text-error">{error}</p>
                </div>
              )}

              <button
                onClick={handleCreateWorkspace}
                disabled={loading || !workspaceName.trim()}
                className="w-full flex items-center justify-center gap-2 py-3 border border-primary text-primary text-body-sm font-medium hover:bg-primary/5 transition-colors disabled:opacity-50"
              >
                {loading ? <IconLoader size={12} className="animate-spin" /> : <IconArrowRight size={12} />}
                Continue
              </button>
            </>
          )}

          {/* ── Step 2: Department ─────────────────────────────── */}
          {step === "department" && (
            <>
              <div>
                <h1 className="text-module-lg text-foreground">Choose your first department</h1>
                <p className="text-body-sm text-foreground-muted mt-1">
                  Each department comes with AI agents, a knowledge graph, and a domain workspace. You can add more later.
                </p>
              </div>

              <div className="space-y-2">
                {DEPARTMENTS.map(dept => (
                  <button
                    key={dept.slug}
                    onClick={() => dept.available && setSelectedDept(dept.slug)}
                    disabled={!dept.available}
                    className={cn(
                      "w-full text-left border p-4 transition-colors",
                      !dept.available && "opacity-40 cursor-not-allowed",
                      selectedDept === dept.slug
                        ? "border-primary bg-primary/[0.03]"
                        : dept.available
                        ? "border-border hover:border-foreground-muted"
                        : "border-border",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 shrink-0" style={{ backgroundColor: dept.color }} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-body-sm text-foreground font-medium">{dept.name}</span>
                          {selectedDept === dept.slug && <IconCheck size={10} className="text-primary" />}
                          {!dept.available && <span className="text-[8px] font-mono text-foreground-dim border border-border px-1.5 py-px">Coming soon</span>}
                        </div>
                        <p className="text-[11px] text-foreground-muted mt-0.5">{dept.description}</p>
                      </div>
                    </div>
                    {dept.available && (
                      <div className="mt-2 pl-6">
                        <span className="text-[9px] font-mono text-foreground-dim">
                          Default domain: {dept.defaultDomain.name}
                        </span>
                      </div>
                    )}
                  </button>
                ))}
              </div>

              {error && (
                <div className="border border-error/30 bg-error/5 px-3 py-2">
                  <p className="text-[11px] text-error">{error}</p>
                </div>
              )}

              <button
                onClick={handleDeployDepartment}
                disabled={loading || !selectedDept}
                className="w-full flex items-center justify-center gap-2 py-3 border border-primary text-primary text-body-sm font-medium hover:bg-primary/5 transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <><IconLoader size={12} className="animate-spin" /> Deploying workspace...</>
                ) : (
                  <><IconArrowRight size={12} /> Launch {DEPARTMENTS.find(d => d.slug === selectedDept)?.name ?? "Department"}</>
                )}
              </button>

              {selectedDept && (
                <div className="border border-border-subtle bg-surface px-4 py-3 space-y-1.5">
                  <p className="text-[9px] font-mono text-foreground-dim uppercase tracking-[0.1em]">What you&apos;ll get</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {["AI agents", "Knowledge graph", "Domain workspace", "Brand brief"].map(item => (
                      <span key={item} className="text-[11px] text-foreground-muted flex items-center gap-1.5">
                        <IconCheck size={9} className="text-primary" /> {item}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[10px] text-foreground-dim text-center">
                You can add more departments from the dashboard later.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Progress indicator */}
      <div className="px-6 py-3 border-t border-border">
        <div className="flex items-center gap-2 max-w-[500px] mx-auto">
          <div className={cn("flex-1 h-0.5", step === "workspace" || step === "department" ? "bg-primary" : "bg-border")} />
          <div className={cn("flex-1 h-0.5", step === "department" ? "bg-primary" : "bg-border")} />
        </div>
      </div>
    </div>
  );
}
