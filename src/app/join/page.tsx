"use client";

import { useState } from "react";
import { LogoMotion } from "@/components/ui/logo-motion";

export default function JoinPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address");
      return;
    }
    setError("");
    setLoading(true);

    try {
      await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || undefined,
          email: email.trim(),
          source: "join-page",
        }),
      });
      setSubmitted(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left — Brand panel */}
      <div className="hidden lg:flex w-1/2 flex-col items-center justify-center bg-background-deep border-r border-border relative overflow-hidden">
        <div
          className="absolute top-0 left-0 right-0 h-[3px]"
          style={{ background: "linear-gradient(90deg, #F0F0F2 0%, #A1A1AA 40%, transparent 100%)" }}
        />

        <div className="flex flex-col items-center gap-8 px-12 max-w-md">
          <LogoMotion size={80} />

          <div className="flex flex-col items-center gap-3 text-center">
            <span className="text-os-title-sm text-foreground-dim tracking-[0.14em]">
              BETA LAUNCH &middot; JUNE 15, 2026
            </span>
            <h1 className="text-[28px] font-medium text-foreground leading-tight">
              The AI operating system<br />for virtual departments.
            </h1>
            <p className="text-body-md text-foreground-muted leading-relaxed max-w-sm">
              Brand, marketing, viral, sustainability, sales — each powered by
              specialized AI agents. You configure the strategy. They execute at scale.
            </p>
          </div>

          <div className="w-full border border-border bg-surface">
            <div
              className="h-[2px]"
              style={{ background: "linear-gradient(135deg, #F0F0F2 0%, #A1A1AA 50%, #71717A 100%)" }}
            />
            <div className="p-5">
              <table className="w-full">
                <tbody>
                  <tr>
                    <td className="font-mono text-[8px] uppercase tracking-[0.14em] text-foreground-dim pb-1">
                      FIRST DEPARTMENT
                    </td>
                  </tr>
                  <tr>
                    <td className="text-body-md font-medium text-foreground">
                      Brand Identity
                    </td>
                  </tr>
                  <tr>
                    <td className="pt-3 font-mono text-[8px] uppercase tracking-[0.14em] text-foreground-dim pb-1">
                      INCLUDES
                    </td>
                  </tr>
                  <tr>
                    <td className="font-mono text-label-md text-foreground-muted">
                      Strategy &middot; Visual Identity &middot; Positioning &middot; Content
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div
          className="absolute bottom-0 left-0 right-0 h-[2px]"
          style={{ background: "linear-gradient(135deg, #F0F0F2 0%, #A1A1AA 50%, #71717A 100%)" }}
        />
      </div>

      {/* Right — Form panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[380px]">

          <div className="lg:hidden flex flex-col items-center mb-10 gap-4">
            <LogoMotion size={48} />
            <span className="text-os-title-sm text-foreground-dim tracking-[0.14em]">
              BETA LAUNCH &middot; JUNE 15, 2026
            </span>
          </div>

          {!submitted ? (
            <>
              <div className="mb-8">
                <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-foreground-muted block mb-3">
                  EARLY ACCESS
                </span>
                <h2 className="text-[22px] font-medium text-foreground leading-tight mb-2">
                  Join the waitlist
                </h2>
                <p className="text-body-md text-foreground-muted leading-relaxed">
                  Be among the first 200 founding members. Get early access before public launch.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className="w-full px-4 py-3.5 bg-background border border-border text-foreground text-body-md placeholder:text-foreground-dim outline-none focus:border-foreground-muted transition-colors"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(""); }}
                  placeholder="your@email.com"
                  autoComplete="email"
                  required
                  className="w-full px-4 py-3.5 bg-background border border-border text-foreground text-body-md placeholder:text-foreground-dim outline-none focus:border-foreground-muted transition-colors"
                />

                {error && (
                  <p className="text-label-md text-error">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 text-os-title-sm tracking-[0.08em] transition-all disabled:opacity-40"
                  style={{
                    background: "linear-gradient(135deg, #F0F0F2 0%, #D4D4D8 100%)",
                    color: "#0A0A0C",
                  }}
                >
                  {loading ? "JOINING..." : "JOIN WAITLIST"}
                </button>
              </form>

              <div
                className="h-[1px] my-8"
                style={{ background: "linear-gradient(90deg, #F0F0F2 0%, #A1A1AA 40%, transparent 100%)" }}
              />

              <div>
                <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-foreground-dim block mb-4">
                  WHAT YOU&apos;LL GET
                </span>
                <div className="flex flex-col gap-3">
                  {[
                    { n: "1", title: "Early access before public launch" },
                    { n: "2", title: "Founding member status" },
                    { n: "3", title: "Your first virtual brand department" },
                  ].map((item) => (
                    <div key={item.n} className="flex items-start gap-3">
                      <div
                        className="w-[18px] h-[18px] shrink-0 flex items-center justify-center font-mono text-[9px] font-semibold mt-0.5"
                        style={{
                          background: "linear-gradient(135deg, #F0F0F2 0%, #D4D4D8 100%)",
                          color: "#0A0A0C",
                        }}
                      >
                        {item.n}
                      </div>
                      <span className="text-body-sm text-foreground">{item.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center text-center gap-6">
              <div
                className="w-16 h-16 flex items-center justify-center"
                style={{
                  background: "linear-gradient(135deg, #F0F0F2 0%, #D4D4D8 100%)",
                }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0A0A0C" strokeWidth="2" strokeLinecap="butt" strokeLinejoin="miter">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>

              <div>
                <span className="font-mono text-[9px] uppercase tracking-[0.15em] text-foreground-muted block mb-3">
                  WAITLIST CONFIRMED
                </span>
                <h2 className="text-[22px] font-medium text-foreground leading-tight mb-2">
                  {name ? `${name}, you're in.` : "You're in."}
                </h2>
                <p className="text-body-md text-foreground-muted leading-relaxed">
                  We&apos;ll send your access credentials before June 15.
                  No action needed until then.
                </p>
              </div>

              <div className="w-full border border-border text-left">
                <div
                  className="h-[2px]"
                  style={{ background: "linear-gradient(135deg, #F0F0F2 0%, #A1A1AA 50%, #71717A 100%)" }}
                />
                <div className="bg-surface px-5 py-3 border-b border-border-subtle">
                  <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-foreground-muted">
                    BETA ACCESS PASS
                  </span>
                </div>
                <div className="p-5 flex gap-5">
                  <div className="flex-1">
                    <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-foreground-dim mb-1">LAUNCH</div>
                    <div className="font-mono text-data-lg font-semibold text-foreground">15.06.2026</div>
                    <div className="font-mono text-label-sm text-foreground-dim mt-0.5">09:00 CEST</div>
                  </div>
                  <div className="w-px bg-border-subtle" />
                  <div className="flex-1">
                    <div className="font-mono text-[8px] uppercase tracking-[0.14em] text-foreground-dim mb-1">STATUS</div>
                    <div className="font-mono text-body-sm font-medium text-foreground">&#9632; Registered</div>
                    <div className="font-mono text-label-sm text-foreground-dim mt-0.5">Founding Member</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-12 text-center">
            <span className="font-mono text-[9px] text-foreground-dim tracking-[0.08em]">
              VEPARTMENT.COM
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
