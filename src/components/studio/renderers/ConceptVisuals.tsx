"use client";

import { useState, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";
import { IconPlus, IconX, IconLoader } from "@/components/icons";
import { BrandLogo, logoSrc } from "@/components/ui/brand-logo";

// ══════════════════════════════════════════════════════════════════════════
// Concept-specific visual elements for the Studio
// Renders above section content to give spatial/visual context
// ══════════════════════════════════════════════════════════════════════════

interface ConceptVisualProps {
  conceptId: string;
  sections: Array<{ title: string; body: string; approved: boolean }>;
  status: "empty" | "generating" | "draft" | "approved";
  brandName?: string;
  sector?: string;
}

export function ConceptVisual({ conceptId, sections, status, brandName, sector }: ConceptVisualProps) {
  if (status === "empty" || status === "generating") return null;

  switch (conceptId) {
    case "brand-positioning-strategy":
    case "brand-positioning":
      return <PositioningMap sections={sections} brandName={brandName} sector={sector} />;
    case "brand-voice":
    case "verbal-identity":
      return <ToneSpectrum sections={sections} />;
    case "brand-persona":
    case "brand-archetype":
      return <PersonaCard sections={sections} />;
    case "brand-messaging":
      return <MessagingPyramid sections={sections} />;
    case "brand-prism":
      return <BrandPrism sections={sections} />;
    case "brand-health":
    case "brand-equity":
      return <HealthRadar sections={sections} />;
    default:
      return <SectionProgress sections={sections} />;
  }
}

// ── Section progress bar (default for all concepts) ──────────────────────

function SectionProgress({ sections }: { sections: Array<{ approved: boolean }> }) {
  if (sections.length === 0) return null;
  const approved = sections.filter(s => s.approved).length;
  const pct = Math.round((approved / sections.length) * 100);

  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="flex gap-[2px] flex-1">
        {sections.map((s, i) => (
          <div
            key={i}
            className="h-1 flex-1 transition-colors"
            style={{ backgroundColor: s.approved ? "#22C55E" : "#2A2A2E" }}
          />
        ))}
      </div>
      <span className="text-[10px] font-mono text-foreground-dim shrink-0">{approved}/{sections.length}</span>
    </div>
  );
}

// ── Positioning Map (interactive with Brandfetch) ────────────────────────

interface Competitor {
  name: string;
  domain: string;
  x: number;
  y: number;
}


// Known industry competitors — name + domain for logo
const INDUSTRY_COMPETITORS: Record<string, Array<{ name: string; domain: string }>> = {
  "travel":         [{ name: "Booking.com", domain: "booking.com" }, { name: "Airbnb", domain: "airbnb.com" }, { name: "Expedia", domain: "expedia.com" }, { name: "TripAdvisor", domain: "tripadvisor.com" }, { name: "Kayak", domain: "kayak.com" }],
  "hospitality":    [{ name: "Marriott", domain: "marriott.com" }, { name: "Hilton", domain: "hilton.com" }, { name: "Airbnb", domain: "airbnb.com" }, { name: "Booking.com", domain: "booking.com" }, { name: "Hyatt", domain: "hyatt.com" }],
  "tech":           [{ name: "Google", domain: "google.com" }, { name: "Microsoft", domain: "microsoft.com" }, { name: "Apple", domain: "apple.com" }, { name: "Amazon", domain: "amazon.com" }, { name: "Meta", domain: "meta.com" }],
  "saas":           [{ name: "Salesforce", domain: "salesforce.com" }, { name: "HubSpot", domain: "hubspot.com" }, { name: "Slack", domain: "slack.com" }, { name: "Notion", domain: "notion.so" }, { name: "Monday", domain: "monday.com" }],
  "ai":             [{ name: "OpenAI", domain: "openai.com" }, { name: "Anthropic", domain: "anthropic.com" }, { name: "Google", domain: "google.com" }, { name: "Microsoft", domain: "microsoft.com" }, { name: "Cohere", domain: "cohere.com" }],
  "ecommerce":      [{ name: "Amazon", domain: "amazon.com" }, { name: "Shopify", domain: "shopify.com" }, { name: "Etsy", domain: "etsy.com" }, { name: "eBay", domain: "ebay.com" }, { name: "Alibaba", domain: "alibaba.com" }],
  "fintech":        [{ name: "Stripe", domain: "stripe.com" }, { name: "Square", domain: "squareup.com" }, { name: "PayPal", domain: "paypal.com" }, { name: "Revolut", domain: "revolut.com" }, { name: "Wise", domain: "wise.com" }],
  "food":           [{ name: "McDonald's", domain: "mcdonalds.com" }, { name: "Starbucks", domain: "starbucks.com" }, { name: "Subway", domain: "subway.com" }, { name: "Chipotle", domain: "chipotle.com" }, { name: "Domino's", domain: "dominos.com" }],
  "fashion":        [{ name: "Nike", domain: "nike.com" }, { name: "Adidas", domain: "adidas.com" }, { name: "Zara", domain: "zara.com" }, { name: "H&M", domain: "hm.com" }, { name: "Uniqlo", domain: "uniqlo.com" }],
  "health":         [{ name: "Peloton", domain: "onepeloton.com" }, { name: "Calm", domain: "calm.com" }, { name: "Headspace", domain: "headspace.com" }, { name: "Noom", domain: "noom.com" }, { name: "Fitbit", domain: "fitbit.com" }],
  "education":      [{ name: "Coursera", domain: "coursera.org" }, { name: "Udemy", domain: "udemy.com" }, { name: "Duolingo", domain: "duolingo.com" }, { name: "Khan Academy", domain: "khanacademy.org" }, { name: "Skillshare", domain: "skillshare.com" }],
  "media":          [{ name: "Netflix", domain: "netflix.com" }, { name: "Spotify", domain: "spotify.com" }, { name: "YouTube", domain: "youtube.com" }, { name: "Disney+", domain: "disneyplus.com" }, { name: "TikTok", domain: "tiktok.com" }],
  "infrastructure": [{ name: "AWS", domain: "aws.amazon.com" }, { name: "Vercel", domain: "vercel.com" }, { name: "Cloudflare", domain: "cloudflare.com" }, { name: "Datadog", domain: "datadoghq.com" }, { name: "Netlify", domain: "netlify.com" }],
  "operations":     [{ name: "Monday", domain: "monday.com" }, { name: "Asana", domain: "asana.com" }, { name: "Notion", domain: "notion.so" }, { name: "Linear", domain: "linear.app" }, { name: "ClickUp", domain: "clickup.com" }],
  "marketing":      [{ name: "HubSpot", domain: "hubspot.com" }, { name: "Mailchimp", domain: "mailchimp.com" }, { name: "Canva", domain: "canva.com" }, { name: "Hootsuite", domain: "hootsuite.com" }, { name: "Buffer", domain: "buffer.com" }],
  "real estate":    [{ name: "Zillow", domain: "zillow.com" }, { name: "Redfin", domain: "redfin.com" }, { name: "Compass", domain: "compass.com" }, { name: "Realtor", domain: "realtor.com" }, { name: "Trulia", domain: "trulia.com" }],
  "automotive":     [{ name: "Tesla", domain: "tesla.com" }, { name: "BMW", domain: "bmw.com" }, { name: "Toyota", domain: "toyota.com" }, { name: "Mercedes", domain: "mercedes-benz.com" }, { name: "Ford", domain: "ford.com" }],
  "default":        [{ name: "Apple", domain: "apple.com" }, { name: "Google", domain: "google.com" }, { name: "Nike", domain: "nike.com" }, { name: "Airbnb", domain: "airbnb.com" }, { name: "Stripe", domain: "stripe.com" }],
};

// Generate semi-random but deterministic positions based on name hash
function brandPosition(name: string, idx: number): { x: number; y: number } {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0;
  const positions = [
    { x: 25, y: 30 }, { x: 72, y: 22 }, { x: 38, y: 65 },
    { x: 60, y: 45 }, { x: 18, y: 55 }, { x: 80, y: 70 },
    { x: 45, y: 18 }, { x: 55, y: 78 },
  ];
  return positions[Math.abs(hash + idx) % positions.length];
}

function PositioningMap({ sections, brandName, sector }: { sections: Array<{ title: string; body: string; approved: boolean }>; brandName?: string; sector?: string }) {
  const essence = sections.find(s => /essence|core/i.test(s.title))?.body ?? "";
  const category = sections.find(s => /category|market/i.test(s.title))?.body ?? "";
  const diff = sections.find(s => /differentiator|unique/i.test(s.title))?.body ?? "";

  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [brandPos, setBrandPos] = useState({ x: 70, y: 28 });
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [input, setInput] = useState("");

  // Fetch real competitors from Claude via brief data
  useEffect(() => {
    if (loaded || !brandName || !sector) return;
    setLoaded(true);
    setLoading(true);

    fetch("/api/studio/competitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brand_name: brandName,
        sector,
        description: essence || undefined,
        target_audience: undefined,
        differentiator: diff || undefined,
      }),
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.competitors) {
          setCompetitors(data.competitors.map((c: { name: string; domain: string; position_x: number; position_y: number }) => ({
            name: c.name,
            domain: c.domain,
            x: c.position_x,
            y: c.position_y,
          })));
        }
        if (data?.brand) {
          setBrandPos({ x: data.brand.position_x, y: data.brand.position_y });
        }
      })
      .catch(() => {
        // Fallback to industry defaults
        const sectorLower = (sector ?? "").toLowerCase();
        const matchedKey = Object.keys(INDUSTRY_COMPETITORS).find(k => sectorLower.includes(k)) ?? "default";
        setCompetitors(INDUSTRY_COMPETITORS[matchedKey]
          .filter(c => c.name.toLowerCase() !== (brandName ?? "").toLowerCase())
          .slice(0, 4)
          .map((c, i) => ({ name: c.name, domain: c.domain, ...brandPosition(c.name, i) })));
      })
      .finally(() => setLoading(false));
  }, [brandName, sector, loaded, essence, diff]);

  const addCompetitor = useCallback(() => {
    const raw = input.trim();
    if (!raw) return;
    setInput("");
    const hasDot = raw.includes(".");
    const domain = hasDot ? raw.toLowerCase().replace(/^www\./, "") : raw.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com";
    const name = hasDot ? raw.split(".")[0].charAt(0).toUpperCase() + raw.split(".")[0].slice(1) : raw;
    const idx = competitors.length;
    setCompetitors(prev => [...prev, { name, domain, ...brandPosition(name, idx) }]);
  }, [input, competitors.length]);

  const removeCompetitor = (idx: number) => setCompetitors(prev => prev.filter((_, i) => i !== idx));

  return (
    <div className="mb-6">
      <div className="border border-border">
        {/* Chart */}
        <div className="h-[240px] relative bg-background-deep">
          {/* Grid */}
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-border" />
          <div className="absolute top-1/2 left-0 right-0 h-px bg-border" />
          {/* Faint grid lines */}
          <div className="absolute left-1/4 top-0 bottom-0 w-px bg-border-subtle/50" />
          <div className="absolute left-3/4 top-0 bottom-0 w-px bg-border-subtle/50" />
          <div className="absolute top-1/4 left-0 right-0 h-px bg-border-subtle/50" />
          <div className="absolute top-3/4 left-0 right-0 h-px bg-border-subtle/50" />

          {/* Axis labels */}
          <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider">Premium</div>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider">Accessible</div>
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider" style={{ writingMode: "vertical-rl", transform: "translateY(-50%) rotate(180deg)" }}>Traditional</div>
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[8px] font-mono text-foreground-dim/50 uppercase tracking-wider" style={{ writingMode: "vertical-rl" }}>Innovative</div>

          {/* Your brand */}
          <div className="absolute z-20" style={{ top: `${brandPos.y}%`, left: `${brandPos.x}%`, transform: "translate(-50%, -50%)" }}>
            <div className="w-4 h-4 bg-primary" />
            <span className="absolute top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono text-primary whitespace-nowrap font-bold">{brandName ?? "You"}</span>
          </div>

          {/* Loading */}
          {loading && (
            <div className="absolute inset-0 grid place-items-center z-30">
              <div className="flex items-center gap-2 bg-background/80 px-3 py-2 border border-border">
                <IconLoader size={10} className="animate-spin text-foreground-dim" />
                <span className="text-[10px] font-mono text-foreground-dim">Analyzing competitors…</span>
              </div>
            </div>
          )}

          {/* Competitors */}
          {competitors.map((comp, i) => (
            <div
              key={i}
              className="absolute z-10 group"
              style={{ left: `${comp.x}%`, top: `${comp.y}%`, transform: "translate(-50%, -50%)" }}
            >
              <div className="w-7 h-7 border border-border bg-surface overflow-hidden grid place-items-center">
                <BrandLogo domain={comp.domain} size={24} />
              </div>
              <span className="absolute top-full left-1/2 -translate-x-1/2 mt-1 text-[8px] font-mono text-foreground-muted whitespace-nowrap">
                {comp.name}
              </span>
              <button
                onClick={() => removeCompetitor(i)}
                className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-background border border-border grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <IconX size={6} className="text-foreground-dim" />
              </button>
            </div>
          ))}
        </div>

        {/* Add competitor bar */}
        <div className="border-t border-border flex items-center gap-2 px-3 py-2">
          <IconPlus size={10} className="text-foreground-dim shrink-0" />
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addCompetitor()}
            placeholder="Add competitor — e.g. nike.com, airbnb.com"
            className="flex-1 bg-transparent text-[11px] text-foreground placeholder:text-foreground-dim/40 outline-none font-mono"
          />
        </div>

        {/* Summary row */}
        <div className="border-t border-border grid grid-cols-3 divide-x divide-border-subtle">
          <div className="px-3 py-2.5">
            <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Essence</div>
            <div className="text-[11px] text-foreground-muted mt-1 line-clamp-2">{essence || "—"}</div>
          </div>
          <div className="px-3 py-2.5">
            <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Category</div>
            <div className="text-[11px] text-foreground-muted mt-1 line-clamp-2">{category || "—"}</div>
          </div>
          <div className="px-3 py-2.5">
            <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider">Differentiator</div>
            <div className="text-[11px] text-foreground-muted mt-1 line-clamp-2">{diff || "—"}</div>
          </div>
        </div>

        {/* Competitor legend */}
        {competitors.length > 0 && (
          <div className="border-t border-border-subtle px-3 py-2 flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 bg-primary" />
              <span className="text-[9px] font-mono text-foreground-dim">You</span>
            </div>
            {competitors.map((c, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <BrandLogo domain={c.domain} size={10} />
                <span className="text-[9px] font-mono text-foreground-dim">{c.name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Tone Spectrum ────────────────────────────────────────────────────────

function ToneSpectrum({ sections }: { sections: Array<{ title: string; body: string; approved: boolean }> }) {
  const traits = sections.find(s => /trait|personality/i.test(s.title))?.body ?? "";
  const tone = sections.find(s => /tone|voice/i.test(s.title))?.body ?? "";

  const spectrums = [
    { left: "Formal", right: "Casual", value: 30 },
    { left: "Serious", right: "Playful", value: 20 },
    { left: "Technical", right: "Simple", value: 35 },
    { left: "Authoritative", right: "Friendly", value: 40 },
    { left: "Reserved", right: "Expressive", value: 25 },
  ];

  return (
    <div className="mb-6 border border-border p-4">
      <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-3">TONE SPECTRUM</div>
      <div className="flex flex-col gap-3">
        {spectrums.map(s => (
          <div key={s.left} className="flex items-center gap-3">
            <span className="text-[10px] font-mono text-foreground-muted w-24 text-right shrink-0">{s.left}</span>
            <div className="flex-1 h-1 bg-border relative">
              <div
                className="absolute top-1/2 -translate-y-1/2 w-2 h-2 bg-primary"
                style={{ left: `${s.value}%` }}
              />
            </div>
            <span className="text-[10px] font-mono text-foreground-muted w-24 shrink-0">{s.right}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Persona Card ─────────────────────────────────────────────────────────

function PersonaCard({ sections }: { sections: Array<{ title: string; body: string; approved: boolean }> }) {
  const primary = sections[0]?.body ?? "";
  const traits = primary.split(/[,·]/).slice(0, 5).map(t => t.trim()).filter(Boolean);

  return (
    <div className="mb-6 border border-border">
      <div className="flex">
        {/* Avatar placeholder */}
        <div className="w-20 bg-surface grid place-items-center border-r border-border shrink-0">
          <div className="w-10 h-10 border border-foreground-dim/20 grid place-items-center">
            <span className="text-[18px] font-mono text-foreground-dim/30">P</span>
          </div>
        </div>
        <div className="flex-1 p-3">
          <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-1">PRIMARY PERSONA</div>
          <div className="text-[13px] text-foreground font-medium mb-2 line-clamp-1">
            {sections.find(s => /name|title|primary/i.test(s.title))?.body?.split("\n")[0] ?? "Persona"}
          </div>
          <div className="flex flex-wrap gap-1">
            {traits.map((t, i) => (
              <span key={i} className="text-[9px] font-mono px-1.5 py-px border border-border text-foreground-dim">{t}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Messaging Pyramid ────────────────────────────────────────────────────

function MessagingPyramid({ sections }: { sections: Array<{ title: string; body: string; approved: boolean }> }) {
  const levels = [
    { label: "Purpose", width: "40%", color: "#22C55E" },
    { label: "Promise", width: "55%", color: "#3B82F6" },
    { label: "Pillars", width: "70%", color: "#F59E0B" },
    { label: "Proof Points", width: "85%", color: "#A1A1AA" },
    { label: "Taglines", width: "100%", color: "#71717A" },
  ];

  return (
    <div className="mb-6 border border-border p-4">
      <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-4">MESSAGING HIERARCHY</div>
      <div className="flex flex-col items-center gap-[2px]">
        {levels.map((l, i) => {
          const section = sections[i];
          return (
            <div
              key={l.label}
              className="h-8 flex items-center justify-center transition-colors"
              style={{
                width: l.width,
                backgroundColor: section?.approved ? `${l.color}15` : "#1C1C1F",
                borderLeft: `2px solid ${section?.approved ? l.color : "#2A2A2E"}`,
                borderRight: `2px solid ${section?.approved ? l.color : "#2A2A2E"}`,
              }}
            >
              <span className="text-[10px] font-mono" style={{ color: section?.approved ? l.color : "#71717A" }}>
                {l.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Brand Prism ──────────────────────────────────────────────────────────

function BrandPrism({ sections }: { sections: Array<{ title: string; body: string; approved: boolean }> }) {
  const facets = [
    { label: "Physique", pos: "top-0 left-1/2 -translate-x-1/2" },
    { label: "Personality", pos: "top-1/4 right-0" },
    { label: "Culture", pos: "top-1/4 left-0" },
    { label: "Relationship", pos: "bottom-1/4 right-0" },
    { label: "Reflection", pos: "bottom-1/4 left-0" },
    { label: "Self-Image", pos: "bottom-0 left-1/2 -translate-x-1/2" },
  ];

  return (
    <div className="mb-6 border border-border p-4">
      <div className="text-[9px] font-mono text-foreground-dim uppercase tracking-wider mb-3">BRAND PRISM</div>
      <div className="relative h-[180px]">
        {/* Hexagon shape */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 200 180" preserveAspectRatio="xMidYMid meet">
          <polygon
            points="100,10 180,50 180,130 100,170 20,130 20,50"
            fill="none"
            stroke="#2A2A2E"
            strokeWidth="1"
          />
          <line x1="100" y1="10" x2="100" y2="170" stroke="#2A2A2E" strokeWidth="0.5" />
          <line x1="20" y1="90" x2="180" y2="90" stroke="#2A2A2E" strokeWidth="0.5" />
        </svg>
        {/* Facet labels */}
        {facets.map((f, i) => {
          const section = sections.find(s => s.title.toLowerCase().includes(f.label.toLowerCase()));
          return (
            <div key={f.label} className={cn("absolute", f.pos)} style={{ maxWidth: 80 }}>
              <span className={cn(
                "text-[9px] font-mono uppercase tracking-wider",
                section?.approved ? "text-success" : section ? "text-foreground-muted" : "text-foreground-dim/40",
              )}>
                {f.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Health Radar ─────────────────────────────────────────────────────────

function HealthRadar({ sections }: { sections: Array<{ title: string; body: string; approved: boolean }> }) {
  const dimensions = sections.slice(0, 6).map(s => ({
    label: s.title.slice(0, 12),
    value: s.approved ? 85 : 40,
  }));
  if (dimensions.length < 3) return <SectionProgress sections={sections} />;

  const size = 160;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 30;
  const n = dimensions.length;
  const angle = (i: number) => (Math.PI * 2 * i) / n - Math.PI / 2;

  const points = dimensions.map((d, i) => {
    const a = angle(i);
    const pct = d.value / 100;
    return `${cx + r * pct * Math.cos(a)},${cy + r * pct * Math.sin(a)}`;
  }).join(" ");

  return (
    <div className="mb-6 flex justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Grid rings */}
        {[0.25, 0.5, 0.75, 1].map(pct => {
          const pts = dimensions.map((_, i) => {
            const a = angle(i);
            return `${cx + r * pct * Math.cos(a)},${cy + r * pct * Math.sin(a)}`;
          }).join(" ");
          return <polygon key={pct} points={pts} fill="none" stroke="#2A2A2E" strokeWidth="0.5" />;
        })}
        {/* Axes */}
        {dimensions.map((_, i) => {
          const a = angle(i);
          return <line key={i} x1={cx} y1={cy} x2={cx + r * Math.cos(a)} y2={cy + r * Math.sin(a)} stroke="#2A2A2E" strokeWidth="0.5" />;
        })}
        {/* Data */}
        <polygon points={points} fill="#00C8FF" fillOpacity={0.08} stroke="#00C8FF" strokeWidth="1.5" />
        {/* Labels */}
        {dimensions.map((d, i) => {
          const a = angle(i);
          const lx = cx + (r + 18) * Math.cos(a);
          const ly = cy + (r + 18) * Math.sin(a);
          return <text key={i} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" className="text-[8px] font-mono fill-foreground-dim">{d.label}</text>;
        })}
      </svg>
    </div>
  );
}
