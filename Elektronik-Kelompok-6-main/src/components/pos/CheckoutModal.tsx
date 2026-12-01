"use client";

import { useState, useEffect } from "react";
import {
  X,
  Banknote,
  QrCode,
  CreditCard,
  Landmark,
  Printer,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type {
  CartItem,
  CompletedTransaction,
  Customer,
  PaymentMethod,
  PromoOption,
  QuickPayId,
} from "@/types/pos";
import {
  computeQuickCashPresets,
  formatNumber,
  formatRupiah,
} from "@/lib/format";
import { cn } from "@/lib/utils";

interface CheckoutModalProps {
  open: boolean;
  invoiceNo: string;
  customer: Customer;
  cashierName: string;
  items: CartItem[];
  activePromo: PromoOption;
  selectedQuickPay: QuickPayId;
  onConfirmCheckout: (payload: {
    paymentMethod: PaymentMethod;
    amountPaid: number;
    change: number;
  }) => CompletedTransaction;
  onClose: () => void;
}

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  label: string;
  icon: typeof Banknote;
}> = [
  { id: "Tunai", label: "Tunai", icon: Banknote },
  { id: "QRIS", label: "QRIS", icon: QrCode },
  { id: "EDC Debit/Kredit", label: "EDC Kartu", icon: CreditCard },
  { id: "Transfer Bank", label: "Transfer", icon: Landmark },
];

export function CheckoutModal({
  open,
  invoiceNo,
  customer,
  cashierName,
  items,
  activePromo,
  selectedQuickPay,
  onConfirmCheckout,
  onClose,
}: CheckoutModalProps) {
  const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const discount = subtotal > 0 ? Math.min(activePromo.amount, subtotal) : 0;
  const taxableBase = Math.max(0, subtotal - discount);
  const tax = Math.round(taxableBase * 0.11);
  const grandTotal = taxableBase + tax;

  const [preset1, preset2] = computeQuickCashPresets(grandTotal);

  const [method, setMethod] = useState<PaymentMethod>("Tunai");
  const [cashInput, setCashInput] = useState<string>(String(grandTotal));
  const [receipt, setReceipt] = useState<CompletedTransaction | null>(null);

  useEffect(() => {
    if (!open) {
      setReceipt(null);
      return;
    }
    if (selectedQuickPay === "qris") {
      setMethod("QRIS");
      setCashInput(String(grandTotal));
    } else if (selectedQuickPay === "preset1") {
      setMethod("Tunai");
      setCashInput(String(preset1));
    } else if (selectedQuickPay === "preset2") {
      setMethod("Tunai");
      setCashInput(String(preset2));
    } else {
      setMethod("Tunai");
      setCashInput(String(grandTotal));
    }
  }, [open, selectedQuickPay, grandTotal, preset1, preset2]);

  if (!open) return null;

  const numericPaid =
    method === "Tunai"
      ? Number(cashInput.replace(/\D/g, "")) || 0
      : grandTotal;
  const change = Math.max(0, numericPaid - grandTotal);
  const shortfall = Math.max(0, grandTotal - numericPaid);
  const canSubmit = items.length > 0 && shortfall === 0;

  const handleComplete = () => {
    if (!canSubmit) return;
    const completed = onConfirmCheckout({
      paymentMethod: method,
      amountPaid: numericPaid,
      change,
    });
    setReceipt(completed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-modal-title"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-[#F8FAFC] px-5 py-3.5">
          <div>
            <h3
              id="checkout-modal-title"
              className="text-[16px] font-extrabold text-[#0F2240]"
            >
              {receipt
                ? "Transaksi Berhasil — Struk Thermal 80mm"
                : "Pembayaran & Cetak Struk [F9]"}
            </h3>
            <p className="font-mono text-[11.5px] text-slate-500">
              {receipt ? receipt.invoiceNo : invoiceNo} • Kasir: {cashierName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pembayaran"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Completed Receipt View */}
        {receipt ? (
          <div className="p-5">
            <div className="mb-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-[#ECFDF5] px-4 py-3 text-emerald-900">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#10B981]" />
              <div>
                <p className="text-[13.5px] font-bold">
                  Pembayaran Diterima ({receipt.paymentMethod})
                </p>
                <p className="text-[12px] text-emerald-800">
                  Stok produk telah diperbarui & omset harian otomatis tercatat.
                </p>
              </div>
            </div>

            {/* Thermal Receipt Preview */}
            <div
              id="thermal-receipt-print"
              className="mx-auto max-w-sm rounded-xl border border-dashed border-slate-300 bg-[#FCFDFE] p-4 font-mono text-[11.5px] text-slate-800"
            >
              <div className="border-b border-dashed border-slate-300 pb-2.5 text-center">
                <p className="text-[13px] font-extrabold text-[#0F2240]">
                  MEGA MULYA ELEKTRONIK
                </p>
                <p className="text-[10.5px] text-slate-500">
                  Cabang Utama • Terminal 01
                </p>
                <p className="mt-1 text-[10.5px] text-slate-600">
                  {receipt.invoiceNo} • {receipt.completedAt}
                </p>
                <p className="text-[10.5px] text-slate-600">
                  Pelanggan: {receipt.customer.name}
                </p>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-300 py-2.5">
                {receipt.items.map((item) => (
                  <div key={item.productId} className="flex justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{item.name}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {item.qty} x {formatRupiah(item.price)}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold">
                      {formatRupiah(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 border-b border-dashed border-slate-300 py-2.5">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRupiah(receipt.subtotal)}</span>
                </div>
                {receipt.discount > 0 && (
                  <div className="flex justify-between text-[#059669]">
                    <span>Diskon Promo</span>
                    <span>-{formatRupiah(receipt.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>PPN (11%)</span>
                  <span>{formatRupiah(receipt.tax)}</span>
                </div>
                <div className="flex justify-between pt-1 text-[13px] font-extrabold text-[#0F2240]">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receipt.total)}</span>
                </div>
              </div>

              <div className="space-y-1 pt-2.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Bayar ({receipt.paymentMethod})</span>
                  <span>{formatRupiah(receipt.amountPaid)}</span>
                </div>
                <div className="flex justify-between font-bold text-[#163A70]">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receipt.change)}</span>
                </div>
                <p className="pt-2 text-center text-[10px] text-slate-500">
                  Terima kasih telah berbelanja di Mega Mulya Elektronik.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#163A70] hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Cetak Thermal 80mm
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-[#163A70] px-5 py-2.5 text-[13px] font-bold text-white hover:bg-[#1E40AF]"
              >
                Transaksi Baru
              </button>
            </div>
          </div>
        ) : (
          /* Payment Entry View */
          <div className="grid gap-5 p-5 md:grid-cols-2">
            {/* Left: Order Summary */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Rincian Struk ({items.length} item)
                </p>
                <p className="mt-0.5 text-[12px] font-semibold text-[#0F2240]">
                  Pelanggan: {customer.name}
                </p>

                <div className="pos-scroll mt-3 max-h-48 space-y-2 overflow-y-auto border-y border-slate-200/80 py-2.5">
                  {items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-start justify-between gap-2 text-[12px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0F2240]">
                          {item.name}
                        </p>
                        <p className="font-mono text-[10.5px] text-slate-500">
                          {item.qty} × {formatRupiah(item.price)}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono font-bold text-[#0F2240]">
                        {formatRupiah(item.price * item.qty)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-3 space-y-1.5 text-[12px]">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono font-semibold">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#059669]">
                  <span>{activePromo.shortLabel}</span>
                  <span className="font-mono font-semibold">
                    {discount > 0 ? `- ${formatRupiah(discount)}` : "Rp 0"}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>PPN (11%)</span>
                  <span className="font-mono font-semibold">
                    {formatRupiah(tax)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-slate-200 pt-2">
                  <span className="text-[12.5px] font-bold text-[#0F2240]">
                    Total Tagihan
                  </span>
                  <span className="font-mono text-[18px] font-extrabold text-[#163A70]">
                    {formatRupiah(grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Payment Controls */}
            <div className="flex flex-col justify-between space-y-4">
              <div className="space-y-3.5">
                <div>
                  <p className="mb-2 text-[11.5px] font-bold text-slate-600">
                    Metode Pembayaran
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {PAYMENT_METHODS.map((m) => {
                      const Icon = m.icon;
                      const active = method === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setMethod(m.id);
                            if (m.id !== "Tunai") {
                              setCashInput(String(grandTotal));
                            }
                          }}
                          className={cn(
                            "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[12px] font-bold transition-all",
                            active
                              ? "border-[#163A70] bg-[#163A70] text-white shadow-sm"
                              : "border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {method === "Tunai" ? (
                  <div className="space-y-2.5">
                    <div>
                      <label
                        htmlFor="cash-tender-input"
                        className="mb-1 block text-[11.5px] font-bold text-slate-600"
                      >
                        Uang Diterima (Rp)
                      </label>
                      <input
                        id="cash-tender-input"
                        type="text"
                        inputMode="numeric"
                        value={
                          cashInput
                            ? formatNumber(Number(cashInput.replace(/\D/g, "")) || 0)
                            : ""
                        }
                        onChange={(e) =>
                          setCashInput(e.target.value.replace(/\D/g, ""))
                        }
                        className="h-11 w-full rounded-xl border border-[#163A70]/40 bg-white px-3.5 font-mono text-[16px] font-bold text-[#0F2240] focus:border-[#163A70] focus:ring-2 focus:ring-[#163A70]/15 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: "Uang Pas", val: grandTotal },
                        { label: formatRupiah(preset1), val: preset1 },
                        { label: formatRupiah(preset2), val: preset2 },
                      ].map((btn) => (
                        <button
                          key={btn.label}
                          type="button"
                          onClick={() => setCashInput(String(btn.val))}
                          className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 font-mono text-[11px] font-semibold text-slate-700 hover:border-[#163A70]/40 hover:bg-[#EEF3FB] hover:text-[#163A70]"
                        >
                          {btn.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-blue-100 bg-[#EEF4FF] p-3.5 text-[12px] text-[#163A70]">
                    <p className="font-bold">Pembayaran Non-Tunai ({method})</p>
                    <p className="mt-1 text-[11.5px] text-slate-600">
                      Nominal tepat{" "}
                      <span className="font-mono font-bold text-[#0F2240]">
                        {formatRupiah(grandTotal)}
                      </span>{" "}
                      akan diverifikasi otomatis melalui terminal EDC / QRIS.
                    </p>
                  </div>
                )}

                {/* Kembalian / Validation Box */}
                <div
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3.5 py-2.5",
                    shortfall > 0
                      ? "border-red-200 bg-red-50 text-[#DC2626]"
                      : "border-emerald-200 bg-[#ECFDF5] text-[#059669]"
                  )}
                >
                  <span className="flex items-center gap-1.5 text-[12px] font-bold">
                    {shortfall > 0 ? (
                      <>
                        <AlertCircle className="h-4 w-4" />
                        Kurang Bayar
                      </>
                    ) : (
                      "Kembalian"
                    )}
                  </span>
                  <span className="font-mono text-[16px] font-extrabold">
                    {shortfall > 0
                      ? formatRupiah(shortfall)
                      : formatRupiah(change)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#E2E8F0] px-4 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={handleComplete}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#163A70] px-4 text-[13px] font-bold text-white shadow-md hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  <Printer className="h-4 w-4" />
                  <span>Selesaikan &amp; Cetak Struk</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
