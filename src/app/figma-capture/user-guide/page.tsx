"use client";

import { useState } from "react";
import { UserGuide } from "@/components/onboarding/UserGuide";

export default function UserGuideCaptureePage() {
  const [open, setOpen] = useState(true);

  return (
    <div className="bg-background min-h-screen">
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="m-8 px-4 py-2 border border-border text-foreground font-mono text-sm"
        >
          Reopen User Guide
        </button>
      )}
      <UserGuide open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
