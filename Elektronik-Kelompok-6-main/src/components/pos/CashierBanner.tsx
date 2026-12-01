"use client";

import {
  Printer,
  Receipt,
  Wallet,
  RefreshCw,
  Clock,
} from "lucide-react";
import { formatRupiah, formatShiftBannerDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface CashierBannerProps {
  now: Date;
  cashierName: string;
  todayTransactions: number;
  runningRevenue: number;
  isSyncing: boolean;
  onSync: () => void;
}

export function CashierBanner({
  now,
  cashierName,
  todayTransactions,
  runningRevenue,
  isSyncing,
  onSync,
}: CashierBannerProps) {
  return (
    <section
      aria-label="Status Kasir dan Statistik Harian"
      className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-[0_1px_2px_rgba(15,34,64,0.03)] xl:flex-row xl:items-center xl:justify-between"
    >
      {/* Left: Active Cashier Info */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF3FB] text-[#163A70]">
          <Printer className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[14.5px] font-bold text-[#0F2240]">
              Kasir: {cashierName}
            </h2>
            <span className="rounded-full bg-[#E0EAFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D4ED8]">
              Shift Pagi
            </span>
          </div>
          <p
            suppressHydrationWarning
            className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500"
          >
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{formatShiftBannerDate(now)}</span>
          </p>
        </div>
      </div>

      {/* Right: Metrics + Sync */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Metric 1: Transaksi Hari Ini */}
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E0EAFF] text-[#163A70]">
            <Receipt className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[9.5px] font-bold tracking-wider text-slate-500 uppercase">
              TRANSAKSI HARI INI
            </p>
            <p className="text-[14px] font-extrabold leading-tight text-[#0F2240]">
              {todayTransactions}{" "}
              <span className="text-[11.5px] font-semibold text-slate-500">
                struk
              </span>
            </p>
          </div>
        </div>

        {/* Metric 2: Omset Berjalan */}
        <div className="flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ECFDF5] text-[#10B981]">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[9.5px] font-bold tracking-wider text-slate-500 uppercase">
              OMSET BERJALAN
            </p>
            <p className="text-[14px] font-extrabold leading-tight text-[#163A70]">
              {formatRupiah(runningRevenue)}
            </p>
          </div>
        </div>

        {/* Sync Button */}
        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          className="inline-flex h-[46px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#EEF3FB]/70 px-3.5 text-[12.5px] font-semibold text-[#163A70] transition-colors hover:border-[#163A70]/30 hover:bg-[#E0EAFF]/70 disabled:opacity-70"
        >
          <RefreshCw
            className={cn("h-4 w-4", isSyncing && "animate-spin")}
            strokeWidth={2.2}
          />
          <span className="font-mono text-[12px]">
            {isSyncing ? "Syncing..." : "Sync [F5]"}
          </span>
        </button>
      </div>
    </section>
  );
}
