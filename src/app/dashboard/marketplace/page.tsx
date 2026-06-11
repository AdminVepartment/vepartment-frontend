"use client";

import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  IconSearch, IconBot, IconLayers, IconTarget, IconActivity,
  IconWorkflow, IconTrendingUp, IconLightbulb, IconBookOpen,
  IconPlus, IconCheck, IconNetwork, IconUsers, IconBarChart,
  IconMail, IconGlobe, IconMegaphone, IconCalendarDays,
  IconHandshake, IconStar, IconBrain, IconX,
  IconPalette, IconCompass, IconEye, IconShield, IconLineChart, IconHeart,
  IconPower, IconChevronRight, IconArrowRight,
  IconUpload, IconDownload, IconSparkles, IconLoader, IconCopy,
} from "@/components/icons";
import { cn } from "@/lib/utils";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";

// ── Types ────────────────────────────────────────────────────────────────────

type AnyIcon = typeof IconBot;

interface AgentDef {
  code: string;
  name: string;
  layer: string;
  layerIcon: AnyIcon;
}

interface DomainDef {
  code: string;
  name: string;
  description: string;
  icon: AnyIcon;
  color: string;
  agents: AgentDef[];
  concepts: number;
  keywords: number;
  popular?: boolean;
}

interface DepartmentDef {
  name: string;
  slug: string;
  color: string;
  icon: AnyIcon;
  description: string;
  domains: DomainDef[];
}

// ── Layer icons ──────────────────────────────────────────────────────────────

const LAYER_ICON: Record<string, AnyIcon> = {
  foundation: IconLayers,
  strategy: IconTarget,
  execution: IconWorkflow,
  monitoring: IconActivity,
  growth: IconTrendingUp,
  innovation: IconLightbulb,
};

// ── Marketplace Data ─────────────────────────────────────────────────────────

const DEPARTMENTS: DepartmentDef[] = [
  {
    name: "Marketing", slug: "marketing", color: "#7B9EB8", icon: IconMegaphone,
    description: "Drive awareness, engagement, and growth across all channels",
    domains: [
      {
        code: "SM", name: "Social & Messaging", icon: IconUsers, color: "#8C90A0", popular: true,
        description: "Social media content creation, scheduling, engagement, and community management across all platforms.",
        concepts: 499, keywords: 8500,
        agents: [
          { code: "SM-F1", name: "Rules & Context Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "SM-S1", name: "Campaign Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "SM-E1", name: "Content Creator", layer: "execution", layerIcon: IconWorkflow },
          { code: "SM-E2", name: "Scheduling Executor", layer: "execution", layerIcon: IconWorkflow },
          { code: "SM-M1", name: "Quality Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "SM-G1", name: "Engagement Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "SM-I1", name: "Format Innovator", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "CP", name: "Content Publishing", icon: IconBookOpen, color: "#B89560", popular: true,
        description: "Blog posts, articles, newsletters, whitepapers, and SEO-optimized long-form content.",
        concepts: 533, keywords: 9200,
        agents: [
          { code: "CP-F1", name: "Editorial Standards Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "CP-S1", name: "Content Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "CP-E1", name: "Long-Form Writer", layer: "execution", layerIcon: IconWorkflow },
          { code: "CP-E2", name: "Newsletter Editor", layer: "execution", layerIcon: IconWorkflow },
          { code: "CP-E3", name: "SEO Optimizer", layer: "execution", layerIcon: IconWorkflow },
          { code: "CP-M1", name: "Editorial Reviewer", layer: "monitoring", layerIcon: IconActivity },
          { code: "CP-G1", name: "Content Performance Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "CP-I1", name: "Format Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "PA", name: "Performance & Analytics", icon: IconBarChart, color: "#B89560", popular: true,
        description: "Paid media campaigns, ad creation, budget management, ROAS tracking, and optimization.",
        concepts: 459, keywords: 7800,
        agents: [
          { code: "PA-F1", name: "Campaign Rules Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "PA-S1", name: "Media Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "PA-E1", name: "Ad Creator", layer: "execution", layerIcon: IconWorkflow },
          { code: "PA-E2", name: "Campaign Manager", layer: "execution", layerIcon: IconWorkflow },
          { code: "PA-M1", name: "Spend Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "PA-G1", name: "ROAS Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "PA-I1", name: "Ad Innovation Scout", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "BC", name: "Brand & Creative", icon: IconPalette, color: "#9E87B5",
        description: "Visual assets, design briefs, video production, and brand consistency across all outputs.",
        concepts: 470, keywords: 8100,
        agents: [
          { code: "BC-F1", name: "Brand Guidelines Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "BC-S1", name: "Creative Director", layer: "strategy", layerIcon: IconTarget },
          { code: "BC-E1", name: "Graphic Designer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BC-E2", name: "Video Producer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BC-M1", name: "Brand Consistency Checker", layer: "monitoring", layerIcon: IconActivity },
          { code: "BC-G1", name: "Visual Performance Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "BC-I1", name: "Visual Trend Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "EC", name: "Email & CRM", icon: IconMail, color: "#5FA89A",
        description: "Email campaigns, automation sequences, deliverability, and lifecycle marketing.",
        concepts: 426, keywords: 7300,
        agents: [
          { code: "EC-F1", name: "Email Rules Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "EC-S1", name: "Lifecycle Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "EC-E1", name: "Email Copywriter", layer: "execution", layerIcon: IconWorkflow },
          { code: "EC-E2", name: "Automation Builder", layer: "execution", layerIcon: IconWorkflow },
          { code: "EC-M1", name: "Deliverability Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "EC-G1", name: "Email Performance Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "EC-I1", name: "Engagement Innovator", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "SE", name: "SEO & Search", icon: IconGlobe, color: "#7BA680",
        description: "Keyword strategy, on-page optimization, link building, technical SEO, and ranking analysis.",
        concepts: 455, keywords: 7800,
        agents: [
          { code: "SE-F1", name: "SEO Policy Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "SE-S1", name: "Keyword Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "SE-E1", name: "On-Page Optimizer", layer: "execution", layerIcon: IconWorkflow },
          { code: "SE-E2", name: "Link Builder", layer: "execution", layerIcon: IconWorkflow },
          { code: "SE-M1", name: "Technical SEO Auditor", layer: "monitoring", layerIcon: IconActivity },
          { code: "SE-G1", name: "Ranking Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "SE-I1", name: "Search Innovation Scout", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "PR", name: "PR & Communications", icon: IconMegaphone, color: "#B89560",
        description: "Press releases, media outreach, reputation management, and thought leadership.",
        concepts: 410, keywords: 7000,
        agents: [
          { code: "PR-F1", name: "Comms Guidelines Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "PR-S1", name: "PR Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "PR-E1", name: "Press Release Writer", layer: "execution", layerIcon: IconWorkflow },
          { code: "PR-E2", name: "Media Outreach Coordinator", layer: "execution", layerIcon: IconWorkflow },
          { code: "PR-M1", name: "Reputation Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "PR-G1", name: "PR Impact Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "PR-I1", name: "Comms Innovation Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "EV", name: "Events & Webinars", icon: IconCalendarDays, color: "#9E87B5",
        description: "Event planning, webinars, registration management, and post-event analytics.",
        concepts: 472, keywords: 8100,
        agents: [
          { code: "EV-F1", name: "Event Policy Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "EV-S1", name: "Event Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "EV-E1", name: "Event Content Creator", layer: "execution", layerIcon: IconWorkflow },
          { code: "EV-E2", name: "Registration & Logistics", layer: "execution", layerIcon: IconWorkflow },
          { code: "EV-M1", name: "Event Quality Reviewer", layer: "monitoring", layerIcon: IconActivity },
          { code: "EV-G1", name: "Event ROI Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "EV-I1", name: "Experience Innovator", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "IP", name: "Influencer & Partnerships", icon: IconHandshake, color: "#8C90A0",
        description: "Creator outreach, affiliate programs, ambassador networks, and partnership management.",
        concepts: 425, keywords: 7200,
        agents: [
          { code: "IP-F1", name: "Partnership Policy Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "IP-S1", name: "Partnership Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "IP-E1", name: "Creator Outreach Manager", layer: "execution", layerIcon: IconWorkflow },
          { code: "IP-E2", name: "Affiliate Program Manager", layer: "execution", layerIcon: IconWorkflow },
          { code: "IP-M1", name: "Partnership Compliance Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "IP-G1", name: "Influencer ROI Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "IP-I1", name: "Creator Economy Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "CA", name: "Customer Advocacy", icon: IconStar, color: "#7BA680",
        description: "Reviews, testimonials, case studies, referral programs, and user-generated content.",
        concepts: 444, keywords: 7600,
        agents: [
          { code: "CA-F1", name: "Advocacy Policy Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "CA-S1", name: "Advocacy Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "CA-E1", name: "Testimonial Writer", layer: "execution", layerIcon: IconWorkflow },
          { code: "CA-E2", name: "Referral Program Manager", layer: "execution", layerIcon: IconWorkflow },
          { code: "CA-M1", name: "Review Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "CA-G1", name: "Advocacy Impact Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "CA-I1", name: "Advocacy Innovation Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "MR", name: "Market Research & Intelligence", icon: IconBrain, color: "#5FA89A",
        description: "Surveys, competitive intelligence, trend tracking, buyer insights, and predictive analytics.",
        concepts: 443, keywords: 7600,
        agents: [
          { code: "MR-F1", name: "Research Standards Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "MR-S1", name: "Intelligence Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "MR-E1", name: "Survey Designer", layer: "execution", layerIcon: IconWorkflow },
          { code: "MR-E2", name: "Competitive Intelligence Analyst", layer: "execution", layerIcon: IconWorkflow },
          { code: "MR-M1", name: "Data Quality Auditor", layer: "monitoring", layerIcon: IconActivity },
          { code: "MR-G1", name: "Insight Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "MR-I1", name: "Research Innovation Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
    ],
  },
  {
    name: "Branding", slug: "branding", color: "#9E87B5", icon: IconPalette,
    description: "Build, protect, and evolve your brand across every touchpoint",
    domains: [
      {
        code: "BS", name: "Brand Strategy", icon: IconCompass, color: "#9E87B5", popular: true,
        description: "Positioning, messaging architecture, brand narrative, competitive differentiation, and brand equity.",
        concepts: 340, keywords: 5800,
        agents: [
          { code: "BS-F1", name: "Strategy Framework Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "BS-S1", name: "Brand Positioning Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "BS-E1", name: "Messaging Writer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BS-E2", name: "Brand Architecture Designer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BS-M1", name: "Brand Health Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "BS-G1", name: "Brand Equity Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "BS-I1", name: "Brand Evolution Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "BI", name: "Brand Identity", icon: IconEye, color: "#9E87B5", popular: true,
        description: "Complete brand identity — purpose, positioning, persona, prism, visual & verbal identity, audience insight, storytelling, experience design, and brand analytics.",
        concepts: 440, keywords: 8500,
        agents: [
          { code: "BI-F1", name: "Brand Rules Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "BI-S1", name: "Brand Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "BI-S2", name: "Audience Analyst", layer: "strategy", layerIcon: IconTarget },
          { code: "BI-E1", name: "Brand Identity Writer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BI-E2", name: "Visual Identity Producer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BI-E3", name: "Brand Experience Designer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BI-M1", name: "Brand Compliance Reviewer", layer: "monitoring", layerIcon: IconActivity },
          { code: "BI-G1", name: "Brand Intelligence Analyst", layer: "growth", layerIcon: IconTrendingUp },
        ],
      },
      {
        code: "BU", name: "Brand Culture", icon: IconHeart, color: "#7BA680", popular: true,
        description: "Employer brand, internal brand alignment, culture programs, and brand ambassador networks.",
        concepts: 90, keywords: 1500,
        agents: [
          { code: "BU-F1", name: "Culture Standards Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "BU-S1", name: "Culture Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "BU-E1", name: "Internal Brand Writer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BU-E2", name: "Culture Program Manager", layer: "execution", layerIcon: IconWorkflow },
          { code: "BU-M1", name: "Culture Health Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "BU-G1", name: "Culture Impact Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "BU-I1", name: "Culture Innovation Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
      {
        code: "BG", name: "Brand Governance", icon: IconShield, color: "#5FA89A",
        description: "Trademark protection, licensing, compliance enforcement, and brand risk management.",
        concepts: 80, keywords: 1400,
        agents: [
          { code: "BG-F1", name: "Trademark & Legal Manager", layer: "foundation", layerIcon: IconLayers },
          { code: "BG-S1", name: "Governance Strategist", layer: "strategy", layerIcon: IconTarget },
          { code: "BG-E1", name: "Brand Compliance Officer", layer: "execution", layerIcon: IconWorkflow },
          { code: "BG-E2", name: "Licensing Coordinator", layer: "execution", layerIcon: IconWorkflow },
          { code: "BG-M1", name: "Brand Protection Monitor", layer: "monitoring", layerIcon: IconActivity },
          { code: "BG-G1", name: "Governance Impact Analyst", layer: "growth", layerIcon: IconTrendingUp },
          { code: "BG-I1", name: "Governance Tech Explorer", layer: "innovation", layerIcon: IconLightbulb },
        ],
      },
    ],
  },
];

// ── Page ─────────────────────────────────────────────────────────────────────

export default function MarketplacePage() {
  const { data: session } = useSession();
  const wsId = (session?.user as Record<string, unknown> | undefined)?.workspace_id as string | undefined;
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [selectedDept, setSelectedDept] = useState<string | null>(null);
  const [expandedDomain, setExpandedDomain] = useState<string | null>(null);
  const [detailDomain, setDetailDomain] = useState<{ domain: DomainDef; dept: DepartmentDef } | null>(null);
  const [installed, setInstalled] = useState<Set<string>>(new Set());
  const [disabled, setDisabled] = useState<Set<string>>(new Set());
  const [installing, setInstalling] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showGenerate, setShowGenerate] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importLoading, setImportLoading] = useState(false);
  const [generateDesc, setGenerateDesc] = useState("");
  const [generateLoading, setGenerateLoading] = useState(false);
  const [generateResult, setGenerateResult] = useState<Record<string, unknown> | null>(null);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [exportCopied, setExportCopied] = useState(false);

  // Load localStorage state after mount (avoids hydration mismatch)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`vep-disabled-domains-${wsId || "anon"}`);
      if (stored) setDisabled(new Set(JSON.parse(stored)));
    } catch { /* */ }
    if (!localStorage.getItem(`vep-marketplace-tutorial-done-${wsId || "anon"}`)) {
      setShowTutorial(true);
    }
  }, []);

  const allDomains = DEPARTMENTS.flatMap(d => d.domains.map(dom => ({ ...dom, dept: d })));
  const totalAgents = allDomains.reduce((sum, d) => sum + d.agents.length, 0);

  // Fetch actually installed domains from backend state
  useEffect(() => {
    async function loadInstalled() {
      try {
        const res = await fetch("/api/ori/state", { signal: AbortSignal.timeout(5000) });
        const data = await res.json();
        const codeMap = new Map<string, string>();
        DEPARTMENTS.forEach(dept =>
          dept.domains.forEach(dom => codeMap.set(dom.name, dom.code))
        );
        const codes = new Set(
          ((data.domainSupervisors || []) as { domain: string }[])
            .map(ds => codeMap.get(ds.domain))
            .filter(Boolean) as string[]
        );
        setInstalled(codes);
      } catch {
        setInstalled(new Set(["SM"])); // fallback
      }
    }
    loadInstalled();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return DEPARTMENTS
      .filter(d => !selectedDept || d.slug === selectedDept)
      .map(dept => ({
        ...dept,
        domains: dept.domains.filter(dom =>
          !q ||
          dom.name.toLowerCase().includes(q) ||
          dom.description.toLowerCase().includes(q) ||
          dom.code.toLowerCase().includes(q) ||
          dom.agents.some(a => a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q))
        ),
      }))
      .filter(d => d.domains.length > 0);
  }, [search, selectedDept]);

  async function installDomain(domain: DomainDef, dept: DepartmentDef) {
    if (installed.has(domain.code) || installing) return;
    setInstalling(domain.code);
    try {
      const res = await fetch("/api/ori/deploy-domain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          domain_code: domain.code,
          domain_name: domain.name,
          department: dept.name,
          department_color: dept.color,
          agents: domain.agents.map(a => ({ code: a.code, name: a.name, layer: a.layer })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setInstalled(prev => new Set([...prev, domain.code]));
        router.refresh(); // refresh sidebar
      }
    } catch { /* silent */ }
    setInstalling(null);
  }

  function toggleDisabled(code: string) {
    setDisabled(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      localStorage.setItem(`vep-disabled-domains-${wsId || "anon"}`, JSON.stringify([...next]));
      return next;
    });
  }

  function dismissTutorial() {
    setShowTutorial(false);
    localStorage.setItem(`vep-marketplace-tutorial-done-${wsId || "anon"}`, "1");
  }

  return (
    <div className="flex bg-background text-foreground w-full h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Marketplace" },
        ]} />

        {/* Main content with grid background */}
        <div className="flex-1 overflow-y-auto relative">
          <div className="absolute inset-0 pointer-events-none" style={{
            backgroundImage: "linear-gradient(rgba(240,240,242,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(240,240,242,0.03) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }} />

          <div className="relative max-w-[960px] mx-auto px-4 lg:px-6 py-6">

            {/* Header row */}
            <div className="flex items-center gap-4 mb-5">
              <div>
                <h1 className="text-module-lg font-semibold text-foreground">Marketplace</h1>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-label-sm font-mono text-foreground-dim">{allDomains.length} domains</span>
                  <span className="text-label-sm font-mono text-foreground-dim">{totalAgents} agents</span>
                  <span className="text-label-sm font-mono text-success">{installed.size - disabled.size} active</span>
                </div>
              </div>
              <div className="flex-1" />
              <div className="flex items-center gap-2 border border-border bg-surface px-2.5 h-8 w-[240px]">
                <IconSearch size={12} className="text-foreground-dim shrink-0" />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="flex-1 bg-transparent text-label-sm text-foreground placeholder:text-foreground-dim focus:outline-none" />
              </div>
              <div className="flex items-center border border-border shrink-0">
                <button onClick={() => setSelectedDept(null)} className={cn("px-2.5 py-1.5 text-[9px] font-mono transition-colors", !selectedDept ? "bg-foreground text-background" : "text-foreground-dim hover:text-foreground")}>All</button>
                {DEPARTMENTS.map(d => (
                  <button key={d.slug} onClick={() => setSelectedDept(selectedDept === d.slug ? null : d.slug)} className={cn("px-2.5 py-1.5 text-[9px] font-mono border-l border-border transition-colors", selectedDept === d.slug ? "bg-foreground text-background" : "text-foreground-dim hover:text-foreground")}>{d.name}</button>
                ))}
              </div>
              <button onClick={() => setShowImport(true)} className="flex items-center gap-1.5 h-8 px-3 text-[10px] font-mono border border-border text-foreground-dim hover:text-foreground hover:border-foreground-muted transition-colors shrink-0">
                <IconUpload size={11} /> Import
              </button>
              <button onClick={() => setShowGenerate(true)} className="flex items-center gap-1.5 h-8 px-3 text-[10px] font-mono border border-primary/30 text-primary hover:bg-primary/10 transition-colors shrink-0">
                <IconSparkles size={11} /> Generate
              </button>
            </div>

            {/* Tutorial */}
            {showTutorial && (
              <div className="flex items-center gap-3 px-4 py-2.5 border border-primary/20 bg-primary/5 mb-5">
                <IconBookOpen size={12} className="text-primary shrink-0" />
                <span className="text-label-sm text-foreground-dim flex-1">Click any domain to see details. Install the ones you need — each comes with trained AI agents and knowledge.</span>
                <button onClick={dismissTutorial} className="text-[9px] font-mono text-primary hover:text-foreground transition-colors shrink-0">Dismiss</button>
              </div>
            )}

            {/* Domain cards */}
            {filtered.map(dept => {
              const DeptIcon = dept.icon;
              return (
                <div key={dept.slug} className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-5 h-5 flex items-center justify-center border shrink-0" style={{ borderColor: `${dept.color}50`, backgroundColor: `${dept.color}10` }}>
                      <DeptIcon size={10} style={{ color: dept.color }} />
                    </div>
                    <span className="text-os-title-sm text-foreground-dim">{dept.name.toUpperCase()}</span>
                    <div className="flex-1 h-px bg-border-subtle" />
                    <span className="text-[8px] font-mono text-foreground-dim">{dept.domains.length} domains</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {dept.domains.map(domain => {
                      const DomIcon = domain.icon;
                      const isInstalled = installed.has(domain.code);
                      const isDisabled = disabled.has(domain.code);

                      return (
                        <div
                          key={domain.code}
                          className={cn(
                            "border bg-surface transition-all cursor-pointer group",
                            isDisabled ? "border-warning/20 opacity-50" : isInstalled ? "border-success/20 hover:border-success/40" : "border-border hover:border-foreground-muted"
                          )}
                          style={{ borderTop: `2px solid ${isDisabled ? "#F59E0B40" : domain.color}` }}
                          onClick={() => setDetailDomain({ domain, dept })}
                        >
                          <div className="px-4 py-3">
                            <div className="flex items-center gap-3 mb-2">
                              <div className="w-9 h-9 flex items-center justify-center border shrink-0" style={{ borderColor: `${domain.color}40`, backgroundColor: `${domain.color}08` }}>
                                <DomIcon size={15} style={{ color: domain.color }} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <span className="text-body-sm font-semibold text-foreground block truncate">{domain.name}</span>
                                <span className="text-[8px] font-mono text-foreground-dim">{domain.code} · {domain.agents.length} agents · {domain.concepts} concepts</span>
                              </div>
                            </div>
                            <p className="text-label-sm text-foreground-dim leading-relaxed line-clamp-2 mb-3">{domain.description}</p>
                            <div className="flex items-center gap-1.5">
                              {domain.popular && !isInstalled && <span className="text-[7px] font-mono text-primary border border-primary/30 bg-primary/5 px-1 py-0.5">POPULAR</span>}
                              {isInstalled && !isDisabled && <span className="text-[7px] font-mono text-success border border-success/30 bg-success/5 px-1 py-0.5">ACTIVE</span>}
                              {isInstalled && isDisabled && <span className="text-[7px] font-mono text-warning border border-warning/30 bg-warning/5 px-1 py-0.5">DISABLED</span>}
                              <div className="flex-1" />
                              <span className="text-[8px] font-mono text-foreground-dim opacity-0 group-hover:opacity-100 transition-opacity">Details</span>
                              <IconArrowRight size={10} className="text-foreground-dim opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Modal overlay for domain detail ──────────────────── */}
        {detailDomain && (() => {
          const { domain, dept } = detailDomain;
          const DomIcon = domain.icon;
          const isInstalled = installed.has(domain.code);
          const isDisabled = disabled.has(domain.code);
          const layers = [...new Set(domain.agents.map(a => a.layer))];
          const allLayers = ["foundation", "strategy", "execution", "monitoring", "growth", "innovation"];

          return (
            <div className="fixed inset-0 z-50 flex items-end lg:items-center justify-center" onClick={() => setDetailDomain(null)}>
              {/* Backdrop */}
              <div className="absolute inset-0 bg-background/80" />

              {/* Modal */}
              <div
                className="relative w-full max-w-[640px] max-h-[90vh] bg-surface border border-border flex flex-col overflow-hidden mx-4"
                style={{ borderTop: `3px solid ${domain.color}` }}
                onClick={e => e.stopPropagation()}
              >
                {/* Header */}
                <div className="px-5 py-4 border-b border-border-subtle shrink-0">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 flex items-center justify-center border shrink-0" style={{ borderColor: `${domain.color}50`, backgroundColor: `${domain.color}10` }}>
                      <DomIcon size={20} style={{ color: domain.color }} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h2 className="text-module-md font-semibold text-foreground">{domain.name}</h2>
                        <span className="text-[9px] font-mono text-foreground-dim border border-border px-1.5 py-0.5">{domain.code}</span>
                        {domain.popular && <span className="text-[7px] font-mono text-primary border border-primary/30 bg-primary/5 px-1 py-0.5">POPULAR</span>}
                        {isInstalled && !isDisabled && <span className="text-[7px] font-mono text-success border border-success/30 bg-success/5 px-1 py-0.5">ACTIVE</span>}
                        {isInstalled && isDisabled && <span className="text-[7px] font-mono text-warning border border-warning/30 bg-warning/5 px-1 py-0.5">DISABLED</span>}
                      </div>
                      <p className="text-body-sm text-foreground-muted leading-relaxed">{domain.description}</p>
                      <span className="text-[8px] font-mono mt-1 inline-block px-1.5 py-0.5 border" style={{ borderColor: `${dept.color}30`, color: dept.color }}>{dept.name}</span>
                    </div>
                    <button onClick={() => setDetailDomain(null)} className="text-foreground-dim hover:text-foreground transition-colors shrink-0 mt-1"><IconX size={16} /></button>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-4 border-b border-border-subtle shrink-0">
                  {[
                    { label: "Agents", value: String(domain.agents.length) },
                    { label: "Layers", value: String(layers.length) },
                    { label: "Concepts", value: String(domain.concepts) },
                    { label: "Keywords", value: `~${(domain.keywords / 1000).toFixed(1)}K` },
                  ].map(s => (
                    <div key={s.label} className="px-4 py-2.5 border-r border-border-subtle last:border-r-0">
                      <span className="text-data-md text-foreground block">{s.value}</span>
                      <span className="text-[7px] font-mono text-foreground-dim uppercase tracking-wider">{s.label}</span>
                    </div>
                  ))}
                </div>

                {/* Scrollable content */}
                <div className="flex-1 overflow-y-auto">
                  <div className="px-5 py-4 space-y-4">

                    {/* Layer coverage */}
                    <div>
                      <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider block mb-2">LAYERS</span>
                      <div className="flex gap-1">
                        {allLayers.map(layer => {
                          const has = layers.includes(layer);
                          const Icon = LAYER_ICON[layer] || IconLayers;
                          return (
                            <div key={layer} className={cn("flex-1 border px-1.5 py-1.5 text-center", has ? "border-border bg-surface" : "border-border-subtle opacity-25")}>
                              <Icon size={11} className="text-foreground-muted mx-auto mb-0.5" />
                              <span className="text-[7px] font-mono text-foreground-dim block">{layer}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Agents */}
                    <div>
                      <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider block mb-2">AGENTS</span>
                      <div className="space-y-1">
                        {domain.agents.map(agent => {
                          const LayerIcon = agent.layerIcon;
                          return (
                            <div key={agent.code} className="flex items-center gap-2.5 px-3 py-2 border border-border-subtle bg-background">
                              <div className="w-6 h-6 flex items-center justify-center border shrink-0" style={{ borderColor: `${domain.color}30`, backgroundColor: `${domain.color}08` }}>
                                <LayerIcon size={10} style={{ color: domain.color }} />
                              </div>
                              <span className="text-body-sm text-foreground flex-1">{agent.name}</span>
                              <span className="text-[8px] font-mono text-foreground-dim">{agent.code}</span>
                              <span className="text-[7px] font-mono px-1.5 py-0.5 border" style={{ borderColor: `${domain.color}20`, color: domain.color }}>{agent.layer}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Included */}
                    <div>
                      <span className="text-[8px] font-mono text-foreground-dim uppercase tracking-wider block mb-2">WHAT YOU GET</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          `${domain.agents.length} trained AI agents`,
                          `${domain.concepts} knowledge concepts`,
                          "Vector search embeddings",
                          "6-layer workflow coverage",
                        ].map((text, i) => (
                          <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 border border-border-subtle">
                            <IconCheck size={9} className="text-foreground-dim shrink-0" />
                            <span className="text-label-sm text-foreground-dim">{text}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action bar */}
                <div className="px-5 py-3 border-t border-border bg-surface-raised shrink-0 flex items-center gap-3">
                  {isInstalled && (
                    <button onClick={() => toggleDisabled(domain.code)}
                      className={cn("flex items-center gap-1.5 h-8 px-3 text-body-sm font-mono border transition-colors", isDisabled ? "border-warning/30 text-warning hover:border-warning" : "border-success/30 text-success hover:border-success")}>
                      <IconPower size={11} /> {isDisabled ? "Enable" : "Disable"}
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      try {
                        const res = await fetch("/api/domains/recipes/export", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ domain_code: domain.code }),
                        });
                        if (res.ok) {
                          const { recipe } = await res.json();
                          await navigator.clipboard.writeText(JSON.stringify(recipe, null, 2));
                          setExportCopied(true);
                          setTimeout(() => setExportCopied(false), 2000);
                        }
                      } catch { /* */ }
                    }}
                    className="flex items-center gap-1.5 h-8 px-3 text-body-sm font-mono border border-border text-foreground-dim hover:text-foreground transition-colors"
                  >
                    {exportCopied ? <><IconCheck size={11} className="text-success" /> Copied</> : <><IconDownload size={11} /> Export</>}
                  </button>
                  <div className="flex-1" />
                  <button onClick={() => setDetailDomain(null)} className="h-8 px-4 text-body-sm font-mono text-foreground-dim border border-border hover:text-foreground hover:border-foreground-muted transition-colors">Cancel</button>
                  <button
                    onClick={() => !isInstalled && installDomain(domain, dept)}
                    disabled={installing === domain.code || isInstalled}
                    className={cn("flex items-center gap-2 h-8 px-5 text-body-sm font-mono transition-colors",
                      isInstalled ? "border border-success/30 text-success" : installing === domain.code ? "bg-foreground/50 text-background cursor-wait" : "bg-foreground text-background hover:bg-foreground/90")}>
                    {isInstalled ? <><IconCheck size={12} /> Installed</> : installing === domain.code ? "Installing..." : <><IconPlus size={12} /> Install</>}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ── Import Recipe Modal ───────────────────────────────────────── */}
        {showImport && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center">
            <div className="absolute inset-0 bg-background/80" onClick={() => setShowImport(false)} />
            <div className="relative w-full max-w-lg mx-4 border border-border bg-surface max-h-[80vh] flex flex-col">
              <div className="h-0.5 bg-primary" />
              <div className="flex items-center justify-between px-5 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <IconUpload size={14} className="text-primary" />
                  <span className="text-module-sm font-medium text-foreground">Import Recipe</span>
                </div>
                <button onClick={() => { setShowImport(false); setImportError(null); setImportJson(""); }} aria-label="Close" className="text-foreground-dim hover:text-foreground">
                  <IconX size={12} />
                </button>
              </div>
              <div className="px-5 py-4 flex-1 overflow-y-auto">
                <p className="text-[11px] text-foreground-muted mb-3">Paste a domain recipe JSON to import it into your workspace.</p>
                <textarea
                  value={importJson}
                  onChange={e => { setImportJson(e.target.value); setImportError(null); }}
                  rows={12}
                  placeholder='{"version": 2, "name": "...", "code": "...", ...}'
                  className="w-full bg-background border border-border px-3 py-2.5 text-[11px] font-mono text-foreground placeholder:text-foreground-dim/30 focus:outline-none focus:border-primary/50 resize-y"
                />
                {importError && (
                  <p className="text-[10px] font-mono text-error mt-2">{importError}</p>
                )}
              </div>
              <div className="px-5 py-3 border-t border-border flex items-center justify-end gap-2">
                <button onClick={() => { setShowImport(false); setImportJson(""); setImportError(null); }} className="h-8 px-4 text-[10px] font-mono text-foreground-dim border border-border hover:text-foreground transition-colors">
                  Cancel
                </button>
                <button
                  disabled={!importJson.trim() || importLoading}
                  onClick={async () => {
                    setImportLoading(true);
                    setImportError(null);
                    try {
                      const recipe = JSON.parse(importJson.trim());
                      const res = await fetch("/api/domains/recipes/import", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ recipe }),
                      });
                      const data = await res.json();
                      if (res.ok) {
                        setShowImport(false);
                        setImportJson("");
                        router.refresh();
                      } else {
                        setImportError(data.error + (data.details ? `: ${data.details.join(", ")}` : ""));
                      }
                    } catch (e) {
                      setImportError(e instanceof Error ? e.message : "Invalid JSON");
                    }
                    setImportLoading(false);
                  }}
                  className={cn("flex items-center gap-1.5 h-8 px-5 text-[10px] font-mono transition-colors",
                    importLoading ? "bg-foreground/50 text-background cursor-wait" : "bg-foreground text-background hover:bg-foreground/90")}
                >
                  {importLoading ? <IconLoader size={11} className="animate-spin" /> : <IconUpload size={11} />}
                  Import
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Generate Custom Domain Modal ──────────────────────────────── */}
        {showGenerate && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center">
            <div className="absolute inset-0 bg-background/80" onClick={() => { setShowGenerate(false); setGenerateResult(null); }} />
            <div className="relative w-full max-w-lg mx-4 border border-border bg-surface max-h-[80vh] flex flex-col">
              <div className="h-0.5 bg-primary" />
              <div className="flex items-center justify-between px-5 py-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <IconSparkles size={14} className="text-primary" />
                  <span className="text-module-sm font-medium text-foreground">Generate Custom Domain</span>
                </div>
                <button onClick={() => { setShowGenerate(false); setGenerateResult(null); setGenerateError(null); }} aria-label="Close" className="text-foreground-dim hover:text-foreground">
                  <IconX size={12} />
                </button>
              </div>
              <div className="px-5 py-4 flex-1 overflow-y-auto">
                {!generateResult ? (
                  <>
                    <p className="text-[11px] text-foreground-muted mb-3">Describe the domain you need and AI will design a complete recipe with agents, steps, and concepts.</p>
                    <textarea
                      value={generateDesc}
                      onChange={e => { setGenerateDesc(e.target.value); setGenerateError(null); }}
                      rows={4}
                      placeholder="e.g. Customer Success domain that tracks onboarding, health scores, churn risk, and expansion opportunities"
                      className="w-full bg-background border border-border px-3 py-2.5 text-[12px] text-foreground placeholder:text-foreground-dim/30 focus:outline-none focus:border-primary/50 resize-y"
                    />
                    {generateError && <p className="text-[10px] font-mono text-error mt-2">{generateError}</p>}
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 mb-2">
                      <IconCheck size={14} className="text-success" />
                      <span className="text-[12px] text-foreground font-medium">Recipe generated: {(generateResult.recipe as Record<string, unknown>)?.name as string}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { label: "Steps", value: String(((generateResult.recipe as Record<string, unknown>)?.steps as unknown[])?.length ?? 0) },
                        { label: "Agents", value: String(((generateResult.recipe as Record<string, unknown>)?.agents as unknown[])?.length ?? 0) },
                        { label: "Code", value: String((generateResult.recipe as Record<string, unknown>)?.code ?? "") },
                      ].map(s => (
                        <div key={s.label} className="border border-border px-3 py-2 text-center">
                          <span className="text-data-md text-foreground block">{s.value}</span>
                          <span className="text-[7px] font-mono text-foreground-dim uppercase">{s.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="border border-border bg-background p-3 max-h-48 overflow-y-auto">
                      <pre className="text-[9px] font-mono text-foreground-dim whitespace-pre-wrap">{JSON.stringify(generateResult.recipe, null, 2).slice(0, 2000)}</pre>
                    </div>
                    <button
                      onClick={async () => {
                        await navigator.clipboard.writeText(JSON.stringify(generateResult.recipe, null, 2));
                      }}
                      className="flex items-center gap-1.5 text-[10px] font-mono text-foreground-dim hover:text-foreground transition-colors"
                    >
                      <IconCopy size={10} /> Copy recipe JSON
                    </button>
                  </div>
                )}
              </div>
              <div className="px-5 py-3 border-t border-border flex items-center justify-end gap-2">
                <button onClick={() => { setShowGenerate(false); setGenerateResult(null); setGenerateDesc(""); setGenerateError(null); }} className="h-8 px-4 text-[10px] font-mono text-foreground-dim border border-border hover:text-foreground transition-colors">
                  {generateResult ? "Close" : "Cancel"}
                </button>
                {!generateResult && (
                  <button
                    disabled={!generateDesc.trim() || generateLoading}
                    onClick={async () => {
                      setGenerateLoading(true);
                      setGenerateError(null);
                      try {
                        const res = await fetch("/api/domains/recipes/generate", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ description: generateDesc }),
                        });
                        const data = await res.json();
                        if (res.ok) {
                          setGenerateResult(data);
                        } else {
                          setGenerateError(data.error || "Generation failed");
                        }
                      } catch (e) {
                        setGenerateError(e instanceof Error ? e.message : "Failed");
                      }
                      setGenerateLoading(false);
                    }}
                    className={cn("flex items-center gap-1.5 h-8 px-5 text-[10px] font-mono transition-colors",
                      generateLoading ? "bg-primary/50 text-primary-foreground cursor-wait" : "bg-primary text-primary-foreground hover:bg-primary/90")}
                  >
                    {generateLoading ? <><IconLoader size={11} className="animate-spin" /> Generating...</> : <><IconSparkles size={11} /> Generate</>}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
