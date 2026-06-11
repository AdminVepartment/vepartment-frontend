"use client";

import { useState } from "react";
import { LogoMotion } from "@/components/ui/logo-motion";
import {
  AuthLayout,
  AuthInput,
  AuthButton,
  AuthLink,
  SuccessCheck,
} from "@/components/auth/auth-shared";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit() {
    setError("");
    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }
    setLoading(true);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setLoading(false);
    if (res.ok) setSent(true);
    else {
      const d = await res.json();
      setError(d.error || "Failed.");
    }
  }

  return (
    <AuthLayout>
      <div className="mb-10">
        <LogoMotion variant="icon" size={22} />
      </div>

      {!sent ? (
        <>
          <div className="mb-8">
            <h2 className="text-2xl font-medium tracking-tight mb-2">
              Reset password
            </h2>
            <p className="text-[13px] text-foreground-muted leading-relaxed">
              Enter your email and we&apos;ll send a link to reset your password.
            </p>
          </div>

          {error && (
            <div className="mb-5 border border-error/30 bg-error/5 px-4 py-2.5">
              <p className="text-[12px] text-error">{error}</p>
            </div>
          )}

          <div className="flex flex-col gap-5">
            <AuthInput
              label="Email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={setEmail}
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />

            <AuthButton onClick={handleSubmit} loading={loading} disabled={!email}>
              Send reset link
            </AuthButton>

            <div className="text-center">
              <AuthLink onClick={() => window.location.assign("/auth")}>
                &larr; Back to sign in
              </AuthLink>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-6 text-center pt-8">
          <SuccessCheck />
          <div>
            <h2 className="text-2xl font-medium tracking-tight mb-2">
              Check your email
            </h2>
            <p className="text-[13px] text-foreground-muted leading-relaxed">
              If an account exists for {email || "that address"}, we&apos;ve sent password reset instructions.
            </p>
          </div>
          <div className="w-full max-w-[280px]">
            <AuthButton variant="outline" onClick={() => window.location.assign("/auth")}>
              Return to sign in
            </AuthButton>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
