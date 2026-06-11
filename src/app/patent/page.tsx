"use client";

import { useRef } from "react";

// ── Design ────────────────────────────────────────────────────────────────────

const C = {
  bg:     "#FFFFFF",
  fg:     "#0A0A0A",
  muted:  "#444444",
  dim:    "#888888",
  border: "#CCCCCC",
  subtle: "#F5F5F5",
  accent: "#0A0A0A",
};

const FONT = "'Times New Roman', Times, serif";
const MONO = "'Courier New', Courier, monospace";

// ── Figure 1 — HAS Architecture Diagram ──────────────────────────────────────

function FigureHAS() {
  const layers = [
    { code: "F", name: "FOUNDATION",  desc: "Context · Knowledge · Brand Rules",    color: "#5A6070" },
    { code: "S", name: "STRATEGY",    desc: "Planning · Goals · Direction",          color: "#4A6A88" },
    { code: "E", name: "EXECUTION",   desc: "Creation · Action · Output",            color: "#8A7040" },
    { code: "M", name: "MONITORING",  desc: "Quality · Compliance · Review",         color: "#3A7868" },
    { code: "G", name: "GROWTH",      desc: "Analytics · Optimization · Learning",   color: "#4A7660" },
    { code: "I", name: "INNOVATION",  desc: "Research · Trends · New Directions",    color: "#6A5788" },
  ];

  const domains = [
    "Marketing", "Sales", "Brand", "Sustainability",
    "HR", "Legal", "Finance", "Product",
    "Customer Success", "IT Operations",
  ];

  return (
    <svg width="100%" height="auto" viewBox="0 0 680 460" style={{ display: "block", margin: "0 auto" }}>
      {/* Title */}
      <text x="340" y="22" textAnchor="middle" fontFamily={MONO} fontSize="11" fill={C.dim} letterSpacing="2">
        FIG. 1 — HIERARCHICAL AGENTIC SYSTEM (HAS) ARCHITECTURE
      </text>

      {/* Left: Layer Stack */}
      <rect x="20" y="38" width="240" height="30" fill={C.accent} />
      <text x="140" y="58" textAnchor="middle" fontFamily={MONO} fontSize="10" fill="#FFFFFF" letterSpacing="1">DEPARTMENT MODULE</text>

      {layers.map((l, i) => {
        const y = 68 + i * 58;
        return (
          <g key={l.code}>
            {/* Layer row */}
            <rect x="20" y={y} width="240" height="56" fill={i % 2 === 0 ? "#F8F8F8" : "#EFEFEF"} stroke={C.border} strokeWidth="1" />
            {/* Left color bar */}
            <rect x="20" y={y} width="6" height="56" fill={l.color} />
            {/* Code badge */}
            <rect x="34" y={y + 14} width="24" height="24" fill="none" stroke={l.color} strokeWidth="1" />
            <text x="46" y={y + 31} textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="bold" fill={l.color}>{l.code}</text>
            {/* Name */}
            <text x="68" y={y + 23} fontFamily={MONO} fontSize="10" fontWeight="bold" fill={C.fg} letterSpacing="0.5">{l.name}</text>
            {/* Desc */}
            <text x="68" y={y + 38} fontFamily={MONO} fontSize="8" fill={C.dim}>{l.desc}</text>
            {/* Layer index */}
            <text x="252" y={y + 33} textAnchor="end" fontFamily={MONO} fontSize="8" fill={C.dim}>{String(i + 1).padStart(2, "0")}</text>
          </g>
        );
      })}

      {/* Arrow: layer → domain */}
      <line x1="260" y1="230" x2="310" y2="230" stroke={C.border} strokeWidth="1.5" strokeDasharray="4,3" />
      <polygon points="310,226 318,230 310,234" fill={C.dim} />

      {/* Center: Domain selector */}
      <rect x="320" y="68" width="150" height="40" fill={C.accent} />
      <text x="395" y="84" textAnchor="middle" fontFamily={MONO} fontSize="9" fill="#FFFFFF">DEPARTMENT</text>
      <text x="395" y="97" textAnchor="middle" fontFamily={MONO} fontSize="9" fill="#AAAAAA">SELECTOR</text>

      {domains.slice(0, 5).map((d, i) => {
        const y = 116 + i * 42;
        return (
          <g key={d}>
            <rect x="320" y={y} width="150" height="38" fill={i % 2 === 0 ? "#F8F8F8" : "#EFEFEF"} stroke={C.border} strokeWidth="1" />
            <circle cx="336" cy={y + 19} r="3" fill={C.dim} />
            <text x="348" y={y + 24} fontFamily={FONT} fontSize="12" fill={C.fg}>{d}</text>
          </g>
        );
      })}
      <rect x="320" y="326" width="150" height="20" fill="#F0F0F0" stroke={C.border} strokeWidth="1" />
      <text x="395" y="340" textAnchor="middle" fontFamily={MONO} fontSize="8" fill={C.dim}>+ {domains.length - 5} MORE DOMAINS</text>

      {/* Arrow: domain → knowledge */}
      <line x1="470" y1="230" x2="515" y2="230" stroke={C.border} strokeWidth="1.5" strokeDasharray="4,3" />
      <polygon points="515,226 523,230 515,234" fill={C.dim} />

      {/* Right: Knowledge Base */}
      <rect x="525" y="68" width="135" height="30" fill={C.accent} />
      <text x="592" y="84" textAnchor="middle" fontFamily={MONO} fontSize="9" fill="#FFFFFF" letterSpacing="1">KNOWLEDGE BASE</text>

      {[
        { label: "33,563", sub: "Domain Concepts" },
        { label: "8,075",  sub: "Training Entries" },
        { label: "18",     sub: "Departments" },
        { label: "121",    sub: "AI Specialists" },
      ].map((s, i) => {
        const y = 98 + i * 62;
        return (
          <g key={s.label}>
            <rect x="525" y={y} width="135" height="58" fill={i % 2 === 0 ? "#F8F8F8" : "#EFEFEF"} stroke={C.border} strokeWidth="1" />
            <text x="592" y={y + 26} textAnchor="middle" fontFamily={MONO} fontSize="20" fontWeight="bold" fill={C.accent}>{s.label}</text>
            <text x="592" y={y + 42} textAnchor="middle" fontFamily={MONO} fontSize="8" fill={C.dim}>{s.sub}</text>
          </g>
        );
      })}

      {/* Bottom: Marketplace flow */}
      <line x1="340" y1="360" x2="340" y2="390" stroke={C.border} strokeWidth="1.5" />
      <polygon points="336,390 340,400 344,390" fill={C.dim} />

      {["BUILD", "PUBLISH", "INSTALL"].map((step, i) => {
        const x = 80 + i * 200;
        return (
          <g key={step}>
            <rect x={x} y="400" width="140" height="44" fill={i === 1 ? C.accent : "#F8F8F8"} stroke={C.border} strokeWidth="1" />
            <text x={x + 70} y="418" textAnchor="middle" fontFamily={MONO} fontSize="10" fontWeight="bold"
              fill={i === 1 ? "#FFFFFF" : C.fg} letterSpacing="1">{step}</text>
            <text x={x + 70} y="434" textAnchor="middle" fontFamily={MONO} fontSize="8"
              fill={i === 1 ? "#AAAAAA" : C.dim}>
              {["Creator builds dept.", "Listed on marketplace", "Workspace deploys"][i]}
            </text>
            {i < 2 && (
              <>
                <line x1={x + 140} y1="422" x2={x + 160} y2="422" stroke={C.border} strokeWidth="1" />
                <polygon points={`${x + 160},418 ${x + 168},422 ${x + 160},426`} fill={C.dim} />
              </>
            )}
          </g>
        );
      })}

      {/* Caption */}
      <text x="340" y="455" textAnchor="middle" fontFamily={MONO} fontSize="8" fill={C.dim}>
        FIG. 1: HAS layered agent architecture, domain routing, knowledge injection, and marketplace distribution
      </text>
    </svg>
  );
}

// ── Figure 2 — Routing Flow ───────────────────────────────────────────────────

function FigureRouting() {
  const steps = [
    { n: "01", title: "User Task Input",       desc: "Natural language request enters the system" },
    { n: "02", title: "Keyword Extraction",    desc: "System extracts routing keywords from request" },
    { n: "03", title: "Department Matching",   desc: "Keywords matched to domain via routing table" },
    { n: "04", title: "Layer Selection",       desc: "Task type determines HAS layer (F/S/E/M/G/I)" },
    { n: "05", title: "Agent Activation",      desc: "Specialist agent initialized with domain context" },
    { n: "06", title: "Knowledge Injection",   desc: "Domain concepts + brand rules loaded into context" },
    { n: "07", title: "Task Execution",        desc: "Agent produces structured output" },
    { n: "08", title: "Monitor & Log",         desc: "Monitoring layer scores output, logs to knowledge" },
  ];

  return (
    <svg width="100%" height="auto" viewBox="0 0 680 320" style={{ display: "block", margin: "0 auto" }}>
      <text x="340" y="18" textAnchor="middle" fontFamily={MONO} fontSize="11" fill={C.dim} letterSpacing="2">
        FIG. 2 — TASK ROUTING AND AGENT ACTIVATION FLOW
      </text>

      {steps.map((s, i) => {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const x = 20 + col * 165;
        const y = 30 + row * 120;
        const isLast = i === steps.length - 1;

        return (
          <g key={s.n}>
            <rect x={x} y={y} width="152" height="90" fill={i % 2 === 0 ? "#F8F8F8" : "#EFEFEF"} stroke={C.border} strokeWidth="1" />
            <rect x={x} y={y} width="152" height="28" fill={C.accent} />
            <text x={x + 10} y={y + 18} fontFamily={MONO} fontSize="9" fill="#666666">{s.n}</text>
            <text x={x + 76} y={y + 18} textAnchor="middle" fontFamily={MONO} fontSize="9" fontWeight="bold" fill="#FFFFFF" letterSpacing="0.5">{s.title.toUpperCase()}</text>
            <foreignObject x={x + 8} y={y + 34} width="136" height="50">
              <p style={{ margin: 0, fontFamily: FONT, fontSize: "11px", color: C.muted, lineHeight: "1.4" }}>{s.desc}</p>
            </foreignObject>

            {/* Arrow right (within row) */}
            {col < 3 && (
              <>
                <line x1={x + 152} y1={y + 44} x2={x + 162} y2={y + 44} stroke={C.border} strokeWidth="1" />
                <polygon points={`${x + 162},${y + 40} ${x + 168},${y + 44} ${x + 162},${y + 48}`} fill={C.dim} />
              </>
            )}
            {/* Arrow down (end of row) */}
            {col === 3 && row === 0 && (
              <>
                <line x1={x + 76} y1={y + 90} x2={x + 76} y2={y + 108} stroke={C.border} strokeWidth="1" strokeDasharray="3,2" />
                <line x1={x + 76} y1={y + 108} x2={20 + 3 * 165 + 76} y2={y + 108} stroke={C.border} strokeWidth="1" strokeDasharray="3,2" />
                <polygon points={`${20 + 3 * 165 + 72},${y + 104} ${20 + 3 * 165 + 76},${y + 112} ${20 + 3 * 165 + 80},${y + 104}`} fill={C.dim} />
              </>
            )}
          </g>
        );
      })}

      <text x="340" y="315" textAnchor="middle" fontFamily={MONO} fontSize="8" fill={C.dim}>
        FIG. 2: End-to-end task routing from user input through agent activation to monitored output
      </text>
    </svg>
  );
}

// ── Section components ────────────────────────────────────────────────────────

function H1({ children }: { children: React.ReactNode }) {
  return <h1 style={{ fontFamily: FONT, fontSize: 18, fontWeight: "bold", textAlign: "center", marginBottom: 4, color: C.fg }}>{children}</h1>;
}
function H2({ children }: { children: React.ReactNode }) {
  return <h2 style={{ fontFamily: FONT, fontSize: 14, fontWeight: "bold", marginTop: 28, marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: `1px solid ${C.border}`, paddingBottom: 4, color: C.fg }}>{children}</h2>;
}
function H3({ children }: { children: React.ReactNode }) {
  return <h3 style={{ fontFamily: FONT, fontSize: 13, fontWeight: "bold", marginTop: 16, marginBottom: 6, color: C.fg }}>{children}</h3>;
}
function P({ children }: { children: React.ReactNode }) {
  return <p style={{ fontFamily: FONT, fontSize: 13, lineHeight: 1.8, marginBottom: 10, color: C.fg, textAlign: "justify" }}>{children}</p>;
}
function Claim({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 12, paddingLeft: n > 1 ? 24 : 0 }}>
      <p style={{ fontFamily: FONT, fontSize: 13, lineHeight: 1.8, color: C.fg, textAlign: "justify", margin: 0 }}>
        <strong>{n}.</strong> {children}
      </p>
    </div>
  );
}

// ── Cover Page ────────────────────────────────────────────────────────────────

function CoverPage() {
  const layers = [
    { code: "F", name: "Foundation",  color: "#5A6070" },
    { code: "S", name: "Strategy",    color: "#4A6A88" },
    { code: "E", name: "Execution",   color: "#8A7040" },
    { code: "M", name: "Monitoring",  color: "#3A7868" },
    { code: "G", name: "Growth",      color: "#4A7660" },
    { code: "I", name: "Innovation",  color: "#6A5788" },
  ];

  return (
    <div style={{
      maxWidth: 760, margin: "0 auto 32px", backgroundColor: "#0A0A0A",
      padding: "0", boxShadow: "0 2px 24px rgba(0,0,0,0.2)",
      minHeight: 960, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden",
    }}>
      {/* Dot grid background */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        <defs>
          <pattern id="coverdots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.7" fill="#2A2A2E" fillOpacity="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#coverdots)" />
      </svg>

      {/* Top bar */}
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 48px", borderBottom: "1px solid #1E1E22" }}>
        <img src="/images/vepartment-white.png" alt="Vepartment" style={{ height: 14, objectFit: "contain", opacity: 0.8 }} />
        <span style={{ fontFamily: MONO, fontSize: 9, color: "#3A3A42", letterSpacing: "0.14em" }}>CONFIDENTIAL · NOT FOR DISTRIBUTION</span>
      </div>

      {/* Center content */}
      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "64px 72px" }}>

        {/* Label */}
        <div style={{ fontFamily: MONO, fontSize: 9, color: "#5A5A65", letterSpacing: "0.18em", marginBottom: 40 }}>
          PROVISIONAL PATENT APPLICATION · USPTO · 2026
        </div>

        {/* HAS badge */}
        <div style={{ marginBottom: 32 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "10px 20px", border: "1px solid #2A2A2E", backgroundColor: "#141416" }}>
            <div style={{ width: 6, height: 6, backgroundColor: "#00C8FF" }} />
            <span style={{ fontFamily: MONO, fontSize: 10, color: "#00C8FF", letterSpacing: "0.1em" }}>HAS — PATENT PENDING</span>
          </div>
        </div>

        {/* Title */}
        <h1 style={{
          fontFamily: "'IBM Plex Sans', sans-serif", fontSize: "clamp(28px, 4vw, 44px)",
          fontWeight: 700, color: "#F0F0F2", lineHeight: 1.1, letterSpacing: "-0.025em",
          marginBottom: 24, margin: "0 0 24px",
        }}>
          Hierarchical Agentic System<br />
          <span style={{ color: "#00C8FF" }}>HAS</span>
          <span style={{ color: "#3A3A42", fontSize: "0.55em", fontWeight: 400, display: "block", marginTop: 10, letterSpacing: "0.02em" }}>
            Human Agency at Scale · Hierarchical Agentic System
          </span>
        </h1>

        <div style={{ width: 48, height: 1, backgroundColor: "#2A2A2E", margin: "28px 0" }} />

        <p style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 14, color: "#7A7A85", lineHeight: 1.7, maxWidth: 480, margin: "0 0 48px" }}>
          A system and method for organizing AI agents as structured virtual departments with hierarchical role separation, persistent knowledge, governance controls, and marketplace distribution.
        </p>

        {/* Layer indicators */}
        <div style={{ display: "flex", gap: 0, marginBottom: 48 }}>
          {layers.map((l, i) => (
            <div key={l.code} style={{
              flex: 1, padding: "14px 10px", backgroundColor: "#0F0F12",
              borderTop: `2px solid ${l.color}`,
              borderRight: i < layers.length - 1 ? "1px solid #1E1E22" : undefined,
            }}>
              <div style={{ fontFamily: MONO, fontSize: 11, color: l.color, fontWeight: "bold", marginBottom: 4 }}>{l.code}</div>
              <div style={{ fontFamily: MONO, fontSize: 8, color: "#3A3A42", letterSpacing: "0.05em" }}>{l.name.toUpperCase()}</div>
            </div>
          ))}
        </div>

        {/* Stats row */}
        <div style={{ display: "flex", gap: 0 }}>
          {[
            { v: "18",     l: "Departments" },
            { v: "121",    l: "AI Specialists" },
            { v: "33,563", l: "Domain Concepts" },
            { v: "8,075",  l: "Knowledge Entries" },
          ].map((s, i) => (
            <div key={s.l} style={{
              flex: 1, padding: "16px 20px", backgroundColor: "#0F0F12",
              borderRight: i < 3 ? "1px solid #1E1E22" : undefined,
              border: "1px solid #1E1E22",
            }}>
              <div style={{ fontFamily: MONO, fontSize: 22, fontWeight: "bold", color: "#F0F0F2", lineHeight: 1 }}>{s.v}</div>
              <div style={{ fontFamily: MONO, fontSize: 8, color: "#5A5A65", marginTop: 6, letterSpacing: "0.05em" }}>{s.l.toUpperCase()}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 48px", borderTop: "1px solid #1E1E22" }}>
        <span style={{ fontFamily: MONO, fontSize: 9, color: "#3A3A42" }}>VEPARTMENT TECHNOLOGIES</span>
        <span style={{ fontFamily: MONO, fontSize: 9, color: "#3A3A42" }}>vepartment.com</span>
        <span style={{ fontFamily: MONO, fontSize: 9, color: "#3A3A42" }}>FILING DATE: 2026</span>
      </div>
    </div>
  );
}

// ── Ending Page ───────────────────────────────────────────────────────────────

function EndingPage() {
  return (
    <div style={{
      maxWidth: 760, margin: "32px auto 0", backgroundColor: "#0A0A0A",
      boxShadow: "0 2px 24px rgba(0,0,0,0.2)",
      minHeight: 640, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden",
    }}>
      {/* Dot grid */}
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
        <defs>
          <pattern id="enddots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.7" fill="#2A2A2E" fillOpacity="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#enddots)" />
      </svg>

      {/* Top bar */}
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "24px 48px", borderBottom: "1px solid #1E1E22" }}>
        <img src="/images/vepartment-white.png" alt="Vepartment" style={{ height: 14, objectFit: "contain", opacity: 0.8 }} />
        <span style={{ fontFamily: MONO, fontSize: 9, color: "#3A3A42", letterSpacing: "0.14em" }}>END OF APPLICATION</span>
      </div>

      {/* Center */}
      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "64px 72px", textAlign: "center" }}>

        <div style={{ width: 1, height: 60, backgroundColor: "#1E1E22", margin: "0 auto 40px" }} />

        <div style={{ fontFamily: MONO, fontSize: 9, color: "#3A3A42", letterSpacing: "0.18em", marginBottom: 24 }}>
          PROVISIONAL PATENT APPLICATION
        </div>

        <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 28, fontWeight: 700, color: "#F0F0F2", letterSpacing: "-0.02em", margin: "0 0 8px" }}>
          Vepartment Technologies
        </h2>
        <p style={{ fontFamily: MONO, fontSize: 11, color: "#00C8FF", letterSpacing: "0.1em", margin: "0 0 40px" }}>
          HAS · PATENT PENDING · 2026
        </p>

        <div style={{ width: 48, height: 1, backgroundColor: "#2A2A2E", margin: "0 auto 40px" }} />

        {/* Contact block */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}>
          {[
            { l: "WEBSITE",  v: "vepartment.com" },
            { l: "CONTACT",  v: "info@vepartment.com" },
            { l: "INVENTOR", v: "Vepartment Technologies" },
            { l: "FILING",   v: "USPTO Provisional · 35 U.S.C. § 111(b)" },
          ].map(r => (
            <div key={r.l} style={{ display: "flex", gap: 24, alignItems: "baseline" }}>
              <span style={{ fontFamily: MONO, fontSize: 9, color: "#3A3A42", letterSpacing: "0.1em", width: 80, textAlign: "right" }}>{r.l}</span>
              <div style={{ width: 1, height: 12, backgroundColor: "#2A2A2E" }} />
              <span style={{ fontFamily: MONO, fontSize: 11, color: "#7A7A85" }}>{r.v}</span>
            </div>
          ))}
        </div>

        <div style={{ width: 1, height: 60, backgroundColor: "#1E1E22", margin: "40px auto 0" }} />
      </div>

      {/* Bottom disclaimer */}
      <div style={{ position: "relative", padding: "20px 48px", borderTop: "1px solid #1E1E22", backgroundColor: "#0F0F12" }}>
        <p style={{ fontFamily: MONO, fontSize: 8, color: "#3A3A42", lineHeight: 1.7, margin: 0, textAlign: "center" }}>
          This document constitutes a provisional patent application filed pursuant to 35 U.S.C. § 111(b). It establishes a priority date for the described invention and is valid for 12 months from the filing date. This application has not been examined by the USPTO. All information contained herein is confidential and proprietary to Vepartment Technologies. Unauthorized disclosure, copying, or distribution is strictly prohibited.
        </p>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PatentPage() {
  const printRef = useRef<HTMLDivElement>(null);

  return (
    <div style={{ backgroundColor: "#E8E8E8", minHeight: "100vh", padding: "32px 16px", fontFamily: FONT }}>

      {/* Print button */}
      <div style={{ maxWidth: 760, margin: "0 auto 16px", display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <button onClick={() => window.print()}
          style={{ fontFamily: MONO, fontSize: 11, padding: "8px 20px", backgroundColor: "#0A0A0A", color: "#FFF", border: "none", cursor: "pointer", letterSpacing: "0.05em" }}>
          PRINT / SAVE AS PDF
        </button>
      </div>

      {/* Cover */}
      <CoverPage />

      {/* Document */}
      <div ref={printRef} style={{ maxWidth: 760, margin: "0 auto", backgroundColor: C.bg, padding: "72px 80px", boxShadow: "0 2px 24px rgba(0,0,0,0.12)" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 40, borderBottom: `2px solid ${C.fg}`, paddingBottom: 24 }}>
          <p style={{ fontFamily: MONO, fontSize: 10, color: C.dim, marginBottom: 12, letterSpacing: "0.1em" }}>PROVISIONAL PATENT APPLICATION</p>
          <H1>HIERARCHICAL AGENTIC SYSTEM (HAS) FOR<br />AI-NATIVE ORGANIZATIONAL DEPARTMENTS</H1>
          <p style={{ fontFamily: MONO, fontSize: 10, color: C.dim, marginTop: 12 }}>
            Applicant: Vepartment Technologies · Filing Date: 2026 · Classification: G06F 40/30 · G06N 5/04
          </p>
        </div>

        {/* Abstract */}
        <H2>Abstract</H2>
        <P>
          A system and method for organizing, deploying, and operating artificial intelligence agents within a hierarchical departmental structure — referred to herein as the Hierarchical Agentic System (HAS). The invention enables human operators to configure and govern AI agents as structured virtual departments, each comprising a layered hierarchy of specialized agents operating across six functional layers: Foundation, Strategy, Execution, Monitoring, Growth, and Innovation. The system includes a domain knowledge base, a keyword-based routing mechanism, a visual orchestration interface, and a marketplace for distributing and installing pre-built department configurations. The HAS framework is designed to deliver Human Agency at Scale — enabling non-technical operators to deploy AI-native departments with institutional memory, governance, and measurable output.
        </P>

        {/* Field */}
        <H2>Field of the Invention</H2>
        <P>
          The present invention relates to artificial intelligence systems, and more specifically to a hierarchical framework for structuring, routing, and orchestrating AI agents organized as functional organizational departments with persistent knowledge, governance controls, and extensible marketplace distribution.
        </P>

        {/* Background */}
        <H2>Background</H2>
        <P>
          Current AI platforms — including large language model (LLM) wrappers, workflow automation tools, and multi-agent frameworks — are designed primarily for software engineers. They expose primitives such as nodes, edges, prompt templates, and function calls. These constructs are not aligned with how business operators think about organizational structure, responsibility, and output.
        </P>
        <P>
          Organizations operate through departments with defined roles, hierarchies, policies, and institutional memory. No existing AI platform provides a native model for mapping AI agents to this organizational reality. As a result, deploying AI within a business function requires significant engineering effort, produces ungoverned outputs, and fails to persist institutional knowledge across interactions.
        </P>
        <P>
          There exists a need for an AI operating system that (1) maps directly to organizational department structures, (2) provides hierarchical role separation across strategic and operational layers, (3) persists domain knowledge across agents and tasks, (4) provides governance and compliance mechanisms, and (5) enables non-technical operators to create, install, and manage AI departments without engineering resources.
        </P>

        {/* Summary */}
        <H2>Summary of the Invention</H2>
        <P>
          The present invention, the Hierarchical Agentic System (HAS), provides a platform for deploying AI agents as structured virtual departments. Each department comprises a configurable set of AI specialist agents organized into six hierarchical layers. A routing mechanism maps incoming tasks to the appropriate department and agent layer using domain-specific keyword sets. A persistent knowledge base stores domain concepts, brand rules, and task history that are injected into agent context at runtime. A visual orchestration interface enables operators to build, configure, and connect agent flows without code. A marketplace enables third-party creators to build and distribute department configurations as installable packages.
        </P>

        {/* Figures */}
        <H2>Brief Description of Drawings</H2>
        <P>
          <strong>FIG. 1</strong> illustrates the overall HAS architecture, including the six-layer department module, domain selector, knowledge base, and marketplace distribution flow.
        </P>
        <P>
          <strong>FIG. 2</strong> illustrates the end-to-end task routing flow from user input through keyword extraction, department and layer selection, agent activation, knowledge injection, task execution, and monitored output.
        </P>

        <div style={{ margin: "32px 0", padding: "24px", backgroundColor: C.subtle, border: `1px solid ${C.border}` }}>
          <FigureHAS />
        </div>

        <div style={{ margin: "32px 0", padding: "24px", backgroundColor: C.subtle, border: `1px solid ${C.border}` }}>
          <FigureRouting />
        </div>

        {/* Detailed Description */}
        <H2>Detailed Description of the Invention</H2>

        <H3>1. Overview of the HAS Framework</H3>
        <P>
          The Hierarchical Agentic System (HAS) is an AI platform architecture in which artificial intelligence agents are organized as virtual departments that mirror the structure of real organizational functions. Each department is composed of a fixed set of specialist agents, each assigned to one of six hierarchical functional layers. The layers are executed in a defined order depending on the nature of the task.
        </P>
        <P>
          The name HAS carries a dual meaning: (1) <strong>Human Agency at Scale</strong> — the system is designed to amplify human decision-making authority across organizational functions without requiring technical expertise; and (2) <strong>Hierarchical Agentic System</strong> — the technical architecture in which agents are arranged in a strict functional hierarchy within each department.
        </P>

        <H3>2. The Six-Layer Hierarchy</H3>
        <P>
          Each HAS department comprises agents organized into the following six layers, executed in the order listed for complex multi-step tasks, or individually for single-layer tasks:
        </P>
        <div style={{ margin: "16px 0" }}>
          {[
            { code: "F — Foundation",  desc: "Establishes the operating context for all agents in the department. Stores and injects brand rules, policies, style guides, and institutional knowledge. The Foundation agent is always active and its outputs are injected as system context for all other layers." },
            { code: "S — Strategy",    desc: "Receives the user task and produces a structured plan, goal decomposition, and prioritized action sequence. Strategy outputs are passed to Execution agents as structured directives." },
            { code: "E — Execution",   desc: "One or more Execution agents receive strategic directives and produce the primary outputs: content, analysis, reports, code, or actions. Multiple Execution agents may operate in parallel within a department." },
            { code: "M — Monitoring",  desc: "Reviews Execution outputs for quality, policy compliance, brand alignment, and performance against defined criteria. May return outputs to Execution for revision or approve for delivery." },
            { code: "G — Growth",      desc: "Analyzes completed task outputs against historical performance data, identifies patterns, and generates optimization recommendations. Growth outputs are stored in the knowledge base for future context injection." },
            { code: "I — Innovation",  desc: "Monitors external signals, trends, and new methodologies relevant to the department's domain. Generates research outputs that inform strategy and execution in future tasks." },
          ].map(l => (
            <div key={l.code} style={{ display: "flex", gap: 16, marginBottom: 12, paddingLeft: 16, borderLeft: `3px solid ${C.border}` }}>
              <div style={{ minWidth: 140, fontFamily: MONO, fontSize: 11, fontWeight: "bold", color: C.accent, paddingTop: 1 }}>{l.code}</div>
              <P>{l.desc}</P>
            </div>
          ))}
        </div>

        <H3>3. Domain Routing Mechanism</H3>
        <P>
          The system maintains a routing table associating each department with a set of domain-specific routing keywords. When a task is submitted, the system extracts keywords from the task input and performs a weighted matching operation against the routing table to identify the appropriate department. A secondary keyword set — context keywords — is used to identify the appropriate layer within the selected department. The combination of routing keywords and context keywords uniquely identifies the target agent.
        </P>
        <P>
          In preferred embodiments, the routing table is stored as a persistent data structure (MongoDB collection) with fields including: department identifier, domain code, layer code, routing keywords (array), context keywords (array), and agent configuration parameters. The system supports 18 pre-built domains at launch, with each domain comprising between five and seven agent layers.
        </P>

        <H3>4. Knowledge Base and Context Injection</H3>
        <P>
          Each department maintains a domain-specific knowledge base comprising structured entries with the following fields: concept title, content body, keywords, domain identifier, agent identifier, layer identifier, and content type. In preferred embodiments, the knowledge base stores over 33,000 domain concepts across all departments.
        </P>
        <P>
          At runtime, prior to executing any agent, the system performs a knowledge retrieval operation: it queries the knowledge base using the active agent's domain and keyword set, ranks entries by relevance score, and injects the top-N results as additional context into the agent's prompt. This mechanism enables persistent institutional memory without fine-tuning or model retraining.
        </P>

        <H3>5. Visual Orchestration Interface</H3>
        <P>
          The system provides a visual, node-based orchestration interface enabling operators to build custom agent workflows. Nodes represent individual agents or agent groups; edges represent data flow and conditional routing logic. The interface supports: drag-and-drop node placement on an infinite canvas; port-based connection of input and output handles; conditional routing with named conditions (always, on_success, on_fail, conditional); edge type visualization (solid for unconditional, dashed for conditional); real-time node configuration including model selection, tool assignment, and keyword configuration; and zoom, pan, and keyboard navigation.
        </P>

        <H3>6. Marketplace Distribution System</H3>
        <P>
          The system includes a marketplace mechanism enabling third-party creators to package and distribute department configurations as installable units. A department package comprises: department metadata (name, domain, description, version); agent configurations for all layers; a pre-seeded knowledge base; routing keyword definitions; and tool and integration assignments. Packages are published to a central marketplace with discovery, ratings, versioning, and certification features. Any authorized workspace may install a package with a single operation, which provisions all agent configurations and seeds the knowledge base without manual setup. The platform retains a percentage of marketplace revenue (25%) while distributing the remainder (75%) to the creator, establishing a creator economy for AI department development.
        </P>

        <H3>7. Workspace and Multi-Tenancy</H3>
        <P>
          The system operates on a multi-tenant architecture in which each customer workspace maintains isolated department configurations, knowledge bases, and task histories. Workspace-level governance controls include: user role assignment (admin, editor, viewer); department activation and deactivation; knowledge base access controls; output review and approval workflows; and audit logging for all agent activations and outputs.
        </P>

        {/* Claims */}
        <H2>Claims</H2>
        <Claim n={1}>
          A computer-implemented system for organizing and operating artificial intelligence agents as virtual organizational departments, the system comprising: a hierarchical agent framework comprising a plurality of functional layers including at least a Foundation layer, a Strategy layer, an Execution layer, and a Monitoring layer; a domain routing mechanism configured to receive a task input, extract routing keywords, and select an agent from a routing table based on keyword matching; a persistent knowledge base storing domain-specific concepts associated with agents and layers; a context injection mechanism configured to retrieve knowledge base entries relevant to an active agent and inject retrieved entries into the agent's operating context prior to task execution; and a workspace management system configured to maintain isolated department configurations and knowledge bases for each tenant.
        </Claim>
        <Claim n={2}>
          The system of claim 1, wherein the hierarchical agent framework further comprises a Growth layer configured to analyze task outputs and generate optimization recommendations stored in the knowledge base, and an Innovation layer configured to monitor external signals and generate research outputs.
        </Claim>
        <Claim n={3}>
          The system of claim 1, wherein the domain routing mechanism maintains a routing table associating each department with a domain code, a set of routing keywords, and a set of context keywords, and wherein agent selection is performed by weighted matching of extracted task keywords against the routing table.
        </Claim>
        <Claim n={4}>
          The system of claim 1, further comprising a visual orchestration interface comprising: a node-based canvas on which agents are represented as nodes; port-based connection handles for defining data flow between agents; conditional routing logic with named conditions applied to edges; and real-time configuration panels for modifying agent parameters without code.
        </Claim>
        <Claim n={5}>
          The system of claim 1, further comprising a marketplace distribution mechanism configured to: receive a department package comprising agent configurations, knowledge base entries, and routing keyword definitions published by a third-party creator; list the package in a searchable marketplace; and provision all configurations and seed the knowledge base in a target workspace upon installation.
        </Claim>
        <Claim n={6}>
          A method for routing tasks to specialized artificial intelligence agents organized within a hierarchical departmental structure, the method comprising: receiving a natural language task input; extracting routing keywords from the task input; matching extracted keywords against a routing table to identify a target department and agent layer; initializing an agent corresponding to the identified department and layer; retrieving domain-specific knowledge entries from a persistent knowledge base using the agent's domain and keyword identifiers; injecting retrieved knowledge entries into the agent's operating context; executing the agent to produce a structured output; and routing the output to a monitoring agent for compliance and quality review.
        </Claim>
        <Claim n={7}>
          The method of claim 6, further comprising storing task outputs, performance metrics, and optimization recommendations in the knowledge base for injection into future agent contexts, thereby implementing continuous institutional learning without model retraining.
        </Claim>
        <Claim n={8}>
          A non-transitory computer-readable medium storing instructions that, when executed, implement a hierarchical agentic system comprising: a six-layer agent hierarchy comprising Foundation, Strategy, Execution, Monitoring, Growth, and Innovation layers; a keyword-based routing mechanism that maps task inputs to department and layer identifiers; a knowledge base comprising domain-specific concept entries indexed by agent identifier and keyword; a context injection pipeline that retrieves and injects knowledge entries at agent runtime; and a marketplace mechanism enabling third-party creation, publication, and one-click installation of department configurations.
        </Claim>

        {/* Abstract again — USPTO requires at end */}
        <H2>Abstract of the Disclosure</H2>
        <P>
          A Hierarchical Agentic System (HAS) organizes AI agents into virtual organizational departments, each comprising a six-layer agent hierarchy (Foundation, Strategy, Execution, Monitoring, Growth, Innovation). A keyword-based routing mechanism assigns incoming tasks to the appropriate department and agent layer. A persistent domain knowledge base is queried at runtime and injected into agent context, providing institutional memory without model retraining. A visual orchestration interface enables non-technical operators to build and connect agent workflows. A marketplace mechanism enables third parties to create, publish, and distribute department configurations as installable packages. The system delivers Human Agency at Scale — enabling operators to deploy governed, structured, AI-native departments across any organizational function.
        </P>

        {/* Footer */}
        <div style={{ marginTop: 48, paddingTop: 16, borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontFamily: MONO, fontSize: 9, color: C.dim }}>CONFIDENTIAL — PROVISIONAL PATENT APPLICATION — NOT FOR DISTRIBUTION</span>
          <span style={{ fontFamily: MONO, fontSize: 9, color: C.dim }}>VEPARTMENT TECHNOLOGIES · 2026</span>
        </div>

      </div>

      {/* Ending */}
      <EndingPage />

    </div>
  );
}
