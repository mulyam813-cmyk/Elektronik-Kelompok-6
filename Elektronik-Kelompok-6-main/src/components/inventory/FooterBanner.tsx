"use client";

import { Info, BookOpen, History } from "lucide-react";

interface FooterBannerProps {
  onOpenGuide: () => void;
  onOpenLogs: () => void;
}

export function FooterBanner({ onOpenGuide, onOpenLogs }: FooterBannerProps) {
  return (
    <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-blue-200/80 bg-blue-50/80 px-4 py-3 text-[12.5px] sm:flex-row sm:items-center">
      <div className="flex items-center gap-2.5 text-slate-700">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[#0A2558]">
          <Info className="h-3.5 w-3.5" />
        </div>
        <p className="leading-snug">
          <strong className="font-bold text-[#0A2558]">Pintasan Keyboard:</strong>{" "}
          Tekan{" "}
          <kbd className="mx-0.5 rounded border border-blue-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#0A2558] shadow-2xs">
            Ctrl + F
          </kbd>{" "}
          untuk pencarian instan,{" "}
          <kbd className="mx-0.5 rounded border border-blue-200 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#0A2558] shadow-2xs">
            Ctrl + B
          </kbd>{" "}
          untuk mode scan barcode.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-[12px] font-bold text-[#0A2558]">
        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-1.5 hover:text-blue-700 hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Panduan Manajemen Inventaris</span>
        </button>
        <span className="text-blue-300">•</span>
        <button
          type="button"
          onClick={onOpenLogs}
          className="inline-flex items-center gap-1.5 hover:text-blue-700 hover:underline"
        >
          <History className="h-3.5 w-3.5" />
          <span>Log Aktivitas Stok</span>
        </button>
      </div>
    </div>
  );
}
