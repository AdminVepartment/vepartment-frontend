"use client";

import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// ─── Scene durations ────────────────────────────────────────────────
const DURATIONS = [6000, 13000, 15000, 10000, 13000, 13000, 20000, 16000, 17000, 11000, 16000, 8000];

// ─── Audio files per language ────────────────────────────────────────
const AUDIO_FILES = [null, "01-ratti-today", "02-complexity", "03-limitation", "04-solution", "05-departments", "06-domains-agents", "07-governance", "08-system-active", "09-overview", "10-scale", "11-closing"];
const getAudioSrc = (scene: number, lang: string) => {
  const f = AUDIO_FILES[scene];
  return f ? `/audio/${lang}/${f}.mp3` : null;
};

// ─── Translations ───────────────────────────────────────────────────
type Lang = "en" | "it";
const T: Record<string, Record<Lang, string>> = {
  // Welcome
  presents: { en: "presents", it: "presenta" },
  solutionFor: { en: "A virtual department solution for", it: "Una soluzione di dipartimento virtuale per" },
  // Scene 1
  ecosystem: { en: "Ecosystem", it: "Ecosistema" },
  rattiOperates: { en: "Ratti operates inside a complex, interconnected ecosystem.", it: "Ratti opera all'interno di un ecosistema complesso e interconnesso." },
  // Scene 2
  growingComplexity: { en: "Growing complexity", it: "Complessità crescente" },
  // Scene 3
  manualCantScale: { en: "Manual processes cannot scale", it: "I processi manuali non scalano" },
  tasksFail: { en: "Tasks fail. Connections break. Opportunities are missed.", it: "Le attività falliscono. Le connessioni si spezzano. Le opportunità vengono perse." },
  // Scene 4
  vepartmentSystem: { en: "Vepartment System", it: "Sistema Vepartment" },
  virtualDeptDomains: { en: "Virtual Departments & Domains", it: "Dipartimenti Virtuali e Domini" },
  startingWith: { en: "Starting with two virtual departments", it: "Partendo da due dipartimenti virtuali" },
  marketing: { en: "Marketing", it: "Marketing" },
  salesPartner: { en: "Sales & Partnerships", it: "Vendite e Partnership" },
  mktDesc: { en: "Engagement, Trends, Content", it: "Engagement, Trend, Contenuti" },
  slsDesc: { en: "Suppliers, Brands, Talent", it: "Fornitori, Brand, Talenti" },
  moreGrows: { en: "+ more departments as Ratti grows", it: "+ più dipartimenti man mano che Ratti cresce" },
  connectNeeds: { en: "We connect Ratti's core needs to two virtual departments — Marketing and Sales — as the foundation of the AI operating system.", it: "Colleghiamo le esigenze core di Ratti a due dipartimenti virtuali — Marketing e Vendite — come fondamento del sistema operativo AI." },
  // Scene 5
  virtualDept: { en: "Virtual Department", it: "Dipartimento Virtuale" },
  twoDepts: { en: "Two virtual departments — Marketing and Sales — each with their own specialized domains.", it: "Due dipartimenti virtuali — Marketing e Vendite — ciascuno con i propri domini specializzati." },
  // Scene 6
  scattered: { en: "Scattered tasks across the organization", it: "Attività sparse nell'organizzazione" },
  clusterTogether: { en: "Related tasks cluster together", it: "Le attività correlate si raggruppano" },
  clustersDomains: { en: "Clusters become domains", it: "I cluster diventano domini" },
  tasksInDomain: { en: "Tasks inside this domain", it: "Attività in questo dominio" },
  diffRoles: { en: "Tasks have different workflow roles", it: "Le attività hanno ruoli diversi nel workflow" },
  roleMapsLayer: { en: "Each role maps to an operational layer", it: "Ogni ruolo corrisponde a un livello operativo" },
  layerGetsAgent: { en: "Each layer gets a specialized agent", it: "Ogni livello ha un agente specializzato" },
  domain: { en: "Domain", it: "Dominio" },
  agentArch: { en: "Agent Architecture", it: "Architettura Agenti" },
  agentsSummary: { en: "agents · 6 layers · 1 domain", it: "agenti · 6 livelli · 1 dominio" },
  purposeAgent: { en: "Each layer has a purpose.\nEach purpose gets an agent.", it: "Ogni livello ha uno scopo.\nOgni scopo ha un agente." },
  identifyNeeds: { en: "We identify what each domain needs — then assign a specialized AI agent to every operational layer.", it: "Identifichiamo le esigenze di ogni dominio — e assegniamo un agente AI specializzato a ogni livello operativo." },
  // Scene 7
  humanSupervisor: { en: "Human Supervisor", it: "Supervisore Umano" },
  finalAuth: { en: "Final Authority", it: "Autorità Finale" },
  requestApproval: { en: "↑ Request approval", it: "↑ Richiesta approvazione" },
  approvedDenied: { en: "↓ Approved / Denied", it: "↓ Approvato / Negato" },
  aiExecution: { en: "AI execution", it: "Esecuzione AI" },
  humanControl: { en: "Human control", it: "Controllo umano" },
  autonomous: { en: "Autonomous within boundaries", it: "Autonomo entro i limiti" },
  approvalsOn: { en: "Approvals on critical actions", it: "Approvazioni su azioni critiche" },
  canDo: { en: "✓ Can do autonomously", it: "✓ Può fare autonomamente" },
  needsApproval: { en: "✕ Needs approval", it: "✕ Richiede approvazione" },
  searchResearch: { en: "Search & research", it: "Ricerca e analisi" },
  buildProfiles: { en: "Build profiles", it: "Costruire profili" },
  draftReports: { en: "Draft reports", it: "Redigere report" },
  sendOutreach: { en: "Send outreach", it: "Inviare comunicazioni" },
  commitBudget: { en: "Commit budget", it: "Impegnare budget" },
  publishExt: { en: "Publish externally", it: "Pubblicare esternamente" },
  govBottom: { en: "AI agents work autonomously within strict boundaries. Critical decisions always require human approval.", it: "Gli agenti AI lavorano autonomamente entro limiti rigorosi. Le decisioni critiche richiedono sempre l'approvazione umana." },
  // Scene 8
  input: { en: "Input", it: "Input" },
  aiAgent: { en: "AI Agent", it: "Agente AI" },
  output: { en: "Output", it: "Output" },
  processing: { en: "Processing", it: "In elaborazione" },
  systemActive: { en: "System Active", it: "Sistema Attivo" },
  allFlows: { en: "All flows operational", it: "Tutti i flussi operativi" },
  flowBottom: { en: "Data flows in. AI agents process it. Structured outputs come out. The entire system works in parallel.", it: "I dati fluiscono. Gli agenti AI li elaborano. Escono output strutturati. L'intero sistema lavora in parallelo." },
  // Scene 9
  aiOpLayer: { en: "AI Operating Layer", it: "Layer Operativo AI" },
  oneSystem: { en: "One system. Fully connected. Always evolving.", it: "Un sistema. Completamente connesso. In continua evoluzione." },
  departments: { en: "Departments", it: "Dipartimenti" },
  domains: { en: "Domains", it: "Domini" },
  agents: { en: "AI Agents", it: "Agenti AI" },
  layers: { en: "Layers", it: "Livelli" },
  overviewBottom: { en: "Ratti's AI operating system — balanced, interconnected, and ready to scale.", it: "Il sistema operativo AI di Ratti — bilanciato, interconnesso e pronto a scalare." },
  // Scene 10
  scaleUpDown: { en: "Scale up or down — according to your needs", it: "Scala in su o in giù — secondo le tue esigenze" },
  addDepts: { en: "Add departments", it: "Aggiungi dipartimenti" },
  addDomains: { en: "Add domains", it: "Aggiungi domini" },
  addAgents: { en: "Add agents", it: "Aggiungi agenti" },
  pauseAnytime: { en: "Pause anytime", it: "Pausa in qualsiasi momento" },
  scaleBottom: { en: "Activate new virtual departments whenever Ratti is ready.", it: "Attiva nuovi dipartimenti virtuali quando Ratti è pronta." },
  // Scene 11
  aiInfra: { en: "AI infrastructure for modern textile operations", it: "Infrastruttura AI per le moderne operazioni tessili" },
  wantSee: { en: "Want to see the full system in action?", it: "Vuoi vedere il sistema completo in azione?" },
  exploreDemo: { en: "Explore the Demo →", it: "Esplora la Demo →" },
  // Shared
  clickToPlay: { en: "Click to play", it: "Clicca per avviare" },
  // Ecosystem nodes
  luxuryBrands: { en: "Luxury\nBrands", it: "Brand di\nLusso" },
  suppliers: { en: "Suppliers", it: "Fornitori" },
  designSchools: { en: "Design\nSchools", it: "Scuole di\nDesign" },
  visitors: { en: "Visitors", it: "Visitatori" },
  markets: { en: "Markets", it: "Mercati" },
  // Task names (Scene 2)
  tours: { en: "Tours", it: "Tour" },
  emails: { en: "Emails", it: "Email" },
  scheduling: { en: "Scheduling", it: "Pianificazione" },
  research: { en: "Research", it: "Ricerca" },
  certifications: { en: "Certifications", it: "Certificazioni" },
  contacts: { en: "Contacts", it: "Contatti" },
  discovery: { en: "Discovery", it: "Scoperta" },
  collaboration: { en: "Collaboration", it: "Collaborazione" },
  trends: { en: "Trends", it: "Trend" },
  signals: { en: "Signals", it: "Segnali" },
  scouting: { en: "Scouting", it: "Scouting" },
  programs: { en: "Programs", it: "Programmi" },
  // Scene 6 tasks
  followUps: { en: "Follow-ups", it: "Follow-up" },
  trendScanning: { en: "Trend Scanning", it: "Scansione Trend" },
  moodBoards: { en: "Mood Boards", it: "Mood Board" },
  forecasting: { en: "Forecasting", it: "Previsione" },
  supplierSearch: { en: "Supplier Search", it: "Ricerca Fornitori" },
  outreach: { en: "Outreach", it: "Contatti" },
  // Layers
  foundation: { en: "Foundation", it: "Fondazione" },
  strategy: { en: "Strategy", it: "Strategia" },
  execution: { en: "Execution", it: "Esecuzione" },
  monitoring: { en: "Monitoring", it: "Monitoraggio" },
  growth: { en: "Growth", it: "Crescita" },
  innovation: { en: "Innovation", it: "Innovazione" },
  // Layer roles
  storesData: { en: "Stores data", it: "Archivia dati" },
  plansWorkflow: { en: "Plans workflow", it: "Pianifica workflow" },
  takesAction: { en: "Takes action", it: "Esegue azioni" },
  tracksResults: { en: "Tracks results", it: "Monitora risultati" },
  optimizes: { en: "Optimizes", it: "Ottimizza" },
  innovates: { en: "Innovates", it: "Innova" },
  // Agent names
  visitorDatabase: { en: "Visitor Database", it: "Database Visitatori" },
  touchpointKB: { en: "Touchpoint KB", it: "KB Touchpoint" },
  journeyPlanner: { en: "Journey Planner", it: "Pianificatore Percorsi" },
  personaBuilder: { en: "Persona Builder", it: "Costruttore Persona" },
  tourGuide: { en: "Tour Guide", it: "Guida Tour" },
  followUpEmailer: { en: "Follow-Up Emailer", it: "Email Follow-Up" },
  contentPublisher: { en: "Content Publisher", it: "Pubblicatore Contenuti" },
  visitorAnalytics: { en: "Visitor Analytics", it: "Analisi Visitatori" },
  feedbackInterpreter: { en: "Feedback Interpreter", it: "Interprete Feedback" },
  engagementOptimizer: { en: "Engagement Optimizer", it: "Ottimizzatore Engagement" },
  experienceInnovator: { en: "Experience Innovator", it: "Innovatore Esperienze" },
  // Scene 6 hierarchy tasks
  visitorDB: { en: "Visitor Database", it: "Database Visitatori" },
  journeyPlanning: { en: "Journey Planning", it: "Pianificazione Percorsi" },
  tourGuidance: { en: "Tour Guidance", it: "Guida Tour" },
  followUpEmails: { en: "Follow-up Emails", it: "Email Follow-up" },
  visitorAnalyticsTask: { en: "Visitor Analytics", it: "Analisi Visitatori" },
  engagementTests: { en: "Engagement Tests", it: "Test Engagement" },
  newFormats: { en: "New Formats", it: "Nuovi Formati" },
  // Agent names for hierarchy
  visitorDataManager: { en: "Visitor Data Manager", it: "Gestore Dati Visitatori" },
  journeyPlannerAgent: { en: "Journey Planner", it: "Pianificatore Percorsi" },
  tourGuideAgent: { en: "Tour Guide", it: "Guida Tour" },
  followUpEmailerAgent: { en: "Follow-Up Emailer", it: "Email Follow-Up" },
  analyticsAgent: { en: "Analytics Agent", it: "Agente Analisi" },
  engagementOptimizerAgent: { en: "Engagement Optimizer", it: "Ottimizzatore Engagement" },
  experienceInnovatorAgent: { en: "Experience Innovator", it: "Innovatore Esperienze" },
  // Agents scene
  supplierScout: { en: "Supplier Scout", it: "Scout Fornitori" },
  brandScout: { en: "Brand Scout", it: "Scout Brand" },
  trendScannerAgent: { en: "Trend Scanner", it: "Scanner Trend" },
  // Flow scene
  shortlists: { en: "Shortlists", it: "Shortlist" },
  followUpsOutput: { en: "Follow-ups", it: "Follow-up" },
  profiles: { en: "Profiles", it: "Profili" },
  opportunities: { en: "Opportunities", it: "Opportunità" },
  supplierDB: { en: "Supplier DB", it: "DB Fornitori" },
  brandIndex: { en: "Brand Index", it: "Indice Brand" },
  visitorCRM: { en: "Visitor CRM", it: "CRM Visitatori" },
  trendFeeds: { en: "Trend Feeds", it: "Feed Trend" },
  // Domains
  onboarding: { en: "Onboarding", it: "Onboarding" },
  trendAnalysis: { en: "Trend\nAnalysis", it: "Analisi\nTrend" },
  omnichannel: { en: "Omnichannel", it: "Omnicanale" },
  globalMapping: { en: "Global\nMapping", it: "Mappatura\nGlobale" },
  talentsEco: { en: "Talents &\nEcosystem", it: "Talenti ed\nEcosistema" },
  onboardingEng: { en: "Onboarding &\nEngagement", it: "Onboarding e\nEngagement" },
  // Scale scene
  brandStrategy: { en: "Brand Strategy", it: "Strategia Brand" },
  partnerships: { en: "Partnerships", it: "Partnership" },
  salesPartners: { en: "Sales & Partners", it: "Vendite e Partner" },
  branding: { en: "Branding", it: "Branding" },
  archive: { en: "Archive", it: "Archivio" },
  sustainability: { en: "Sustainability", it: "Sostenibilità" },
  product: { en: "Product", it: "Prodotto" },
  identity: { en: "Identity", it: "Identità" },
  guidelines: { en: "Guidelines", it: "Linee Guida" },
  digitalArchive: { en: "Digital Archive", it: "Archivio Digitale" },
  heritage: { en: "Heritage", it: "Patrimonio" },
  compliance: { en: "Compliance", it: "Conformità" },
  reporting: { en: "Reporting", it: "Reportistica" },
  development: { en: "Development", it: "Sviluppo" },
  testing: { en: "Testing", it: "Collaudo" },
  newLabel: { en: "New", it: "Nuovo" },
  // Bottom texts
  scatteredLabel: { en: "Scattered tasks across the organization", it: "Attività sparse nell'organizzazione" },
  systemCore: { en: "System Core", it: "Core del Sistema" },
  poweredBy: { en: "Powered by Vepartment", it: "Powered by Vepartment" },
  requestArrow: { en: "↑ Request approval", it: "↑ Richiesta approvazione" },
  approvedArrow: { en: "↓ Approved / Denied", it: "↓ Approvato / Negato" },
};

// ─── Ecosystem nodes ────────────────────────────────────────────────
const NODES_I18N: Record<Lang, { label: string; angle: number }[]> = {
  en: [
    { label: "Luxury\nBrands", angle: -90 },
    { label: "Suppliers", angle: -25 },
    { label: "Design\nSchools", angle: 35 },
    { label: "Visitors", angle: 155 },
    { label: "Markets", angle: 215 },
  ],
  it: [
    { label: "Brand di\nLusso", angle: -90 },
    { label: "Fornitori", angle: -25 },
    { label: "Scuole di\nDesign", angle: 35 },
    { label: "Visitatori", angle: 155 },
    { label: "Mercati", angle: 215 },
  ],
};

// ─── Scene 2: Tasks branching from each node ───────────────────────
// Task map uses t() keys — resolved inside component
const TASK_MAP_KEYS = [
  { parentKey: "visitors", tasks: [{ key: "tours", icon: "◇" }, { key: "emails", icon: "▹" }, { key: "scheduling", icon: "□" }] },
  { parentKey: "suppliers", tasks: [{ key: "research", icon: "○" }, { key: "certifications", icon: "△" }, { key: "contacts", icon: "◇" }] },
  { parentKey: "luxuryBrands", tasks: [{ key: "discovery", icon: "○" }, { key: "collaboration", icon: "□" }] },
  { parentKey: "markets", tasks: [{ key: "trends", icon: "△" }, { key: "signals", icon: "▹" }] },
  { parentKey: "designSchools", tasks: [{ key: "scouting", icon: "◇" }, { key: "programs", icon: "□" }] },
];

// ─── Main ───────────────────────────────────────────────────────────
export default function VideoPage() {
  const [lang, setLang] = useState<Lang>("en");
  const [scene, setScene] = useState(-1);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [viewScale, setViewScale] = useState(1);
  const t = (key: string) => T[key]?.[lang] || key;
  const NODES = NODES_I18N[lang];
  const TASK_MAP = TASK_MAP_KEYS.map(g => ({
    parent: t(g.parentKey),
    tasks: g.tasks.map(tk => ({ name: t(tk.key), icon: tk.icon })),
  }));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const totalScenes = DURATIONS.length;

  // Responsive scaling — shrink the entire scene diagram on small screens
  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      // Design is 1200px wide baseline
      const scaleW = Math.min(1, w / 1200);
      const scaleH = Math.min(1, (h - 60) / 700); // 60px for nav bar
      setViewScale(Math.min(scaleW, scaleH));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
  };

  const playAudio = (src: string | null) => {
    stopAudio();
    if (!src) return;
    const audio = new Audio(src);
    audio.volume = 0.9;
    audioRef.current = audio;
    audio.play().catch((e) => console.warn("Audio play blocked:", e));
  };

  // Unlock audio context on first user click
  const unlockAudio = () => {
    const silent = new Audio();
    silent.volume = 0;
    silent.play().then(() => silent.pause()).catch(() => {});
  };

  const start = () => { unlockAudio(); setScene(0); setStep(0); setPlaying(true); };
  const goTo = (s: number) => { if (s >= 0 && s < totalScenes) { setStep(0); setScene(s); setPlaying(true); } };
  const prev = () => goTo(scene - 1);
  const next = () => goTo(scene + 1);
  const togglePause = () => {
    setPlaying((p) => {
      if (audioRef.current) {
        if (p) audioRef.current.pause();
        else audioRef.current.play().catch(() => {});
      }
      return !p;
    });
  };

  // Scene timer
  useEffect(() => {
    if (!playing || scene < 0) return;
    timerRef.current = setTimeout(() => {
      if (scene < totalScenes - 1) { setStep(0); setScene((s) => s + 1); }
      else setPlaying(false);
    }, DURATIONS[scene]);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [scene, playing, totalScenes]);

  // Play voiceover audio when scene changes
  useEffect(() => {
    if (scene < 0) return;
    if (!playing) { stopAudio(); return; }
    const src = getAudioSrc(scene, lang);
    if (src) {
      // 1s pause between scenes for breathing room
      const t = setTimeout(() => playAudio(src), 1000);
      return () => { clearTimeout(t); stopAudio(); };
    }
    return () => stopAudio();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, playing, lang]);

  // Step progression — Scene 0 (Welcome)
  useEffect(() => {
    if (scene !== 0) return;
    const steps = [
      300,  // 1: Vepartment logo
      1200, // 2: "presents"
      2200, // 3: "A solution for"
      3200, // 4: "Ratti S.p.A."
      5000, // 5: fade
    ];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 1 (Ratti Today)
  useEffect(() => {
    if (scene !== 1) return;
    const steps = [400, 1200, 2000, 3000, 4000, 5000, 6000, 7000, 10000];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 2 (Growing Complexity)
  useEffect(() => {
    if (scene !== 2) return;
    // step 1: show inherited network (faded)
    // step 2–6: each parent expands tasks (one group at a time)
    // step 7: "Growing complexity" text
    const steps = [400, 1200, 2500, 4000, 5500, 7000, 11000];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 2 (Manual Limitation)
  useEffect(() => {
    if (scene !== 3) return;
    // step 1: full network visible
    // step 2: warning indicators appear on some tasks
    // step 3: connections break, tasks fade
    // step 4: text appears
    const steps = [400, 1800, 4000, 7000];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 3 (AI Department)
  useEffect(() => {
    if (scene !== 4) return;
    // step 1: faded ecosystem visible
    // step 2: arrow draws down from RATTI
    // step 3: AI DEPARTMENT box appears
    // step 4: box expands, modules appear one by one
    // step 5-9: each module
    // step 10: label text
    const steps = [400, 1200, 2200, 3200, 4000, 4800, 5600, 6400, 7200, 10000];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 6 (Domains Form → Inside a Domain)
  useEffect(() => {
    if (scene !== 6) return;
    const steps = [
      400,   // 1: scattered tasks appear
      1400,  // 2: connections light up
      2600,  // 3: tasks cluster
      3800,  // 4: domain borders appear
      5000,  // 5: domain labels appear
      7000,  // 6: fade to single domain focus
      8500,  // 7: tasks rearrange into hierarchy rows
      9500,  // 8: layer labels appear
      10500, // 9: Foundation
      11100, // 10: Strategy
      11700, // 11: Execution
      12300, // 12: Monitoring
      12900, // 13: Growth
      13500, // 14: Innovation
      14800, // 15: agents assigned
      16500, // 16: summary
      18000, // 17: bottom text
    ];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);


  // Step progression — Scene 10 (Final Frame)
  useEffect(() => {
    if (scene !== 11) return;
    const steps = [
      300,  // 1: title appears
      1500, // 2: "by Vepartment"
      2800, // 3: tagline
      4000, // 4: divider + CTA button
      6000, // 5: button pulse
    ];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 9 (Scale & Learn)
  useEffect(() => {
    if (scene !== 10) return;
    const steps = [
      400,   // 1: org chart
      1800,  // 2: new domain → Marketing
      3000,  // 3: new domain → Sales
      4200,  // 4: agent dots
      5800,  // 5: Branding + Archive
      7200,  // 6: domains
      8600,  // 7: Sustainability + Product
      10000, // 8: domains
      12000, // 9: scale label
      14000, // 10: bottom text
    ];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 8 (Final Overview)
  useEffect(() => {
    if (scene !== 9) return;
    const steps = [
      300,  // 1: RATTI core
      1000, // 2: Vepartment System box
      2000, // 3: departments
      3000, // 4: domains
      4000, // 5: agent dots
      5000, // 6: connecting lines
      6500, // 7: zoom out
      8500, // 8: final label
    ];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 7 (System Activated)
  useEffect(() => {
    if (scene !== 8) return;
    const steps = [
      400,  // 1: input sources
      1500, // 2: agent boxes
      3000, // 3: output boxes
      4500, // 4: first flow
      5500, // 5: second flow
      6500, // 6: third flow
      7500, // 7: fourth flow
      9500, // 8: all flowing
      14000,// 9: bottom text
    ];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 6 (Human Governance)
  useEffect(() => {
    if (scene !== 7) return;
    const steps = [
      400,  // 1: agent boxes
      1500, // 2: human supervisor
      3000, // 3: upward arrows
      5000, // 4: downward arrows
      7000, // 5: labels
      9000, // 6: can/cannot
      13000,// 7: bottom text
    ];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // Step progression — Scene 4 (Business Domains)
  useEffect(() => {
    if (scene !== 5) return;
    // step 1: system box appears
    // step 2: label appears
    // step 3-7: domains appear one by one
    // step 8: lines connect
    // step 9: bottom text
    const steps = [400, 1200, 2200, 3200, 4200, 5200, 6200, 7200, 10000];
    const timers = steps.map((delay, i) =>
      setTimeout(() => setStep(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, [scene]);

  // ── Pre-start ─────────────────────────────────────────────────────
  if (scene === -1) {
    return (
      <div className="w-screen h-screen flex items-center justify-center" style={{ backgroundColor: "#0D0D0F" }}>
        <div className="flex flex-col items-center gap-8">
          {/* Language toggle */}
          <div className="flex items-center gap-1" style={{ border: "1px solid #2A2A2E" }}>
            <button
              onClick={() => setLang("en")}
              className="px-4 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
              style={{ backgroundColor: lang === "en" ? "#1C1C1F" : "transparent", color: lang === "en" ? "#F0F0F2" : "#71717A" }}
            >EN</button>
            <button
              onClick={() => setLang("it")}
              className="px-4 py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
              style={{ backgroundColor: lang === "it" ? "#1C1C1F" : "transparent", color: lang === "it" ? "#F0F0F2" : "#71717A" }}
            >IT</button>
          </div>
          {/* Play button */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center hover:border-[#71717A] transition-colors cursor-pointer" style={{ border: "1px solid #2A2A2E" }} onClick={start}>
            <div className="w-0 h-0 ml-1" style={{ borderLeft: "14px solid #F0F0F2", borderTop: "9px solid transparent", borderBottom: "9px solid transparent" }} />
          </div>
          <span className="text-[12px] font-sans" style={{ color: "#71717A" }}>{t("clickToPlay")}</span>
        </div>
      </div>
    );
  }

  // ── Constants ─────────────────────────────────────────────────────
  const LINE_LEN = 220;

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div className="w-screen h-screen overflow-hidden relative select-none" style={{ backgroundColor: "#0D0D0F" }}>

      {/* ═══ SCENE 0 — Welcome ═══════════════════════════════════════ */}
      <div className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        scene === 0 ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>
          <div className="flex flex-col items-center">

            {/* Vepartment logo + name */}
            <div className={cn("flex flex-col items-center transition-all duration-1000", step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-50")}>
              <img
                src="/images/vepartment-white.png"
                alt="Vepartment"
                style={{ width: 80, height: 80, objectFit: "contain" }}
              />
              <span className="font-mono text-[13px] uppercase tracking-[0.2em] mt-3" style={{ color: "#F0F0F2" }}>Vepartment</span>
            </div>

            {/* "presents" */}
            <span className={cn(
              "font-mono text-[11px] uppercase tracking-[0.2em] mt-6 transition-all duration-700",
              step >= 2 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
            )} style={{ color: "#71717A" }}>
              {t("presents")}
            </span>

            {/* "A solution for" */}
            <span className={cn(
              "font-sans text-[16px] mt-8 transition-all duration-700",
              step >= 3 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
            )} style={{ color: "#A1A1AA" }}>
              {t("solutionFor")}
            </span>

            {/* Ratti S.p.A. */}
            <span className={cn(
              "font-mono text-[36px] font-semibold uppercase tracking-[0.3em] mt-3 transition-all duration-1000",
              step >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )} style={{ color: "#F0F0F2" }}>
              Ratti
            </span>
            <span className={cn(
              "font-mono text-[12px] uppercase tracking-[0.15em] mt-1 transition-all duration-700",
              step >= 4 ? "opacity-100" : "opacity-0"
            )} style={{ color: "#71717A" }}>
              S.p.A. — Como, Italy
            </span>

          </div>
        </div>
      </div>

      {/* ═══ SCENE 1 — Ratti Today ═══════════════════════════════════ */}
      <div className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        scene === 1 ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

          {/* Step 1: Small dot */}
          <div className={cn(
            "absolute w-3 h-3 z-30 transition-all duration-500",
            step >= 1 && step < 2 ? "opacity-100 scale-100" : step >= 2 ? "opacity-0 scale-0" : "opacity-0 scale-0"
          )} style={{ backgroundColor: "#F0F0F2" }} />

          {/* Step 2+: Expanding square with RATTI */}
          <div className={cn(
            "absolute z-20 flex flex-col items-center justify-center transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]",
            step >= 2 ? "opacity-100 scale-100" : "opacity-0 scale-[0.15]"
          )} style={{ width: 160, height: 160, backgroundColor: "#0D0D0F", border: "2px solid #F0F0F2" }}>
            <span className={cn(
              "font-mono text-[28px] font-semibold uppercase tracking-[0.25em] transition-all duration-700",
              step >= 2 ? "opacity-100" : "opacity-0"
            )} style={{ color: "#F0F0F2" }}>
              Ratti
            </span>
            <span className={cn(
              "font-mono text-[11px] uppercase tracking-[0.15em] mt-2 transition-all duration-700",
              step >= 3 ? "opacity-100" : "opacity-0"
            )} style={{ color: "#71717A" }}>
              {t("ecosystem")}
            </span>
          </div>

          {/* Lines + Nodes — appear from step 4 onward */}
          {NODES.map((node, i) => {
            const rad = (node.angle * Math.PI) / 180;
            const x = Math.cos(rad) * LINE_LEN;
            const y = Math.sin(rad) * LINE_LEN;
            const visible = step >= 4 + i;

            return (
              <React.Fragment key={i}>
                {/* Line */}
                <svg className="absolute z-0 overflow-visible" style={{ width: 1, height: 1 }}>
                  <line
                    x1={0} y1={0} x2={x} y2={y}
                    stroke="#71717A" strokeWidth="1"
                    style={{
                      strokeDasharray: LINE_LEN,
                      strokeDashoffset: visible ? 0 : LINE_LEN,
                      transition: "stroke-dashoffset 1s ease-out",
                    }}
                  />
                </svg>

                {/* Node */}
                <div className={cn(
                  "absolute z-20 flex items-center justify-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  visible ? "opacity-100 scale-100" : "opacity-0 scale-0"
                )} style={{
                  width: 140,
                  height: 80,
                  transform: `translate(${x}px, ${y}px)`,
                  backgroundColor: "#1C1C1F",
                  border: "1px solid #3A3A3E",
                }}>
                  <span className="font-sans text-[15px] font-medium text-center leading-snug whitespace-pre-line" style={{ color: "#F0F0F2" }}>
                    {node.label}
                  </span>
                </div>
              </React.Fragment>
            );
          })}

        </div>

        {/* Bottom text */}
        <div className={cn(
          "absolute bottom-[12%] left-0 right-0 flex justify-center transition-all duration-1000",
          step >= 9 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
        )}>
          <p className="font-sans text-[16px] text-center max-w-[500px] leading-relaxed" style={{ color: "#A1A1AA" }}>
            {t("rattiOperates")}
          </p>
        </div>

        {/* Scene counter */}
        <div className={cn(
          "absolute bottom-8 right-8 transition-opacity duration-1000",
          step >= 9 ? "opacity-100" : "opacity-0"
        )}>
          <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>
            02 / {String(totalScenes).padStart(2, "0")}
          </span>
        </div>
      </div>

      {/* ═══ SCENE 2 — Growing Operational Complexity ════════════════ */}
      <div className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        scene === 2 ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

          {/* Faded RATTI center */}
          <div className="absolute z-10 flex items-center justify-center"
            style={{ width: 100, height: 100, backgroundColor: "#0D0D0F", border: "1px solid #2A2A2E" }}>
            <span className="font-mono text-[16px] font-semibold uppercase tracking-[0.2em]" style={{ color: "#3A3A3E" }}>Ratti</span>
          </div>

          {/* Parent nodes (from Scene 1) + their task branches */}
          {NODES.map((node, ni) => {
            const rad = (node.angle * Math.PI) / 180;
            const nodeX = Math.cos(rad) * 180;
            const nodeY = Math.sin(rad) * 180;
            const taskGroup = TASK_MAP.find((t) => t.parent === node.label);
            const groupVisible = step >= 2 + ni;

            // Spread tasks in a wider fan from the parent node
            const taskCount = taskGroup?.tasks.length || 1;
            const fanSpread = taskCount <= 2 ? 60 : 35; // wider for 2-item groups
            const taskAngleStart = node.angle - ((taskCount - 1) * fanSpread) / 2;
            const TASK_LINE = 140;

            return (
              <React.Fragment key={`s2-${ni}`}>
                {/* Line from center to parent */}
                <svg className="absolute z-0 overflow-visible" style={{ width: 1, height: 1 }}>
                  <line x1={0} y1={0} x2={nodeX} y2={nodeY} stroke="#2A2A2E" strokeWidth="1"
                    style={{ strokeDasharray: 180, strokeDashoffset: step >= 1 ? 0 : 180, transition: "stroke-dashoffset 0.8s ease-out" }} />
                </svg>

                {/* Parent node — shrunk, visible from step 1 */}
                <div className={cn(
                  "absolute z-20 flex items-center justify-center transition-all duration-700",
                  step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-0"
                )} style={{
                  width: 110,
                  height: 56,
                  transform: `translate(${nodeX}px, ${nodeY}px)`,
                  backgroundColor: "#1C1C1F",
                  border: groupVisible ? "1px solid #F0F0F2" : "1px solid #3A3A3E",
                  transition: "border-color 0.5s ease",
                }}>
                  <span className="font-sans text-[12px] font-medium text-center leading-snug whitespace-pre-line"
                    style={{ color: groupVisible ? "#F0F0F2" : "#71717A" }}>
                    {node.label}
                  </span>
                </div>

                {/* Task branches */}
                {taskGroup?.tasks.map((task, ti) => {
                  const taskAngle = taskAngleStart + ti * fanSpread;
                  const taskRad = (taskAngle * Math.PI) / 180;
                  const taskX = nodeX + Math.cos(taskRad) * TASK_LINE;
                  const taskY = nodeY + Math.sin(taskRad) * TASK_LINE;
                  const taskVisible = groupVisible;

                  return (
                    <React.Fragment key={`t-${ni}-${ti}`}>
                      {/* Line from parent to task */}
                      <svg className="absolute z-0 overflow-visible" style={{ width: 1, height: 1 }}>
                        <line x1={nodeX} y1={nodeY} x2={taskX} y2={taskY}
                          stroke="#71717A" strokeWidth="1"
                          style={{
                            strokeDasharray: TASK_LINE,
                            strokeDashoffset: taskVisible ? 0 : TASK_LINE,
                            transition: `stroke-dashoffset 0.8s ease-out ${ti * 0.2}s`,
                          }} />
                      </svg>

                      {/* Task rectangle with icon */}
                      <div className={cn(
                        "absolute z-20 flex items-center gap-2 px-3 transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]",
                        taskVisible ? "opacity-100 scale-100" : "opacity-0 scale-0"
                      )} style={{
                        width: 116,
                        height: 40,
                        transform: `translate(${taskX}px, ${taskY}px)`,
                        backgroundColor: "#141416",
                        border: "1px solid #2A2A2E",
                        transitionDelay: `${0.3 + ti * 0.2}s`,
                      }}>
                        <span className="text-[13px] shrink-0" style={{ color: "#71717A" }}>{task.icon}</span>
                        <span className="font-mono text-[11px]" style={{ color: "#A1A1AA" }}>{task.name}</span>
                      </div>
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}

        </div>

        {/* "Growing complexity" text */}
        <div className={cn(
          "absolute bottom-[12%] left-0 right-0 flex justify-center transition-all duration-1000",
          step >= 7 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
        )}>
          <p className="font-sans text-[20px] font-medium text-center" style={{ color: "#F0F0F2" }}>
            {t("growingComplexity")}
          </p>
        </div>

        {/* Scene counter */}
        <div className={cn("absolute bottom-8 right-8 transition-opacity duration-1000", step >= 7 ? "opacity-100" : "opacity-0")}>
          <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>03 / {String(totalScenes).padStart(2, "0")}</span>
        </div>
      </div>

      {/* ═══ SCENE 3 — Limitation of Manual Processes ════════════════ */}
      <div className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        scene === 3 ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

          {/* Faded RATTI center */}
          <div className="absolute z-10 flex items-center justify-center"
            style={{ width: 100, height: 100, backgroundColor: "#0D0D0F", border: "1px solid #2A2A2E" }}>
            <span className="font-mono text-[16px] font-semibold uppercase tracking-[0.2em]" style={{ color: "#3A3A3E" }}>Ratti</span>
          </div>

          {/* Network with degradation */}
          {NODES.map((node, ni) => {
            const rad = (node.angle * Math.PI) / 180;
            const nodeX = Math.cos(rad) * 180;
            const nodeY = Math.sin(rad) * 180;
            const taskGroup = TASK_MAP.find((t) => t.parent === node.label);
            const taskCount = taskGroup?.tasks.length || 1;
            const fanSpread = taskCount <= 2 ? 60 : 35;
            const taskAngleStart = node.angle - ((taskCount - 1) * fanSpread) / 2;
            const TASK_LINE = 140;

            // At step 2: mark some tasks as "warning"
            // At step 3: break connections, fade tasks
            const warningTasks = [0, 2]; // first and third task in each group
            const brokenTasks = [1];     // second task disappears

            return (
              <React.Fragment key={`s3-${ni}`}>
                {/* Line center → parent */}
                <svg className="absolute z-0 overflow-visible" style={{ width: 1, height: 1 }}>
                  <line x1={0} y1={0} x2={nodeX} y2={nodeY}
                    stroke={step >= 3 ? "#1C1C1F" : "#2A2A2E"} strokeWidth="1"
                    strokeDasharray={step >= 3 ? "3 6" : "none"}
                    style={{ transition: "all 0.8s ease" }} />
                </svg>

                {/* Parent node */}
                <div className={cn(
                  "absolute z-20 flex items-center justify-center transition-all duration-500",
                  step >= 1 ? "opacity-100" : "opacity-0"
                )} style={{
                  width: 110, height: 56,
                  transform: `translate(${nodeX}px, ${nodeY}px)`,
                  backgroundColor: "#1C1C1F",
                  border: `1px solid ${step >= 3 ? "#1C1C1F" : "#3A3A3E"}`,
                  transition: "border-color 0.8s ease",
                }}>
                  <span className="font-sans text-[12px] font-medium text-center leading-snug whitespace-pre-line"
                    style={{ color: step >= 3 ? "#2A2A2E" : "#71717A", transition: "color 0.8s ease" }}>
                    {node.label}
                  </span>
                </div>

                {/* Tasks */}
                {taskGroup?.tasks.map((task, ti) => {
                  const taskAngle = taskAngleStart + ti * fanSpread;
                  const taskRad = (taskAngle * Math.PI) / 180;
                  const taskX = nodeX + Math.cos(taskRad) * TASK_LINE;
                  const taskY = nodeY + Math.sin(taskRad) * TASK_LINE;

                  const isWarning = warningTasks.includes(ti);
                  const isBroken = brokenTasks.includes(ti);
                  const showWarning = step >= 2 && isWarning;
                  const showBroken = step >= 3 && isBroken;

                  return (
                    <React.Fragment key={`s3t-${ni}-${ti}`}>
                      {/* Line parent → task */}
                      <svg className="absolute z-0 overflow-visible" style={{ width: 1, height: 1 }}>
                        <line x1={nodeX} y1={nodeY} x2={taskX} y2={taskY}
                          stroke={showBroken ? "transparent" : step >= 3 ? "#1C1C1F" : "#3A3A3E"}
                          strokeWidth="1"
                          strokeDasharray={showWarning && !showBroken ? "3 4" : "none"}
                          style={{ transition: "all 0.8s ease" }} />
                      </svg>

                      {/* Task box */}
                      <div className={cn(
                        "absolute z-20 flex items-center gap-2 px-3 transition-all duration-500",
                        step >= 1 ? "scale-100" : "scale-0",
                        showBroken ? "opacity-0 scale-75" : "opacity-100"
                      )} style={{
                        width: 116, height: 40,
                        transform: `translate(${taskX}px, ${taskY}px)`,
                        backgroundColor: showWarning ? "#1A1210" : "#141416",
                        border: showWarning ? "1px solid #EF4444" : showBroken ? "1px dashed #1C1C1F" : "1px solid #2A2A2E",
                        transition: "all 0.8s ease",
                      }}>
                        {/* Warning indicator */}
                        {showWarning && !showBroken && (
                          <span className="text-[11px] shrink-0" style={{ color: "#EF4444" }}>✕</span>
                        )}
                        {!showWarning && (
                          <span className="text-[13px] shrink-0" style={{ color: "#3A3A3E" }}>{task.icon}</span>
                        )}
                        <span className="font-mono text-[11px]" style={{
                          color: showWarning ? "#EF4444" : "#71717A",
                          transition: "color 0.8s ease",
                        }}>
                          {task.name}
                        </span>
                      </div>
                    </React.Fragment>
                  );
                })}
              </React.Fragment>
            );
          })}

        </div>

        {/* "Manual processes cannot scale" */}
        <div className={cn(
          "absolute bottom-[15%] left-0 right-0 flex flex-col items-center gap-3 transition-all duration-1000",
          step >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
        )}>
          <p className="font-sans text-[24px] font-medium text-center" style={{ color: "#F0F0F2" }}>
            {t("manualCantScale")}
          </p>
          <p className="font-sans text-[14px] text-center" style={{ color: "#71717A" }}>
            {t("tasksFail")}
          </p>
        </div>

        {/* Scene counter */}
        <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 4 ? "opacity-100" : "opacity-0")}>
          <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>04 / {String(totalScenes).padStart(2, "0")}</span>
        </div>
      </div>

      {/* ═══ SCENE 4 — Introducing the AI Department ═════════════════ */}
      <div className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        scene === 4 ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

          {/* Faded ecosystem nodes in background */}
          {NODES.map((node, ni) => {
            const rad = (node.angle * Math.PI) / 180;
            const nodeX = Math.cos(rad) * 140;
            const nodeY = Math.sin(rad) * 140 - 80;
            return (
              <div key={`s4bg-${ni}`} className={cn(
                "absolute z-0 flex items-center justify-center transition-opacity duration-700",
                step >= 1 ? "opacity-100" : "opacity-0"
              )} style={{
                width: 90, height: 44,
                transform: `translate(${nodeX}px, ${nodeY}px)`,
                border: "1px solid #1C1C1F",
              }}>
                <span className="font-sans text-[10px] text-center leading-tight whitespace-pre-line" style={{ color: "#2A2A2E" }}>
                  {node.label}
                </span>
              </div>
            );
          })}

          {/* Faded lines from center to ecosystem */}
          <svg className="absolute z-0 overflow-visible" style={{ width: 1, height: 1 }}>
            {NODES.map((node, ni) => {
              const rad = (node.angle * Math.PI) / 180;
              return (
                <line key={`s4l-${ni}`}
                  x1={0} y1={-80} x2={Math.cos(rad) * 140} y2={Math.sin(rad) * 140 - 80}
                  stroke="#1C1C1F" strokeWidth="1"
                  className={cn("transition-opacity duration-700", step >= 1 ? "opacity-100" : "opacity-0")} />
              );
            })}
          </svg>

          {/* RATTI node — top center */}
          <div className={cn(
            "absolute z-20 flex items-center justify-center transition-all duration-700",
            step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-50"
          )} style={{
            width: 120, height: 120,
            transform: "translateY(-80px)",
            backgroundColor: "#0D0D0F",
            border: "2px solid #F0F0F2",
          }}>
            <span className="font-mono text-[20px] font-semibold uppercase tracking-[0.2em]" style={{ color: "#F0F0F2" }}>Ratti</span>
          </div>

          {/* Arrow from RATTI down to AI Department */}
          <div className={cn(
            "absolute z-10 flex flex-col items-center transition-all duration-700",
            step >= 2 ? "opacity-100" : "opacity-0"
          )} style={{ transform: "translateY(0px)" }}>
            <div style={{ width: 1, height: 50, backgroundColor: "#F0F0F2" }} />
            <div className="w-0 h-0" style={{
              borderLeft: "5px solid transparent",
              borderRight: "5px solid transparent",
              borderTop: "6px solid #F0F0F2",
            }} />
          </div>

          {/* AI DEPARTMENT — large box below */}
          <div className={cn(
            "absolute z-20 flex flex-col items-center transition-all duration-1000 ease-[cubic-bezier(0.16,1,0.3,1)]",
            step >= 3 ? "opacity-100 scale-100" : "opacity-0 scale-[0.5]"
          )} style={{
            transform: "translateY(100px)",
            width: step >= 4 ? 640 : 340,
            minHeight: step >= 4 ? 180 : 70,
            backgroundColor: "#141416",
            border: "2px solid #00E676",
            padding: step >= 4 ? 24 : 16,
            transition: "width 0.8s ease, min-height 0.8s ease, padding 0.8s ease",
          }}>
            {/* Title */}
            <span className="font-mono text-[14px] font-semibold uppercase tracking-[0.15em] mb-1" style={{ color: "#00E676" }}>
              {t("vepartmentSystem")}
            </span>
            <span className={cn(
              "font-mono text-[10px] uppercase tracking-[0.1em] mb-4 transition-opacity duration-500",
              step >= 4 ? "opacity-100" : "opacity-0"
            )} style={{ color: "#71717A" }}>
              {t("startingWith")}
            </span>

            {/* Two primary departments */}
            {step >= 4 && (
              <div className="flex gap-4 justify-center mb-3">
                {[
                  { name: t("marketing"), desc: t("mktDesc"), icon: "◇" },
                  { name: t("salesPartner"), desc: t("slsDesc"), icon: "△" },
                ].map((dept, di) => (
                  <div key={di} className={cn(
                    "flex flex-col items-center gap-2 px-6 py-4 transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    step >= 5 + di ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-75 translate-y-2"
                  )} style={{
                    backgroundColor: "#1C1C1F",
                    border: step >= 5 + di ? "2px solid #F0F0F2" : "1px solid #2A2A2E",
                    width: 240,
                  }}>
                    <div className="flex items-center gap-2">
                      <span className="text-[16px]" style={{ color: "#00E676" }}>{dept.icon}</span>
                      <span className="font-sans text-[15px] font-semibold" style={{ color: "#F0F0F2" }}>{dept.name}</span>
                    </div>
                    <span className="font-mono text-[10px] text-center" style={{ color: "#71717A" }}>{dept.desc}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Expandable hint */}
            {step >= 7 && (
              <div className="flex items-center gap-2 mt-1 transition-opacity duration-700" style={{ opacity: step >= 7 ? 1 : 0 }}>
                <div style={{ width: 16, height: 1, backgroundColor: "#2A2A2E" }} />
                <span className="font-mono text-[10px]" style={{ color: "#71717A" }}>{t("moreGrows")}</span>
                <div style={{ width: 16, height: 1, backgroundColor: "#2A2A2E" }} />
              </div>
            )}
          </div>

        </div>

        {/* Bottom text */}
        <div className={cn(
          "absolute bottom-[8%] left-0 right-0 flex justify-center transition-all duration-1000",
          step >= 10 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
        )}>
          <p className="font-sans text-[16px] text-center max-w-[540px] leading-relaxed" style={{ color: "#A1A1AA" }}>
            {t("connectNeeds")}
          </p>
        </div>

        {/* Scene counter */}
        <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 10 ? "opacity-100" : "opacity-0")}>
          <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>05 / {String(totalScenes).padStart(2, "0")}</span>
        </div>
      </div>

      {/* ═══ SCENE 5 — Two Vepartments with Domains ═════════════════ */}
      {(() => {
        const VEPTS = [
          {
            name: t("marketing"), x: -280, color: "#E879F9",
            domains: [t("onboardingEng"), t("trendAnalysis"), t("omnichannel")],
          },
          {
            name: t("salesPartner"), x: 280, color: "#34D399",
            domains: [t("globalMapping"), t("talentsEco")],
          },
        ];

        return (
          <div className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            scene === 5 ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
            <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

              {/* Two Vepartment clusters */}
              {VEPTS.map((vept, vi) => {
                const veptVisible = step >= 1 + vi;
                return (
                  <div key={`vp-${vi}`} className={cn(
                    "absolute z-10 flex flex-col items-center transition-all duration-700",
                    veptVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
                  )} style={{ transform: `translateX(${vept.x}px)` }}>

                    {/* Vepartment core box */}
                    <div className={cn(
                      "flex flex-col items-center justify-center transition-all duration-700",
                      veptVisible ? "opacity-100 scale-100" : "opacity-0 scale-50"
                    )} style={{
                      width: 200, height: 80,
                      backgroundColor: "#0D0D0F",
                      border: `2px solid ${vept.color}`,
                    }}>
                      <span className="font-sans text-[15px] font-semibold text-center whitespace-pre-line" style={{ color: "#F0F0F2" }}>
                        {vept.name}
                      </span>
                      <span className={cn(
                        "font-mono text-[10px] uppercase tracking-[0.1em] mt-1 transition-opacity duration-500",
                        step >= 3 ? "opacity-100" : "opacity-0"
                      )} style={{ color: vept.color }}>
                        {t("virtualDept")}
                      </span>
                    </div>

                    {/* Line down */}
                    <div className={cn("transition-all duration-500", step >= 3 ? "opacity-100" : "opacity-0")}
                      style={{ width: 1, height: 30, backgroundColor: `${vept.color}40` }} />

                    {/* Domain cards */}
                    <div className="flex flex-col gap-2">
                      {vept.domains.map((domain, di) => {
                        const domVisible = step >= 4 + vi * 3 + di;
                        return (
                          <div key={`dm-${vi}-${di}`} className={cn(
                            "flex items-center gap-2 px-4 py-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                            domVisible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-75 translate-y-1"
                          )} style={{
                            width: 180, backgroundColor: "#141416",
                            border: `1px solid ${vept.color}30`,
                          }}>
                            <div style={{ width: 6, height: 6, backgroundColor: vept.color, opacity: 0.7 }} />
                            <span className="font-sans text-[12px] font-medium leading-tight whitespace-pre-line" style={{ color: "#F0F0F2" }}>
                              {domain}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Center connector */}
              <div className={cn(
                "absolute z-0 transition-all duration-700",
                step >= 3 ? "opacity-100" : "opacity-0"
              )}>
                <div className="flex items-center gap-2">
                  <div style={{ width: 80, height: 1, backgroundColor: "#2A2A2E" }} />
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: "#71717A" }}>{t("vepartmentSystem")}</span>
                  <div style={{ width: 80, height: 1, backgroundColor: "#2A2A2E" }} />
                </div>
              </div>

            </div>

            {/* Bottom text */}
            <div className={cn(
              "absolute bottom-[8%] left-0 right-0 flex justify-center transition-all duration-1000",
              step >= 9 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )}>
              <p className="font-sans text-[16px] text-center max-w-[540px] leading-relaxed" style={{ color: "#A1A1AA" }}>
                {t("twoDepts")}
              </p>
            </div>

            {/* Scene counter */}
            <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 9 ? "opacity-100" : "opacity-0")}>
              <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>06 / {String(totalScenes).padStart(2, "0")}</span>
            </div>
          </div>
        );
      })()}


      {/* ═══ SCENE 6 — Domains Form → Inside a Domain ═══════════════ */}
      {(() => {
        const TASKS = [
          { name: t("tours"), cluster: 0, scatterX: -300, scatterY: -120, clusterX: -300, clusterY: -50 },
          { name: t("followUps"), cluster: 0, scatterX: -220, scatterY: -170, clusterX: -300, clusterY: 0 },
          { name: t("emails"), cluster: 0, scatterX: -350, scatterY: 20, clusterX: -300, clusterY: 50 },
          { name: t("trendScanning"), cluster: 1, scatterX: -40, scatterY: -150, clusterX: 0, clusterY: -50 },
          { name: t("moodBoards"), cluster: 1, scatterX: 80, scatterY: -100, clusterX: 0, clusterY: 0 },
          { name: t("forecasting"), cluster: 1, scatterX: -60, scatterY: 60, clusterX: 0, clusterY: 50 },
          { name: t("supplierSearch"), cluster: 2, scatterX: 250, scatterY: -130, clusterX: 300, clusterY: -50 },
          { name: t("certifications"), cluster: 2, scatterX: 340, scatterY: 30, clusterX: 300, clusterY: 0 },
          { name: t("outreach"), cluster: 2, scatterX: 200, scatterY: 80, clusterX: 300, clusterY: 50 },
        ];
        const CLUSTERS = [
          { name: t("onboardingEng"), color: "#5FA89A", x: -300 },
          { name: t("trendAnalysis"), color: "#9E87B5", x: 0 },
          { name: t("globalMapping"), color: "#7B9EB8", x: 300 },
        ];
        const CONNECTIONS = [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8]];
        const clustered = step >= 3;
        const phase2 = step >= 6; // transition to domain hierarchy (after labels shown)

        const LAYERS_D = [
          { name: t("foundation"), color: "#8C90A0", agents: [t("visitorDatabase"), t("touchpointKB")] },
          { name: t("strategy"), color: "#7B9EB8", agents: [t("journeyPlanner"), t("personaBuilder")] },
          { name: t("execution"), color: "#B89560", agents: [t("tourGuide"), t("followUpEmailer"), t("contentPublisher")] },
          { name: t("monitoring"), color: "#5FA89A", agents: [t("visitorAnalytics"), t("feedbackInterpreter")] },
          { name: t("growth"), color: "#7BA680", agents: [t("engagementOptimizer")] },
          { name: t("innovation"), color: "#9E87B5", agents: [t("experienceInnovator")] },
        ];

        return (
          <div className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            scene === 6 ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
            <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

              {/* ── PHASE 1: Clustering (steps 1-5) ── */}
              <div className={cn("absolute inset-0 flex items-center justify-center transition-all duration-1000",
                phase2 ? "opacity-0 pointer-events-none scale-95" : "opacity-100"
              )}>
                {/* Top label */}
                <div className={cn("absolute top-[10%] transition-all duration-700",
                  step >= 1 && !phase2 ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3"
                )}>
                  <span className="font-mono text-[11px] uppercase tracking-[0.15em]" style={{ color: "#71717A" }}>
                    {step < 3 ? t("scattered") : step < 4 ? t("clusterTogether") : t("clustersDomains")}
                  </span>
                </div>

                {/* Connection lines */}
                <svg className="absolute z-0 overflow-visible" style={{ width: 1, height: 1 }}>
                  {CONNECTIONS.map(([a, b], ci) => {
                    const ta = TASKS[a]; const tb = TASKS[b];
                    return (
                      <line key={`cn-${ci}`}
                        x1={clustered ? ta.clusterX : ta.scatterX} y1={clustered ? ta.clusterY : ta.scatterY}
                        x2={clustered ? tb.clusterX : tb.scatterX} y2={clustered ? tb.clusterY : tb.scatterY}
                        stroke={step >= 2 ? CLUSTERS[ta.cluster].color : "transparent"}
                        strokeWidth="1" strokeOpacity={0.4}
                        style={{ transition: "all 1s ease" }}
                      />
                    );
                  })}
                </svg>

                {/* Task boxes */}
                {TASKS.map((task, i) => {
                  const x = clustered ? task.clusterX : task.scatterX;
                  const y = clustered ? task.clusterY : task.scatterY;
                  const clusterColor = CLUSTERS[task.cluster].color;
                  const highlighted = step >= 2;
                  return (
                    <div key={`tk-${i}`} className={cn(
                      "absolute z-20 flex items-center gap-2 px-3 transition-all ease-[cubic-bezier(0.16,1,0.3,1)]",
                      step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-0"
                    )} style={{
                      width: 120, height: 36,
                      transform: `translate(${x}px, ${y}px)`,
                      backgroundColor: "#141416",
                      border: `1px solid ${highlighted ? clusterColor : "#2A2A2E"}`,
                      transitionDuration: clustered ? "1.2s" : "0.6s",
                    }}>
                      <div style={{ width: 6, height: 6, backgroundColor: highlighted ? clusterColor : "#3A3A3E", transition: "background-color 0.8s ease" }} />
                      <span className="font-mono text-[11px]" style={{ color: highlighted ? "#F0F0F2" : "#71717A", transition: "color 0.8s ease" }}>{task.name}</span>
                    </div>
                  );
                })}

                {/* Domain borders */}
                {CLUSTERS.map((cluster, ci) => (
                  <div key={`db-${ci}`} className={cn(
                    "absolute z-5 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                    step >= 4 ? "opacity-100 scale-100" : "opacity-0 scale-90"
                  )} style={{
                    width: 180, height: 200,
                    transform: `translate(${cluster.x}px, 0px)`,
                    border: `1px solid ${cluster.color}40`,
                    backgroundColor: `${cluster.color}08`,
                  }}>
                    <div className={cn("absolute -top-4 px-3 py-0.5 transition-opacity duration-500",
                      step >= 5 ? "opacity-100" : "opacity-0"
                    )} style={{ backgroundColor: "#0D0D0F" }}>
                      <span className="font-sans text-[11px] font-medium text-center leading-tight whitespace-pre-line" style={{ color: cluster.color }}>{cluster.name}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* ── PHASE 2: Hierarchy Discovery (steps 5+) ── */}
              <div className={cn("absolute inset-0 flex items-center justify-center transition-all duration-1000",
                phase2 ? "opacity-100" : "opacity-0 pointer-events-none"
              )}>
                {(() => {
                  // Tasks that will rearrange into layer rows
                  const HIERARCHY_TASKS = [
                    { task: t("visitorDB"), role: t("storesData"), layer: "Foundation", color: "#8C90A0", agent: t("visitorDataManager"), scatterX: -120, scatterY: -80 },
                    { task: t("journeyPlanning"), role: t("plansWorkflow"), layer: "Strategy", color: "#7B9EB8", agent: t("journeyPlannerAgent"), scatterX: 60, scatterY: -100 },
                    { task: t("tourGuidance"), role: t("takesAction"), layer: "Execution", color: "#B89560", agent: t("tourGuideAgent"), scatterX: -80, scatterY: 20 },
                    { task: t("followUpEmails"), role: t("takesAction"), layer: "Execution", color: "#B89560", agent: t("followUpEmailerAgent"), scatterX: 100, scatterY: 40 },
                    { task: t("visitorAnalyticsTask"), role: t("tracksResults"), layer: "Monitoring", color: "#5FA89A", agent: t("analyticsAgent"), scatterX: -40, scatterY: 100 },
                    { task: t("engagementTests"), role: t("optimizes"), layer: "Growth", color: "#7BA680", agent: t("engagementOptimizerAgent"), scatterX: 130, scatterY: -30 },
                    { task: t("newFormats"), role: t("innovates"), layer: "Innovation", color: "#9E87B5", agent: t("experienceInnovatorAgent"), scatterX: -130, scatterY: 60 },
                  ];
                  const LAYER_ORDER = ["Foundation", "Strategy", "Execution", "Monitoring", "Growth", "Innovation"];
                  const LAYER_STEP_MAP: Record<string, number> = { Foundation: 9, Strategy: 10, Execution: 11, Monitoring: 12, Growth: 13, Innovation: 14 };
                  const LAYER_LABEL: Record<string, string> = { Foundation: t("foundation"), Strategy: t("strategy"), Execution: t("execution"), Monitoring: t("monitoring"), Growth: t("growth"), Innovation: t("innovation") };

                  const arranged = step >= 7;
                  const showLayers = step >= 8;

                  return (
                    <>
                      {/* Top: Domain label */}
                      <div className={cn("absolute top-[8%] transition-all duration-700",
                        step >= 6 ? "opacity-100" : "opacity-0"
                      )}>
                        <div className="flex items-center gap-3">
                          <div style={{ width: 10, height: 10, backgroundColor: "#5FA89A" }} />
                          <span className="font-sans text-[14px] font-medium" style={{ color: "#F0F0F2" }}>{t("onboardingEng")}</span>
                          <span className="font-mono text-[10px] uppercase" style={{ color: "#71717A" }}>{t("domain")}</span>
                        </div>
                      </div>

                      {/* Subtitle — changes with steps */}
                      <div className={cn("absolute top-[13%] transition-all duration-500", step >= 6 ? "opacity-100" : "opacity-0")}>
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: "#71717A" }}>
                          {step < 7 ? t("tasksInDomain") : step < 8 ? t("diffRoles") : step < 15 ? t("roleMapsLayer") : t("layerGetsAgent")}
                        </span>
                      </div>

                      {/* Layer row labels (left side) */}
                      {showLayers && LAYER_ORDER.map((name, li) => {
                        const layerData = HIERARCHY_TASKS.find(t => t.layer === name);
                        const yPos = -130 + li * 52;
                        const layerActive = step >= LAYER_STEP_MAP[name];
                        return (
                          <div key={`lr-${li}`} className={cn("absolute z-10 flex items-center gap-2 transition-all duration-500",
                            showLayers ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-3"
                          )} style={{ transform: `translate(-320px, ${yPos}px)`, transitionDelay: `${li * 0.06}s` }}>
                            <div style={{ width: 7, height: 7, backgroundColor: layerData?.color || "#3A3A3E" }} />
                            <span className="font-mono text-[10px] font-medium" style={{ color: layerActive ? layerData?.color : "#3A3A3E", transition: "color 0.5s ease", width: 80 }}>{LAYER_LABEL[name]}</span>
                            {/* Role description */}
                            <span className={cn("font-mono text-[10px] transition-opacity duration-500", layerActive ? "opacity-100" : "opacity-0")}
                              style={{ color: "#71717A" }}>
                              {HIERARCHY_TASKS.find(t => t.layer === name)?.role}
                            </span>
                          </div>
                        );
                      })}

                      {/* Horizontal layer lines */}
                      {showLayers && LAYER_ORDER.map((_, li) => {
                        const yPos = -130 + li * 52;
                        return (
                          <div key={`hl-${li}`} className={cn("absolute z-0 transition-opacity duration-500", showLayers ? "opacity-100" : "opacity-0")}
                            style={{ width: 500, height: 1, backgroundColor: "#1C1C1F", transform: `translate(-30px, ${yPos}px)`, transitionDelay: `${li * 0.06}s` }} />
                        );
                      })}

                      {/* Task boxes — scatter then arrange into rows */}
                      {HIERARCHY_TASKS.map((ht, i) => {
                        const layerIndex = LAYER_ORDER.indexOf(ht.layer);
                        const sameLayerTasks = HIERARCHY_TASKS.filter(tt => tt.layer === ht.layer);
                        const indexInLayer = sameLayerTasks.indexOf(ht);
                        const arrangedX = -30 + indexInLayer * 160;
                        const arrangedY = -130 + layerIndex * 52;
                        const x = arranged ? arrangedX : ht.scatterX;
                        const y = arranged ? arrangedY : ht.scatterY;
                        const layerActive = step >= LAYER_STEP_MAP[ht.layer];
                        const showAgent = step >= 15;

                        return (
                          <div key={`ht-${i}`} className={cn("absolute z-20 flex items-center gap-2 px-3 transition-all ease-[cubic-bezier(0.16,1,0.3,1)]",
                            step >= 6 ? "opacity-100 scale-100" : "opacity-0 scale-0"
                          )} style={{
                            width: 145, height: 40,
                            transform: `translate(${x}px, ${y}px)`,
                            backgroundColor: layerActive ? "#141416" : "#0D0D0F",
                            border: `1px solid ${layerActive ? ht.color : "#2A2A2E"}`,
                            transitionDuration: arranged ? "1s" : "0.5s",
                          }}>
                            <div style={{ width: 6, height: 6, backgroundColor: layerActive ? ht.color : "#3A3A3E", transition: "background-color 0.5s ease" }} />
                            <div className="flex flex-col">
                              <span className="font-mono text-[10px]" style={{ color: layerActive ? "#F0F0F2" : "#71717A", transition: "color 0.5s ease" }}>
                                {showAgent ? ht.agent : ht.task}
                              </span>
                              {showAgent && (
                                <span className="font-mono text-[10px]" style={{ color: ht.color }}>{t("aiAgent")}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Summary */}
                      <div className={cn("absolute z-20 transition-all duration-700",
                        step >= 16 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                      )} style={{ transform: "translate(250px, 80px)" }}>
                        <div className="flex flex-col gap-1 px-4 py-3" style={{ border: "1px solid #2A2A2E", backgroundColor: "#141416" }}>
                          <span className="font-mono text-[10px] font-medium" style={{ color: "#F0F0F2" }}>7 {t("agentsSummary")}</span>
                          <span className="font-mono text-[10px] whitespace-pre-line" style={{ color: "#71717A" }}>{t("purposeAgent")}</span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

            </div>

            {/* Bottom text */}
            <div className={cn("absolute bottom-[8%] left-0 right-0 flex justify-center transition-all duration-1000",
              step >= 16 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )}>
              <p className="font-sans text-[16px] text-center max-w-[560px] leading-relaxed" style={{ color: "#A1A1AA" }}>
                {t("identifyNeeds")}
              </p>
            </div>

            {/* Scene counter */}
            <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 16 ? "opacity-100" : "opacity-0")}>
              <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>07 / {String(totalScenes).padStart(2, "0")}</span>
            </div>
          </div>
        );
      })()}


      {/* ═══ SCENE 7 — Human Governance ═══════════════════════════════ */}
      <div className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        scene === 7 ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

          {/* Human Supervisor — top */}
          <div className={cn(
            "absolute z-20 flex flex-col items-center justify-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
            step >= 2 ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-50 translate-y-3"
          )} style={{
            width: 200, height: 80,
            transform: "translateY(-180px)",
            backgroundColor: "#0D0D0F",
            border: "2px solid #F0F0F2",
          }}>
            <span className="font-sans text-[15px] font-semibold" style={{ color: "#F0F0F2" }}>{t("humanSupervisor")}</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.1em] mt-1" style={{ color: "#71717A" }}>{t("finalAuth")}</span>
          </div>

          {/* AI Agents row — bottom */}
          {[
            { name: t("supplierScout"), code: "GM-E1", x: -240 },
            { name: t("tourGuide"), code: "CX-E1", x: -80 },
            { name: t("trendScannerAgent"), code: "TA-E1", x: 80 },
            { name: t("brandScout"), code: "GM-E2", x: 240 },
          ].map((agent, i) => (
            <div key={`ga-${i}`} className={cn(
              "absolute z-20 flex items-center gap-2 px-3 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
              step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-0"
            )} style={{
              width: 140, height: 44,
              transform: `translate(${agent.x}px, 60px)`,
              backgroundColor: "#141416",
              border: "1px solid #B89560",
              transitionDelay: `${i * 0.1}s`,
            }}>
              <div style={{ width: 8, height: 8, backgroundColor: "#B89560" }} />
              <div className="flex flex-col">
                <span className="font-sans text-[11px] font-medium" style={{ color: "#F0F0F2" }}>{agent.name}</span>
                <span className="font-mono text-[10px]" style={{ color: "#71717A" }}>{agent.code}</span>
              </div>
            </div>
          ))}

          {/* Upward arrows — requests from agents to supervisor */}
          <svg className="absolute z-5 overflow-visible" style={{ width: 1, height: 1 }}>
            {[-240, -80, 80, 240].map((x, i) => (
              <line key={`up-${i}`}
                x1={x} y1={35} x2={x * 0.3} y2={-135}
                stroke="#F59E0B" strokeWidth="1"
                strokeDasharray="4 3"
                style={{
                  opacity: step >= 3 ? 0.6 : 0,
                  transition: `opacity 0.6s ease ${i * 0.15}s`,
                }}
              />
            ))}
            {/* Downward arrows — approvals back */}
            {[-180, -40, 120, 200].map((x, i) => (
              <line key={`down-${i}`}
                x1={x * 0.4} y1={-135} x2={x} y2={35}
                stroke="#00E676" strokeWidth="1"
                strokeDasharray="4 3"
                style={{
                  opacity: step >= 4 ? 0.6 : 0,
                  transition: `opacity 0.6s ease ${i * 0.15}s`,
                }}
              />
            ))}
          </svg>

          {/* Arrow labels */}
          <div className={cn("absolute z-10 transition-all duration-500", step >= 3 ? "opacity-100" : "opacity-0")}
            style={{ transform: "translate(-180px, -50px)" }}>
            <span className="font-mono text-[10px] uppercase" style={{ color: "#F59E0B" }}>{t("requestApproval")}</span>
          </div>
          <div className={cn("absolute z-10 transition-all duration-500", step >= 4 ? "opacity-100" : "opacity-0")}
            style={{ transform: "translate(100px, -50px)" }}>
            <span className="font-mono text-[10px] uppercase" style={{ color: "#00E676" }}>{t("approvedDenied")}</span>
          </div>

          {/* AI execution / Human control labels */}
          <div className={cn("absolute z-10 flex gap-16 transition-all duration-700",
            step >= 5 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          )} style={{ transform: "translateY(140px)" }}>
            <div className="flex flex-col items-center gap-1">
              <span className="font-sans text-[18px] font-medium" style={{ color: "#F0F0F2" }}>{t("aiExecution")}</span>
              <span className="font-mono text-[10px] uppercase" style={{ color: "#B89560" }}>{t("autonomous")}</span>
            </div>
            <div style={{ width: 1, height: 40, backgroundColor: "#2A2A2E" }} />
            <div className="flex flex-col items-center gap-1">
              <span className="font-sans text-[18px] font-medium" style={{ color: "#F0F0F2" }}>{t("humanControl")}</span>
              <span className="font-mono text-[10px] uppercase" style={{ color: "#00E676" }}>{t("approvalsOn")}</span>
            </div>
          </div>

          {/* Can / Cannot boxes */}
          <div className={cn("absolute z-10 flex gap-8 transition-all duration-700",
            step >= 6 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          )} style={{ transform: "translateY(210px)" }}>
            <div className="px-4 py-3" style={{ backgroundColor: "#141416", border: "1px solid #00E67630" }}>
              <span className="font-mono text-[10px] uppercase block mb-2" style={{ color: "#00E676" }}>{t("canDo")}</span>
              {[t("searchResearch"), t("buildProfiles"), t("draftReports")].map((item, i) => (
                <div key={i} className="flex items-center gap-1.5 mb-1">
                  <div style={{ width: 4, height: 4, backgroundColor: "#00E676" }} />
                  <span className="font-mono text-[10px]" style={{ color: "#A1A1AA" }}>{item}</span>
                </div>
              ))}
            </div>
            <div className="px-4 py-3" style={{ backgroundColor: "#141416", border: "1px solid #EF444430" }}>
              <span className="font-mono text-[10px] uppercase block mb-2" style={{ color: "#EF4444" }}>{t("needsApproval")}</span>
              {[t("sendOutreach"), t("commitBudget"), t("publishExt")].map((item, i) => (
                <div key={i} className="flex items-center gap-1.5 mb-1">
                  <div style={{ width: 4, height: 4, backgroundColor: "#EF4444" }} />
                  <span className="font-mono text-[10px]" style={{ color: "#A1A1AA" }}>{item}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Bottom text */}
        <div className={cn("absolute bottom-[8%] left-0 right-0 flex justify-center transition-all duration-1000",
          step >= 7 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
        )}>
          <p className="font-sans text-[16px] text-center max-w-[540px] leading-relaxed" style={{ color: "#A1A1AA" }}>
            {t("govBottom")}
          </p>
        </div>

        {/* Scene counter */}
        <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 7 ? "opacity-100" : "opacity-0")}>
          <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>08 / {String(totalScenes).padStart(2, "0")}</span>
        </div>
      </div>

      {/* ═══ SCENE 8 — System Activated ══════════════════════════════ */}
      {(() => {
        const FLOWS = [
          { input: t("markets"), agent: t("trendScannerAgent"), output: t("shortlists"), color: "#9E87B5", y: -110 },
          { input: t("visitors"), agent: t("tourGuide"), output: t("followUpsOutput"), color: "#5FA89A", y: -35 },
          { input: t("suppliers"), agent: t("supplierScout"), output: t("profiles"), color: "#7B9EB8", y: 40 },
          { input: t("luxuryBrands"), agent: t("brandScout"), output: t("opportunities"), color: "#B89560", y: 115 },
        ];

        return (
          <div className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            scene === 8 ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
            <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>

              {/* Column headers */}
              <div className={cn("absolute z-10 flex items-center transition-all duration-700",
                step >= 2 ? "opacity-100" : "opacity-0"
              )} style={{ transform: "translateY(-180px)" }}>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: "#71717A", width: 140, textAlign: "center", transform: "translateX(-310px)" }}>{t("input")}</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: "#71717A", width: 160, textAlign: "center" }}>{t("aiAgent")}</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: "#71717A", width: 140, textAlign: "center", transform: "translateX(310px)" }}>{t("output")}</span>
              </div>

              {FLOWS.map((flow, fi) => {
                const inputVisible = step >= 1;
                const agentVisible = step >= 2;
                const outputVisible = step >= 3;
                const flowActive = step >= 4 + fi;
                const allFlowing = step >= 8;

                return (
                  <React.Fragment key={`fl-${fi}`}>
                    {/* Input source — left */}
                    <div className={cn(
                      "absolute z-20 flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      inputVisible ? "opacity-100 scale-100" : "opacity-0 scale-0"
                    )} style={{
                      width: 130, height: 48,
                      transform: `translate(-310px, ${flow.y}px)`,
                      backgroundColor: "#141416",
                      border: `1px solid ${flowActive ? flow.color : "#2A2A2E"}`,
                      transitionDelay: `${fi * 0.1}s`,
                      transition: "all 0.5s ease",
                    }}>
                      <span className="font-sans text-[13px] font-medium" style={{ color: flowActive ? "#F0F0F2" : "#71717A", transition: "color 0.5s ease" }}>{flow.input}</span>
                    </div>

                    {/* Agent — center */}
                    <div className={cn(
                      "absolute z-20 flex flex-col items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      agentVisible ? "opacity-100 scale-100" : "opacity-0 scale-0"
                    )} style={{
                      width: 155, height: 48,
                      transform: `translate(0px, ${flow.y}px)`,
                      backgroundColor: "#1C1C1F",
                      border: `1px solid ${flowActive ? flow.color : "#2A2A2E"}`,
                      transitionDelay: `${fi * 0.1}s`,
                      transition: "all 0.5s ease",
                    }}>
                      <span className="font-sans text-[12px] font-medium" style={{ color: flowActive ? "#F0F0F2" : "#71717A", transition: "color 0.5s ease" }}>{flow.agent}</span>
                      {flowActive && <span className="font-mono text-[10px]" style={{ color: flow.color }}>{t("processing")}</span>}
                    </div>

                    {/* Output — right */}
                    <div className={cn(
                      "absolute z-20 flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      outputVisible ? "opacity-100 scale-100" : "opacity-0 scale-0"
                    )} style={{
                      width: 130, height: 48,
                      transform: `translate(310px, ${flow.y}px)`,
                      backgroundColor: "#141416",
                      border: `1px solid ${flowActive ? "#00E676" : "#2A2A2E"}`,
                      transitionDelay: `${fi * 0.1}s`,
                      transition: "all 0.5s ease",
                    }}>
                      <span className="font-sans text-[13px] font-medium" style={{ color: flowActive ? "#00E676" : "#71717A", transition: "color 0.5s ease" }}>{flow.output}</span>
                    </div>

                    {/* Flow lines + animated dots */}
                    {/* Input → Agent line */}
                    <div className="absolute z-0" style={{
                      width: 175, height: 1,
                      transform: `translate(-155px, ${flow.y}px)`,
                      backgroundColor: flowActive ? `${flow.color}40` : "#1C1C1F",
                      transition: "background-color 0.5s ease",
                    }}>
                      {(flowActive || allFlowing) && (
                        <div className="absolute top-[-2px] w-[5px] h-[5px]" style={{
                          backgroundColor: flow.color,
                          animation: `vid-flow-dot ${allFlowing ? 1.8 : 2.5}s linear ${fi * 0.3}s infinite`,
                        }} />
                      )}
                    </div>

                    {/* Agent → Output line */}
                    <div className="absolute z-0" style={{
                      width: 155, height: 1,
                      transform: `translate(155px, ${flow.y}px)`,
                      backgroundColor: flowActive ? `${flow.color}40` : "#1C1C1F",
                      transition: "background-color 0.5s ease",
                    }}>
                      {(flowActive || allFlowing) && (
                        <div className="absolute top-[-2px] w-[5px] h-[5px]" style={{
                          backgroundColor: "#00E676",
                          animation: `vid-flow-dot ${allFlowing ? 1.5 : 2.2}s linear ${0.5 + fi * 0.3}s infinite`,
                        }} />
                      )}
                    </div>
                  </React.Fragment>
                );
              })}

              {/* System Active label */}
              <div className={cn("absolute z-10 flex items-center gap-3 transition-all duration-700",
                step >= 8 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
              )} style={{ transform: "translateY(180px)" }}>
                <div style={{ width: 8, height: 8, backgroundColor: "#00E676" }} className={step >= 8 ? "animate-pulse" : ""} />
                <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.15em]" style={{ color: "#00E676" }}>{t("systemActive")}</span>
                <span className="font-mono text-[10px]" style={{ color: "#71717A" }}>{t("allFlows")}</span>
              </div>

            </div>

            {/* Bottom text */}
            <div className={cn("absolute bottom-[8%] left-0 right-0 flex justify-center transition-all duration-1000",
              step >= 9 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )}>
              <p className="font-sans text-[16px] text-center max-w-[540px] leading-relaxed" style={{ color: "#A1A1AA" }}>
                {t("flowBottom")}
              </p>
            </div>

            {/* Scene counter */}
            <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 9 ? "opacity-100" : "opacity-0")}>
              <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>09 / {String(totalScenes).padStart(2, "0")}</span>
            </div>
          </div>
        );
      })()}

      {/* ═══ SCENE 9 — Final Overview ═══════════════════════════════ */}
      {(() => {
        const MKT_DOMAINS = [t("onboarding"), t("trends"), t("omnichannel")];
        const SLS_DOMAINS = [t("globalMapping"), t("talentsEco")];

        return (
          <div className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            scene === 9 ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
            <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>
              {/* Zoom-out container */}
              <div style={{
                animation: step >= 7 ? "vid-zoom-out 4s ease-out forwards" : "none",
                transform: "scale(1.15)",
              }}>
                <div className="relative flex flex-col items-center">

                  {/* RATTI — top */}
                  <div className={cn(
                    "flex items-center justify-center transition-all duration-700",
                    step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-50"
                  )} style={{
                    width: 160, height: 80,
                    backgroundColor: "#0D0D0F",
                    border: "2px solid #F0F0F2",
                  }}>
                    <span className="font-mono text-[22px] font-semibold uppercase tracking-[0.25em]" style={{ color: "#F0F0F2" }}>Ratti</span>
                  </div>

                  {/* Connector line */}
                  <div className={cn("transition-all duration-500", step >= 2 ? "opacity-100" : "opacity-0")}
                    style={{ width: 1, height: 30, backgroundColor: "#F0F0F2" }} />

                  {/* Vepartment System */}
                  <div className={cn(
                    "flex flex-col items-center justify-center transition-all duration-700",
                    step >= 2 ? "opacity-100 scale-100" : "opacity-0 scale-50"
                  )} style={{
                    width: 220, height: 60,
                    backgroundColor: "#0D0D0F",
                    border: "2px solid #00E676",
                  }}>
                    <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.15em]" style={{ color: "#00E676" }}>{t("vepartmentSystem")}</span>
                    <span className="font-mono text-[10px] uppercase mt-0.5" style={{ color: "#71717A" }}>{t("aiOpLayer")}</span>
                  </div>

                  {/* Split lines to departments */}
                  <div className={cn("flex items-start justify-center transition-all duration-500", step >= 3 ? "opacity-100" : "opacity-0")}>
                    <div style={{ width: 200, height: 30, borderBottom: "1px solid #00E67640", borderLeft: "1px solid #00E67640", borderRight: "1px solid #00E67640" }} />
                  </div>

                  {/* Two departments side by side */}
                  <div className="flex gap-16 items-start">
                    {/* Marketing */}
                    <div className="flex flex-col items-center">
                      <div className={cn(
                        "flex flex-col items-center justify-center transition-all duration-700",
                        step >= 3 ? "opacity-100 scale-100" : "opacity-0 scale-50"
                      )} style={{
                        width: 180, height: 60,
                        backgroundColor: "#141416",
                        border: "2px solid #E879F9",
                      }}>
                        <span className="font-sans text-[14px] font-semibold" style={{ color: "#F0F0F2" }}>{t("marketing")}</span>
                        <span className="font-mono text-[10px] uppercase mt-0.5" style={{ color: "#E879F9" }}>{t("virtualDept")}</span>
                      </div>

                      {/* Marketing domains */}
                      <div className={cn("flex flex-col gap-1.5 mt-3 transition-all duration-500", step >= 4 ? "opacity-100" : "opacity-0")}>
                        {MKT_DOMAINS.map((d, i) => (
                          <div key={i} className={cn("flex items-center gap-2 px-3 py-2 transition-all duration-500",
                            step >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
                          )} style={{
                            width: 160, backgroundColor: "#141416",
                            border: "1px solid #E879F930",
                            transitionDelay: `${i * 0.1}s`,
                          }}>
                            <div style={{ width: 5, height: 5, backgroundColor: "#E879F9", opacity: 0.6 }} />
                            <span className="font-mono text-[10px]" style={{ color: "#F0F0F2" }}>{d}</span>
                            {/* Agent dots */}
                            {step >= 5 && (
                              <div className="flex gap-0.5 ml-auto">
                                {[0, 1, 2].map(a => (
                                  <div key={a} style={{ width: 4, height: 4, backgroundColor: "#E879F9", opacity: 0.4 }} />
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Sales & Partnerships */}
                    <div className="flex flex-col items-center">
                      <div className={cn(
                        "flex flex-col items-center justify-center transition-all duration-700",
                        step >= 3 ? "opacity-100 scale-100" : "opacity-0 scale-50"
                      )} style={{
                        width: 180, height: 60,
                        backgroundColor: "#141416",
                        border: "2px solid #34D399",
                        transitionDelay: "0.15s",
                      }}>
                        <span className="font-sans text-[14px] font-semibold" style={{ color: "#F0F0F2" }}>{t("salesPartners")}</span>
                        <span className="font-mono text-[10px] uppercase mt-0.5" style={{ color: "#34D399" }}>{t("virtualDept")}</span>
                      </div>

                      {/* Sales domains */}
                      <div className={cn("flex flex-col gap-1.5 mt-3 transition-all duration-500", step >= 4 ? "opacity-100" : "opacity-0")}>
                        {SLS_DOMAINS.map((d, i) => (
                          <div key={i} className={cn("flex items-center gap-2 px-3 py-2 transition-all duration-500",
                            step >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
                          )} style={{
                            width: 160, backgroundColor: "#141416",
                            border: "1px solid #34D39930",
                            transitionDelay: `${(i + 3) * 0.1}s`,
                          }}>
                            <div style={{ width: 5, height: 5, backgroundColor: "#34D399", opacity: 0.6 }} />
                            <span className="font-mono text-[10px]" style={{ color: "#F0F0F2" }}>{d}</span>
                            {step >= 5 && (
                              <div className="flex gap-0.5 ml-auto">
                                {[0, 1, 2].map(a => (
                                  <div key={a} style={{ width: 4, height: 4, backgroundColor: "#34D399", opacity: 0.4 }} />
                                ))}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              {/* Connecting lines — appear after domains */}
              <svg className={cn("absolute z-0 overflow-visible transition-opacity duration-700", step >= 6 ? "opacity-100" : "opacity-0")}
                style={{ width: 1, height: 1 }}>
                {/* Cross-connections showing interconnection */}
                <line x1={-100} y1={80} x2={100} y2={80} stroke="#2A2A2E" strokeWidth="1" strokeDasharray="3 4" />
                <line x1={-80} y1={130} x2={80} y2={130} stroke="#2A2A2E" strokeWidth="1" strokeDasharray="3 4" />
              </svg>

              {/* Final system label — appears on zoom out */}
              <div className={cn("absolute z-30 transition-all duration-1000",
                step >= 8 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              )} style={{ transform: "translateY(220px)" }}>
                <div className="flex flex-col items-center gap-2">
                  <div className="flex items-center gap-3">
                    <div style={{ width: 40, height: 1, backgroundColor: "#2A2A2E" }} />
                    <span className="font-mono text-[11px] uppercase tracking-[0.15em]" style={{ color: "#F0F0F2" }}>
                      {t("oneSystem")}
                    </span>
                    <div style={{ width: 40, height: 1, backgroundColor: "#2A2A2E" }} />
                  </div>
                  <div className="flex items-center gap-6 mt-2">
                    {[
                      { n: "2", label: t("departments") },
                      { n: "5", label: t("domains") },
                      { n: "30+", label: t("agents") },
                      { n: "6", label: t("layers") },
                    ].map((stat, i) => (
                      <div key={i} className="flex flex-col items-center">
                        <span className="font-mono text-[20px] font-semibold" style={{ color: "#F0F0F2" }}>{stat.n}</span>
                        <span className="font-mono text-[10px] uppercase tracking-[0.1em]" style={{ color: "#71717A" }}>{stat.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>

            {/* Bottom text */}
            <div className={cn("absolute bottom-[3%] left-0 right-0 flex justify-center transition-all duration-1000",
              step >= 8 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )}>
              <p className="font-sans text-[14px] text-center max-w-[540px] leading-relaxed" style={{ color: "#71717A" }}>
                {t("overviewBottom")}
              </p>
            </div>

            {/* Scene counter */}
            <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 8 ? "opacity-100" : "opacity-0")}>
              <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>10 / {String(totalScenes).padStart(2, "0")}</span>
            </div>
          </div>
        );
      })()}

      {/* ═══ SCENE 10 — Scale & Learn (Org Chart) ═════════════════ */}
      {(() => {
        const DEPTS = [
          { name: t("marketing"), color: "#E879F9", domains: [t("onboarding"), t("trends"), t("omnichannel")], newDomain: t("brandStrategy"), newStep: 2 },
          { name: t("salesPartners"), color: "#34D399", domains: [t("globalMapping"), t("talentsEco")], newDomain: t("partnerships"), newStep: 3 },
          { name: t("branding"), color: "#F59E0B", domains: [t("identity"), t("guidelines")], newDomain: null, newStep: null, appearStep: 5, domainStep: 6 },
          { name: t("archive"), color: "#A78BFA", domains: [t("digitalArchive"), t("heritage")], newDomain: null, newStep: null, appearStep: 5, domainStep: 6 },
          { name: t("sustainability"), color: "#22D3EE", domains: [t("compliance"), t("reporting")], newDomain: null, newStep: null, appearStep: 7, domainStep: 8 },
          { name: t("product"), color: "#FB7185", domains: [t("development"), t("testing")], newDomain: null, newStep: null, appearStep: 7, domainStep: 8 },
        ];

        return (
          <div className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            scene === 10 ? "opacity-100" : "opacity-0 pointer-events-none"
          )}>
            <div className="absolute inset-0 flex items-center justify-center" style={{ transform: `scale(${viewScale})` }}>
              <div className="flex flex-col items-center" style={{ transform: "translateY(-30px)" }}>

                {/* RATTI */}
                <div className={cn("flex items-center justify-center transition-all duration-700",
                  step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-50"
                )} style={{ width: 120, height: 56, backgroundColor: "#0D0D0F", border: "2px solid #F0F0F2" }}>
                  <span className="font-mono text-[16px] font-semibold uppercase tracking-[0.2em]" style={{ color: "#F0F0F2" }}>Ratti</span>
                </div>

                <div className={cn("transition-opacity duration-500", step >= 1 ? "opacity-100" : "opacity-0")}
                  style={{ width: 1, height: 20, backgroundColor: "#00E676" }} />

                {/* Vepartment System */}
                <div className={cn("flex items-center justify-center transition-all duration-700",
                  step >= 1 ? "opacity-100 scale-100" : "opacity-0 scale-50"
                )} style={{ width: 160, height: 36, backgroundColor: "#0D0D0F", border: "1px solid #00E676" }}>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em]" style={{ color: "#00E676" }}>{t("vepartmentSystem")}</span>
                </div>

                {/* Split to departments */}
                <div className={cn("transition-all duration-800", step >= 1 ? "opacity-100" : "opacity-0")}
                  style={{ width: step >= 5 ? 820 : 340, height: 20, borderBottom: "1px solid #2A2A2E", borderLeft: "1px solid #2A2A2E", borderRight: "1px solid #2A2A2E", transition: "width 1s ease" }} />

                {/* Departments row */}
                <div className="flex items-start flex-wrap justify-center" style={{ gap: 12 }}>

                  {DEPTS.map((dept, di) => {
                    const isOriginal = di < 2;
                    const deptVisible = isOriginal ? step >= 1 : step >= (dept.appearStep || 99);
                    const domainsVisible = isOriginal ? step >= 1 : step >= (dept.domainStep || 99);
                    const newDomainVisible = dept.newDomain ? step >= (dept.newStep || 99) : false;
                    const agentsVisible = step >= 4;

                    return (
                      <div key={di} className={cn(
                        "flex flex-col items-center transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]",
                        deptVisible ? "opacity-100 scale-100 translate-y-0" : "opacity-0 scale-75 translate-y-2"
                      )}>
                        <div className={cn("transition-opacity duration-500", deptVisible ? "opacity-100" : "opacity-0")}
                          style={{ width: 1, height: 10, backgroundColor: dept.color }} />

                        {/* Dept box */}
                        <div style={{
                          width: 120, height: 38,
                          backgroundColor: "#141416",
                          border: `${isOriginal ? 1 : 2}px solid ${dept.color}`,
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                        }}>
                          <span className="font-sans text-[11px] font-semibold" style={{ color: "#F0F0F2" }}>{dept.name}</span>
                          {!isOriginal && <span className="font-mono text-[10px] uppercase" style={{ color: dept.color }}>{t("newLabel")}</span>}
                        </div>

                        {/* Domains */}
                        <div className="flex flex-col gap-0.5 mt-1.5">
                          {dept.domains.map((d, i) => (
                            <div key={i} className={cn("flex items-center gap-1 px-2 py-0.5 transition-all duration-400",
                              domainsVisible ? "opacity-100" : "opacity-0"
                            )} style={{ width: 115, backgroundColor: "#1C1C1F", border: `1px solid ${dept.color}20`, transitionDelay: `${i * 0.08}s` }}>
                              <div style={{ width: 3, height: 3, backgroundColor: dept.color, opacity: 0.5 }} />
                              <span className="font-mono text-[10px]" style={{ color: "#A1A1AA" }}>{d}</span>
                              {agentsVisible && domainsVisible && (
                                <div className="flex gap-0.5 ml-auto">
                                  {[0, 1].map(a => <div key={a} style={{ width: 2, height: 2, backgroundColor: dept.color, opacity: 0.3 }} />)}
                                </div>
                              )}
                            </div>
                          ))}
                          {/* New domain for original depts */}
                          {dept.newDomain && (
                            <div className={cn("flex items-center gap-1 px-2 py-0.5 transition-all duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]",
                              newDomainVisible ? "opacity-100 scale-100" : "opacity-0 scale-75"
                            )} style={{ width: 115, backgroundColor: "#141416", border: `1px solid ${dept.color}` }}>
                              <span className="font-mono text-[10px]" style={{ color: dept.color }}>+</span>
                              <span className="font-mono text-[10px] font-medium" style={{ color: "#F0F0F2" }}>{dept.newDomain}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                </div>
              </div>

              {/* Scale label — merged with bottom text */}
              <div className={cn("absolute z-20 flex flex-col items-center gap-2 transition-all duration-1000",
                step >= 9 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              )} style={{ transform: "translateY(195px)" }}>
                <span className="font-sans text-[18px] font-medium" style={{ color: "#F0F0F2" }}>
                  {t("scaleUpDown")}
                </span>
                <div className="flex items-center gap-3 mt-1">
                  {[
                    { label: t("addDepts"), icon: "+" },
                    { label: t("addDomains"), icon: "+" },
                    { label: t("addAgents"), icon: "+" },
                    { label: t("pauseAnytime"), icon: "‖" },
                  ].map((a, i) => (
                    <div key={i} className="flex items-center gap-1.5 px-2.5 py-1" style={{ border: "1px solid #2A2A2E" }}>
                      <span className="font-mono text-[10px]" style={{ color: "#00E676" }}>{a.icon}</span>
                      <span className="font-mono text-[10px]" style={{ color: "#A1A1AA" }}>{a.label}</span>
                    </div>
                  ))}
                </div>
                <p className={cn("font-sans text-[12px] text-center max-w-[520px] mt-1 transition-opacity duration-700",
                  step >= 10 ? "opacity-100" : "opacity-0"
                )} style={{ color: "#71717A" }}>
                  {t("scaleBottom")}
                </p>
              </div>

            </div>

            {/* Scene counter */}
            <div className={cn("absolute bottom-16 right-8 transition-opacity duration-700", step >= 10 ? "opacity-100" : "opacity-0")}>
              <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>11 / {String(totalScenes).padStart(2, "0")}</span>
            </div>
          </div>
        );
      })()}

      {/* ═══ SCENE 11 — Final Frame ═════════════════════════════════ */}
      <div className={cn(
        "absolute inset-0 transition-opacity duration-1000",
        scene === 11 ? "opacity-100" : "opacity-0 pointer-events-none"
      )}>
        <div className="absolute inset-0 flex items-center justify-center z-20" style={{ transform: `scale(${viewScale})` }}>
          <div className="flex flex-col items-center">

            {/* Title */}
            <span className={cn(
              "font-mono text-[32px] font-semibold uppercase tracking-[0.3em] transition-all duration-1000",
              step >= 1 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )} style={{ color: "#F0F0F2" }}>
              Ratti
            </span>

            {/* Subtitle */}
            <span className={cn(
              "font-mono text-[14px] uppercase tracking-[0.2em] mt-2 transition-all duration-1000",
              step >= 2 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
            )} style={{ color: "#00E676" }}>
              {t("virtualDept")}
            </span>

            {/* by Vepartment */}
            <span className={cn(
              "font-mono text-[11px] uppercase tracking-[0.15em] mt-1 transition-all duration-700",
              step >= 2 ? "opacity-100" : "opacity-0"
            )} style={{ color: "#71717A" }}>
              by Vepartment
            </span>

            {/* Tagline */}
            <p className={cn(
              "font-sans text-[15px] text-center max-w-[400px] mt-6 leading-relaxed transition-all duration-1000",
              step >= 3 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
            )} style={{ color: "#A1A1AA" }}>
              {t("aiInfra")}
            </p>

            {/* Divider */}
            <div className={cn("mt-8 transition-all duration-1000",
              step >= 4 ? "opacity-100" : "opacity-0"
            )} style={{ width: 60, height: 1, backgroundColor: "#2A2A2E", transform: step >= 4 ? "scaleX(1)" : "scaleX(0)", transition: "transform 1s ease, opacity 1s ease" }} />

            {/* Go deeper CTA */}
            <div className={cn("flex flex-col items-center mt-8 transition-all duration-1000",
              step >= 4 ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
            )}>
              <span className="font-sans text-[13px] mb-4" style={{ color: "#71717A" }}>
                {t("wantSee")}
              </span>
              <a
                href="/demo"
                className={cn("flex items-center gap-3 px-8 py-4 font-mono text-[13px] uppercase tracking-[0.12em] transition-all duration-500",
                  step >= 5 ? "animate-pulse" : ""
                )}
                style={{
                  color: "#00E676",
                  border: "2px solid #00E676",
                  backgroundColor: step >= 5 ? "#00E67610" : "transparent",
                  transition: "background-color 0.5s ease",
                }}
                onClick={(e) => { e.stopPropagation(); }}
              >
                {t("exploreDemo")}
              </a>
            </div>

          </div>
        </div>

        {/* Scene counter */}
        <div className={cn("absolute bottom-16 right-8 z-20 transition-opacity duration-700",
          step >= 1 ? "opacity-100" : "opacity-0"
        )}>
          <span className="text-[10px] font-mono" style={{ color: "#71717A" }}>12 / {String(totalScenes).padStart(2, "0")}</span>
        </div>
      </div>

      {/* ── Navigation bar ──────────────────────────────────────────── */}
      {scene >= 0 && (
        <div className="absolute bottom-0 left-0 right-0 z-50 flex flex-col">
          {/* Progress bar */}
          {playing && (
            <div className="h-[2px]" style={{ backgroundColor: "#141416" }}>
              <div
                className="h-full"
                style={{ backgroundColor: "#00E676", opacity: 0.5, animation: `vid-progress ${DURATIONS[scene]}ms linear both` }}
                key={scene}
              />
            </div>
          )}
          {/* Controls */}
          <div className="flex items-center justify-between px-3 py-2 sm:px-6 sm:py-3" style={{ backgroundColor: "#0D0D0F" }}>
            {/* Lang + Back */}
            <div className="flex items-center gap-1 sm:gap-2">
              <div className="flex" style={{ border: "1px solid #2A2A2E" }}>
                <button onClick={() => setLang("en")} className="px-2 py-1.5 font-mono text-[10px] transition-colors"
                  style={{ backgroundColor: lang === "en" ? "#1C1C1F" : "transparent", color: lang === "en" ? "#F0F0F2" : "#3A3A3E" }}>EN</button>
                <button onClick={() => setLang("it")} className="px-2 py-1.5 font-mono text-[10px] transition-colors"
                  style={{ backgroundColor: lang === "it" ? "#1C1C1F" : "transparent", color: lang === "it" ? "#F0F0F2" : "#3A3A3E" }}>IT</button>
              </div>
              <button
                onClick={prev}
                disabled={scene <= 0}
                className="flex items-center gap-1 sm:gap-2 px-2 py-1.5 sm:px-4 sm:py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
                style={{
                  color: scene <= 0 ? "#2A2A2E" : "#A1A1AA",
                  border: `1px solid ${scene <= 0 ? "#1C1C1F" : "#2A2A2E"}`,
                  cursor: scene <= 0 ? "not-allowed" : "pointer",
                }}
              >
                <span>←</span><span className="hidden sm:inline"> Back</span>
              </button>
            </div>

            {/* Scene dots + pause */}
            <div className="flex items-center gap-2 sm:gap-4">
              <div className="flex items-center gap-1 sm:gap-2">
                {DURATIONS.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => goTo(i)}
                    className="transition-all duration-300"
                    style={{
                      width: i === scene ? 16 : 6,
                      height: 6,
                      backgroundColor: i === scene ? "#F0F0F2" : i < scene ? "#3A3A3E" : "#1C1C1F",
                    }}
                  />
                ))}
              </div>
              {/* Pause / Play */}
              <button
                onClick={togglePause}
                className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center transition-colors"
                style={{ border: "1px solid #2A2A2E" }}
              >
                {playing ? (
                  <div className="flex gap-1">
                    <div style={{ width: 3, height: 12, backgroundColor: "#F0F0F2" }} />
                    <div style={{ width: 3, height: 12, backgroundColor: "#F0F0F2" }} />
                  </div>
                ) : (
                  <div className="w-0 h-0 ml-0.5" style={{ borderLeft: "8px solid #F0F0F2", borderTop: "5px solid transparent", borderBottom: "5px solid transparent" }} />
                )}
              </button>
            </div>

            {/* Next */}
            <button
              onClick={next}
              disabled={scene >= totalScenes - 1}
              className="flex items-center gap-1 sm:gap-2 px-2 py-1.5 sm:px-4 sm:py-2 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors"
              style={{
                color: scene >= totalScenes - 1 ? "#2A2A2E" : "#A1A1AA",
                border: `1px solid ${scene >= totalScenes - 1 ? "#1C1C1F" : "#2A2A2E"}`,
                cursor: scene >= totalScenes - 1 ? "not-allowed" : "pointer",
              }}
            >
              <span className="hidden sm:inline">Next </span><span>→</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
