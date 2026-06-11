"use client";

import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";
import { IconNetwork } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { KnowledgeGraphView } from "@/components/knowledge-graph/KnowledgeGraphView";

export default function KnowledgeGraphPage() {
  return (
    <div className="flex h-screen bg-background text-foreground">
      <DashboardSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <DashboardHeader
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Knowledge Graph" },
          ]}
        />

        {/* Page header */}
        <div className="flex items-start justify-between border-b border-border-subtle px-6 pb-4 pt-6">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center border border-border text-foreground-muted">
              <IconNetwork size={16} strokeWidth={1.5} />
            </div>
            <div>
              <div className="text-module-lg text-foreground">Knowledge Graph</div>
              <div className="text-label-md mt-0.5 text-foreground-dim">
                Dependency map across all domains and layers
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="ghost" size="sm">
              Export subgraph
            </Button>
            <Button variant="ghost" size="sm">
              Add concept
            </Button>
            <Button variant="default" size="sm">
              Run analysis
            </Button>
          </div>
        </div>

        {/* Graph content */}
        <div className="flex-1 overflow-hidden">
          <KnowledgeGraphView />
        </div>
      </div>
    </div>
  );
}
