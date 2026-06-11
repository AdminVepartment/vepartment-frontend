import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Vepartment",
  description: "Terms and conditions for using the Vepartment platform.",
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
