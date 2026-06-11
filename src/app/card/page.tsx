"use client";

import Image from "next/image";
import QRCode from "react-qr-code";

// vCard string — saved to contacts when QR is scanned
const VCARD = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  "FN:Aly Taghipour Changiz",
  "N:Taghipour Changiz;Aly;;;",
  "ORG:Vepartment S.r.l.",
  "TITLE:Founder & CEO",
  "EMAIL:aly@vepartment.com",
  "TEL;TYPE=CELL:+393516300533",
  "URL:https://vepartment.com",
  "URL:https://www.linkedin.com/in/tchangiz",
  "ADR;TYPE=WORK:;;Via Mercadante 3;Milan;;20124;Italy",
  "END:VCARD",
].join("\n");

export default function CardPage() {
  return (
    <div className="min-h-dvh bg-[#0D0D0F] text-[#F0F0F2] flex flex-col">

      {/* ── Top strip ───────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-5 h-11 border-b border-[#2A2A2E] shrink-0">
        <div className="flex items-center gap-2">
          <Image src="/images/vepartment-white.png" alt="Vepartment" width={18} height={18} priority />
          <span className="font-mono text-[9px] font-medium tracking-[0.18em] uppercase text-[#F0F0F2]">
            Vepartment
          </span>
        </div>
      </div>

      {/* ── Card content ────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col justify-center px-5 py-8 max-w-[400px] mx-auto w-full">

        {/* Identity block */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 border border-[#2A2A2E] bg-[#141416] flex items-center justify-center shrink-0">
            <span className="font-mono text-[18px] text-[#00C8FF] font-bold">AT</span>
          </div>
          <div>
            <h1 className="text-[22px] font-medium tracking-tight leading-tight">
              Aly Taghipour Changiz
            </h1>
            <p className="font-mono text-[9px] text-[#00C8FF] tracking-[0.12em] uppercase mt-1">
              Founder & CEO
            </p>
          </div>
        </div>

        {/* Company */}
        <div className="flex items-center gap-2.5 mb-6">
          <Image src="/images/vepartment-white.png" alt="Vepartment" width={20} height={20} priority />
          <span className="text-[14px] font-medium">Vepartment</span>
          <span className="text-[10px] text-[#71717A]">AI-Native Infrastructure</span>
        </div>

        {/* Divider */}
        <div className="h-px bg-[#2A2A2E] mb-5" />

        {/* Contact rows */}
        <div className="space-y-2.5 mb-6">
          <a href="tel:+393516300533" className="flex items-center gap-3 active:opacity-70">
            <div className="w-7 h-7 border border-[#2A2A2E] bg-[#141416] flex items-center justify-center shrink-0">
              <span className="font-mono text-[10px] text-[#71717A]">#</span>
            </div>
            <span className="font-mono text-[13px] text-[#F0F0F2]">+39 351 630 0533</span>
          </a>

          <a href="mailto:aly@vepartment.com" className="flex items-center gap-3 active:opacity-70">
            <div className="w-7 h-7 border border-[#2A2A2E] bg-[#141416] flex items-center justify-center shrink-0">
              <span className="font-mono text-[9px] text-[#71717A]">@</span>
            </div>
            <span className="font-mono text-[13px] text-[#F0F0F2]">aly@vepartment.com</span>
          </a>

          <a href="https://www.linkedin.com/in/tchangiz" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 active:opacity-70">
            <div className="w-7 h-7 border border-[#2A2A2E] bg-[#141416] flex items-center justify-center shrink-0">
              <span className="font-mono text-[9px] text-[#71717A]">in</span>
            </div>
            <span className="font-mono text-[13px] text-[#F0F0F2]">linkedin.com/in/tchangiz</span>
          </a>

          <a href="https://vepartment.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 active:opacity-70">
            <div className="w-7 h-7 border border-[#2A2A2E] bg-[#141416] flex items-center justify-center shrink-0">
              <span className="font-mono text-[9px] text-[#71717A]">{"//"}</span>
            </div>
            <span className="font-mono text-[13px] text-[#F0F0F2]">vepartment.com</span>
          </a>
        </div>

        {/* Divider */}
        <div className="h-px bg-[#2A2A2E] mb-6" />

        {/* QR Code — centered */}
        <div className="flex flex-col items-center gap-3 mb-6">
          <div className="border border-[#2A2A2E] bg-[#141416] p-1.5">
            <div className="bg-white p-3">
              <QRCode
                value={VCARD}
                size={130}
                bgColor="#FFFFFF"
                fgColor="#0D0D0F"
                level="M"
              />
            </div>
          </div>
          <span className="font-mono text-[8px] text-[#71717A]/50 tracking-[0.1em] uppercase">
            Scan to save contact
          </span>
        </div>

        {/* Save contact button */}
        <a
          href={`data:text/vcard;charset=utf-8,${encodeURIComponent(VCARD)}`}
          download="Aly-Taghipour-Changiz.vcf"
          className="w-full flex items-center justify-center py-3 border border-[#00C8FF] text-[#00C8FF] font-mono text-[10px] uppercase tracking-[0.12em] active:bg-[#00C8FF]/10 transition-colors mb-6"
        >
          Save Contact
        </a>

        {/* Location footer */}
        <p className="font-mono text-[8px] text-[#71717A]/40 tracking-[0.08em] uppercase text-center">
          Via Mercadante 3 · 20124 Milan · Italy
        </p>
      </div>
    </div>
  );
}
