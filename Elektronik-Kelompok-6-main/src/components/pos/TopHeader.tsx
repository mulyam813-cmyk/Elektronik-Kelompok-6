"use client";

import { useState, useRef, useEffect } from "react";
import {
  Store,
  Clock,
  Bell,
  Menu,
  CheckCircle2,
  AlertTriangle,
  PauseCircle,
} from "lucide-react";
import { formatWibHeaderClock } from "@/lib/format";

interface TopHeaderProps {
  now: Date;
  lowStockCount: number;
  heldCount: number;
  onOpenMobileMenu: () => void;
  onOpenHeldModal: () => void;
}

export function TopHeader({
  now,
  lowStockCount,
  heldCount,
  onOpenMobileMenu,
  onOpenHeldModal,
}: TopHeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const totalAlerts = (lowStockCount > 0 ? 1 : 0) + (heldCount > 0 ? 1 : 0) + 1;

  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 py-2.5 lg:px-5">
      {/* Left: Greeting & Branch */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="rounded-lg border border-[#E2E8F0] p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-[16px] font-bold leading-tight text-[#0F2240]">
            Halo, Kasir
          </h1>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
            <Store className="h-3.5 w-3.5 text-[#163A70]" />
            <span>Cabang Utama - Mega Mulya</span>
          </p>
        </div>
      </div>

      {/* Center: Real-time WIB Clock Pill */}
      <div className="hidden items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F4F6FA] px-3.5 py-1.5 xl:flex">
        <Clock className="h-3.5 w-3.5 text-[#163A70]" />
        <span
          suppressHydrationWarning
          className="font-mono text-[12px] font-medium tracking-tight text-slate-700"
        >
          {formatWibHeaderClock(now)}
        </span>
      </div>

      {/* Right: Online Badge, Bell, Cashier Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-[#ECFDF5] px-2.5 py-1 sm:flex">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
          </span>
          <span className="text-[11.5px] font-semibold text-[#059669]">
            Online
          </span>
        </div>

        {/* Notifications Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifikasi sistem"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#163A70]"
          >
            <Bell className="h-[18px] w-[18px]" />
            {totalAlerts > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#EF4444] ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 z-40 w-80 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-xl">
              <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-[12.5px] font-bold text-[#0F2240]">
                  Notifikasi Terminal 01
                </span>
                <span className="rounded-full bg-[#EEF3FB] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#163A70]">
                  {totalAlerts} info
                </span>
              </div>
              <div className="space-y-2 text-[12px]">
                {lowStockCount > 0 && (
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#FFFBEB] p-2.5 text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
                    <div>
                      <p className="font-semibold">Peringatan Stok Menipis</p>
                      <p className="text-[11px] text-amber-800/90">
                        Ada {lowStockCount} produk dengan stok tersisa ≤ 3 unit.
                      </p>
                    </div>
                  </div>
                )}
                {heldCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onOpenHeldModal();
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl bg-blue-50/80 p-2.5 text-left text-blue-900 hover:bg-blue-100/70"
                  >
                    <PauseCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" />
                    <div>
                      <p className="font-semibold">
                        {heldCount} Transaksi Pending (Hold)
                      </p>
                      <p className="text-[11px] text-blue-700">
                        Klik untuk melihat atau melanjutkan transaksi.
                      </p>
                    </div>
                  </button>
                )}
                <div className="flex items-start gap-2.5 rounded-xl bg-[#ECFDF5] p-2.5 text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                  <div>
                    <p className="font-semibold">Printer Thermal 80mm Siap</p>
                    <p className="text-[11px] text-emerald-800/90">
                      Koneksi server POS & laci kasir tersinkronisasi.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
          <div className="hidden text-right sm:block">
            <p className="text-[12.5px] font-bold leading-tight text-[#0F2240]">
              Ahmad Subagyo
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              Kasir Terminal 01
            </p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#163A70] to-[#2563EB] text-[12px] font-bold text-white shadow-sm ring-2 ring-[#EEF3FB]">
            AS
          </div>
        </div>
      </div>
    </header>
  );
}
