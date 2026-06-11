"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { IconLoader, IconCheck, IconX, IconSearch } from "@/components/icons";
import Image from "next/image";

// ── Types ────────────────────────────────────────────────────────────────────

interface BrandLogo {
  type: string;
  theme: string;
  src: string;
  format: string;
}

interface BrandColor {
  hex: string;
  type: string;
  brightness: number;
}

interface BrandFont {
  name: string;
  type: string;
  origin: string;
}

interface BrandData {
  name: string | null;
  domain: string;
  description: string | null;
  longDescription: string | null;
  logos: BrandLogo[];
  colors: BrandColor[];
  fonts: BrandFont[];
  links: Array<{ name: string; url: string }>;
  images: Array<{ type: string; src: string }>;
  company: Record<string, unknown> | null;
}

// ── Component ────────────────────────────────────────────────────────────────

interface BrandImportProps {
  onImport?: (data: BrandData) => void;
}

export function BrandImport({ onImport }: BrandImportProps) {
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<BrandData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchBrand = useCallback(async () => {
    const d = domain.trim();
    if (!d) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const cleanDomain = d.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].trim();
      const res = await fetch(`/api/brandfetch?domain=${encodeURIComponent(cleanDomain)}`);
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        setError(e.error ?? `Error ${res.status}`);
        return;
      }
      const brand = await res.json();
      setData(brand);
      onImport?.(brand);
    } catch {
      setError("Failed to fetch brand data");
    } finally {
      setLoading(false);
    }
  }, [domain, onImport]);

  return (
    <div>
      {/* Search bar */}
      <div className="flex gap-2 mb-4">
        <div className="flex-1 flex items-center gap-2 border border-border px-3 py-2 focus-within:border-foreground-muted transition-colors">
          <IconSearch size={12} strokeWidth={1.5} className="text-foreground-dim shrink-0" />
          <input
            value={domain}
            onChange={e => setDomain(e.target.value)}
            onKeyDown={e => e.key === "Enter" && fetchBrand()}
            placeholder="Enter domain — e.g. apple.com"
            className="flex-1 bg-transparent text-[13px] text-foreground placeholder:text-foreground-dim/40 outline-none"
          />
        </div>
        <button
          onClick={fetchBrand}
          disabled={loading || !domain.trim()}
          className={cn(
            "h-9 px-3 text-[11px] font-medium border transition-colors shrink-0",
            loading ? "border-border text-foreground-dim" : "bg-primary text-primary-foreground border-primary",
          )}
        >
          {loading ? <IconLoader size={12} className="animate-spin" /> : "Fetch"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 text-[12px] text-error mb-4">
          <IconX size={12} /> {error}
        </div>
      )}

      {/* Results */}
      {data && (
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center gap-3 pb-4 border-b border-border-subtle">
            {data.logos[0]?.src && (
              <div className="w-10 h-10 border border-border grid place-items-center bg-surface overflow-hidden shrink-0">
                <Image src={data.logos[0].src} alt="" width={32} height={32} className="object-contain" unoptimized />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-medium text-foreground">{data.name ?? data.domain}</div>
              <div className="text-[11px] font-mono text-foreground-dim">{data.domain}</div>
            </div>
            <div className="flex items-center gap-1 text-success text-[10px] font-mono">
              <IconCheck size={10} /> Fetched
            </div>
          </div>

          {/* Description */}
          {data.description && (
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-1.5">DESCRIPTION</div>
              <p className="text-[12px] text-foreground-muted leading-relaxed">{data.description}</p>
            </div>
          )}

          {/* Logos */}
          {data.logos.length > 0 && (
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-2">LOGOS ({data.logos.length})</div>
              <div className="flex gap-2 flex-wrap">
                {data.logos.slice(0, 6).map((logo, i) => (
                  <div
                    key={i}
                    className={cn(
                      "w-16 h-16 border border-border grid place-items-center overflow-hidden",
                      logo.theme === "dark" ? "bg-foreground" : "bg-surface",
                    )}
                  >
                    <Image src={logo.src} alt={logo.type} width={48} height={48} className="object-contain" unoptimized />
                  </div>
                ))}
              </div>
              <div className="flex gap-1 mt-1.5">
                {data.logos.slice(0, 6).map((logo, i) => (
                  <span key={i} className="text-[8px] font-mono text-foreground-dim border border-border-subtle px-1 py-px">{logo.type} · {logo.theme}</span>
                ))}
              </div>
            </div>
          )}

          {/* Colors */}
          {data.colors.length > 0 && (
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-2">COLORS ({data.colors.length})</div>
              <div className="flex gap-px">
                {data.colors.map((c, i) => (
                  <div key={i} className="flex-1 min-w-0">
                    <div className="h-10" style={{ backgroundColor: c.hex }} />
                    <div className="px-1.5 py-1.5 border-x border-b border-border-subtle">
                      <div className="text-[9px] font-mono text-foreground-dim">{c.hex}</div>
                      <div className="text-[8px] font-mono text-foreground-dim/50">{c.type}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fonts */}
          {data.fonts.length > 0 && (
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-2">FONTS ({data.fonts.length})</div>
              <div className="flex flex-col gap-1.5">
                {data.fonts.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 py-1.5 border-b border-border-subtle">
                    <span className="text-[13px] text-foreground" style={{ fontFamily: f.name }}>{f.name}</span>
                    <span className="text-[9px] font-mono text-foreground-dim border border-border-subtle px-1.5 py-px">{f.type}</span>
                    <span className="text-[9px] font-mono text-foreground-dim/50 ml-auto">{f.origin}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Links */}
          {data.links.length > 0 && (
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-2">LINKS</div>
              <div className="flex flex-wrap gap-1.5">
                {data.links.map((l, i) => (
                  <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="text-[10px] font-mono text-foreground-dim border border-border px-2 py-0.5 hover:text-foreground hover:border-foreground-muted transition-colors">
                    {l.name}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Banner image */}
          {data.images.length > 0 && data.images[0].src && (
            <div>
              <div className="text-os-title-sm text-foreground-dim mb-2">BANNER</div>
              <div className="border border-border overflow-hidden">
                <Image src={data.images[0].src} alt="banner" width={600} height={200} className="w-full h-auto object-cover" unoptimized />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
