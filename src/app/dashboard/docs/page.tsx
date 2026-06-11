"use client";

import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { ALL_DOCS } from "@/lib/docs/registry";
import type { Doc } from "@/lib/docs/types";
import { IconBookOpen, IconArrowRight, IconTag, IconClock } from "@/components/icons";
import Link from "next/link";
import { cn } from "@/lib/utils";

const TAG_COLORS: Record<string, string> = {
  framework:    "text-primary border-primary/40 bg-primary/5",
  architecture: "text-warning border-warning/40 bg-warning/5",
  agents:       "text-success border-success/40 bg-success/5",
  knowledge:    "text-foreground-muted border-border bg-surface-raised",
  strategy:     "text-warning border-warning/40 bg-warning/5",
  reference:    "text-foreground-muted border-border bg-surface-raised",
  technical:    "text-primary border-primary/40 bg-primary/5",
};

function DocCard({ doc }: { doc: Doc }) {
  const sectionCount = doc.sections.length;
  const diagramCount = doc.sections.flatMap(s =>
    s.blocks.filter(b => b.type === "diagrams")
      .flatMap(b => b.type === "diagrams" ? b.items : [])
  ).length;

  return (
    <Link href={`/dashboard/docs/${doc.slug}`} className="group block">
      <div className="border border-border bg-surface hover:bg-surface-raised hover:border-border transition-colors p-6 flex flex-col gap-4 h-full">
        <div className="flex items-start justify-between gap-4">
          <div className="w-8 h-8 border border-border flex items-center justify-center shrink-0">
            <IconBookOpen size={14} strokeWidth={1.5} className="text-foreground-muted" />
          </div>
          <IconArrowRight size={14} strokeWidth={1.5} className="text-foreground-dim group-hover:text-primary transition-colors mt-1 shrink-0" />
        </div>

        <div className="flex flex-col gap-1 flex-1">
          <h2 className="text-module-md text-foreground">{doc.title}</h2>
          <p className="text-os-title-sm text-primary uppercase tracking-widest">{doc.subtitle}</p>
        </div>

        <p className="text-body-sm text-foreground-muted leading-relaxed">{doc.description}</p>

        <div className="flex flex-wrap gap-1">
          {doc.tags.map(tag => (
            <span
              key={tag}
              className={cn("text-label-sm border px-2 py-0.5 rounded-none uppercase tracking-wider", TAG_COLORS[tag] ?? "text-foreground-dim border-border")}
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="pt-4 border-t border-border-subtle flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-data-sm text-foreground font-mono">{sectionCount}</span>
            <span className="text-label-sm text-foreground-dim uppercase tracking-wider">sections</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-data-sm text-foreground font-mono">{diagramCount}</span>
            <span className="text-label-sm text-foreground-dim uppercase tracking-wider">diagrams</span>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <IconClock size={11} strokeWidth={1.5} className="text-foreground-dim" />
            <span className="text-label-sm text-foreground-dim font-mono">{doc.updatedAt}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function DocsIndexPage() {
  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[{ label: "Internal Docs" }]} />
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto px-8 py-10 flex flex-col gap-10">

            {/* Page header */}
            <div className="flex flex-col gap-3 border-b border-border pb-8">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 border border-border flex items-center justify-center">
                  <IconBookOpen size={14} strokeWidth={1.5} className="text-foreground-muted" />
                </div>
                <span className="text-os-title-sm text-primary uppercase tracking-widest">Internal Reference Library</span>
              </div>
              <h1 className="text-module-lg text-foreground">Documentation</h1>
              <p className="text-body-md text-foreground-muted max-w-2xl">
                Architecture papers, framework definitions, terminology references, and design decisions. Each document is structured for internal use — not public-facing.
              </p>
            </div>

            {/* Stats bar */}
            <div className="flex items-center gap-8 border border-border bg-surface px-6 py-4">
              <div>
                <span className="text-data-lg text-foreground font-mono">{ALL_DOCS.length}</span>
                <span className="text-label-sm text-foreground-dim uppercase tracking-wider ml-2">documents</span>
              </div>
              <div className="w-px h-4 bg-border" />
              <div>
                <span className="text-data-lg text-foreground font-mono">
                  {ALL_DOCS.flatMap(d => d.sections.flatMap(s => s.blocks.filter(b => b.type === "diagrams").flatMap(b => b.type === "diagrams" ? b.items : []))).length}
                </span>
                <span className="text-label-sm text-foreground-dim uppercase tracking-wider ml-2">diagrams</span>
              </div>
              <div className="w-px h-4 bg-border" />
              <div>
                <span className="text-data-lg text-foreground font-mono">
                  {ALL_DOCS.flatMap(d => d.sections).length}
                </span>
                <span className="text-label-sm text-foreground-dim uppercase tracking-wider ml-2">sections</span>
              </div>
            </div>

            {/* Doc grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ALL_DOCS.map(doc => (
                <DocCard key={doc.slug} doc={doc} />
              ))}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
