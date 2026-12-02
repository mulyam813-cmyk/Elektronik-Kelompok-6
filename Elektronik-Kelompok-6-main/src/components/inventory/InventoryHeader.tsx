"use client";

import { Warehouse, RefreshCw } from "lucide-react";
import { formatNumber } from "@/utils/formatters";

interface InventoryHeaderProps {
  totalSku: number;
  optimalCount: number;
  lastSyncLabel: string;
  isSyncing: boolean;
  canManage: boolean;
  onSync: () => void;
}

export function InventoryHeader({
  totalSku,
  optimalCount,
  lastSyncLabel,
  isSyncing,
  canManage,
  onSync,
}: InventoryHeaderProps) {
  const safeTotal = Math.max(1, totalSku);
  const clampedOptimal = Math.min(safeTotal, Math.max(0, optimalCount));
  const healthPct = Math.round((clampedOptimal / safeTotal) * 100);

  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (healthPct / 100) * circumference;

  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[22px] font-extrabold tracking-tight text-[#0A2558]">
            Katalog &amp; Manajemen Inventaris
          </h1>
          <span className="inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10.5px] font-bold tracking-wider text-[#0A2558] uppercase">
            {canManage ? "SUPER ADMIN" : "MODE LIHAT STOK (KASIR)"}
          </span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Warehouse className="h-3.5 w-3.5 text-slate-400" />
            <span>Gudang Sentral • Terminal MM-01</span>
          </span>
          <span className="text-slate-300">•</span>
          <button
            type="button"
            onClick={onSync}
            className="inline-flex items-center gap-1.5 text-slate-500 transition-colors hover:text-[#0A2558]"
            title="Klik untuk sinkronisasi ulang stok"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-[#0A2558]" : ""}`}
            />
            <span>Sinkronisasi Terakhir: {lastSyncLabel}</span>
          </button>
        </div>
      </div>

      {/* Circular Stock Health Widget */}
      <div className="flex items-center gap-3 self-start rounded-2xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs sm:self-auto">
        <div className="relative flex h-11 w-11 items-center justify-center">
          <svg className="h-11 w-11 -rotate-90" viewBox="0 0 44 44">
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="4"
            />
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke={
                healthPct >= 90
                  ? "#0A2558"
                  : healthPct >= 75
                  ? "#2563EB"
                  : "#DC2626"
              }
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-500"
            />
          </svg>
          <span className="absolute font-mono text-[10.5px] font-extrabold text-[#0A2558]">
            {healthPct}%
          </span>
        </div>
        <div>
          <p className="text-[12.5px] font-bold leading-tight text-[#0A2558]">
            Kesehatan Stok
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            {formatNumber(clampedOptimal)} / {formatNumber(totalSku)} Optimal
          </p>
        </div>
      </div>
    </div>
  );
}
