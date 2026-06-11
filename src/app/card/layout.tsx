import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Aly Taghipour Changiz — Founder & CEO, Vepartment",
  description:
    "Building the organizational infrastructure layer for AI agents. HAS² framework — governed departments, persistent knowledge, human oversight at scale.",
  openGraph: {
    title: "Aly Taghipour Changiz — Vepartment",
    description:
      "Founder & CEO. Building the organizational infrastructure layer for AI agents. 6-layer HAS² framework. Runs on any LLM.",
    type: "profile",
    url: "https://vepartment.com/card",
    siteName: "Vepartment",
    images: [
      {
        url: "https://vepartment.com/images/og-card.png",
        width: 1200,
        height: 630,
        alt: "Aly Taghipour Changiz — Vepartment",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Aly Taghipour Changiz — Vepartment",
    description:
      "Founder & CEO. Enterprise infrastructure for governed AI agent operations.",
    images: ["https://vepartment.com/images/og-card.png"],
  },
};

export default function CardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
