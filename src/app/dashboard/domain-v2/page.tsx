"use client";

import { useSearchParams } from "next/navigation";
import { Component, Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { KnowledgeGraphProvider } from "@/lib/knowledge-graph-store";
import { DomainV2Workspace } from "@/components/domain/v2/DomainV2Workspace";
import { IconLoader, IconAlertCircle, IconRefresh } from "@/components/icons";

function Loader() {
  return (
    <div className="h-screen bg-background flex items-center justify-center">
      <IconLoader size={16} className="animate-spin text-foreground-dim" />
    </div>
  );
}

// GAP 8 fix: error boundary to catch render crashes with recovery UI
class WorkspaceErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-screen bg-background flex items-center justify-center">
          <div className="text-center space-y-3 max-w-[400px]">
            <IconAlertCircle size={24} className="text-error mx-auto" />
            <p className="text-body-md text-foreground">Something went wrong</p>
            <p className="text-body-sm text-foreground-dim font-mono break-all">
              {this.state.error}
            </p>
            <button
              onClick={() => {
                // Clear corrupted state and reload
                try {
                  for (let i = localStorage.length - 1; i >= 0; i--) {
                    const key = localStorage.key(i);
                    if (key?.startsWith("vepartment-v2-")) localStorage.removeItem(key);
                  }
                } catch { /* ignore */ }
                this.setState({ hasError: false, error: "" });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-border text-foreground-muted text-body-sm hover:bg-surface transition-colors"
            >
              <IconRefresh size={12} /> Clear state & retry
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function DomainV2Router() {
  const searchParams = useSearchParams();
  const deptSlug = searchParams.get("dept") ?? "";
  const domainSlug = searchParams.get("domain") ?? "";
  const fresh = searchParams.get("fresh");
  const [clearing, setClearing] = useState(!!fresh);

  // Clear ALL caches when ?fresh=1 — block rendering until done
  useEffect(() => {
    if (!fresh) return;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (
        key.startsWith("vepartment-v2-") ||
        key.startsWith("vepartment-studio") ||
        key.startsWith("persona-img-") ||
        key.startsWith("ori-welcome-")
      )) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
    const url = new URL(window.location.href);
    url.searchParams.delete("fresh");
    window.history.replaceState({}, "", url.toString());
    setClearing(false);
  }, [fresh]);

  if (clearing) {
    return <Loader />;
  }

  if (!deptSlug || !domainSlug) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <p className="text-body-md text-foreground-muted">Domain V2 Preview</p>
          <p className="text-body-sm text-foreground-dim font-mono">
            Usage: /dashboard/domain-v2?dept=branding&domain=brand
          </p>
        </div>
      </div>
    );
  }

  return (
    <KnowledgeGraphProvider deptSlug={deptSlug}>
      <WorkspaceErrorBoundary>
        <DomainV2Workspace deptSlug={deptSlug} domainSlug={domainSlug} />
      </WorkspaceErrorBoundary>
    </KnowledgeGraphProvider>
  );
}

export default function DomainV2Page() {
  return (
    <Suspense fallback={<Loader />}>
      <DomainV2Router />
    </Suspense>
  );
}
