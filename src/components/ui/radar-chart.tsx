"use client";

export interface RadarDimension {
  label: string;
  value: number;
  color: string;
}

export function RadarChart({ dimensions, size = 280 }: { dimensions: RadarDimension[]; size?: number }) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 40;
  const n = dimensions.length;
  if (n < 3) return null;

  const angleStep = (Math.PI * 2) / n;

  function point(i: number, pct: number) {
    const angle = angleStep * i - Math.PI / 2;
    return { x: cx + r * pct * Math.cos(angle), y: cy + r * pct * Math.sin(angle) };
  }

  const rings = [0.25, 0.5, 0.75, 1.0];
  const dataPoints = dimensions.map((d, i) => point(i, d.value / 100));
  const dataPath = dataPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";
  const targetPoints = dimensions.map((_, i) => point(i, 1));
  const targetPath = targetPoints.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";

  const avgScore = Math.round(dimensions.reduce((s, d) => s + d.value, 0) / dimensions.length);

  return (
    <svg width={size} height={size} className="mx-auto">
      {rings.map(pct => {
        const pts = dimensions.map((_, i) => point(i, pct));
        const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ") + "Z";
        return <path key={pct} d={path} fill="none" stroke="hsl(var(--border))" strokeWidth={0.5} opacity={0.5} />;
      })}

      {dimensions.map((_, i) => {
        const p = point(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="hsl(var(--border))" strokeWidth={0.5} opacity={0.3} />;
      })}

      <path d={targetPath} fill="none" stroke="hsl(var(--border))" strokeWidth={1} strokeDasharray="3,3" opacity={0.4} />
      <path d={dataPath} fill="hsl(var(--primary))" opacity={0.08} />
      <path d={dataPath} fill="none" stroke="hsl(var(--primary))" strokeWidth={1.5} opacity={0.6} />

      {dataPoints.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} fill={dimensions[i].color} stroke="hsl(var(--background))" strokeWidth={1.5} />
      ))}

      {dimensions.map((d, i) => {
        const labelP = point(i, 1.2);
        const textAnchor = labelP.x < cx - 10 ? "end" : labelP.x > cx + 10 ? "start" : "middle";
        return (
          <g key={i}>
            <text x={labelP.x} y={labelP.y - 6} textAnchor={textAnchor} className="text-[9px] font-mono fill-foreground-muted">{d.label}</text>
            <text x={labelP.x} y={labelP.y + 6} textAnchor={textAnchor} className="text-[10px] font-mono font-bold" fill={d.color}>{d.value}%</text>
          </g>
        );
      })}

      <text x={cx} y={cy - 4} textAnchor="middle" className="text-[18px] font-mono font-bold fill-foreground">{avgScore}%</text>
      <text x={cx} y={cy + 10} textAnchor="middle" className="text-[8px] font-mono fill-foreground-dim uppercase tracking-wider">health</text>
    </svg>
  );
}
