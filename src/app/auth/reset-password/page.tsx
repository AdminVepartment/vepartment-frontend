"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { LogoMotion } from "@/components/ui/logo-motion";
import {
  AuthLayout,
  PasswordInput,
  PasswordStrength,
  AuthButton,
  SuccessCheck,
} from "@/components/auth/auth-shared";

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetContent />
    </Suspense>
  );
}

function ResetContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const confirmErr =
    password && confirm && password !== confirm
      ? "Passwords do not match"
      : undefined;

  async function handleUpdate() {
    setError("");
    if (!password) { setError("Enter a new password."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    if (password !== confirm) { setError("Passwords do not match."); return; }
    if (!token) { setError("Invalid reset link."); return; }

    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    setLoading(false);
    if (res.ok) setDone(true);
    else {
      const d = await res.json();
      setError(d.error || "Reset failed.");
    }
  }

  return (
    <AuthLayout>
      <div className="mb-10">
        <LogoMotion variant="icon" size={22} />
      </div>

      {!done ? (
        <>
          <div className="mb-8">
            <h2 className="text-2xl font-medium tracking-tight mb-2">
              Set new password
            </h2>
            <p className="text-[13px] text-foreground-muted leading-relaxed">
              Choose a strong password for your account.
            </p>
          </div>

          {error && (
            <div className="mb-5 border border-error/30 bg-error/5 px-4 py-2.5">
              <p className="text-[12px] text-error">{error}</p>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <PasswordInput label="New password" value={password} onChange={setPassword} />
            {password && <PasswordStrength password={password} />}
            <PasswordInput
              label="Confirm password"
              value={confirm}
              onChange={setConfirm}
              error={confirmErr}
              onKeyDown={(e) => e.key === "Enter" && handleUpdate()}
            />

            <div className="mt-1">
              <AuthButton
                onClick={handleUpdate}
                loading={loading}
                disabled={!password || !confirm || !!confirmErr}
              >
                Update password
              </AuthButton>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-6 text-center pt-8">
          <SuccessCheck />
          <div>
            <h2 className="text-2xl font-medium tracking-tight mb-2">
              Password updated
            </h2>
            <p className="text-[13px] text-foreground-muted leading-relaxed">
              Your password has been changed successfully.
            </p>
          </div>
          <div className="w-full max-w-[280px]">
            <AuthButton onClick={() => window.location.assign("/auth")}>
              Sign in
            </AuthButton>
          </div>
        </div>
      )}
    </AuthLayout>
  );
}
