"use client";

import { useState, useRef, useEffect } from "react";
import {
  Store,
  Clock,
  Bell,
  Menu,
  AlertTriangle,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import { formatWibClock } from "@/utils/formatters";

interface TopbarProps {
  now: Date;
  lowStockCount: number;
  outOfStockCount: number;
  onOpenMobileMenu: () => void;
  onNavigateInventoryFilter?: (status: "Menipis" | "Habis") => void;
}

export function Topbar({
  now,
  lowStockCount,
  outOfStockCount,
  onOpenMobileMenu,
  onNavigateInventoryFilter,
}: TopbarProps) {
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

  const alertCount =
    (lowStockCount > 0 ? 1 : 0) + (outOfStockCount > 0 ? 1 : 0);

  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 lg:px-6">
      {/* Left: Greeting & Real-time WIB Clock */}
      <div className="flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h2 className="text-[15.5px] font-bold leading-tight text-[#0A2558]">
            Halo, Kasir
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500">
            <Store className="h-3.5 w-3.5 text-[#0A2558]" />
            <span>Cabang Utama - Mega Mulya</span>
          </p>
        </div>

        <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 md:flex">
          <Clock className="h-3.5 w-3.5 text-slate-500" />
          <span
            suppressHydrationWarning
            className="font-mono text-[11.5px] font-medium tracking-tight text-slate-700"
          >
            {formatWibClock(now)}
          </span>
        </div>
      </div>

      {/* Right: Online Status, Bell, User Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <div className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 sm:flex">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="text-[11.5px] font-semibold text-emerald-700">
            Online
          </span>
        </div>

        {/* Notifications */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifikasi sistem"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-[#0A2558]"
          >
            <Bell className="h-[18px] w-[18px]" />
            {alertCount > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-11 z-40 w-80 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl">
              <div className="mb-2.5 flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-[12.5px] font-bold text-[#0A2558]">
                  Notifikasi Inventaris & POS
                </span>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0A2558]">
                  {alertCount} Peringatan
                </span>
              </div>

              <div className="space-y-2 text-[12px]">
                {outOfStockCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigateInventoryFilter?.("Habis");
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl bg-rose-50 p-2.5 text-left text-rose-900 transition-colors hover:bg-rose-100/80"
                  >
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <p className="font-semibold">
                        Stok Habis — Prioritas P0 ({outOfStockCount} SKU)
                      </p>
                      <p className="text-[11px] text-rose-700">
                        Klik untuk melihat barang yang tidak tersedia.
                      </p>
                    </div>
                  </button>
                )}

                {lowStockCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigateInventoryFilter?.("Menipis");
                    }}
                    className="flex w-full items-start gap-2.5 rounded-xl bg-blue-50 p-2.5 text-left text-blue-950 transition-colors hover:bg-blue-100/80"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <div>
                      <p className="font-semibold">
                        Stok Menipis &lt; 5 Unit ({lowStockCount} SKU)
                      </p>
                      <p className="text-[11px] text-blue-700">
                        Klik untuk meninjau daftar reorder segera.
                      </p>
                    </div>
                  </button>
                )}

                <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 p-2.5 text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-semibold">Terminal MM-01 Tersinkron</p>
                    <p className="text-[11px] text-emerald-700">
                      Koneksi Gudang Sentral & kasir aktif normal.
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
            <p className="text-[12.5px] font-bold leading-tight text-[#0A2558]">
              Ahmad Subagyo
            </p>
            <p className="text-[11px] font-medium text-slate-500">
              Kasir Terminal 01
            </p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0A2558] to-blue-600 text-[12px] font-bold text-white shadow-sm ring-2 ring-blue-50">
            AS
          </div>
        </div>
      </div>
    </header>
  );
}
