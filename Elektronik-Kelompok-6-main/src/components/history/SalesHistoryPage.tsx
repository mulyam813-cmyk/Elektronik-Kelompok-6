"use client";

import { useState, useMemo } from "react";
import {
  Search,
  ReceiptText,
  Eye,
  Printer,
  X,
  CheckCircle2,
} from "lucide-react";
import type { SalesTransaction } from "@/types/inventory";
import { formatRupiah } from "@/utils/formatters";
import { cn } from "@/lib/utils";

interface SalesHistoryPageProps {
  history: SalesTransaction[];
}

export function SalesHistoryPage({ history }: SalesHistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("Semua");
  const [selectedTrx, setSelectedTrx] = useState<SalesTransaction | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((trx) => {
      if (methodFilter !== "Semua" && trx.paymentMethod !== methodFilter) {
        return false;
      }
      if (!q) return true;
      return (
        trx.invoiceNo.toLowerCase().includes(q) ||
        trx.customerName.toLowerCase().includes(q) ||
        trx.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [history, searchQuery, methodFilter]);

  const totalRevenue = useMemo(
    () => history.reduce((sum, t) => sum + t.total, 0),
    [history]
  );
  const totalUnitsSold = useMemo(
    () =>
      history.reduce(
        (sum, t) => sum + t.items.reduce((s, it) => s + it.qty, 0),
        0
      ),
    [history]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
          Riwayat Penjualan
        </h1>
        <p className="text-[12.5px] font-medium text-slate-500">
          Daftar transaksi sukses di Cabang Utama — Terminal MM-01
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            TOTAL TRANSAKSI TERCATAT
          </p>
          <p className="mt-1.5 font-mono text-[24px] font-extrabold text-[#0A2558]">
            {history.length} Struk
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            TOTAL OMSET PENJUALAN
          </p>
          <p className="mt-1.5 font-mono text-[24px] font-extrabold text-emerald-700">
            {formatRupiah(totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            TOTAL UNIT TERJUAL
          </p>
          <p className="mt-1.5 font-mono text-[24px] font-extrabold text-[#0A2558]">
            {totalUnitsSold} Unit
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor invoice, pelanggan, atau nama barang..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["Semua", "Tunai", "QRIS", "Debit/Kredit"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-[12px] font-semibold transition-colors",
                methodFilter === m
                  ? "bg-[#0A2558] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="px-4 py-3.5">NO. INVOICE</th>
                <th className="px-3 py-3.5">WAKTU TRANSAKSI</th>
                <th className="px-3 py-3.5">PELANGGAN</th>
                <th className="px-3 py-3.5">RINGKASAN ITEM</th>
                <th className="px-3 py-3.5 text-center">METODE</th>
                <th className="px-3 py-3.5 text-right">TOTAL BAYAR</th>
                <th className="px-4 py-3.5 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-slate-400"
                  >
                    <ReceiptText className="mx-auto mb-2 h-6 w-6 opacity-50" />
                    Belum ada transaksi yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((trx) => {
                  const totalItems = trx.items.reduce((s, i) => s + i.qty, 0);
                  return (
                    <tr key={trx.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5">
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-bold text-blue-700">
                          {trx.invoiceNo}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-[12px] text-slate-600">
                        {trx.completedAt}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-bold text-[#0A2558]">
                          {trx.customerName}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {trx.customerTier} • Kasir: {trx.cashierName}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-slate-700">
                          {trx.items[0]?.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {totalItems} unit ({trx.items.length} jenis barang)
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          {trx.paymentMethod}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono font-extrabold text-[#0A2558]">
                        {formatRupiah(trx.total)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTrx(trx)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-bold text-[#0A2558] hover:bg-blue-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedTrx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
              <div>
                <h3 className="text-[15.5px] font-bold text-[#0A2558]">
                  Detail Transaksi {selectedTrx.invoiceNo}
                </h3>
                <p className="text-[12px] text-slate-500">
                  {selectedTrx.completedAt} • Kasir: {selectedTrx.cashierName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrx(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div id="thermal-receipt-print" className="space-y-4 p-5">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12.5px]">
                <span className="text-slate-500">Pelanggan:</span>
                <span className="font-bold text-[#0A2558]">
                  {selectedTrx.customerName} ({selectedTrx.customerTier})
                </span>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {selectedTrx.items.map((item) => (
                  <div
                    key={item.sku}
                    className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]"
                  >
                    <div>
                      <p className="font-bold text-[#0A2558]">{item.name}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {item.sku} • {item.qty} × {formatRupiah(item.price)}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#0A2558]">
                      {formatRupiah(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-[12.5px]">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatRupiah(selectedTrx.subtotal)}</span>
                </div>
                {selectedTrx.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon</span>
                    <span className="font-mono">-{formatRupiah(selectedTrx.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>PPN (11%)</span>
                  <span className="font-mono">{formatRupiah(selectedTrx.tax)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-[14px] font-extrabold text-[#0A2558]">
                  <span>Total ({selectedTrx.paymentMethod})</span>
                  <span className="font-mono">{formatRupiah(selectedTrx.total)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Dibayar</span>
                  <span className="font-mono">{formatRupiah(selectedTrx.amountPaid)}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>Kembalian</span>
                  <span className="font-mono">{formatRupiah(selectedTrx.change)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-[12.5px] font-bold text-[#0A2558] hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Cetak Ulang Struk
              </button>
              <button
                type="button"
                onClick={() => setSelectedTrx(null)}
                className="rounded-xl bg-[#0A2558] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-blue-900"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
