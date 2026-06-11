"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import {
  IconBuilding, IconBot, IconZap, IconCheck, IconArrowRight,
  IconChevronRight, IconChevronDown, IconLoader,
  IconRocket, IconLayers, IconBoxes, IconCompass,
  IconCog, IconActivity, IconLightbulb, IconScale, IconX, IconPlay,
  IconUsers, IconGlobe, IconTarget, IconBarChart, IconShieldCheck,
  IconBriefcase, IconPlus, IconMinus,
  IconAlertTriangle, IconDatabase, IconMail, IconClock, IconNetwork,
  IconTrendingDown, IconSearch, IconWorkflow,
} from "@/components/icons";
import type { LucideProps } from "lucide-react";

// ─── Layers ───────────────────────────────────────────────────────────
const LAYERS = [
  { key: "foundation", name: "Foundation", color: "#8C90A0", icon: IconScale },
  { key: "strategy", name: "Strategy", color: "#7B9EB8", icon: IconCompass },
  { key: "execution", name: "Execution", color: "#B89560", icon: IconCog },
  { key: "monitoring", name: "Monitoring", color: "#5FA89A", icon: IconActivity },
  { key: "growth", name: "Growth", color: "#7BA680", icon: IconBarChart },
  { key: "innovation", name: "Innovation", color: "#9E87B5", icon: IconLightbulb },
] as const;

// ─── Types & helpers ──────────────────────────────────────────────────
interface AgentDef { name: string; code: string; layer: string; layerColor: string; layerIcon: React.FC<LucideProps>; description: string; canDo: string[]; cannotDo: string[]; outputs: string[]; }
interface DomainDef { name: string; code: string; agents: AgentDef[]; }
interface VepartmentDef { name: string; code: string; icon: React.FC<LucideProps>; color: string; description: string; domains: DomainDef[]; }

function mk(code: string, name: string, lk: string, desc: string, can: string[], cant: string[], out: string[]): AgentDef {
  const l = LAYERS.find((x) => x.key === lk)!;
  return { name, code, layer: l.name, layerColor: l.color, layerIcon: l.icon, description: desc, canDo: can, cannotDo: cant, outputs: out };
}

// ─── Ratti data: Marketing + Sales ────────────────────────────────────
const VEPARTMENTS: VepartmentDef[] = [
  {
    name: "Marketing", code: "MKT", icon: IconTarget, color: "#E879F9",
    description: "Customer engagement, trend intelligence, content distribution",
    domains: [
      { name: "Onboarding & Engagement", code: "CX", agents: [
        mk("CX-F1", "Visitor Data Manager", "foundation", "Central database of all visitors — history, preferences, company, visit purpose.", ["Store profiles", "Track history", "Update preferences"], ["Delete without approval", "Share externally"], ["Visitor database", "Profiles"]),
        mk("CX-F2", "Touchpoint Knowledge Base", "foundation", "Scripts, email templates, FAQ responses, tour talking points.", ["Manage templates", "Update FAQs", "Index content"], ["Modify brand guidelines", "Override compliance"], ["Script library", "FAQ database"]),
        mk("CX-S1", "Visitor Journey Planner", "strategy", "Plans optimal journey per visitor type — what to show, who to meet.", ["Design routes", "Match personas", "Prioritize"], ["Commit schedules alone", "Book venues"], ["Journey maps", "Checklists"]),
        mk("CX-S2", "Persona Builder", "strategy", "Creates and refines visitor personas from accumulated data.", ["Build personas", "Identify patterns", "Segment visitors"], ["Override inputs", "Share with competitors"], ["Persona cards", "Segment reports"]),
        mk("CX-E1", "Welcome & Tour Guide", "execution", "Real-time guidance during tours — talking points, archive pieces.", ["Surface talking points", "Recommend pieces", "Adjust in real-time"], ["Make commitments", "Share pricing"], ["Scripts", "Suggestions"]),
        mk("CX-E2", "Follow-Up Emailer", "execution", "Drafts personalized follow-up emails with materials.", ["Draft emails", "Attach photos", "Schedule sends"], ["Send to VIPs without approval", "Make offers"], ["Email drafts", "Metrics"]),
        mk("CX-E3", "Student Content Publisher", "execution", "Manages ongoing engagement with design students.", ["Publish content", "Manage Q&A", "Nurture relationships"], ["Promise internships", "Make hiring commitments"], ["Content calendar", "Logs"]),
        mk("CX-M1", "Visitor Analytics", "monitoring", "Reports on visitor metrics — conversion, satisfaction, frequency.", ["Track KPIs", "Build dashboards", "Segment analysis"], ["Modify criteria", "Access financials"], ["Reports", "Scores"]),
        mk("CX-M2", "Feedback Interpreter", "monitoring", "Analyzes qualitative feedback, extracts sentiment.", ["Analyze feedback", "Extract sentiment", "Flag issues"], ["Change policies", "Respond to visitors"], ["Sentiment reports", "Briefs"]),
        mk("CX-G1", "Engagement Optimizer", "growth", "Experiments on engagement approaches per visitor type.", ["A/B test templates", "Optimize routes", "ID top segments"], ["Change pricing", "Restructure"], ["Results", "ROI analysis"]),
        mk("CX-I1", "Experience Innovator", "innovation", "Scans for new formats — AR tours, digital twin experiences.", ["Monitor trends", "Propose pilots", "Benchmark"], ["Commit budget", "Sign vendors"], ["Innovation briefs"]),
      ]},
      { name: "Trend Analysis", code: "TA", agents: [
        mk("TA-F1", "Trend Knowledge Base", "foundation", "Historical trend data, color palettes, material innovations.", ["Index reports", "Store archives"], ["Delete data", "Override inputs"], ["Archive", "Color library"]),
        mk("TA-S1", "Forecast Strategist", "strategy", "Defines which markets and categories to focus on.", ["Set focus", "Prioritize markets"], ["Commit production", "Alter brand"], ["Roadmap", "Briefs"]),
        mk("TA-E1", "Trend Scanner", "execution", "Scans fashion weeks, trade shows, social media.", ["Scan sources", "Build mood boards"], ["Publish externally", "Make buying decisions"], ["Trend cards", "Mood boards"]),
        mk("TA-M1", "Accuracy Tracker", "monitoring", "Tracks prediction accuracy and confidence.", ["Compare to actuals", "Score accuracy"], ["Alter models alone"], ["Accuracy reports"]),
        mk("TA-G1", "Trend Amplifier", "growth", "Identifies trends with commercial potential.", ["Score viability", "Map to products"], ["Set pricing"], ["Opportunity reports"]),
        mk("TA-I1", "Wild Card Detector", "innovation", "Surfaces signals outside current categories.", ["Monitor fringe", "Detect anomalies"], ["Commit R&D"], ["Wild card briefs"]),
      ]},
      { name: "Omnichannel", code: "OC", agents: [
        mk("OC-F1", "Content Repository", "foundation", "Central store for brand assets.", ["Index assets", "Tag content"], ["Delete masters"], ["Library", "Tags"]),
        mk("OC-S1", "Channel Strategist", "strategy", "Plans content distribution across channels.", ["Map channels", "Set calendar"], ["Commit ad spend"], ["Plans", "Calendar"]),
        mk("OC-E1", "Content Distributor", "execution", "Adapts and publishes across channels.", ["Adapt formats", "Distribute"], ["Publish crisis comms"], ["Content", "Logs"]),
        mk("OC-M1", "Performance Monitor", "monitoring", "Tracks engagement, reach, conversion.", ["Track engagement", "Compare channels"], ["Modify strategy alone"], ["Reports"]),
        mk("OC-G1", "Content Optimizer", "growth", "A/B tests, optimizes timing.", ["Run experiments", "Find channels"], ["Commit partnerships"], ["Results"]),
        mk("OC-I1", "Format Explorer", "innovation", "Explores new formats — lookbooks, 3D, AR.", ["Research formats", "Benchmark"], ["Commit budget"], ["Concepts"]),
      ]},
    ],
  },
  {
    name: "Sales & Partnerships", code: "SLS", icon: IconBriefcase, color: "#34D399",
    description: "Global supplier scouting, brand partnerships, talent ecosystem",
    domains: [
      { name: "Global Mapping", code: "GM", agents: [
        mk("GM-F1", "Foundation Agent", "foundation", "Ideal Partner Profile — criteria, certifications, deal-breakers.", ["Define ICPs", "Store rules"], ["Change compliance"], ["ICPs", "Criteria"]),
        mk("GM-S1", "Strategy Agent", "strategy", "Decides where and what to scout. Priority matrix.", ["Set priorities", "Build roadmaps"], ["Sign contracts"], ["Matrix", "Roadmap"]),
        mk("GM-E1", "Supplier Scout", "execution", "Conversational scouting — searches, returns supplier cards with evidence.", ["Search suppliers", "Build profiles", "Add to shortlist"], ["Send outreach alone", "Make commitments"], ["Supplier cards", "Shortlists"]),
        mk("GM-E2", "Brand Scout", "execution", "Finds emerging fashion brands. Scores on 4 dimensions.", ["Search brands", "Score dimensions"], ["Commit collaborations"], ["Brand cards", "Scores"]),
        mk("GM-M1", "Data Quality Monitor", "monitoring", "Tracks data quality, flags outdated info.", ["Audit quality", "Flag expired certs"], ["Delete entities"], ["Quality reports"]),
        mk("GM-G1", "Pipeline Manager", "growth", "Manages scouted partner pipeline. Finds gaps.", ["Manage stages", "Find gaps"], ["Approve partnerships"], ["Pipeline reports"]),
        mk("GM-I1", "Innovation Scanner", "innovation", "Emerging materials, new manufacturing, new regions.", ["Monitor materials", "Detect wild cards"], ["Commit R&D"], ["Innovation briefs"]),
      ]},
      { name: "Talents & Ecosystem", code: "TE", agents: [
        mk("TE-F1", "Talent Database", "foundation", "Registry of design schools, emerging designers.", ["Store profiles", "Index schools"], ["Delete records"], ["Database"]),
        mk("TE-S1", "Ecosystem Strategist", "strategy", "Identifies schools, competitions, programs to engage.", ["Set priorities", "Map ecosystem"], ["Commit sponsorship"], ["Priority list"]),
        mk("TE-E1", "Talent Scout", "execution", "Monitors competitions, graduations for emerging talent.", ["Scan competitions", "Create shortlists"], ["Make offers"], ["Talent cards"]),
        mk("TE-E2", "Program Coordinator", "execution", "Manages internships, workshops, school visits.", ["Schedule events", "Send invitations"], ["Commit budget"], ["Event plans"]),
        mk("TE-M1", "Program Impact Tracker", "monitoring", "Measures talent program impact.", ["Track engagement", "Measure conversion"], ["Modify HR policies"], ["Impact reports"]),
        mk("TE-G1", "Pipeline Developer", "growth", "Expands talent pipeline — new geographies.", ["Find schools", "Propose formats"], ["Commit multi-year"], ["Pipeline reports"]),
        mk("TE-I1", "Creative Radar", "innovation", "Emerging creative movements, cross-industry talent.", ["Monitor scenes", "Surface wild cards"], ["Fund projects"], ["Trend briefs"]),
      ]},
    ],
  },
];

// ─── Presentation slides (sidebar content) — bilingual ──────────────
type DemoLang = "en" | "it";
const SLIDES_I18N: Record<DemoLang, { tag: string; title: string; body: string }[]> = {
  en: [
    { tag: "Our Workflow", title: "Finding Problems, Building Solutions", body: "Every business has hidden inefficiencies — manual processes, disconnected teams, decisions made without enough data.\n\nWe start by discovering where your business loses time and energy. We map every workflow, identify bottlenecks, and pinpoint what can be automated.\n\nThen we design a custom AI department built around your real needs — not a generic tool, but a system that understands how your business actually works." },
    { tag: "How We Work", title: "Built Around Your Business", body: "We start by analyzing your business needs — your processes, pain points, and goals. Then we design the AI department specifically for your organization.\n\nYou don't need to deploy everything at once. Start with one Vepartment, prove value, then scale. Add more domains or agents as your needs grow.\n\nThe system is modular by design — scale up or down at any time." },
    { tag: "Organization", title: "Your AI-Powered Company", body: "Your company becomes an AI-powered organization with virtual departments called Vepartments.\n\nEach Vepartment handles a major business function — designed around what your business actually needs." },
    { tag: "Vepartments", title: "Virtual Departments", body: "Marketing manages visitor engagement, trend intelligence, and content distribution. Sales handles global supplier scouting and talent partnerships.\n\nInside each Vepartment are Domains — specific focus areas with their own specialized agent teams." },
    { tag: "Inside a Domain", title: "The Domain Hierarchy", body: "Each Domain has a structured hierarchy of AI agents organized into 6 operational layers:\n\n• Foundation — stores rules, knowledge, and context\n• Strategy — plans, prioritizes, sets direction\n• Execution — takes action, produces outputs\n• Monitoring — tracks quality, flags issues\n• Growth — optimizes, experiments, expands\n• Innovation — scans for future signals\n\nAgents in Growth feed insights back to Strategy. Monitoring improves Execution. The system learns and improves over time through these feedback loops." },
    { tag: "Governance", title: "Human Stays in Control", body: "Every agent operates within strict boundaries defined by the Authorized Knowledge Layer (AKL):\n\n✓ CAN do autonomously: search, build profiles, draft reports, track metrics\n\n✗ CANNOT do without approval: send outreach, commit budget, sign contracts, publish externally\n\nEvery action is logged with a full audit trail. AI augments human decisions — never replaces them on critical matters." },
    { tag: "Customization", title: "Your System, Your Way", body: "You don't need to build the whole system at once. We design it based on your specific needs:\n\n• Add more agents to any layer within a domain\n• Create new domains inside existing Vepartments\n• Drag and drop agents between layers\n• Scale up departments that deliver value\n• Pause or remove what you don't need\n\nEvery organization is different. The AI department adapts to yours — not the other way around." },
  ],
  it: [
    { tag: "Il Nostro Workflow", title: "Trovare Problemi, Costruire Soluzioni", body: "Ogni azienda ha inefficienze nascoste — processi manuali, team disconnessi, decisioni prese senza dati sufficienti.\n\nIniziamo scoprendo dove la vostra azienda perde tempo ed energia. Mappiamo ogni workflow, identifichiamo i colli di bottiglia e individuiamo cosa può essere automatizzato.\n\nPoi progettiamo un dipartimento AI personalizzato attorno alle vostre reali esigenze — non uno strumento generico, ma un sistema che comprende come funziona davvero la vostra azienda." },
    { tag: "Come Lavoriamo", title: "Costruito Attorno alla Vostra Azienda", body: "Iniziamo analizzando le esigenze della vostra azienda — i processi, i punti critici e gli obiettivi. Poi progettiamo il dipartimento AI specificamente per la vostra organizzazione.\n\nNon serve implementare tutto in una volta. Iniziate con un Vepartment, dimostrate il valore, poi scalate. Aggiungete più domini o agenti man mano che le esigenze crescono.\n\nIl sistema è modulare per design — scalate in su o in giù in qualsiasi momento." },
    { tag: "Organizzazione", title: "La Vostra Azienda Potenziata dall'AI", body: "La vostra azienda diventa un'organizzazione potenziata dall'AI con dipartimenti virtuali chiamati Vepartment.\n\nOgni Vepartment gestisce una funzione aziendale principale — progettato attorno a ciò di cui la vostra azienda ha realmente bisogno." },
    { tag: "Vepartments", title: "Dipartimenti Virtuali", body: "Il Marketing gestisce l'engagement dei visitatori, l'intelligence sui trend e la distribuzione dei contenuti. Le Vendite gestiscono lo scouting globale dei fornitori e le partnership di talenti.\n\nAll'interno di ogni Vepartment ci sono i Domini — aree di focus specifiche con i propri team di agenti specializzati." },
    { tag: "Dentro un Dominio", title: "La Gerarchia del Dominio", body: "Ogni Dominio ha una gerarchia strutturata di agenti AI organizzati in 6 livelli operativi:\n\n• Fondazione — archivia regole, conoscenze e contesto\n• Strategia — pianifica, prioritizza, definisce la direzione\n• Esecuzione — agisce, produce output\n• Monitoraggio — monitora la qualità, segnala problemi\n• Crescita — ottimizza, sperimenta, espande\n• Innovazione — scansiona segnali futuri\n\nGli agenti nella Crescita inviano insight alla Strategia. Il Monitoraggio migliora l'Esecuzione. Il sistema impara e migliora nel tempo attraverso questi cicli di feedback." },
    { tag: "Governance", title: "L'Umano Mantiene il Controllo", body: "Ogni agente opera entro limiti rigorosi definiti dall'Authorized Knowledge Layer (AKL):\n\n✓ PUÒ fare autonomamente: cercare, costruire profili, redigere report, monitorare metriche\n\n✗ NON PUÒ fare senza approvazione: inviare comunicazioni, impegnare budget, firmare contratti, pubblicare esternamente\n\nOgni azione è registrata con un audit trail completo. L'AI potenzia le decisioni umane — non le sostituisce mai su questioni critiche." },
    { tag: "Personalizzazione", title: "Il Vostro Sistema, a Modo Vostro", body: "Non serve costruire tutto il sistema in una volta. Lo progettiamo in base alle vostre esigenze specifiche:\n\n• Aggiungete più agenti a qualsiasi livello di un dominio\n• Create nuovi domini dentro i Vepartment esistenti\n• Trascinate agenti tra i livelli\n• Scalate i dipartimenti che generano valore\n• Mettete in pausa o rimuovete ciò che non serve\n\nOgni organizzazione è diversa. Il dipartimento AI si adatta al vostro — non il contrario." },
  ],
};

// Demo UI translations
const DEMO_T: Record<string, Record<DemoLang, string>> = {
  demoLabel: { en: "Vepartment · Demo", it: "Vepartment · Demo" },
  virtualDept: { en: "Virtual Department", it: "Dipartimento Virtuale" },
  letsGoDeeper: { en: "Let's go deeper — explore the full system in action.", it: "Andiamo più a fondo — esplora il sistema completo in azione." },
  orgName: { en: "Organization Name", it: "Nome Organizzazione" },
  beginTour: { en: "Begin Tour", it: "Inizia il Tour" },
  next: { en: "Next", it: "Avanti" },
  previous: { en: "Previous", it: "Precedente" },
  back: { en: "Back", it: "Indietro" },
  skipIntro: { en: "Skip introduction →", it: "Salta introduzione →" },
  build: { en: "Build", it: "Costruisci" },
  buildDept: { en: "Build {name}'s AI Department", it: "Costruisci il Dipartimento AI di {name}" },
  selectDepts: { en: "Select which virtual departments to deploy.", it: "Seleziona quali dipartimenti virtuali attivare." },
  selectVepts: { en: "Select vepartments to deploy", it: "Seleziona vepartment da attivare" },
  activate: { en: "Activate", it: "Attiva" },
  activating: { en: "Activating...", it: "Attivazione..." },
  domains: { en: "domains", it: "domini" },
  agents: { en: "agents", it: "agenti" },
  vepartments: { en: "vepartments", it: "vepartment" },
  live: { en: "Live", it: "Attivo" },
  reset: { en: "Reset", it: "Reset" },
  startOver: { en: "Start Over", it: "Ricomincia" },
  clickAgent: { en: "Click on any agent to see what it can do", it: "Clicca su qualsiasi agente per vedere cosa può fare" },
  scrollZoom: { en: "Scroll to zoom · Drag to pan · Click domain to collapse/expand", it: "Scorri per zoom · Trascina per spostare · Clicca dominio per espandere" },
  operationalLayers: { en: "Operational Layers", it: "Livelli Operativi" },
  scanningBusiness: { en: "Scanning your business", it: "Analisi della tua azienda" },
  detected: { en: "detected", it: "rilevato" },
  weTransform: { en: "We turn each problem into an AI-powered solution", it: "Trasformiamo ogni problema in una soluzione AI" },
  addAgentsAnywhere: { en: "Add agents anywhere", it: "Aggiungi agenti ovunque" },
  unlimitedAgents: { en: "Unlimited agents", it: "Agenti illimitati" },
  perLayerDomain: { en: "per layer, per domain", it: "per livello, per dominio" },
  manualProcesses: { en: "Manual processes", it: "Processi manuali" },
  dataSilos: { en: "Data silos", it: "Silos di dati" },
  disconnectedTeams: { en: "Disconnected teams", it: "Team disconnessi" },
  slowDecisions: { en: "Slow decision-making", it: "Decisioni lente" },
  unstructuredWorkflows: { en: "Unstructured workflows", it: "Workflow destrutturati" },
  slowDecisionsLabel: { en: "Slow Decisions", it: "Decisioni Lente" },
  manualChains: { en: "Manual approval chains", it: "Catene di approvazione manuali" },
  dataSilosLabel: { en: "Data Silos", it: "Silos di Dati" },
  disconnectedSystems: { en: "Disconnected systems", it: "Sistemi disconnessi" },
  teamGaps: { en: "Team Gaps", it: "Gap tra Team" },
  noCrossDept: { en: "No cross-dept visibility", it: "Nessuna visibilità trasversale" },
  manualOutreach: { en: "Manual Outreach", it: "Outreach Manuale" },
  repetitiveTasks: { en: "Repetitive tasks", it: "Attività ripetitive" },
  missedTrends: { en: "Missed Trends", it: "Trend Mancati" },
  noScanning: { en: "No proactive scanning", it: "Nessuna scansione proattiva" },
  blindSpots: { en: "Blind Spots", it: "Punti Ciechi" },
  untrackedMetrics: { en: "Untracked metrics", it: "Metriche non monitorate" },
  currentState: { en: "Current state", it: "Stato attuale" },
};

// ─── Agent detail panel ───────────────────────────────────────────────
function AgentPanel({ agent, domainName, domainColor, onClose }: { agent: AgentDef; domainName: string; domainColor: string; onClose: () => void }) {
  const LI = agent.layerIcon;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="w-[480px] max-w-[95vw] max-h-[85vh] overflow-y-auto bg-surface-raised border border-border" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2"><div className="w-3 h-3" style={{ backgroundColor: agent.layerColor }} /><div><span className="text-[14px] font-sans font-medium text-foreground block">{agent.name}</span><span className="text-[10px] font-mono text-foreground-dim">{agent.code}</span></div></div>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors"><IconX size={14} /></button>
        </div>
        <div className="p-4 flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="border border-border-subtle bg-surface p-3"><span className="text-[9px] font-mono uppercase text-foreground-dim block mb-1">Status</span><div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-[#00E676]" /><span className="text-[12px] font-mono text-[#00E676]">Active</span></div></div>
            <div className="border border-border-subtle bg-surface p-3"><span className="text-[9px] font-mono uppercase text-foreground-dim block mb-1">Domain</span><span className="text-[12px] font-sans" style={{ color: domainColor }}>{domainName}</span></div>
            <div className="border border-border-subtle bg-surface p-3"><span className="text-[9px] font-mono uppercase text-foreground-dim block mb-1">Layer</span><div className="flex items-center gap-1"><LI size={11} style={{ color: agent.layerColor }} /><span className="text-[12px] font-mono" style={{ color: agent.layerColor }}>{agent.layer}</span></div></div>
          </div>
          <div className="border p-3" style={{ borderColor: `${agent.layerColor}30` }}><p className="text-[12px] font-sans text-foreground-muted leading-relaxed">{agent.description}</p></div>
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-[9px] font-mono uppercase text-[#00E676] block mb-2"><IconCheck size={10} className="inline" /> Can Do</span>{agent.canDo.map((c, i) => (<div key={i} className="flex items-start gap-1.5 px-2 py-1 bg-[#00E676]/5 border border-[#00E676]/10 mb-1"><IconCheck size={10} className="text-[#00E676] shrink-0 mt-0.5" /><span className="text-[10px] font-mono text-foreground-muted">{c}</span></div>))}</div>
            <div><span className="text-[9px] font-mono uppercase text-[#EF4444] block mb-2"><IconX size={10} className="inline" /> Cannot Do</span>{agent.cannotDo.map((c, i) => (<div key={i} className="flex items-start gap-1.5 px-2 py-1 bg-[#EF4444]/5 border border-[#EF4444]/10 mb-1"><IconX size={10} className="text-[#EF4444] shrink-0 mt-0.5" /><span className="text-[10px] font-mono text-foreground-muted">{c}</span></div>))}</div>
          </div>
          <div><span className="text-[9px] font-mono uppercase text-foreground-dim block mb-2">Outputs</span><div className="flex flex-wrap gap-1">{agent.outputs.map((o, i) => (<span key={i} className="px-2 py-1 text-[10px] font-mono text-foreground-muted bg-surface border border-border-subtle">{o}</span>))}</div></div>
        </div>
      </div>
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────
export default function DemoPage() {
  const [demoLang, setDemoLang] = useState<DemoLang>("en");
  const [phase, setPhase] = useState<"intro" | "build" | "live">("intro");
  const [introStep, setIntroStep] = useState(0);
  const [orgName, setOrgName] = useState("Ratti S.p.A.");
  const [named, setNamed] = useState(true);
  const dt = (key: string) => DEMO_T[key]?.[demoLang] || key;
  const SLIDES = SLIDES_I18N[demoLang];
  const [selectedVepts, setSelectedVepts] = useState<string[]>([]);
  const [activating, setActivating] = useState(false);
  const [activatedCount, setActivatedCount] = useState(0);
  const [agentDetail, setAgentDetail] = useState<{ agent: AgentDef; domain: string; domainColor: string } | null>(null);
  const [expandedDomains, setExpandedDomains] = useState<Set<string>>(new Set());
  const [showHint, setShowHint] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);

  // Responsive visual scaling
  const [visualScale, setVisualScale] = useState(1);
  useEffect(() => {
    const update = () => setVisualScale(Math.min(1, window.innerWidth / 900));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Canvas
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });

  useEffect(() => { if (!named) inputRef.current?.focus(); }, [named]);

  const selData = VEPARTMENTS.filter((v) => selectedVepts.includes(v.code));
  const totalDom = selData.reduce((s, v) => s + v.domains.length, 0);
  const totalAg = selData.reduce((s, v) => s + v.domains.reduce((ds, d) => ds + d.agents.length, 0), 0);

  const toggleVept = (c: string) => setSelectedVepts((p) => p.includes(c) ? p.filter((x) => x !== c) : [...p, c]);
  const toggleExp = (k: string) => setExpandedDomains((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const handleActivate = () => {
    setActivating(true); setActivatedCount(0); let c = 0;
    const t = setInterval(() => { c++; setActivatedCount(c); if (c >= totalDom) { clearInterval(t); setTimeout(() => { setActivating(false); /* Auto-expand all domains */ const allKeys = new Set<string>(); selData.forEach((v) => v.domains.forEach((d) => allKeys.add(`${v.code}:${d.code}`))); setExpandedDomains(allKeys); setPhase("live"); }, 600); } }, 500);
  };

  const handleWheel = useCallback((e: React.WheelEvent) => { e.preventDefault(); setZoom((z) => Math.max(0.3, Math.min(3, z - e.deltaY * 0.001))); }, []);
  const handlePtrDown = useCallback((e: React.PointerEvent) => { if (e.button !== 0) return; setDragging(true); dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }; (e.target as HTMLElement).setPointerCapture(e.pointerId); }, [pan]);
  const handlePtrMove = useCallback((e: React.PointerEvent) => { if (!dragging) return; setPan({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y }); }, [dragging]);
  const handlePtrUp = useCallback(() => setDragging(false), []);

  // ── Intro visual — single continuous chart that zooms deeper ──────────
  const exDomain = VEPARTMENTS[0].domains[0]; // CX
  const exAgent = exDomain.agents[4]; // Welcome & Tour Guide
  const renderIntroVisual = () => {
    // Progressive zoom: each step goes deeper
    const transforms = [
      "scale(0.7) translateY(50px)",    // 0: workflow process flow
      "scale(0.75) translateY(40px)",   // 1: wide — process flow + org
      "scale(0.85) translateY(20px)",   // 2: org + vepartment names
      "scale(1) translateY(0px)",       // 3: vepartments + domains
      "scale(1.2) translateY(-40px)",   // 4: deep — domain agents
      "scale(1.35) translateY(-80px)",  // 5: deeper — governance
      "scale(0.8) translateY(30px)",    // 6: pull back — customization overlay
    ];

    return (
      <div className="w-full h-full relative overflow-hidden bg-background">
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.05]"><defs><pattern id="ig" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#F0F0F2" strokeWidth="0.3" /></pattern></defs><rect width="100%" height="100%" fill="url(#ig)" /></svg>

        <div className="absolute inset-0 flex items-center justify-center">
          <div className="transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ transform: `${transforms[introStep]} scale(${visualScale})`, transformOrigin: "center center" }}>
            <div className="flex flex-col items-center">

              {/* ── STEP 0: Problem Discovery Diagram ─────────────────── */}
              <div className={cn("transition-all duration-600", introStep === 0 ? "opacity-100" : "opacity-0 h-0 overflow-hidden")}>
                <div className="relative" style={{ width: 700, height: 480 }}>

                  {/* Scanning overlay */}
                  <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    <div className="absolute left-0 right-0 h-[2px] bg-[#00E676]/40 demo-scan-line" style={{ boxShadow: "0 0 20px #00E676, 0 0 60px #00E676/20" }} />
                  </div>

                  {/* Center — Business node */}
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-2 border-[#D0D0D4] bg-white px-8 py-5 flex items-center gap-3 z-10 demo-fade-left" style={{ animationDelay: "0ms" }}>
                    <IconBuilding size={28} className="text-[#3A3A42]" />
                    <div>
                      <span className="text-[16px] font-sans font-medium text-[#1A1A1F] block">{orgName}</span>
                      <span className="text-[11px] font-mono text-[#71717A]">{dt("currentState")}</span>
                    </div>
                  </div>

                  {/* Problem nodes radiating from center */}
                  {[
                    { icon: IconClock, label: dt("slowDecisionsLabel"), desc: dt("manualChains"), x: 80, y: 60, delay: 300 },
                    { icon: IconDatabase, label: dt("dataSilosLabel"), desc: dt("disconnectedSystems"), x: 480, y: 40, delay: 500 },
                    { icon: IconUsers, label: dt("teamGaps"), desc: dt("noCrossDept"), x: 520, y: 320, delay: 700 },
                    { icon: IconMail, label: dt("manualOutreach"), desc: dt("repetitiveTasks"), x: 50, y: 340, delay: 900 },
                    { icon: IconTrendingDown, label: dt("missedTrends"), desc: dt("noScanning"), x: 270, y: 10, delay: 400 },
                    { icon: IconSearch, label: dt("blindSpots"), desc: dt("untrackedMetrics"), x: 370, y: 400, delay: 800 },
                  ].map((node, i) => (
                    <React.Fragment key={i}>
                      {/* Connection line (SVG) */}
                      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
                        <line
                          x1={350} y1={240}
                          x2={node.x + 70} y2={node.y + 35}
                          stroke="#EF4444" strokeWidth="1" strokeDasharray="6 4"
                          className="demo-line-draw" style={{ animationDelay: `${node.delay}ms` }}
                        />
                      </svg>
                      {/* Problem card */}
                      <div
                        className="absolute border border-[#EF4444]/40 bg-white p-3 flex items-start gap-2.5 demo-fade-left"
                        style={{ left: node.x, top: node.y, width: 160, animationDelay: `${node.delay}ms` }}
                      >
                        <div className="w-8 h-8 border border-[#EF4444]/20 bg-[#FEF2F2] flex items-center justify-center shrink-0">
                          <node.icon size={16} className="text-[#EF4444]" />
                        </div>
                        <div>
                          <span className="text-[12px] font-sans font-medium text-[#1A1A1F] block leading-tight">{node.label}</span>
                          <span className="text-[10px] font-mono text-[#71717A]">{node.desc}</span>
                        </div>
                        <div className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#F59E0B] animate-pulse" />
                      </div>
                    </React.Fragment>
                  ))}

                </div>
              </div>

              {/* ── STEP 1: "Built Around Your Business" — simple animated flow ── */}
              <div className={cn("transition-all duration-600", introStep === 1 ? "opacity-100" : "opacity-0 h-0 overflow-hidden")}>
                <div className="flex flex-col items-center w-[min(600px,90vw)]">

                  {/* Business box */}
                  <div className="border-2 border-[#D0D0D4] bg-white px-10 py-5 flex items-center gap-4 demo-slide-up" style={{ animationDelay: "0ms" }}>
                    <IconBuilding size={28} className="text-[#3A3A42]" />
                    <span className="text-[18px] font-sans font-medium text-[#1A1A1F]">{orgName}</span>
                  </div>

                  {/* Animated connecting line */}
                  <div className="w-px h-12 bg-[#D0D0D4] demo-line-draw" style={{ animationDelay: "300ms" }} />

                  {/* Analyze step */}
                  <div className="w-full border border-[#D0D0D4] bg-white p-5 demo-slide-up" style={{ animationDelay: "400ms" }}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-7 h-7 bg-[#F0F0F2] border border-[#D0D0D4] flex items-center justify-center">
                        <IconSearch size={15} className="text-[#3A3A42]" />
                      </div>
                      <span className="text-[14px] font-sans font-medium text-[#1A1A1F]">We analyze your needs</span>
                    </div>
                    <div className="flex gap-3 ml-10">
                      {["Processes", "Pain points", "Goals"].map((t, i) => (
                        <span key={i} className="px-3 py-1.5 text-[11px] font-mono text-[#3A3A42] bg-[#F5F5F7] border border-[#E8E8EC] demo-float-up" style={{ animationDelay: `${600 + i * 120}ms` }}>{t}</span>
                      ))}
                    </div>
                  </div>

                  <div className="w-px h-8 bg-[#D0D0D4] demo-line-draw" style={{ animationDelay: "900ms" }} />

                  {/* Design step — modular blocks assembling */}
                  <div className="w-full border border-[#D0D0D4] bg-white p-5 demo-slide-up" style={{ animationDelay: "1000ms" }}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-7 h-7 bg-[#F0F0F2] border border-[#D0D0D4] flex items-center justify-center">
                        <IconBoxes size={15} className="text-[#3A3A42]" />
                      </div>
                      <span className="text-[14px] font-sans font-medium text-[#1A1A1F]">We design your AI department</span>
                    </div>
                    {/* Animated modular grid */}
                    <div className="ml-10 grid grid-cols-3 gap-2">
                      {[
                        { label: "Vepartment", sub: "Department" },
                        { label: "Domain", sub: "Focus area" },
                        { label: "Agents", sub: "AI workers" },
                        { label: "Rules", sub: "Governance" },
                        { label: "Layers", sub: "Structure" },
                        { label: "Outputs", sub: "Results" },
                      ].map((block, i) => (
                        <div key={i} className="border border-[#E8E8EC] bg-[#FAFAFA] p-2.5 demo-float-up" style={{ animationDelay: `${1200 + i * 100}ms` }}>
                          <span className="text-[11px] font-sans font-medium text-[#1A1A1F] block">{block.label}</span>
                          <span className="text-[9px] font-mono text-[#9090A0]">{block.sub}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="w-px h-8 bg-[#D0D0D4] demo-line-draw" style={{ animationDelay: "1800ms" }} />

                  {/* Scale step — expanding bar */}
                  <div className="w-full border border-[#D0D0D4] bg-white p-5 demo-slide-up" style={{ animationDelay: "1900ms" }}>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-7 h-7 bg-[#F0F0F2] border border-[#D0D0D4] flex items-center justify-center">
                        <IconRocket size={15} className="text-[#3A3A42]" />
                      </div>
                      <span className="text-[14px] font-sans font-medium text-[#1A1A1F]">Start small, scale anytime</span>
                    </div>
                    {/* Animated growing bar */}
                    <div className="ml-10 flex items-center gap-3">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <div
                            key={n}
                            className="h-8 bg-[#E8E8EC] demo-float-up"
                            style={{
                              width: 20 + n * 12,
                              animationDelay: `${2100 + n * 150}ms`,
                              backgroundColor: n <= 2 ? "#3A3A42" : "#E8E8EC",
                            }}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] font-mono text-[#9090A0] demo-fade-left" style={{ animationDelay: "2900ms" }}>+ add more as you grow</span>
                    </div>
                  </div>

                </div>
              </div>

              {/* ── STEP 2+: Org root ─────────────────────────────────── */}
              <div className={cn("transition-all duration-500", introStep <= 1 ? "opacity-0 h-0 overflow-hidden" : "opacity-100")}>
                <div className={cn("border-2 bg-white px-8 py-4 flex items-center gap-4 transition-all duration-500", introStep <= 2 ? "border-[#00E676]" : "border-[#D0D0D4]")}>
                  <IconBuilding size={24} className="text-[#00A86B]" />
                  <span className="text-[18px] font-sans font-medium text-[#1A1A1F]">{orgName}</span>
                  {introStep <= 2 && <div className="w-2.5 h-2.5 bg-[#00E676] animate-pulse ml-2" />}
                </div>
                <div className="w-px h-8 bg-[#00E676]/20 mx-auto" />
              </div>

              {/* Vepartment boxes — visible from step 1+ */}
              <div className={cn("flex gap-12 transition-all duration-500", introStep >= 2 ? "opacity-100" : "opacity-0 h-0 overflow-hidden")}>
                {VEPARTMENTS.map((v) => {
                  const VI = v.icon;
                  const isTarget = v.code === "MKT";
                  const showDomains = introStep >= 3;
                  const faded = introStep >= 4 && !isTarget;

                  return (
                    <div key={v.code} className={cn("border-2 p-6 flex flex-col transition-all duration-500", faded ? "opacity-20" : "opacity-100", showDomains ? "w-[380px]" : "w-auto")} style={{ borderColor: `${v.color}80`, backgroundColor: "#FFFFFF" }}>
                      <div className="flex items-center gap-3 mb-3">
                        <VI size={22} style={{ color: v.color }} />
                        <span className="text-[16px] font-sans font-medium text-[#1A1A1F]">{v.name}</span>
                        {showDomains && <div className="w-2 h-2 ml-auto" style={{ backgroundColor: v.color }} />}
                      </div>

                      {/* Domains — visible from step 2+ */}
                      {showDomains && (
                        <div className="flex flex-col gap-2">
                          {v.domains.map((d) => {
                            const isDomainTarget = isTarget && d.code === "CX";
                            const domainFaded = introStep >= 4 && !isDomainTarget;
                            return (
                              <div key={d.code} className={cn("border p-3 transition-all duration-500", isDomainTarget && introStep >= 4 ? "border-[#00C853] bg-[#E8F5E9]" : "border-[#D0D0D4] bg-[#F5F5F7]", domainFaded ? "opacity-20" : "opacity-100")}>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5"><IconLayers size={13} className="text-[#71717A]" /><span className="text-[13px] font-sans font-medium text-[#1A1A1F]">{d.name}</span></div>
                                  <span className="text-[11px] font-mono text-[#71717A]">{d.agents.length}</span>
                                </div>

                                {/* Agents inside target domain — visible from step 4+ */}
                                {isDomainTarget && introStep >= 4 && (
                                  <div className="mt-3 flex flex-col gap-1">
                                    {d.agents.map((a, ai) => {
                                      const isAgentTarget = a.code === exAgent.code;
                                      const agentFaded = introStep >= 5 && !isAgentTarget;
                                      return (
                                        <div key={a.code} className={cn("flex items-center gap-2 px-3 py-1.5 transition-all duration-500", isAgentTarget && introStep >= 5 ? "bg-[#E8F5E9] border border-[#00C853]/30" : "border border-transparent", agentFaded ? "opacity-20" : "opacity-100")} style={{ animationDelay: `${ai * 60}ms` }}>
                                          <div className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: a.layerColor }} />
                                          <span className="text-[12px] font-sans text-[#3A3A42] truncate">{a.name}</span>
                                          <span className="text-[10px] font-mono ml-auto shrink-0" style={{ color: a.layerColor }}>{a.layer}</span>
                                        </div>
                                      );
                                    })}
                                    {/* Feedback loops */}
                                    <div className="flex gap-1.5 mt-2">
                                      <span className="text-[10px] font-mono px-2 py-1 border border-[#00C853]/20 bg-[#E8F5E9]"><span style={{ color: "#2E7D32" }}>Growth</span><span className="text-[#00A86B]"> ↻ </span><span style={{ color: "#1565C0" }}>Strategy</span></span>
                                    </div>
                                  </div>
                                )}

                                {/* Governance detail — visible at step 5, below target agent */}
                                {isDomainTarget && introStep >= 5 && (
                                  <div className="mt-3 border border-[#00C853]/30 bg-[#F0FFF4] p-3">
                                    <div className="flex items-center gap-1.5 mb-2"><IconShieldCheck size={14} className="text-[#00A86B]" /><span className="text-[11px] font-mono text-[#00A86B] uppercase">Governance</span></div>
                                    <div className="grid grid-cols-2 gap-2">
                                      <div className="flex items-center gap-1.5 px-2 py-1 bg-[#E8F5E9]"><IconCheck size={12} className="text-[#2E7D32]" /><span className="text-[11px] font-sans text-[#3A3A42]">Search & draft</span></div>
                                      <div className="flex items-center gap-1.5 px-2 py-1 bg-[#FEF2F2]"><IconX size={12} className="text-[#DC2626]" /><span className="text-[11px] font-sans text-[#3A3A42]">Send & commit</span></div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Customization overlay — visible at step 6 */}
              {introStep === 6 && (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:gap-4">
                  {[
                    { icon: IconPlus, label: "Add agents", color: "#00E676" },
                    { icon: IconLayers, label: "New domains", color: "#7B9EB8" },
                    { icon: IconBoxes, label: "Scale up/down", color: "#E879F9" },
                  ].map((item, i) => (
                    <div key={i} className="border border-[#D0D0D4] bg-white px-5 py-3 flex items-center gap-3 demo-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
                      <item.icon size={18} style={{ color: item.color }} />
                      <span className="text-[13px] font-sans text-[#3A3A42]">{item.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // ── Intro phase: sidebar + visual ───────────────────────────────────
  if (phase === "intro") {
    const slide = SLIDES[introStep];

    if (!named) {
      return (
        <div className="w-screen h-screen bg-background flex items-center justify-center">
          <div className="flex flex-col items-center gap-8 md:gap-10 max-w-[460px] w-full px-4 md:px-6 demo-fade-in">
            <div className="w-16 h-16 border-2 border-border flex items-center justify-center"><IconBuilding size={24} className="text-[#00E676]" /></div>
            <div className="text-center"><h1 className="text-[22px] font-sans font-medium text-foreground mb-2">Ratti — {dt("virtualDept")}</h1><p className="text-[13px] font-sans text-foreground-muted">{dt("letsGoDeeper")}</p></div>
            <div className="w-full flex flex-col gap-2">
              <label className="text-[10px] font-mono uppercase tracking-[0.12em] text-foreground-dim">Organization Name</label>
              <div className="flex gap-2">
                <input ref={inputRef} type="text" value={orgName} onChange={(e) => setOrgName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && orgName.trim() && setNamed(true)} placeholder="e.g. Ratti S.p.A." className="flex-1 h-12 bg-surface border border-border px-4 text-[15px] font-sans text-foreground placeholder:text-foreground-dim focus:border-[#00E676] focus:outline-none transition-colors" />
                <button onClick={() => orgName.trim() && setNamed(true)} disabled={!orgName.trim()} className={cn("h-12 px-6 flex items-center gap-2 text-[12px] font-mono uppercase tracking-[0.08em] border transition-colors", orgName.trim() ? "text-[#00E676] border-[#00E676] hover:bg-[#00E676]/10" : "text-foreground-dim border-border cursor-not-allowed")}>{dt("beginTour")} <IconArrowRight size={14} /></button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="w-screen h-screen bg-background flex flex-col md:flex-row overflow-hidden">
        {/* Left sidebar */}
        <div className="w-full md:w-[360px] shrink-0 border-b md:border-b-0 md:border-r border-border flex flex-col bg-surface-raised max-h-[50vh] md:max-h-none">
          {/* Header */}
          <div className="h-12 border-b border-border flex items-center justify-between px-5">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-[#00E676]" />
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-foreground-muted">{dt("demoLabel")}</span>
            </div>
            <div className="flex border border-border">
              <button onClick={() => setDemoLang("en")} className={cn("px-2 py-1 font-mono text-[10px] transition-colors", demoLang === "en" ? "bg-surface text-foreground" : "text-foreground-dim")}>EN</button>
              <button onClick={() => setDemoLang("it")} className={cn("px-2 py-1 font-mono text-[10px] transition-colors", demoLang === "it" ? "bg-surface text-foreground" : "text-foreground-dim")}>IT</button>
            </div>
          </div>

          {/* Slide content */}
          <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col gap-6" key={introStep}>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#00E676]/60 block mb-2">{slide.tag}</span>
              <h2 className="text-[22px] font-sans font-medium text-foreground mb-4 leading-tight demo-slide-up">{slide.title}</h2>
              {slide.body.split("\n\n").map((p, i) => (
                <p key={i} className="text-[13px] font-sans text-foreground-muted leading-relaxed mb-3 demo-slide-up" style={{ animationDelay: `${(i + 1) * 100}ms` }}>{p}</p>
              ))}
            </div>

            {/* Unlimited agents animation — step 6 (Customization) */}
            {introStep === 6 && (
              <div className="flex flex-col gap-3 demo-slide-up" style={{ animationDelay: "400ms" }}>
                <span className="text-[9px] font-mono uppercase tracking-[0.12em] text-foreground-dim">Add agents anywhere</span>
                <div className="border border-border bg-surface p-3">
                  {[
                    { layer: "Foundation", color: "#8C90A0", agents: ["Knowledge Base", "Data Store", "Rules Engine"], delay: 0 },
                    { layer: "Strategy", color: "#7B9EB8", agents: ["Planner", "Prioritizer"], delay: 200 },
                    { layer: "Execution", color: "#B89560", agents: ["Scanner", "Publisher", "Coordinator"], delay: 400 },
                    { layer: "Monitoring", color: "#5FA89A", agents: ["Tracker", "Auditor"], delay: 600 },
                    { layer: "Growth", color: "#7BA680", agents: ["Optimizer", "Experimenter"], delay: 800 },
                    { layer: "Innovation", color: "#9E87B5", agents: ["Radar", "Explorer"], delay: 1000 },
                  ].map((row, ri) => (
                    <div key={ri} className="mb-2 last:mb-0 demo-fade-left" style={{ animationDelay: `${500 + row.delay}ms` }}>
                      <div className="flex items-center gap-1.5 mb-1">
                        <div className="w-2 h-2" style={{ backgroundColor: row.color }} />
                        <span className="text-[10px] font-mono uppercase" style={{ color: row.color }}>{row.layer}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 ml-3.5">
                        {row.agents.map((a, ai) => (
                          <span key={ai} className="px-2 py-0.5 text-[10px] font-mono text-foreground-muted border border-border-subtle bg-background demo-float-up" style={{ animationDelay: `${600 + row.delay + ai * 120}ms` }}>{a}</span>
                        ))}
                        <span className="px-2 py-0.5 text-[10px] font-mono text-[#00E676] border border-[#00E676]/30 bg-[#00E676]/5 demo-float-up flex items-center gap-1" style={{ animationDelay: `${600 + row.delay + row.agents.length * 120}ms` }}>
                          <IconPlus size={8} /> Add
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-3 demo-fade-left" style={{ animationDelay: "1800ms" }}>
                  <div className="flex items-center gap-1 text-[#00E676]">
                    <IconZap size={14} />
                    <span className="text-[12px] font-mono font-medium">Unlimited agents</span>
                  </div>
                  <span className="text-[11px] font-sans text-foreground-dim">per layer, per domain</span>
                </div>
              </div>
            )}

            {/* Layer legend at step 4+ */}
            {introStep >= 4 && introStep <= 5 && (
              <div className="flex flex-col gap-1 demo-slide-up" style={{ animationDelay: "300ms" }}>
                <span className="text-[9px] font-mono uppercase text-foreground-dim mb-1">Operational Layers</span>
                {LAYERS.map((l) => (
                  <div key={l.key} className="flex items-center gap-2 py-1">
                    <div className="w-2.5 h-2.5" style={{ backgroundColor: l.color }} />
                    <span className="text-[11px] font-mono" style={{ color: l.color }}>{l.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="border-t border-border p-5 flex flex-col gap-3">
            {/* Dots */}
            <div className="flex items-center gap-1.5 justify-center">
              {SLIDES.map((_, i) => (
                <button key={i} onClick={() => setIntroStep(i)} className={cn("h-1.5 transition-all", i === introStep ? "w-6 bg-[#00E676]" : i < introStep ? "w-3 bg-[#00E676]/40" : "w-3 bg-border")} />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => introStep > 0 ? setIntroStep((p) => p - 1) : setNamed(false)} className="flex-1 h-10 text-[11px] font-mono uppercase tracking-[0.08em] text-foreground-dim border border-border hover:text-foreground-muted transition-colors">{introStep === 0 ? dt("back") : dt("previous")}</button>
              {introStep < SLIDES.length - 1 ? (
                <button onClick={() => setIntroStep((p) => p + 1)} className="flex-1 h-10 flex items-center justify-center gap-2 text-[11px] font-mono uppercase tracking-[0.08em] border text-[#00E676] border-[#00E676] hover:bg-[#00E676]/10 transition-colors">{dt("next")} <IconArrowRight size={12} /></button>
              ) : (
                <button onClick={() => setPhase("build")} className="flex-1 h-10 flex items-center justify-center gap-2 text-[11px] font-mono uppercase tracking-[0.08em] border text-[#00E676] border-[#00E676] hover:bg-[#00E676]/10 transition-colors">{dt("build")} <IconArrowRight size={12} /></button>
              )}
            </div>
            <button onClick={() => setPhase("build")} className="text-[10px] font-mono text-foreground-dim hover:text-foreground-muted text-center transition-colors">{dt("skipIntro")}</button>
          </div>
        </div>

        {/* Right: interactive visual */}
        <div className="flex-1 relative min-h-[300px]">
          {renderIntroVisual()}
          {/* Breadcrumb overlay */}
          <div className="absolute top-2 left-2 md:top-4 md:left-4 flex items-center gap-1.5 text-[10px] font-mono text-foreground-dim bg-surface/80 px-2 md:px-3 py-1.5 border border-border-subtle">
            {introStep === 0 && <span className="text-[#00E676]">Workflow</span>}
            {introStep >= 1 && <span className={introStep <= 1 ? "text-[#00E676]" : ""}>{orgName}</span>}
            {introStep >= 2 && <><IconChevronRight size={10} /><span className={introStep === 2 ? "text-[#00E676]" : ""}>Vepartments</span></>}
            {introStep >= 3 && <><IconChevronRight size={10} /><span className={introStep === 3 ? "text-[#00E676]" : ""}>Domains</span></>}
            {introStep >= 4 && <><IconChevronRight size={10} /><span className="text-[#00E676]">Agents</span></>}
          </div>
        </div>
      </div>
    );
  }

  // ── Build phase: select vepartments + activate ──────────────────────
  if (phase === "build") {
    return (
      <div className="w-screen h-screen bg-background flex flex-col overflow-hidden">
        <header className="min-h-[48px] shrink-0 border-b border-border flex flex-wrap items-center justify-between px-3 md:px-5 gap-2 py-2 md:py-0">
          <div className="flex items-center gap-3"><div className="w-2 h-2 bg-[#00E676]" /><span className="text-[10px] font-mono uppercase tracking-[0.12em] text-foreground-muted">Vepartment · {orgName}</span></div>
          <span className="text-[10px] font-mono text-foreground-dim">{selectedVepts.length > 0 ? `${selectedVepts.length} vepartments · ${totalDom} domains · ${totalAg} agents` : "Select vepartments to deploy"}</span>
        </header>
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[700px] mx-auto px-4 md:px-6 py-6 md:py-10 flex flex-col gap-6 md:gap-8">
            <div className="text-center">
              <h2 className="text-[20px] font-sans font-medium text-foreground mb-2">Build {orgName}&apos;s AI Department</h2>
              <p className="text-[12px] font-sans text-foreground-muted">Select which virtual departments to deploy.</p>
            </div>
            <div className="flex flex-col gap-3">
              {VEPARTMENTS.map((v) => {
                const sel = selectedVepts.includes(v.code); const VI = v.icon;
                return (
                  <div key={v.code} className={cn("border transition-all", sel ? "border-[#00E676] bg-[#00E676]/5" : "border-border bg-surface-raised")}>
                    <button onClick={() => toggleVept(v.code)} className="w-full flex items-center gap-4 p-5 text-left">
                      <VI size={24} style={{ color: sel ? v.color : undefined }} className={sel ? "" : "text-foreground-muted"} />
                      <div className="flex-1"><div className="flex items-center gap-2 mb-1"><span className={cn("text-[15px] font-sans font-medium", sel ? "text-foreground" : "text-foreground-muted")}>{v.name}</span><span className="text-[10px] font-mono text-foreground-dim">{v.code}</span></div><p className="text-[12px] font-sans text-foreground-dim">{v.description}</p></div>
                      <span className="text-[10px] font-mono text-foreground-dim shrink-0">{v.domains.length} domains</span>
                      {sel ? <IconCheck size={18} className="text-[#00E676] shrink-0" /> : <div className="w-5 h-5 border border-border shrink-0" />}
                    </button>
                    {sel && (
                      <div className="border-t border-border-subtle px-3 md:px-5 pb-4 pt-3 flex flex-wrap gap-2">
                        {v.domains.map((d) => (<span key={d.code} className="flex items-center gap-1.5 px-2 md:px-3 py-1.5 bg-surface border border-border-subtle"><IconLayers size={12} className="text-foreground-dim" /><span className="text-[11px] font-mono text-foreground-muted">{d.name}</span><span className="text-[9px] font-mono text-foreground-dim">{d.agents.length}</span></span>))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Activate */}
            {selectedVepts.length > 0 && (
              activating ? (
                <div className="flex flex-col items-center gap-3"><div className="flex items-center gap-3"><IconLoader size={16} className="text-[#00E676] animate-spin" /><span className="text-[12px] font-mono text-foreground-muted">Activating... {activatedCount}/{totalDom}</span></div><div className="w-64 h-1 bg-border overflow-hidden"><div className="h-full bg-[#00E676] transition-all duration-300" style={{ width: `${(activatedCount / totalDom) * 100}%` }} /></div></div>
              ) : (
                <div className="flex justify-center"><button onClick={handleActivate} className="h-12 px-10 flex items-center gap-2 text-[12px] font-mono uppercase tracking-[0.08em] border text-[#00E676] border-[#00E676] hover:bg-[#00E676]/10 transition-colors"><IconPlay size={14} /> Activate {orgName}</button></div>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Live: interactive tree chart ────────────────────────────────────
  return (
    <div className="w-screen h-screen bg-background flex flex-col overflow-hidden">
      {/* Toolbar */}
      <div className="min-h-[48px] shrink-0 border-b border-border flex flex-wrap items-center justify-between px-3 md:px-5 gap-2 py-2 md:py-0">
        <div className="flex items-center gap-2 md:gap-4 flex-wrap">
          <div className="flex items-center gap-2"><div className="w-2 h-2 bg-[#00E676] animate-pulse" /><span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[#00E676]">Live</span></div>
          <span className="text-[14px] font-sans font-medium text-foreground">{orgName}</span>
          <span className="text-[10px] font-mono text-foreground-dim hidden sm:inline">{selectedVepts.length} vepartments · {totalDom} domains · {totalAg} agents</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="hidden md:flex items-center gap-1 mr-3">{LAYERS.map((l) => (<div key={l.key} className="w-2 h-2" style={{ backgroundColor: l.color }} title={l.name} />))}</div>
          <button onClick={() => setZoom((z) => Math.min(3, z + 0.2))} className="w-8 h-8 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors"><IconPlus size={14} /></button>
          <span className="text-[10px] font-mono text-foreground-dim w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((z) => Math.max(0.3, z - 0.2))} className="w-8 h-8 flex items-center justify-center border border-border text-foreground-dim hover:text-foreground transition-colors"><IconMinus size={14} /></button>
          <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="h-8 px-3 border border-border text-[10px] font-mono text-foreground-dim hover:text-foreground transition-colors">Reset</button>
          <div className="w-px h-5 bg-border mx-1 hidden md:block" />
          <button onClick={() => { setPhase("intro"); setIntroStep(0); setSelectedVepts([]); setActivatedCount(0); setExpandedDomains(new Set()); setZoom(1); setPan({ x: 0, y: 0 }); }} className="h-8 px-3 border border-border text-[10px] font-mono text-foreground-dim hover:text-foreground transition-colors">Start Over</button>
        </div>
      </div>

      {/* Canvas */}
      <div className={cn("flex-1 overflow-hidden relative", dragging ? "cursor-grabbing" : "cursor-grab")} onWheel={handleWheel} onPointerDown={handlePtrDown} onPointerMove={handlePtrMove} onPointerUp={handlePtrUp}>
        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.04]"><defs><pattern id="cg" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M 30 0 L 0 0 0 30" fill="none" stroke="#F0F0F2" strokeWidth="0.5" /></pattern></defs><rect width="100%" height="100%" fill="url(#cg)" /></svg>

        <div className="transition-transform duration-150 ease-out" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "top center", padding: "60px" }}>
          <div className="flex flex-col items-center">
            {/* Org */}
            <div className="border-2 border-[#00E676] bg-surface px-8 py-4 flex items-center gap-3">
              <IconBuilding size={22} className="text-[#00E676]" />
              <div><span className="text-[10px] font-mono uppercase tracking-[0.12em] text-foreground-dim block">Organization</span><span className="text-[18px] font-sans font-medium text-foreground">{orgName}</span></div>
              <div className="w-2.5 h-2.5 bg-[#00E676] ml-3 animate-pulse" />
            </div>
            <div className="w-px h-14 bg-[#00E676]/30" />
            {selData.length > 1 && <div className="h-px bg-[#00E676]/20" style={{ width: selData.reduce((s, v) => s + Math.max(480, v.domains.length * 300), 0) + 160 }} />}

            {/* Vepartments */}
            <div className="flex gap-40 items-start">
              {selData.map((v) => {
                const VI = v.icon;
                return (
                  <div key={v.code} className="flex flex-col items-center" style={{ width: Math.max(480, v.domains.length * 300) }}>
                    <div className="w-px h-10 bg-[#00E676]/20" />
                    <div className="w-full border-2 bg-surface-raised p-5" style={{ borderColor: `${v.color}60` }}>
                      <div className="flex items-center gap-2 mb-1"><VI size={18} style={{ color: v.color }} /><span className="text-[14px] font-sans font-medium text-foreground">{v.name}</span><span className="text-[10px] font-mono text-foreground-dim ml-auto">{v.code}</span><div className="w-2 h-2" style={{ backgroundColor: v.color }} /></div>
                      <span className="text-[9px] font-mono text-foreground-dim">{v.domains.length} domains · {v.domains.reduce((s, d) => s + d.agents.length, 0)} agents</span>
                    </div>
                    <div className="w-px h-10" style={{ backgroundColor: `${v.color}30` }} />
                    {v.domains.length > 1 && <div className="h-px" style={{ backgroundColor: `${v.color}20`, width: v.domains.length * 290 }} />}

                    <div className="flex gap-6 items-start">
                      {v.domains.map((d) => {
                        const dk = `${v.code}:${d.code}`;
                        const exp = expandedDomains.has(dk);
                        const groups = LAYERS.map((l) => ({ ...l, agents: d.agents.filter((a) => a.layer === l.name) })).filter((g) => g.agents.length > 0);
                        return (
                          <div key={d.code} className="flex flex-col items-center" style={{ width: 270 }}>
                            <div className="w-px h-8" style={{ backgroundColor: `${v.color}20` }} />
                            <div className="w-full border border-border bg-surface-raised">
                              <button onClick={(e) => { e.stopPropagation(); toggleExp(dk); }} className="w-full flex items-center justify-between p-3 text-left hover:bg-surface/50 transition-colors">
                                <div className="flex items-center gap-2"><IconLayers size={14} className="text-foreground-muted" /><div><span className="text-[12px] font-sans font-medium text-foreground block">{d.name}</span><span className="text-[9px] font-mono text-foreground-dim">{d.code} · {d.agents.length} agents</span></div></div>
                                <div className="flex items-center gap-2"><div className="flex gap-0.5">{d.agents.map((a) => <div key={a.code} className="w-2 h-2" style={{ backgroundColor: a.layerColor }} />)}</div><IconChevronDown size={12} className={cn("text-foreground-dim transition-transform", exp && "rotate-180")} /></div>
                              </button>
                              {exp && (
                                <div className="border-t border-border">
                                  {groups.map((g) => (
                                    <div key={g.key}>
                                      <div className="flex items-center gap-2 px-3 py-1.5 bg-[#252528] border-b border-border-subtle"><div className="w-2 h-2" style={{ backgroundColor: g.color }} /><g.icon size={11} style={{ color: g.color }} /><span className="text-[9px] font-mono uppercase tracking-[0.08em] font-medium" style={{ color: g.color }}>{g.name}</span></div>
                                      {g.agents.map((a) => (
                                        <button key={a.code} onClick={(e) => { e.stopPropagation(); setAgentDetail({ agent: a, domain: d.name, domainColor: v.color }); }} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface transition-colors text-left group border-b border-border-subtle last:border-b-0">
                                          <IconBot size={12} style={{ color: a.layerColor }} className="shrink-0" />
                                          <div className="flex-1 min-w-0"><span className="text-[11px] font-sans font-medium text-foreground block">{a.name}</span><span className="text-[9px] font-mono text-foreground-dim">{a.code}</span></div>
                                          <div className="flex items-center gap-1 shrink-0"><div className="w-1.5 h-1.5 bg-[#00E676]" /><span className="text-[9px] font-mono text-[#00E676]">Active</span></div>
                                          <IconChevronRight size={10} className="text-foreground-dim opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                                        </button>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              )}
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
        </div>

        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 md:px-4 py-2 bg-surface/80 border border-border-subtle max-w-[95vw]"><span className="text-[9px] md:text-[10px] font-mono text-foreground-dim">Scroll to zoom · Drag to pan · Click domain to collapse/expand</span></div>

        {/* Agent click hint */}
        {showHint && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 flex items-center gap-3 px-3 md:px-5 py-3 bg-surface border border-[#00E676]/30 demo-fade-in max-w-[95vw]">
            <IconBot size={16} className="text-[#00E676] shrink-0" />
            <span className="text-[13px] font-sans text-foreground-muted">Click on any <span className="text-foreground font-medium">agent</span> to see what it can do</span>
            <button onClick={() => setShowHint(false)} className="ml-2 text-foreground-dim hover:text-foreground transition-colors"><IconX size={14} /></button>
          </div>
        )}
      </div>

      {agentDetail && <AgentPanel agent={agentDetail.agent} domainName={agentDetail.domain} domainColor={agentDetail.domainColor} onClose={() => setAgentDetail(null)} />}
    </div>
  );
}
