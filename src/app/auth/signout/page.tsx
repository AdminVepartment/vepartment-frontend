"use client";

import { useState } from "react";
import { signOut, useSession } from "next-auth/react";
import { LogoMotion } from "@/components/ui/logo-motion";
import { AuthLayout, AuthButton } from "@/components/auth/auth-shared";

export default function SignOutPage() {
  const [loading, setLoading] = useState(false);
  const { data: session } = useSession();

  async function handleSignOut() {
    setLoading(true);
    await signOut({ callbackUrl: "/auth" });
  }

  const userName = session?.user?.name || "User";
  const userEmail = session?.user?.email || "";
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <AuthLayout>
      <div className="mb-10">
        <LogoMotion variant="icon" size={22} />
      </div>

      <div className="flex flex-col gap-6">
        <div>
          <h2 className="text-2xl font-medium tracking-tight mb-2">
            Sign out
          </h2>
          <p className="text-[13px] text-foreground-muted leading-relaxed">
            Are you sure you want to sign out of your workspace?
          </p>
        </div>

        {/* Current session info */}
        <div className="p-3.5 border border-border-subtle bg-surface flex items-center gap-3">
          <div className="w-8 h-8 bg-surface-raised border border-border flex items-center justify-center text-[12px] font-medium text-foreground-muted shrink-0">
            {initials}
          </div>
          <div>
            <div className="text-[13px] font-medium text-foreground">{userName}</div>
            {userEmail && (
              <div className="font-mono text-[11px] text-foreground-dim">{userEmail}</div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <AuthButton variant="destructive" onClick={handleSignOut} loading={loading}>
            Sign out
          </AuthButton>
          <AuthButton variant="ghost" onClick={() => window.location.assign("/dashboard")}>
            Back to dashboard
          </AuthButton>
        </div>
      </div>
    </AuthLayout>
  );
}
