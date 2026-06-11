import Image from "next/image";
import { cn } from "@/lib/utils";

const LOGO_TOKEN = "pk_H720uV63Q5u_I1oswN708w";

export function logoSrc(domain: string, size = 64) {
  return `https://img.logo.dev/${domain}?token=${LOGO_TOKEN}&size=${size}&format=png`;
}

interface BrandLogoProps {
  domain: string;
  size?: number;
  className?: string;
}

export function BrandLogo({ domain, size = 24, className }: BrandLogoProps) {
  return (
    <Image
      src={logoSrc(domain, size * 2)}
      alt={domain}
      width={size}
      height={size}
      className={cn("object-contain", className)}
      unoptimized
    />
  );
}
