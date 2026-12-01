"use client";

import {
  Boxes,
  Wallet,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import {
  formatCompactRupiah,
  formatNumber,
  formatRupiahFull,
} from "@/utils/formatters";
import { cn } from "@/lib/utils";

interface StatCardsProps {
  totalSku: number;
  newItemsThisMonth: number;
  totalInventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  activeStockFilter: "Semua" | "Aman" | "Menipis" | "Habis";
  onFilterByStockStatus: (status: "Semua" | "Menipis" | "Habis") => void;
}

export function StatCards({
  totalSku,
  newItemsThisMonth,
  totalInventoryValue,
  lowStockCount,
  outOfStockCount,
  activeStockFilter,
  onFilterByStockStatus,
}: StatCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Card 1: Total SKU */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              TOTAL SKU TERDAFTAR
            </p>
            <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-[#0A2558]">
              {formatNumber(totalSku)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0A2558]">
            <Boxes className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
            <TrendingUp className="h-3 w-3" />+{newItemsThisMonth}
          </span>
          <span className="text-[11.5px] font-medium text-slate-500">
            item baru bulan ini
          </span>
        </div>
      </div>

      {/* Card 2: Total Nilai Inventaris */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              TOTAL NILAI INVENTARIS
            </p>
            <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-[#0A2558]">
              {formatCompactRupiah(totalInventoryValue)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0A2558]">
            <Wallet className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 text-[11.5px]">
          <span className="font-mono font-medium text-slate-500">
            {formatRupiahFull(totalInventoryValue)}
          </span>
          <span className="shrink-0 font-semibold text-blue-600">HPP Aktif</span>
        </div>
      </div>

      {/* Card 3: Stok Menipis (< 5 Unit) */}
      <div
        className={cn(
          "flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition-all hover:shadow-sm",
          activeStockFilter === "Menipis"
            ? "border-blue-500 ring-2 ring-blue-100"
            : "border-slate-200"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              STOK MENIPIS (&lt; 5 UNIT)
            </p>
            <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-[#0A2558]">
              {formatNumber(lowStockCount)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 text-[#0A2558]">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
            Perlu Reorder Segera
          </span>
          <button
            type="button"
            onClick={() =>
              onFilterByStockStatus(
                activeStockFilter === "Menipis" ? "Semua" : "Menipis"
              )
            }
            className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#0A2558] transition-colors hover:text-blue-700"
          >
            <span>
              {activeStockFilter === "Menipis" ? "Tampilkan Semua" : "Review"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Card 4: Stok Habis (Kosong) */}
      <div
        className={cn(
          "flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition-all hover:shadow-sm",
          activeStockFilter === "Habis"
            ? "border-rose-500 ring-2 ring-rose-100"
            : "border-slate-200"
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              STOK HABIS (KOSONG)
            </p>
            <p className="mt-2 font-mono text-[28px] font-extrabold leading-none tracking-tight text-rose-600">
              {formatNumber(outOfStockCount)}
            </p>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
            <AlertCircle className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() =>
              onFilterByStockStatus(
                activeStockFilter === "Habis" ? "Semua" : "Habis"
              )
            }
            className="rounded-md bg-rose-50 px-2.5 py-1 text-left text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-100"
          >
            {formatNumber(outOfStockCount)} SKU Tidak Tersedia
          </button>
          <span className="shrink-0 text-[11px] font-bold text-rose-600">
            Prioritas P0
          </span>
        </div>
      </div>
    </div>
  );
}
