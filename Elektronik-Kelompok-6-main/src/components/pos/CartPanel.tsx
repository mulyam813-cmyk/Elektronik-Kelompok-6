"use client";

import {
  ShoppingCart,
  UserRound,
  ChevronRight,
  Minus,
  Plus,
  Trash2,
  Tag,
  Receipt,
  PauseCircle,
  XCircle,
  ShoppingBag,
  FolderClock,
} from "lucide-react";
import type {
  CartItem,
  Customer,
  Product,
  PromoOption,
  QuickPayId,
} from "@/types/pos";
import {
  computeQuickCashPresets,
  formatRupiah,
  formatShortThousands,
} from "@/lib/format";
import { cn } from "@/lib/utils";

interface CartPanelProps {
  invoiceNo: string;
  customer: Customer;
  items: CartItem[];
  productsById: Record<string, Product>;
  activePromo: PromoOption;
  selectedQuickPay: QuickPayId;
  heldCount: number;
  onSelectQuickPay: (id: QuickPayId) => void;
  onOpenCustomerModal: () => void;
  onOpenPromoModal: () => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onOpenCheckout: () => void;
  onHoldTransaction: () => void;
  onOpenHeldList: () => void;
  onCancelTransaction: () => void;
}

export function CartPanel({
  invoiceNo,
  customer,
  items,
  productsById,
  activePromo,
  selectedQuickPay,
  heldCount,
  onSelectQuickPay,
  onOpenCustomerModal,
  onOpenPromoModal,
  onUpdateQty,
  onRemoveItem,
  onOpenCheckout,
  onHoldTransaction,
  onOpenHeldList,
  onCancelTransaction,
}: CartPanelProps) {
  const itemCount = items.length;
  const totalPcs = items.reduce((sum, it) => sum + it.qty, 0);
  const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
  const appliedDiscount =
    subtotal > 0 ? Math.min(activePromo.amount, subtotal) : 0;
  const taxableBase = Math.max(0, subtotal - appliedDiscount);
  const tax = Math.round(taxableBase * 0.11);
  const grandTotal = taxableBase + tax;

  const [preset1, preset2] = computeQuickCashPresets(grandTotal);

  const quickPayOptions: Array<{
    id: QuickPayId;
    label: string;
    badgeText: string;
  }> = [
    { id: "pas", label: "Pas", badgeText: "Pas / Non-Tunai" },
    {
      id: "preset1",
      label: formatShortThousands(preset1),
      badgeText: `Tunai ${formatShortThousands(preset1)}`,
    },
    {
      id: "preset2",
      label: formatShortThousands(preset2),
      badgeText: `Tunai ${formatShortThousands(preset2)}`,
    },
    { id: "qris", label: "QRIS / EDC", badgeText: "QRIS / EDC" },
  ];

  const activeBadgeLabel =
    quickPayOptions.find((q) => q.id === selectedQuickPay)?.badgeText ??
    "Pas / Non-Tunai";

  return (
    <aside
      aria-label="Keranjang Transaksi dan Checkout"
      className="flex h-full w-full shrink-0 flex-col border-l border-[#E2E8F0] bg-white lg:w-[370px] xl:w-[384px]"
    >
      {/* 1. Cart Header */}
      <div className="shrink-0 space-y-2.5 border-b border-slate-100 px-4 py-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF3FB] text-[#163A70]">
              <ShoppingCart className="h-[18px] w-[18px]" strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-[15px] font-extrabold leading-tight text-[#0F2240]">
                Keranjang Transaksi
              </h2>
            </div>
          </div>

          <span className="shrink-0 rounded-lg border border-[#E2E8F0] bg-[#F4F6FA] px-2 py-1 font-mono text-[10.5px] font-bold tracking-tight text-[#163A70]">
            {invoiceNo}
          </span>
        </div>

        {/* Customer Selector Box */}
        <button
          type="button"
          onClick={onOpenCustomerModal}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left transition-colors hover:border-[#163A70]/35 hover:bg-[#EEF3FB]/50"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200/80">
              <UserRound className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-medium text-slate-400">
                Pelanggan [F4]
              </p>
              <p className="truncate text-[12.5px] font-bold text-[#0F2240]">
                {customer.name}
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[11.5px] font-bold text-[#1D4ED8]">
            Ganti
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>

      {/* 2. Scrollable Cart Items */}
      <div className="pos-scroll flex-1 overflow-y-auto px-4 py-2">
        {items.length === 0 ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-[#F8FAFC]/70 px-4 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3FB] text-[#163A70]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="mt-3 text-[13.5px] font-bold text-[#0F2240]">
              Keranjang Masih Kosong
            </p>
            <p className="mt-1 max-w-[230px] text-[11.5px] text-slate-500">
              Pilih produk dari katalog atau tekan{" "}
              <kbd className="rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                F2
              </kbd>{" "}
              untuk scan barcode.
            </p>
            {heldCount > 0 && (
              <button
                type="button"
                onClick={onOpenHeldList}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-[11.5px] font-semibold text-amber-700 ring-1 ring-amber-200 hover:bg-amber-100"
              >
                <FolderClock className="h-3.5 w-3.5" />
                Lihat {heldCount} Transaksi Pending
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => {
              const product = productsById[item.productId];
              const maxStock = product?.stock ?? item.qty;
              const atMax = item.qty >= maxStock;
              const lineTotal = item.price * item.qty;

              return (
                <li
                  key={item.productId}
                  className="flex items-start justify-between gap-2.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      title={item.name}
                      className="truncate text-[13px] font-bold text-[#0F2240]"
                    >
                      {item.shortName || item.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[10.5px] leading-snug text-slate-500">
                      SKU: {item.sku} •{" "}
                      {item.qty > 1
                        ? `@${formatRupiah(item.price)}`
                        : formatRupiah(item.price)}
                    </p>
                    <p className="mt-1 text-[13px] font-extrabold text-[#163A70]">
                      {formatRupiah(lineTotal)}
                    </p>
                  </div>

                  {/* Qty Controls + Delete */}
                  <div className="flex shrink-0 items-center gap-1.5 pt-1">
                    <div className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, -1)}
                        aria-label={`Kurangi jumlah ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-l-lg text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[#0F2240]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[26px] text-center font-mono text-[12px] font-bold text-[#0F2240]">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={atMax}
                        onClick={() => onUpdateQty(item.productId, 1)}
                        aria-label={`Tambah jumlah ${item.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-r-lg text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[#0F2240] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.productId)}
                      aria-label={`Hapus ${item.name} dari keranjang`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#EF4444] transition-colors hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* 3 & 4. Pricing Summary, Total Card & Action Buttons */}
      <div className="shrink-0 space-y-2.5 border-t border-[#E2E8F0] bg-white px-4 py-3">
        {/* Promo Banner */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-[#EEF4FF] px-3 py-2">
          <div className="flex min-w-0 items-center gap-1.5 text-[11.5px] font-semibold text-[#163A70]">
            <Tag className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
            <span className="truncate">{activePromo.label}</span>
          </div>
          <button
            type="button"
            onClick={onOpenPromoModal}
            className="shrink-0 text-[11.5px] font-bold text-[#1D4ED8] underline underline-offset-2 hover:text-[#163A70]"
          >
            Ubah
          </button>
        </div>

        {/* Calculation Breakdown */}
        <div className="space-y-1 text-[12px]">
          <div className="flex items-center justify-between text-slate-600">
            <span>
              Subtotal ({itemCount} item / {totalPcs} pcs)
            </span>
            <span className="font-mono font-semibold text-[#0F2240]">
              {formatRupiah(subtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[#059669]">
            <span>{activePromo.shortLabel}</span>
            <span className="font-mono font-semibold">
              {appliedDiscount > 0 ? `- ${formatRupiah(appliedDiscount)}` : "Rp 0"}
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-600">
            <span>PPN (11%)</span>
            <span className="font-mono font-semibold text-[#0F2240]">
              {formatRupiah(tax)}
            </span>
          </div>
        </div>

        {/* Navy Total Payment Card */}
        <div className="rounded-2xl bg-gradient-to-br from-[#163A70] to-[#0F2C59] px-4 py-3 text-white shadow-md shadow-[#163A70]/20">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold tracking-wider text-blue-200 uppercase">
              TOTAL PEMBAYARAN
            </span>
            <span className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-blue-50">
              {activeBadgeLabel}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="text-[13px] font-bold tracking-wide text-blue-100">
              TOTAL
            </span>
            <span className="font-mono text-[22px] font-extrabold leading-none tracking-tight text-white">
              {formatRupiah(grandTotal)}
            </span>
          </div>
        </div>

        {/* 4 Quick Pay / Method Buttons */}
        <div className="grid grid-cols-4 gap-1.5">
          {quickPayOptions.map((opt) => {
            const isSelected = selectedQuickPay === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={items.length === 0}
                onClick={() => onSelectQuickPay(opt.id)}
                className={cn(
                  "rounded-lg border px-1.5 py-2 text-center text-[11px] font-bold leading-tight transition-all disabled:cursor-not-allowed disabled:opacity-50",
                  isSelected
                    ? "border-[#163A70] bg-[#EEF3FB] text-[#163A70] ring-1 ring-[#163A70]/20"
                    : "border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Primary CTA: Bayar Sekarang [F9] */}
        <button
          type="button"
          disabled={items.length === 0}
          onClick={onOpenCheckout}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-[14px] font-bold text-white shadow-md shadow-blue-700/20 transition-all hover:bg-[#1E40AF] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
        >
          <Receipt className="h-[18px] w-[18px]" strokeWidth={2.2} />
          <span>Bayar Sekarang [F9]</span>
        </button>

        {/* Secondary Action Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={items.length > 0 ? onHoldTransaction : onOpenHeldList}
            disabled={items.length === 0 && heldCount === 0}
            className="relative flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-[#163A70]/35 hover:bg-[#EEF3FB]/60 hover:text-[#163A70] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PauseCircle className="h-4 w-4 shrink-0 text-slate-500" />
            <span className="truncate">Hold / Pending [F7]</span>
            {heldCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9.5px] font-bold text-white">
                {heldCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={items.length === 0}
            onClick={onCancelTransaction}
            className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[11.5px] font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XCircle className="h-4 w-4 shrink-0 text-slate-500" />
            <span>Batalkan</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
