"use client";

import { useEffect, useRef, useState } from "react";

const PX = 6;

type Pt = [number, number];

function makeBody() {
  const head: Pt[] = [];
  for (let dy = -3; dy <= 3; dy++)
    for (let dx = -3; dx <= 3; dx++)
      if (dx * dx + dy * dy <= 10) head.push([dx, dy - 16]);
  head.push([0, -12], [-1, -12], [1, -12]);

  const torso: Pt[] = [];
  for (let row = 0; row < 12; row++) {
    const hw = Math.round(4 - (row * 2) / 12);
    for (let dx = -hw; dx <= hw; dx++) torso.push([dx, -11 + row]);
  }

  const armL: Pt[] = [[-5, -11], [-5, -10]];
  for (let i = 0; i < 8; i++) armL.push([-5, -9 + i]);
  armL.push([-6, -1], [-5, -1]);

  const armR: Pt[] = [[5, -11], [5, -10]];
  for (let i = 0; i < 8; i++) armR.push([5, -9 + i]);
  armR.push([5, -1], [6, -1]);

  const legL: Pt[] = [];
  for (let i = 0; i < 9; i++) { legL.push([-2, 1 + i]); legL.push([-1, 1 + i]); }
  legL.push([-3, 10], [-2, 10], [-1, 10], [0, 10]);

  const legR: Pt[] = [];
  for (let i = 0; i < 9; i++) { legR.push([1, 1 + i]); legR.push([2, 1 + i]); }
  legR.push([0, 10], [1, 10], [2, 10], [3, 10]);

  return { head, torso, armL, armR, legL, legR };
}

interface Pixel {
  x: number;
  y: number;
  color: string;
}

function animate(body: ReturnType<typeof makeBody>, t: number): Pixel[] {
  const cycle = t * Math.PI * 4;
  const bounce = Math.abs(Math.sin(cycle)) * 1.5;
  const out: Pixel[] = [];

  // Head
  for (const [bx, by] of body.head)
    out.push({ x: bx, y: by - bounce, color: "#F0F0F2" });

  // Torso
  const sway = Math.sin(cycle) * 0.5;
  for (const [bx, by] of body.torso)
    out.push({ x: bx + sway, y: by - bounce, color: "#00C8FF" });

  // Arms
  const aSwing = Math.sin(cycle) * 6;
  const aBend = Math.abs(Math.sin(cycle)) * 2;
  for (const [bx, by] of body.armL) {
    const p = Math.max(0, Math.min(1, (by + 11) / 10));
    const sw = aSwing * p;
    const bd = p > 0.5 ? aBend * (p - 0.5) * 2 : 0;
    out.push({
      x: bx + sw + (aSwing > 0 ? bd : -bd),
      y: by - bounce + Math.abs(sw) * 0.15,
      color: "#007A99",
    });
  }
  for (const [bx, by] of body.armR) {
    const p = Math.max(0, Math.min(1, (by + 11) / 10));
    const sw = -aSwing * p;
    const bd = p > 0.5 ? aBend * (p - 0.5) * 2 : 0;
    out.push({
      x: bx + sw + (-aSwing > 0 ? bd : -bd),
      y: by - bounce + Math.abs(sw) * 0.15,
      color: "#007A99",
    });
  }

  // Legs
  const lSw = Math.sin(cycle) * 5;
  const leg = (pts: Pt[], dir: number) => {
    for (const [bx, by] of pts) {
      const p = (by - 1) / 9;
      const upper = dir * Math.min(p, 0.5) * 2;
      let dx = upper, dy = 0;
      if (p > 0.5) {
        const lp = (p - 0.5) * 2;
        const bd = dir < 0 ? Math.sin(Math.PI * lp) * 3 : 0;
        dx = upper + bd * 0.3;
        dy = -bd;
      }
      const lift = dir > 0 ? Math.sin(Math.PI * p) * 3 : 0;
      out.push({ x: bx + dx, y: by - bounce + dy - lift * p, color: "#F0F0F2" });
    }
  };
  leg(body.legL, lSw);
  leg(body.legR, -lSw);

  return out;
}

export default function PixelPersonPage() {
  const [pixels, setPixels] = useState<Pixel[]>([]);
  const [time, setTime] = useState(0);
  const bodyRef = useRef(makeBody());

  useEffect(() => {
    const body = bodyRef.current;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = ((now - start) % 6000) / 6000;
      setTime(t);
      setPixels(animate(body, t));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#0A0A0C",
        overflow: "hidden",
      }}
    >
      {/* Pixel figure */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
        }}
      >
        {pixels.map((p, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: Math.round(p.x * PX),
              top: Math.round(p.y * PX),
              width: PX,
              height: PX,
              backgroundColor: p.color,
            }}
          />
        ))}
      </div>

      {/* Ground line */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "calc(50% + 90px)",
          transform: "translateX(-50%)",
          width: 120,
          height: 1,
          backgroundColor: "#2A2A2E",
        }}
      />

      {/* Scrubber */}
      <div
        style={{
          position: "absolute",
          bottom: 40,
          left: "15%",
          right: "15%",
          height: 2,
          backgroundColor: "#2A2A2E",
        }}
      >
        <div
          style={{
            width: `${time * 100}%`,
            height: "100%",
            backgroundColor: "#00C8FF",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: `${time * 100}%`,
            top: -4,
            width: 3,
            height: 10,
            backgroundColor: "#00C8FF",
            transform: "translateX(-1px)",
          }}
        />
      </div>

      {/* Time */}
      <div
        style={{
          position: "absolute",
          bottom: 18,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: '"IBM Plex Mono", monospace',
          fontSize: 11,
          color: "#A1A1AA",
          letterSpacing: "0.08em",
        }}
      >
        {(time * 6).toFixed(1)}s / 6.0s
      </div>

      {/* Pixel count */}
      <div
        style={{
          position: "absolute",
          top: 16,
          right: 20,
          fontFamily: '"IBM Plex Mono", monospace',
          fontSize: 11,
          color: "#71717A",
        }}
      >
        {pixels.length}px
      </div>
    </div>
  );
}
