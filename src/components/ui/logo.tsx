import Image from "next/image";
import { cn } from "@/lib/utils";

interface LogoProps {
  size?: number;
  className?: string;
  withText?: boolean;
  /** Force a specific variant instead of auto-detecting from theme */
  variant?: "light" | "dark" | "auto";
}

/**
 * Vepartment logo — uses black version in light mode, white in dark mode.
 * @param variant - "auto" (default) detects from CSS, "light" forces white logo, "dark" forces black logo
 */
export function Logo({ size = 24, className, withText, variant = "auto" }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2.5 shrink-0", className)}>
      {variant === "light" ? (
        <Image src="/images/vepartment-white.png" alt="Vepartment" width={size} height={size} priority />
      ) : variant === "dark" ? (
        <Image src="/images/vepartment-black.png" alt="Vepartment" width={size} height={size} priority />
      ) : (
        <>
          <Image src="/images/vepartment-black.png" alt="Vepartment" width={size} height={size} className="dark:hidden" priority />
          <Image src="/images/vepartment-white.png" alt="Vepartment" width={size} height={size} className="hidden dark:block" priority />
        </>
      )}
      {withText && (
        <span className="font-mono text-xs font-medium tracking-[0.18em] uppercase text-foreground">
          Vepartment
        </span>
      )}
    </div>
  );
}
