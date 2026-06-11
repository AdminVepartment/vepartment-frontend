"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface SeedResult {
  ok: boolean;
  already_exists?: boolean;
  message: string;
  department?: { id: string; name?: string; slug: string };
  domain?: { id: string; name?: string; slug: string };
  agents?: number;
  knowledge_entries?: number;
  concepts_seeded?: number;
}

export default function SeedBrandingPage() {
  const [result, setResult] = useState<SeedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function seed() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/ori/deploy-domain/branding", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Seed failed");
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  async function teardown() {
    if (!confirm("Delete Branding department and all BID data?")) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/ori/deploy-domain/branding", { method: "DELETE" });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-mono p-8">
      <div className="max-w-xl mx-auto space-y-6">

        {/* Header */}
        <div className="border border-border p-4 space-y-1">
          <p className="text-os-title-lg text-foreground-muted">DEV TOOL</p>
          <h1 className="text-module-md text-foreground">Branding Department Seed</h1>
          <p className="text-body-sm text-foreground-muted">
            Creates the Branding department + Brand Identity domain (P1) with 4 layer agents and knowledge entries from <code className="text-primary">keyword-graph-review.json</code>.
          </p>
        </div>

        {/* Info grid */}
        <div className="grid grid-cols-3 gap-px border border-border bg-border">
          {[
            { label: "Department", value: "Branding" },
            { label: "Domain", value: "Brand Identity" },
            { label: "Domain code", value: "BI" },
            { label: "Concepts", value: "16 (P1)" },
            { label: "Keywords", value: "from review JSON" },
            { label: "Agents", value: "4 layers" },
          ].map(({ label, value }) => (
            <div key={label} className="bg-surface p-3">
              <p className="text-label-sm text-foreground-dim uppercase tracking-widest">{label}</p>
              <p className="text-data-md text-foreground mt-0.5">{value}</p>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <button
            onClick={seed}
            disabled={loading}
            className={cn(
              "flex-1 border border-primary text-primary px-4 py-2 text-body-md",
              "hover:bg-primary/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            )}
          >
            {loading ? "Working…" : "▶  Deploy Branding + BID"}
          </button>
          <button
            onClick={teardown}
            disabled={loading}
            className={cn(
              "border border-border text-foreground-muted px-4 py-2 text-body-sm",
              "hover:border-error hover:text-error disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            )}
          >
            Teardown
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="border border-error p-3">
            <p className="text-label-sm text-error uppercase tracking-widest mb-1">Error</p>
            <p className="text-body-sm text-foreground">{error}</p>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className={cn(
            "border p-4 space-y-3",
            result.ok ? "border-success/40" : "border-error/40"
          )}>
            <div className="flex items-center gap-2">
              <span className={cn("text-label-sm uppercase tracking-widest", result.ok ? "text-success" : "text-error")}>
                {result.already_exists ? "Already exists" : result.ok ? "Deployed" : "Failed"}
              </span>
            </div>
            <p className="text-body-sm text-foreground">{result.message}</p>

            {result.department && (
              <div className="grid grid-cols-2 gap-px bg-border border border-border">
                {[
                  { label: "Dept ID", value: result.department.id },
                  { label: "Domain ID", value: result.domain?.id ?? "—" },
                  { label: "Agents created", value: String(result.agents ?? "—") },
                  { label: "Knowledge entries", value: String(result.knowledge_entries ?? "—") },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-surface p-2">
                    <p className="text-label-sm text-foreground-dim uppercase tracking-widest">{label}</p>
                    <p className="text-data-sm text-foreground mt-0.5 break-all">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Verify links */}
        <div className="border border-border p-3 space-y-1">
          <p className="text-os-title-sm text-foreground-muted uppercase tracking-widest">Verify</p>
          {[
            { label: "→ Open Studio (Brand Identity)", href: "/dashboard/branding/brand-identity" },
            { label: "→ Agents API", href: "/api/agents" },
            { label: "Knowledge entries", href: "/api/knowledge/graph?domain_id=&limit=10" },
            { label: "Pinned entries only", href: "/api/knowledge/graph?always=true" },
            { label: "Foundation entries", href: "/api/knowledge/graph?injection=system&weight_min=4" },
          ].map(({ label, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-body-sm text-primary hover:text-primary/80"
            >
              → {label}
            </a>
          ))}
        </div>

      </div>
    </div>
  );
}
