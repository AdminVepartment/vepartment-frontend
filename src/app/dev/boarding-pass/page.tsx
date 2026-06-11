"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { IconPlane, IconArrowRight, IconLoader } from "@/components/icons";

const SEGMENTS: ReadonlyArray<{ id: string; name: string; out: string; done?: boolean }> = [
  { id: "01", name: "Brand Foundation", out: "Voice · Persona · Purpose" },
  { id: "02", name: "Positioning & Messaging", out: "Strategy · Taglines · Storytelling" },
  { id: "03", name: "Audience Strategy", out: "Profiles · Insights · Jobs to Be Done" },
  { id: "04", name: "Visual Direction", out: "Colors · Typography · Photography" },
  { id: "05", name: "Content Framework", out: "Pillars · Formats · Editorial Standards" },
  { id: "06", name: "Brand Book", out: "Complete brand guidelines document", done: true },
];

const BARCODE_WIDTHS = [3,2,1,2,4,1,2,1,3,2,1,4,2,1,2,3,1,2,1,3,2,4,1,2,1,2,3,1,2,1,4,2,1,3,2,1,2,4,1,2];
const spectrumGradient = "linear-gradient(90deg,#00C8FF,#0284C7,#0D9488,#059669,#00E676,#B45309,#E11D48,#A21CAF)";

function Barcode() {
  return (
    <div className="flex items-stretch h-[38px] overflow-hidden opacity-85 mt-6">
      {BARCODE_WIDTHS.map((w, i) => (
        i % 2 === 0
          ? <b key={i} className="block h-full bg-foreground-muted" style={{ width: `${w}px` }} />
          : <span key={i} className="block h-full" style={{ width: `${w}px` }} />
      ))}
    </div>
  );
}

export default function BoardingPassPreview() {
  const [key, setKey] = useState(0);
  const brandName = "Bottega Veneta";
  const passId = "BP-0xA71F";

  return (
    <div key={key} className="min-h-screen bg-background text-foreground flex">
      {/* Content */}
      <div className="flex-1 flex py-12 px-8">
        <div className="m-auto w-full max-w-[860px]">
          {/* Eyebrow */}
          <motion.div
            className="flex items-center justify-center gap-3 mb-[18px]"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-[5px] h-[5px] rotate-45 bg-foreground-dim" />
            <span className="font-mono text-[10px] uppercase tracking-[0.34em] text-foreground-muted">
              Flight Plan
            </span>
            <div className="w-[5px] h-[5px] rotate-45 bg-foreground-dim" />
          </motion.div>

          {/* Pass card */}
          <motion.div
            className="flex border border-border bg-surface"
            initial={{ opacity: 0, y: 10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Main panel */}
            <div className="flex-1 min-w-0 flex flex-col">
              {/* Header bar */}
              <motion.div
                className="flex items-center gap-2.5 h-[44px] px-[22px] border-b border-border"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.15 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/vepartment-white.png" alt="" className="w-4 h-4 opacity-90 dark:block hidden" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/vepartment-black.png" alt="" className="w-4 h-4 opacity-90 dark:hidden block" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-muted">
                  Brand OS
                </span>
                <span className="ml-auto text-[10px] font-mono tracking-[0.08em] text-foreground-dim whitespace-nowrap">
                  BOARDING PASS · {passId}
                </span>
              </motion.div>

              {/* Body */}
              <div className="p-[26px] pb-6">
                {/* Route strip */}
                <div className="flex items-center gap-5">
                  <motion.div
                    className="shrink-0 pb-2.5"
                    initial={{ opacity: 0, x: -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-foreground-dim">From</div>
                    <div className="text-[30px] font-medium text-foreground tracking-tight mt-[7px]">Brief</div>
                    <div className="font-mono text-[10px] text-foreground-muted mt-[7px]">Discovery intake</div>
                  </motion.div>

                  <div className="flex-1 relative h-[52px]">
                    <motion.div
                      className="absolute left-0 right-0 top-1/2 border-t border-dashed border-border"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.7, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      style={{ transformOrigin: "left center" }}
                    />
                    <motion.div className="absolute left-[-1px] top-1/2 -mt-[2.5px] w-[5px] h-[5px] rotate-45 bg-foreground-dim"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.95 }} />
                    <motion.div className="absolute right-[-1px] top-1/2 -mt-[2.5px] w-[5px] h-[5px] rotate-45 bg-foreground-muted"
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.95 }} />
                    <motion.div
                      className="absolute top-1/2 -mt-4 z-[2]"
                      initial={{ left: "2%", opacity: 0, scale: 0.45 }}
                      animate={{ left: "calc(100% - 36px)", opacity: 1, scale: 1 }}
                      transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <IconPlane size={32} className="text-foreground rotate-45" style={{ filter: "drop-shadow(0 5px 7px rgba(0,0,0,0.4))" }} />
                    </motion.div>
                  </div>

                  <motion.div
                    className="shrink-0 pb-2.5 text-right"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-foreground-dim">To</div>
                    <div className="text-[30px] font-medium text-foreground tracking-tight mt-[7px]">Brand</div>
                    <div className="font-mono text-[10px] text-foreground-muted mt-[7px]">Identity system</div>
                  </motion.div>
                </div>

                {/* Itinerary header */}
                <motion.div
                  className="flex items-center gap-3 mt-7 mb-1"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.6 }}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-foreground-muted">Itinerary</span>
                  <span className="flex-1 h-px bg-border-subtle" />
                  <span className="font-mono text-[10px] text-foreground-dim whitespace-nowrap">06 segments</span>
                </motion.div>

                {/* Segments */}
                <div className="grid grid-cols-2 gap-x-9">
                  {SEGMENTS.map((seg, i) => (
                    <motion.div
                      key={seg.id}
                      className="py-[13px] border-t border-border-subtle"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.7 + i * 0.07 }}
                    >
                      <div className="flex items-baseline gap-2.5">
                        {seg.done ? (
                          <span className="relative w-[14px] shrink-0">
                            <span className="block w-[9px] h-[9px] rotate-45" style={{ background: spectrumGradient }} />
                          </span>
                        ) : (
                          <span className="font-mono text-[10px] text-foreground-dim w-[14px] shrink-0">{seg.id}</span>
                        )}
                        <span className={cn("text-[13px] font-medium", seg.done ? "text-foreground" : "text-foreground-muted")}>
                          {seg.name}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-foreground-dim mt-[5px] pl-6">{seg.out}</div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>

            {/* Perforation */}
            <div className="relative w-px shrink-0 self-stretch"
              style={{ background: "repeating-linear-gradient(to bottom, hsl(var(--border)) 0 5px, transparent 5px 10px)" }}
            >
              <div className="absolute left-[-7px] top-[-8px] w-[14px] h-[14px] rounded-full bg-background border border-border" />
              <div className="absolute left-[-7px] bottom-[-8px] w-[14px] h-[14px] rounded-full bg-background border border-border" />
            </div>

            {/* Stub */}
            <motion.div
              className="w-[224px] shrink-0 flex flex-col"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex-1 p-[22px] pb-0">
                <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-foreground-dim">Destination</div>
                <div className="text-[17px] font-medium text-foreground mt-[9px] tracking-tight">
                  Complete Brand Identity
                </div>
                <motion.div
                  className="h-[2px] mt-[14px] opacity-80"
                  style={{ background: spectrumGradient }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.95, ease: [0.16, 1, 0.3, 1] }}
                  layout
                />

                <div className="flex flex-col gap-[9px] mt-[22px]">
                  <div className="flex justify-between items-baseline font-mono text-[10px] whitespace-nowrap">
                    <span className="text-foreground-dim tracking-[0.06em]">PASSENGER</span>
                    <span className="text-foreground-muted">{brandName}</span>
                  </div>
                  <div className="flex justify-between items-baseline font-mono text-[10px] whitespace-nowrap">
                    <span className="text-foreground-dim tracking-[0.06em]">STATUS</span>
                    <span className="text-foreground-muted">CLEARED</span>
                  </div>
                </div>

                <Barcode />
                <div className="font-mono text-[9px] tracking-[0.3em] text-foreground-dim text-center mt-2">
                  0xA71F · BRAND
                </div>
              </div>

              <div className="p-[18px] px-[22px] pb-[22px] border-t border-dashed border-border">
                <button className="flex items-center justify-center gap-[9px] w-full h-[42px] bg-foreground text-background text-[13px] font-medium hover:opacity-90 transition-opacity">
                  Start Building
                  <IconArrowRight size={15} />
                </button>
                <button
                  onClick={() => setKey(k => k + 1)}
                  className="block w-full mt-3 font-mono text-[11px] text-foreground-dim hover:text-foreground-muted transition-colors text-center bg-transparent border-none cursor-pointer"
                >
                  Replay animation
                </button>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
