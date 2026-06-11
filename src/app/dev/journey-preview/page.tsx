"use client";

import { useState, useEffect, type ComponentType } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  IconArrowRight,
  IconCompass, IconCrosshair, IconUsers, IconPalette, IconFeather, IconBookMarked,
} from "@/components/icons";

const JOURNEY_STOPS: Array<{
  id: string;
  label: string;
  output: string;
  Icon: ComponentType<{ size?: number; className?: string }>;
}> = [
  { id: "foundation",   label: "Brand Foundation",        output: "Voice · Persona · Purpose",                Icon: IconCompass },
  { id: "positioning",  label: "Positioning & Messaging", output: "Strategy · Taglines · Storytelling",       Icon: IconCrosshair },
  { id: "audience",     label: "Audience Strategy",       output: "Profiles · Insights · Jobs to Be Done",    Icon: IconUsers },
  { id: "visual",       label: "Visual Direction",        output: "Colors · Typography · Photography · Icons", Icon: IconPalette },
  { id: "content",      label: "Content Framework",       output: "Pillars · Formats · Editorial Standards",  Icon: IconFeather },
  { id: "brandbook",    label: "Brand Book",              output: "Complete brand guidelines document",        Icon: IconBookMarked },
];

function PlaneIcon3D({ className }: { className?: string }) {
  return (
    <div className={cn("w-10 h-12 animate-[plane-bob_2.4s_ease-in-out_infinite]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/airplane-3d.png"
        alt=""
        className="w-full h-full object-contain"
        style={{ filter: "drop-shadow(0 4px 10px rgba(0,200,255,0.3))" }}
      />
    </div>
  );
}

export default function JourneyPreview() {
  const [key, setKey] = useState(0);
  const STOP_DELAY = 0.4;
  const PLANE_DURATION = JOURNEY_STOPS.length * STOP_DELAY + 0.6;

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center py-10"
      style={{ background: "#0D0D0F", color: "#F0F0F2" }}
    >
      <button
        onClick={() => setKey(k => k + 1)}
        className="mb-8 text-[11px] font-mono px-3 py-1.5 transition-colors"
        style={{ color: "#71717A", border: "1px solid #2A2A2E" }}
      >
        Replay animation
      </button>

      <div key={key} className="flex flex-col items-center w-full max-w-lg px-4">
        {/* Header */}
        <motion.div
          className="flex flex-col items-center mb-8"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex items-center gap-2 mb-2">
            <div className="w-1.5 h-1.5 rotate-45" style={{ background: "#00C8FF" }} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] font-sans" style={{ color: "#00C8FF" }}>
              FLIGHT PLAN
            </span>
            <div className="w-1.5 h-1.5 rotate-45" style={{ background: "#00C8FF" }} />
          </div>
          <p className="text-[16px] font-medium font-sans" style={{ color: "#F0F0F2" }}>Vepartment</p>
          <p className="text-[11px] font-mono mt-0.5" style={{ color: "#71717A" }}>B2B SaaS · Seed</p>
        </motion.div>

        {/* Journey route */}
        <div className="relative w-full max-w-sm">
          {/* Animated 3D plane */}
          <motion.div
            className="absolute left-[19px] -translate-x-1/2 z-10"
            initial={{ top: -20, opacity: 0 }}
            animate={{ top: "calc(100% - 12px)", opacity: [0, 1, 1, 1, 0.6] }}
            transition={{ duration: PLANE_DURATION, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <PlaneIcon3D className="text-primary" />
          </motion.div>

          {JOURNEY_STOPS.map((stop, i) => {
            const isLast = i === JOURNEY_STOPS.length - 1;
            return (
              <motion.div
                key={stop.id}
                className="flex gap-4 relative"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.5,
                  delay: i * STOP_DELAY + 0.3,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <div className="flex flex-col items-center w-[38px] shrink-0">
                  <div
                    className="w-[10px] h-[10px] rotate-45"
                    style={{
                      border: `2px solid ${isLast ? "#00C8FF" : "#2A2A2E"}`,
                      background: isLast ? "#00C8FF" : "#141416",
                    }}
                  />
                  {!isLast && (
                    <motion.div
                      className="w-px flex-1 min-h-[40px]"
                      style={{ background: "#2A2A2E" }}
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{
                        duration: 0.4,
                        delay: i * STOP_DELAY + 0.5,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                    />
                  )}
                </div>
                <div className={cn("pb-6", isLast && "pb-0")}>
                  <div className="flex items-center gap-2 mb-0.5">
                    <stop.Icon size={13} className={isLast ? "text-primary" : "text-foreground-muted"} />
                    <span className="text-[13px] font-medium font-sans" style={{ color: isLast ? "#00C8FF" : "#F0F0F2" }}>
                      {stop.label}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono" style={{ color: "#71717A" }}>{stop.output}</p>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Destination tag */}
        <motion.div
          className="mt-6 mb-8 flex items-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: JOURNEY_STOPS.length * STOP_DELAY + 0.6, duration: 0.8 }}
        >
          <div className="h-px w-8" style={{ background: "#2A2A2E" }} />
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] font-sans" style={{ color: "#71717A" }}>
            DESTINATION: COMPLETE BRAND IDENTITY
          </span>
          <div className="h-px w-8" style={{ background: "#2A2A2E" }} />
        </motion.div>

        {/* CTA */}
        <motion.div
          className="flex flex-col items-center"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: JOURNEY_STOPS.length * STOP_DELAY + 0.8,
            duration: 0.8,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <button
            className="flex items-center gap-2 px-8 py-3 text-[14px] font-medium transition-opacity hover:opacity-90"
            style={{ background: "#00C8FF", color: "#0D0D0F" }}
          >
            Start Building <IconArrowRight size={16} />
          </button>
          <button className="mt-3 text-[11px] font-mono transition-colors" style={{ color: "#71717A" }}>
            Review brief
          </button>
        </motion.div>
      </div>
    </div>
  );
}
