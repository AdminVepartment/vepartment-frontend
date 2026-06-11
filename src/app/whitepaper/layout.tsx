import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Whitepaper — Vepartment",
  description: "Technical whitepaper on the Vepartment agentic operating system architecture.",
};

export default function WhitepaperLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
