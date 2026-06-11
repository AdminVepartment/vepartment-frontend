import { cn } from "@/lib/utils";

interface BlockProps {
  w?: number | string;
  h?: number;
  dim?: boolean;
  className?: string;
}

export function SkeletonBlock({ w = "100%", h = 12, dim = false, className }: BlockProps) {
  return (
    <div
      className={cn("shrink-0 animate-pulse", className)}
      style={{
        width: w,
        height: h,
        background: dim ? "hsl(var(--surface))" : "hsl(var(--surface-raised))",
      }}
    />
  );
}

export function SkeletonLine({ w = "100%", h = 10, dim = false, className }: BlockProps) {
  return <SkeletonBlock w={w} h={h} dim={dim} className={className} />;
}

export function SkeletonGlyph({ size = 14 }: { size?: number }) {
  return <SkeletonBlock w={size} h={size} />;
}
