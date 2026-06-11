"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconHome, IconLayers, IconBot, IconActivity, IconSettings,
} from "@/components/icons";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { Icon: IconHome,     label: "Home",     href: "/dashboard" },
  { Icon: IconLayers,   label: "Assets",   href: "/dashboard/assets" },
  { Icon: IconBot,      label: "Agent",    href: "/dashboard/agent" },
  { Icon: IconActivity, label: "Activity", href: "/dashboard/activity" },
  { Icon: IconSettings, label: "Settings", href: "/dashboard/settings" },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="lg:hidden shrink-0 h-14 border-t border-border bg-surface flex items-center">
      {NAV_ITEMS.map(({ Icon, label, href }) => {
        const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
        return (
          <Link
            key={label}
            href={href}
            className={cn(
              "flex-1 flex flex-col items-center justify-center gap-1 py-2 transition-colors",
              active ? "text-foreground" : "text-foreground-dim"
            )}
          >
            <Icon size={16} strokeWidth={1.5} />
            <span className="text-[9px] font-mono uppercase tracking-wider">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
