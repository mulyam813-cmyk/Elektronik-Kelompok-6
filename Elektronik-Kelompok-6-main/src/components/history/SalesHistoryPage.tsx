"use client";

import { useState, useMemo } from "react";
import {
  Search,
  ReceiptText,
  Eye,
  Printer,
  X,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import type { Transaksi, UserAccount } from "@/types/inventory";
import { formatRupiah } from "@/utils/formatters";
import { cn } from "@/lib/utils";
import { ConfirmModal } from "@/components/common/ConfirmModal";

interface SalesHistoryPageProps {
  history: Transaksi[];
  currentUser: UserAccount;
  onDeleteTransaction?: (trx: Transaksi) => Promise<void>;
}

export function SalesHistoryPage({
  history,
  currentUser,
  onDeleteTransaction,
}: SalesHistoryPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState("Semua");
  const [selectedTrx, setSelectedTrx] = useState<Transaksi | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaksi | null>(null);

  const isPembeli = currentUser.role === "pembeli";
  const isAdmin = currentUser.role === "admin";

  // Jika Pembeli, hanya tampilkan riwayat transaksi milik akun tersebut
  const scopedHistory = useMemo(() => {
    if (!isPembeli) return history;
    return history.filter(
      (t) =>
        t.user_id === currentUser.id ||
        t.pelanggan_id === currentUser.id ||
        t.nama_pelanggan.toLowerCase() ===
          currentUser.nama_lengkap.toLowerCase()
    );
  }, [history, isPembeli, currentUser]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedHistory.filter((trx) => {
      if (methodFilter !== "Semua" && trx.metode_pembayaran !== methodFilter) {
        return false;
      }
      if (!q) return true;
      return (
        trx.no_invoice.toLowerCase().includes(q) ||
        trx.nama_pelanggan.toLowerCase().includes(q) ||
        trx.items.some((i) => i.nama_produk.toLowerCase().includes(q))
      );
    });
  }, [scopedHistory, searchQuery, methodFilter]);

  const totalRevenue = useMemo(
    () => scopedHistory.reduce((sum, t) => sum + t.total_bayar, 0),
    [scopedHistory]
  );
  const totalUnitsSold = useMemo(
    () =>
      scopedHistory.reduce(
        (sum, t) => sum + t.items.reduce((s, it) => s + it.qty, 0),
        0
      ),
    [scopedHistory]
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
          {isPembeli ? "Riwayat Pesanan Saya" : "Riwayat Penjualan"}
        </h1>
        <p className="text-[12.5px] font-medium text-slate-500">
          {isPembeli
            ? `Daftar transaksi pembelian atas nama ${currentUser.nama_lengkap}`
            : "Daftar transaksi sukses di Cabang Utama — Terminal MM-01"}
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            {isPembeli ? "TOTAL PESANAN SAYA" : "TOTAL TRANSAKSI TERCATAT"}
          </p>
          <p className="mt-1.5 font-mono text-[24px] font-extrabold text-[#0A2558]">
            {scopedHistory.length} Struk
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            {isPembeli ? "TOTAL BELANJA" : "TOTAL OMSET PENJUALAN"}
          </p>
          <p className="mt-1.5 font-mono text-[24px] font-extrabold text-emerald-700">
            {formatRupiah(totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            {isPembeli ? "TOTAL UNIT DIBELI" : "TOTAL UNIT TERJUAL"}
          </p>
          <p className="mt-1.5 font-mono text-[24px] font-extrabold text-[#0A2558]">
            {totalUnitsSold} Unit
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            name="cari_transaksi"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor invoice, pelanggan, atau nama produk..."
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
                          {trx.no_invoice}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-[12px] text-slate-600">
                        {trx.tanggal_transaksi}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-bold text-[#0A2558]">
                          {trx.nama_pelanggan}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {trx.tier_pelanggan} • Kasir: {trx.nama_kasir}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-slate-700">
                          {trx.items[0]?.nama_produk}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {totalItems} unit ({trx.items.length} jenis barang)
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          {trx.metode_pembayaran}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono font-extrabold text-[#0A2558]">
                        {formatRupiah(trx.total_bayar)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedTrx(trx)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11.5px] font-bold text-[#0A2558] hover:bg-blue-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Detail
                          </button>
                          {isAdmin && onDeleteTransaction && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(trx)}
                              title="Hapus transaksi dari Supabase"
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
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
                  Detail Transaksi {selectedTrx.no_invoice}
                </h3>
                <p className="text-[12px] text-slate-500">
                  {selectedTrx.tanggal_transaksi} • Kasir: {selectedTrx.nama_kasir}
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
              <div className="space-y-1 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Pelanggan:</span>
                  <span className="font-bold text-[#0A2558]">
                    {selectedTrx.nama_pelanggan} ({selectedTrx.tier_pelanggan})
                  </span>
                </div>
                {selectedTrx.alamat_pengiriman && (
                  <div className="flex items-start justify-between gap-4">
                    <span className="text-slate-500">Alamat:</span>
                    <span className="text-right font-medium text-slate-700">
                      {selectedTrx.alamat_pengiriman}
                    </span>
                  </div>
                )}
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {selectedTrx.items.map((item) => (
                  <div
                    key={item.sku}
                    className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]"
                  >
                    <div>
                      <p className="font-bold text-[#0A2558]">
                        {item.nama_produk}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {item.sku} • {item.qty} × {formatRupiah(item.harga)}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#0A2558]">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 rounded-xl bg-slate-50 p-3.5 text-[12.5px]">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono">
                    {formatRupiah(selectedTrx.subtotal)}
                  </span>
                </div>
                {selectedTrx.diskon > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon</span>
                    <span className="font-mono">
                      -{formatRupiah(selectedTrx.diskon)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>PPN</span>
                  <span className="font-mono">
                    {formatRupiah(selectedTrx.pajak)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-[14px] font-extrabold text-[#0A2558]">
                  <span>Total ({selectedTrx.metode_pembayaran})</span>
                  <span className="font-mono">
                    {formatRupiah(selectedTrx.total_bayar)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Dibayar</span>
                  <span className="font-mono">
                    {formatRupiah(selectedTrx.jumlah_bayar)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>Kembalian</span>
                  <span className="font-mono">
                    {formatRupiah(selectedTrx.kembalian)}
                  </span>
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
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Riwayat Transaksi?"
        description={`Yakin ingin menghapus transaksi ${deleteTarget?.no_invoice} secara permanen dari database Supabase?`}
        confirmLabel="Ya, Hapus"
        onConfirm={() => {
          if (deleteTarget && onDeleteTransaction) {
            void onDeleteTransaction(deleteTarget);
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
