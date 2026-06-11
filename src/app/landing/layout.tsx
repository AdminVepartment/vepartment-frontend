import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Vepartment — AI-Native Operating System for Virtual Departments",
  description: "Build, run, and scale intelligent departments with AI agents. From brand identity to marketing strategy — one platform, any domain.",
  openGraph: {
    title: "Vepartment — AI-Native Operating System",
    description: "Build, run, and scale intelligent departments with AI agents.",
    type: "website",
  },
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
