"use client";

import {
  X,
  Package,
  ReceiptText,
  BarChart3,
  Plus,
  Printer,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { CompletedTransaction, NavMenuId, Product } from "@/types/pos";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

interface SecondarySectionModalProps {
  section: Exclude<NavMenuId, "dashboard" | "checkout"> | null;
  products: Product[];
  history: CompletedTransaction[];
  todayTransactions: number;
  runningRevenue: number;
  onRestockProduct: (productId: string, amount: number) => void;
  onTestPrinter: () => void;
  onClose: () => void;
}

export function SecondarySectionModal({
  section,
  products,
  history,
  todayTransactions,
  runningRevenue,
  onRestockProduct,
  onTestPrinter,
  onClose,
}: SecondarySectionModalProps) {
  if (!section) return null;

  const titles: Record<
    Exclude<NavMenuId, "dashboard" | "checkout">,
    { title: string; subtitle: string; icon: typeof Package }
  > = {
    inventory: {
      title: "Inventory / Kelola Barang",
      subtitle: "Pantau stok real-time dan tambah stok cepat di Terminal 01",
      icon: Package,
    },
    history: {
      title: "Riwayat Penjualan Hari Ini",
      subtitle: "Daftar transaksi selesai pada Shift Pagi — Cabang Utama",
      icon: ReceiptText,
    },
    settings: {
      title: "Pengaturan & Laporan Shift",
      subtitle: "Ringkasan omset kasir, koneksi printer thermal, dan terminal",
      icon: BarChart3,
    },
  };

  const meta = titles[section];
  const Icon = meta.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#F8FAFC] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF3FB] text-[#163A70]">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15.5px] font-bold text-[#0F2240]">
                {meta.title}
              </h3>
              <p className="text-[12px] text-slate-500">{meta.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="pos-scroll flex-1 overflow-y-auto p-5">
          {section === "inventory" && (
            <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
              <table className="w-full text-left text-[12.5px]">
                <thead className="bg-[#F8FAFC] text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Nama Produk</th>
                    <th className="px-4 py-3">Kategori</th>
                    <th className="px-4 py-3 text-right">Harga</th>
                    <th className="px-4 py-3 text-center">Stok</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono text-[11.5px] text-slate-500">
                        {p.sku}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-[#0F2240]">
                        {p.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{p.category}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0F2240]">
                        {formatRupiah(p.price)}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold",
                            p.stock <= 3
                              ? "bg-[#FFFBEB] text-[#D97706]"
                              : "bg-[#ECFDF5] text-[#059669]"
                          )}
                        >
                          {p.stock <= 3 && (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {p.stock} unit
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onRestockProduct(p.id, 5)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EEF3FB] px-2.5 py-1 text-[11.5px] font-bold text-[#163A70] hover:bg-[#E0EAFF]"
                        >
                          <Plus className="h-3 w-3" />5 Stok
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {section === "history" && (
            <div className="space-y-3">
              {history.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-lg bg-[#163A70] px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                        {tx.invoiceNo}
                      </span>
                      <span className="text-[13px] font-bold text-[#0F2240]">
                        {tx.customer.name}
                      </span>
                      <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10.5px] font-semibold text-[#059669]">
                        {tx.paymentMethod}
                      </span>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-[14.5px] font-extrabold text-[#163A70]">
                        {formatRupiah(tx.total)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {tx.completedAt} • Kasir: {tx.cashierName}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-200/80 pt-2.5">
                    {tx.items.map((item) => (
                      <span
                        key={item.productId}
                        className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11px] text-slate-600"
                      >
                        {item.qty}× {item.shortName || item.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === "settings" && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">
                    Transaksi Shift Pagi
                  </p>
                  <p className="mt-1 font-mono text-[22px] font-extrabold text-[#0F2240]">
                    {todayTransactions} struk
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">
                    Omset Berjalan
                  </p>
                  <p className="mt-1 font-mono text-[18px] font-extrabold text-[#163A70]">
                    {formatRupiah(runningRevenue)}
                  </p>
                </div>
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">
                    Status Perangkat
                  </p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-bold text-[#059669]">
                    <CheckCircle2 className="h-4 w-4" />
                    Thermal 80mm Siap
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] p-4">
                <div>
                  <p className="text-[13.5px] font-bold text-[#0F2240]">
                    Uji Koneksi Printer Thermal 80mm
                  </p>
                  <p className="text-[12px] text-slate-500">
                    Port USB001 • EPSON TM-T82X • Terminal 01 (V.2.4-RETAIL-PRO)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onTestPrinter}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#163A70] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-[#1E40AF]"
                >
                  <Printer className="h-4 w-4" />
                  Test Print Struk
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-100 bg-[#F8FAFC] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#163A70] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-[#1E40AF]"
          >
            Kembali ke Dashboard POS
          </button>
        </div>
      </div>
    </div>
  );
}
