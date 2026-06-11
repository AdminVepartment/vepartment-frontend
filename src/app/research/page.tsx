"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Cpu,
  Palette,
  Layers,
  BookOpen,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Bot,
  Zap,
  CheckSquare,
  Box,
  GitBranch,
  Presentation,
  BookMarked,
  type LucideIcon,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════════════════
   Data
   ═══════════════════════════════════════════════════════════════════════════ */

interface Paper {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  version: string;
  refs: number;
  pages: string;
  pdfUrl: string;
  icon: LucideIcon;
  tags: string[];
  abstract: string;
  novelty: string;
}

const papers: Paper[] = [
  {
    id: "six-layer",
    title: "Universal Layered Operational Logic Across Organizational Departments",
    subtitle: "6-layer model universality \u00B7 HAS governance \u00B7 cross-industry evidence",
    date: "May 2026",
    version: "2.0",
    refs: 233,
    pages: "45",
    pdfUrl: "/research/six-layer-universal-logic.pdf",
    icon: Layers,
    tags: ["HAS\u00B2", "6-Layer Model", "APQC PCF", "ISO 9001", "Organizational Theory", "EU AI Act"],
    abstract: "Examines whether the six-layer operational logic \u2014 Foundation, Strategy, Execution, Monitoring, Growth, and Innovation \u2014 reflects a universal pattern observed across departments and industries. 233 references across academic, industry, and regulatory sources.",
    novelty: "No existing framework combines configurable HAS + uniform 6-layer architecture + modular virtual departments + per-domain configurability.",
  },
  {
    id: "micro-context",
    title: "Micro-Context Engine: Concept-Graph-Driven Deterministic Context Assembly",
    subtitle: "Zero-ML context selection \u00B7 field-level granularity \u00B7 patent analysis",
    date: "May 2026",
    version: "1.0",
    refs: 110,
    pages: "38",
    pdfUrl: "/research/micro-context-engine.pdf",
    icon: Cpu,
    tags: ["Context Engineering", "RAG Alternative", "Graph-Driven", "Zero-ML", "Token Optimization"],
    abstract: "Examines the novelty of a deterministic, zero-ML context assembly system that uses a structured concept graph (DAG) to select the minimal set of data fields required for each agent task, achieving 75\u201387% token reduction with zero retrieval cost.",
    novelty: "No system combines deterministic field-level selection + graph-position-driven mapping + 4-level hierarchical inheritance + state-aware filtering.",
  },
  {
    id: "text-to-visual",
    title: "Text-to-Visual Pipeline: Zero-LLM Deterministic Multi-Format Rendering",
    subtitle: "27 visual formats \u00B7 regex extraction \u00B7 brand strategy + data viz",
    date: "May 2026",
    version: "1.0",
    refs: 65,
    pages: "30",
    pdfUrl: "/research/text-to-visual-pipeline.pdf",
    icon: Palette,
    tags: ["NL2Vis", "Deterministic Rendering", "27 Formats", "Brand Strategy", "Schema-Driven"],
    abstract: "Examines a deterministic rendering system that transforms AI-generated markdown into 27 visual formats using regex/heuristic parsing \u2014 bridging both standard data charts and domain-specific business strategy frameworks in a single typed pipeline.",
    novelty: "No system bridges data visualization and brand strategy frameworks in a single typed pipeline with zero-LLM rendering.",
  },
];

const upcomingPapers = [
  { title: "Change Impact Analysis", desc: "Concept-graph severity classification + automated remediation", icon: Scale },
  { title: "Self-Organizing OS", desc: "38 builder agents, 3 protocols (EVALUATE/ACQUIRE/SPAWN)", icon: ShieldCheck },
  { title: "Unified Approval Pipeline", desc: "8 approval types with HAS-level routing", icon: BookOpen },
  { title: "Domain Preset Recipe", desc: "Portable JSON department definitions", icon: FileText },
];

/* ── Patents ── */

interface Patent {
  num: string;
  title: string;
  icon: LucideIcon;
  claim: string;
  priority: "Provisional" | "Utility" | "Defensive";
  hasReview: boolean;
  reviewId?: string;
}

const patents: Patent[] = [
  { num: "01", title: "HAS\u00B2 Framework", icon: SlidersHorizontal, claim: "Single human-agency slider governing all agents across 6 layers", priority: "Provisional", hasReview: true, reviewId: "six-layer" },
  { num: "02", title: "Micro-Context Engine", icon: Cpu, claim: "Concept-graph context assembly for 5\u20137\u00D7 cost reduction", priority: "Provisional", hasReview: true, reviewId: "micro-context" },
  { num: "03", title: "Self-Organizing OS", icon: Bot, claim: "38 builder agents, 3-protocol pipeline (EVALUATE/ACQUIRE/SPAWN)", priority: "Provisional", hasReview: false },
  { num: "04", title: "Text-to-Visual Pipeline", icon: Zap, claim: "Zero-LLM deterministic transformation into 27 visual formats", priority: "Utility", hasReview: true, reviewId: "text-to-visual" },
  { num: "05", title: "Unified Approval Pipeline", icon: CheckSquare, claim: "Single engine routing 8 approval types based on HAS level", priority: "Utility", hasReview: false },
  { num: "06", title: "Domain Preset Recipe", icon: Box, claim: "Portable JSON specification for complete department deployment", priority: "Utility", hasReview: false },
  { num: "07", title: "Change Impact Analysis", icon: GitBranch, claim: "Concept-graph impact propagation with automatic severity classification", priority: "Defensive", hasReview: false },
];

/* ── Documents ── */

interface Doc {
  title: string;
  desc: string;
  icon: LucideIcon;
  url: string;
  type: "pdf" | "deck" | "spec";
  pages?: string;
}

const documents: Doc[] = [
  { title: "Vepartment Whitepaper", desc: "36-page technical whitepaper \u2014 architecture, HAS, agents, departments, roadmap", icon: BookMarked, url: "/Vepartment_Whitepaper.pdf", type: "pdf", pages: "36" },
  { title: "Patent Portfolio Deck", desc: "Interactive presentation \u2014 7 patents, claims, novelty indicators, filing strategy", icon: Presentation, url: "/patent-deck/index.html", type: "deck" },
  { title: "Domain Process Redesign", desc: "Technical blueprint \u2014 9-stage lifecycle, preset V2 interface, implementation roadmap", icon: FileText, url: "/research/domain-process-redesign.pdf", type: "pdf", pages: "12" },
];

/* ═══════════════════════════════════════════════════════════════════════════
   Page
   ═══════════════════════════════════════════════════════════════════════════ */

export default function ResearchPage() {
  const totalRefs = papers.reduce((s, p) => s + p.refs, 0);

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      {/* ── Nav ── */}
      <nav className="sticky top-0 z-50 h-14 border-b border-zinc-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <Image src="/images/vepartment-logo-black.svg" alt="Vepartment" width={24} height={24} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400 font-sans">
              Research
            </span>
          </div>
          <Link
            href="/landing"
            className="inline-flex items-center gap-2 text-[12px] text-zinc-400 hover:text-zinc-900 transition-colors font-medium"
          >
            <ArrowLeft size={14} />
            Back
          </Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <header className="mx-auto max-w-5xl px-6 pt-16 pb-12 border-b border-zinc-100">
        <Image src="/images/vepartment-logo-black.svg" alt="" width={40} height={40} className="mb-8 opacity-20" />
        <h1 className="text-[32px] font-bold text-zinc-900 leading-tight tracking-tight mb-3 font-sans">
          Patent Portfolio &amp;<br />Literature Reviews
        </h1>
        <p className="text-[14px] text-zinc-500 max-w-xl leading-relaxed font-sans">
          Academic research backing 7 patentable innovations in AI-native
          organizational infrastructure. Each review covers prior art, patent
          landscape, and novelty assessment.
        </p>

        {/* Stats */}
        <div className="flex items-center gap-8 mt-8 pt-6 border-t border-zinc-100">
          {[
            { label: "Patents", value: "7" },
            { label: "Reviews", value: `${papers.length}/7` },
            { label: "References", value: totalRefs.toString() },
            { label: "Novel claims", value: "12+" },
          ].map((s) => (
            <div key={s.label}>
              <span className="text-[22px] font-bold text-zinc-900 font-mono">{s.value}</span>
              <span className="text-[10px] uppercase tracking-[0.1em] text-zinc-400 block mt-0.5 font-sans font-medium">
                {s.label}
              </span>
            </div>
          ))}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* ── Patent Portfolio ── */}
        <div className="mb-14">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 block mb-4">
            Patent Portfolio &mdash; 7 Innovations
          </span>
          <div className="border border-zinc-200">
            {/* Table header */}
            <div className="grid grid-cols-[48px_1fr_1fr_100px_80px] gap-0 px-5 py-2.5 border-b border-zinc-200 bg-zinc-50">
              <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-zinc-400">#</span>
              <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-zinc-400">Patent</span>
              <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-zinc-400">Core Claim</span>
              <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-zinc-400">Filing</span>
              <span className="text-[8px] font-semibold uppercase tracking-[0.1em] text-zinc-400 text-right">Review</span>
            </div>
            {/* Rows */}
            {patents.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.num} className="grid grid-cols-[48px_1fr_1fr_100px_80px] gap-0 px-5 py-3 border-b border-zinc-100 last:border-b-0 items-center">
                  <span className="text-[11px] font-mono text-zinc-300 font-medium">{p.num}</span>
                  <div className="flex items-center gap-2.5">
                    <Icon size={14} className="text-zinc-400 shrink-0" strokeWidth={1.5} />
                    <span className="text-[13px] font-semibold text-zinc-800">{p.title}</span>
                  </div>
                  <span className="text-[12px] text-zinc-500">{p.claim}</span>
                  <span className="text-[10px] font-mono text-zinc-400">{p.priority}</span>
                  <div className="text-right">
                    {p.hasReview ? (
                      <a href={papers.find((r) => r.id === p.reviewId)?.pdfUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-900 underline underline-offset-2 decoration-zinc-300 hover:decoration-zinc-900 transition-colors">
                        View
                      </a>
                    ) : (
                      <span className="text-[10px] font-mono text-zinc-300">Pending</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Documents ── */}
        <div className="mb-14">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 block mb-4">
            Key Documents
          </span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {documents.map((doc) => {
              const Icon = doc.icon;
              return (
                <a
                  key={doc.title}
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group border border-zinc-200 bg-white hover:border-zinc-400 transition-colors"
                >
                  <div className="px-5 py-4">
                    <div className="flex items-center gap-2.5 mb-2">
                      <Icon size={15} className="text-zinc-400 group-hover:text-zinc-700 transition-colors" strokeWidth={1.5} />
                      <span className="text-[9px] font-mono uppercase tracking-[0.08em] text-zinc-400">
                        {doc.type === "pdf" ? "PDF Document" : doc.type === "deck" ? "Presentation" : "Specification"}
                      </span>
                    </div>
                    <h3 className="text-[14px] font-semibold text-zinc-800 mb-1 group-hover:text-zinc-900">{doc.title}</h3>
                    <p className="text-[11px] text-zinc-500 leading-relaxed">{doc.desc}</p>
                    {doc.pages && (
                      <span className="text-[10px] font-mono text-zinc-400 mt-2 block">{doc.pages} pages</span>
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-2 py-2.5 border-t border-zinc-100 text-[10px] font-semibold uppercase tracking-[0.06em] text-zinc-400 group-hover:text-zinc-900 transition-colors">
                    <ExternalLink size={12} strokeWidth={1.5} />
                    Open
                  </div>
                </a>
              );
            })}
          </div>
        </div>

        {/* ── Literature Reviews ── */}
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 block mb-4">
          Literature Reviews &mdash; Deep Research
        </span>
        <div className="space-y-6">
          {papers.map((paper, i) => {
            const Icon = paper.icon;
            return (
              <article key={paper.id} className="border border-zinc-200 bg-white">
                {/* Header row */}
                <div className="flex items-center justify-between px-6 py-3 border-b border-zinc-100 bg-zinc-50/50">
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-mono text-zinc-400 font-medium">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Icon size={15} className="text-zinc-400" strokeWidth={1.5} />
                    <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-zinc-400">
                      Literature Review
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-400">{paper.date} &middot; v{paper.version}</span>
                </div>

                <div className="px-6 py-6">
                  {/* Title */}
                  <h2 className="text-[17px] font-bold text-zinc-900 leading-snug mb-1 font-sans">
                    {paper.title}
                  </h2>
                  <p className="text-[12px] font-mono text-zinc-400 mb-4">{paper.subtitle}</p>

                  {/* Abstract */}
                  <p className="text-[13px] text-zinc-600 leading-relaxed mb-4 pl-4 border-l-2 border-zinc-200">
                    {paper.abstract}
                  </p>

                  {/* Novelty */}
                  <div className="bg-zinc-50 border border-zinc-200 px-4 py-3 mb-5">
                    <span className="text-[9px] font-semibold uppercase tracking-[0.1em] text-zinc-900 block mb-1">
                      Novel Contribution
                    </span>
                    <p className="text-[12px] text-zinc-600 leading-relaxed">{paper.novelty}</p>
                  </div>

                  {/* Stats + Tags */}
                  <div className="flex items-start justify-between gap-6">
                    <div className="flex flex-wrap gap-1.5">
                      {paper.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[9px] font-mono px-2 py-0.5 border border-zinc-200 text-zinc-500 bg-zinc-50"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400 shrink-0">
                      <span>{paper.refs} refs</span>
                      <span className="text-zinc-200">|</span>
                      <span>{paper.pages} pp</span>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-0 border-t border-zinc-100">
                  <a
                    href={paper.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50 transition-colors border-r border-zinc-100"
                  >
                    <ExternalLink size={13} strokeWidth={1.5} />
                    Open PDF
                  </a>
                  <a
                    href={paper.pdfUrl}
                    download
                    className="flex-1 flex items-center justify-center gap-2 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-900 hover:bg-zinc-50 transition-colors"
                  >
                    <Download size={13} strokeWidth={1.5} />
                    Download
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* ── Upcoming ── */}
        <div className="mt-14">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-400 block mb-4">
            Upcoming Reviews
          </span>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-px border border-zinc-200 bg-zinc-200">
            {upcomingPapers.map((paper) => {
              const Icon = paper.icon;
              return (
                <div key={paper.title} className="bg-white p-4">
                  <Icon size={14} className="text-zinc-300 mb-2" strokeWidth={1.5} />
                  <span className="text-[12px] font-semibold text-zinc-700 block mb-1">{paper.title}</span>
                  <p className="text-[11px] text-zinc-400 leading-relaxed">{paper.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="mt-16 pt-6 border-t border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image src="/images/vepartment-logo-black.svg" alt="" width={16} height={16} className="opacity-20" />
            <span className="text-[9px] font-mono uppercase tracking-[0.14em] text-zinc-300">
              Confidential &mdash; Vepartment Research
            </span>
          </div>
          <span className="text-[9px] font-mono text-zinc-300">2026</span>
        </div>
      </div>
    </div>
  );
}
