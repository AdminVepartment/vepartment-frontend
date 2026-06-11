"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { LogoMotion } from "@/components/ui/logo-motion";
import {
  AuthLayout,
  AuthInput,
  PasswordInput,
  AuthButton,
  GoogleButton,
  Divider,
  AuthLink,
  AuthCheckbox,
  PasswordStrength,
  CodeInput,
  SuccessCheck,
} from "@/components/auth/auth-shared";

export default function AuthPage() {
  return (
    <Suspense>
      <AuthContent />
    </Suspense>
  );
}

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/dashboard";
  const verifiedParam = searchParams.get("verified");
  const errorParam = searchParams.get("error");

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const isSignUp = mode === "signup";

  // Sign In fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Sign Up fields
  const [fullName, setFullName] = useState("");
  const [suEmail, setSuEmail] = useState("");
  const [suPassword, setSuPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [company, setCompany] = useState("");
  const [agreed, setAgreed] = useState(false);

  // State
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Verify state
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);
  const [resent, setResent] = useState(false);

  useEffect(() => {
    if (verifiedParam === "1") setNotice("Email verified. You can now sign in.");
    if (errorParam === "invalid-token") setError("Invalid verification link.");
    if (errorParam === "expired-token") setError("Verification link expired.");
    if (errorParam === "verification-failed") setError("Verification failed.");
  }, [verifiedParam, errorParam]);

  const confirmErr =
    suPassword && confirmPassword && suPassword !== confirmPassword
      ? "Passwords do not match"
      : undefined;

  // ── Sign In ────────────────────────────────────────────────────────────────

  async function handleSignIn() {
    setError("");
    setNotice("");
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }
    setLoading(true);

    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) {
      setError("Invalid credentials or email not verified.");
      setLoading(false);
      return;
    }
    try {
      const sess = await fetch("/api/auth/session").then((r) => r.json());
      if (sess?.user?.is_platform_admin) {
        router.push("/admin");
        router.refresh();
        return;
      }
    } catch {}
    router.push(redirect);
    router.refresh();
  }

  // ── Sign Up ────────────────────────────────────────────────────────────────

  async function handleSignUp() {
    setError("");
    if (!fullName.trim()) { setError("Name is required."); return; }
    if (!suEmail.trim()) { setError("Email is required."); return; }
    if (suPassword.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (suPassword !== confirmPassword) { setError("Passwords do not match."); return; }
    if (!agreed) { setError("Please accept the Terms of Service."); return; }

    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email: suEmail, password: suPassword, company }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error ?? "Registration failed.");
      return;
    }
    setRegisteredEmail(suEmail);
  }

  // ── Verify ─────────────────────────────────────────────────────────────────

  async function handleVerify() {
    setError("");
    if (verifyCode.length !== 6) return;
    setVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registeredEmail, code: verifyCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        setVerifying(false);
        return;
      }
      setVerified(true);
    } catch {
      setError("Verification failed. Please try again.");
    }
    setVerifying(false);
  }

  async function handleResend() {
    setResent(true);
    setError("");
    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registeredEmail }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Failed to resend.");
      }
    } catch {
      setError("Failed to resend.");
    }
    setTimeout(() => setResent(false), 3000);
  }

  async function handleGoogleAuth() {
    setGoogleLoading(true);
    await signIn("google", { callbackUrl: redirect });
  }

  async function handleContinueToWorkspace() {
    setLoading(true);
    const result = await signIn("credentials", {
      email: registeredEmail,
      password: suPassword,
      redirect: false,
    });
    if (result?.error) {
      setError("Sign-in failed.");
      setLoading(false);
      return;
    }
    router.push("/onboarding");
    router.refresh();
  }

  // ── Verify Screen ──────────────────────────────────────────────────────────

  if (registeredEmail) {
    return (
      <AuthLayout>
        <div className="mb-10">
          <LogoMotion variant="icon" size={22} />
        </div>

        {!verified ? (
          <>
            <div className="mb-8">
              <h2 className="text-2xl font-medium tracking-tight mb-2">
                Check your email
              </h2>
              <p className="text-[13px] text-foreground-muted leading-relaxed">
                We sent a 6-digit code to{" "}
                <span className="font-mono text-foreground text-[12px]">{registeredEmail}</span>.
                <br />
                Enter it below to verify your account.
              </p>
            </div>

            {error && (
              <div className="mb-5 border border-error/30 bg-error/5 px-4 py-2.5">
                <p className="text-[12px] text-error">{error}</p>
              </div>
            )}

            <div className="flex flex-col gap-6">
              <CodeInput value={verifyCode} onChange={setVerifyCode} />

              <AuthButton onClick={handleVerify} loading={verifying} disabled={verifyCode.length < 6}>
                Verify
              </AuthButton>

              <div className="text-center">
                {resent ? (
                  <span className="text-[12px] text-success">Code resent</span>
                ) : (
                  <>
                    <span className="text-[12px] text-foreground-dim">
                      Didn&apos;t receive a code?{" "}
                    </span>
                    <AuthLink onClick={handleResend}>Resend</AuthLink>
                  </>
                )}
              </div>

              <div className="text-center">
                <AuthLink
                  onClick={() => {
                    setRegisteredEmail("");
                    setVerifyCode("");
                    setVerified(false);
                    setError("");
                    setMode("signin");
                  }}
                >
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
                Account verified
              </h2>
              <p className="text-[13px] text-foreground-muted leading-relaxed">
                Your email has been confirmed. You&apos;re all set.
              </p>
            </div>
            <div className="w-full max-w-[280px]">
              <AuthButton onClick={handleContinueToWorkspace} loading={loading}>
                Continue to workspace
              </AuthButton>
            </div>
          </div>
        )}
      </AuthLayout>
    );
  }

  // ── Sign In / Sign Up Screen ───────────────────────────────────────────────

  return (
    <AuthLayout>
      {/* Logo */}
      <div className="mb-10">
        <LogoMotion variant="icon" size={22} />
      </div>

      {/* Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-medium tracking-tight mb-2">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h2>
        <p className="text-[13px] text-foreground-muted leading-relaxed">
          {isSignUp
            ? "Set up your workspace in under a minute."
            : "Sign in to continue to your workspace."}
        </p>
      </div>

      {notice && (
        <div className="mb-5 border border-success/30 bg-success/5 px-4 py-2.5">
          <p className="text-[12px] text-success">{notice}</p>
        </div>
      )}
      {error && (
        <div className="mb-5 border border-error/30 bg-error/5 px-4 py-2.5">
          <p className="text-[12px] text-error">{error}</p>
        </div>
      )}

      {/* ── SIGN IN ─────────────────────────────────────────────── */}
      {!isSignUp && (
        <div className="flex flex-col gap-5">
          <AuthInput
            label="Email"
            type="email"
            placeholder="you@company.com"
            value={email}
            onChange={setEmail}
          />
          <div>
            <PasswordInput
              value={password}
              onChange={setPassword}
              onKeyDown={(e) => e.key === "Enter" && handleSignIn()}
            />
            <div className="mt-2 flex justify-end">
              <Link
                href="/auth/forgot-password"
                className="text-[12px] text-foreground-muted hover:text-foreground transition-colors"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <AuthButton onClick={handleSignIn} loading={loading} disabled={!email || !password}>
            Sign in
          </AuthButton>

          <Divider />
          <GoogleButton onClick={handleGoogleAuth} loading={googleLoading} />

          <div className="mt-2 text-center">
            <span className="text-[12px] text-foreground-dim">No account? </span>
            <AuthLink onClick={() => { setMode("signup"); setError(""); setNotice(""); }}>
              Create one
            </AuthLink>
          </div>
        </div>
      )}

      {/* ── SIGN UP ─────────────────────────────────────────────── */}
      {isSignUp && (
        <div className="flex flex-col gap-4">
          <AuthInput label="Full name" placeholder="Jane Doe" value={fullName} onChange={setFullName} />
          <AuthInput label="Email" type="email" placeholder="you@company.com" value={suEmail} onChange={setSuEmail} />
          <PasswordInput label="Password" value={suPassword} onChange={setSuPassword} />
          {suPassword && <PasswordStrength password={suPassword} />}
          <PasswordInput
            label="Confirm password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={confirmErr}
            onKeyDown={(e) => e.key === "Enter" && handleSignUp()}
          />
          <AuthInput label="Company" placeholder="Optional" value={company} onChange={setCompany} />

          <AuthCheckbox checked={agreed} onChange={setAgreed}>
            I agree to the{" "}
            <Link href="/terms" className="text-foreground hover:underline">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="text-foreground hover:underline">
              Privacy Policy
            </Link>
          </AuthCheckbox>

          <div className="mt-1">
            <AuthButton
              onClick={handleSignUp}
              loading={loading}
              disabled={!fullName || !suEmail || !suPassword || !confirmPassword || !!confirmErr || !agreed}
            >
              Create account
            </AuthButton>
          </div>

          <Divider />
          <GoogleButton onClick={handleGoogleAuth} loading={googleLoading} label="Sign up with Google" />

          <div className="mt-1 text-center">
            <span className="text-[12px] text-foreground-dim">Already have an account? </span>
            <AuthLink onClick={() => { setMode("signin"); setError(""); setNotice(""); }}>
              Sign in
            </AuthLink>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
