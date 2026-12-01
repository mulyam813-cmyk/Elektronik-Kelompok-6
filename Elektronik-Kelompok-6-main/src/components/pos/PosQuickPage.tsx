"use client";

import { useState, useMemo, type FormEvent } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Barcode,
  Printer,
  Package,
  ArrowRight,
} from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/data/mockData";
import type {
  InventoryProduct,
  PosCartItem,
  PromoItem,
  CustomerProfile,
  SalesTransaction,
} from "@/types/inventory";
import { formatRupiah, getStockStatus } from "@/utils/formatters";
import { cn } from "@/lib/utils";

interface PosQuickPageProps {
  products: InventoryProduct[];
  cart: PosCartItem[];
  customers: CustomerProfile[];
  selectedCustomer: CustomerProfile;
  promos: PromoItem[];
  selectedPromo: PromoItem;
  onSelectCustomer: (c: CustomerProfile) => void;
  onSelectPromo: (p: PromoItem) => void;
  onAddToCart: (product: InventoryProduct) => void;
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveFromCart: (productId: string) => void;
  onClearCart: () => void;
  onGoToCheckout: () => void;
  onQuickCompleteCashSale: (amountPaid: number) => SalesTransaction | null;
}

export function PosQuickPage({
  products,
  cart,
  customers,
  selectedCustomer,
  promos,
  selectedPromo,
  onSelectCustomer,
  onSelectPromo,
  onAddToCart,
  onUpdateQty,
  onRemoveFromCart,
  onClearCart,
  onGoToCheckout,
  onQuickCompleteCashSale,
}: PosQuickPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [cashInput, setCashInput] = useState("");
  const [receiptTrx, setReceiptTrx] = useState<SalesTransaction | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "Semua" && p.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );
  const discount = Math.min(selectedPromo.amount, subtotal);
  const tax = Math.round(Math.max(0, subtotal - discount) * 0.11);
  const grandTotal = Math.max(0, subtotal - discount) + tax;

  const numericCash = Number(cashInput) || 0;
  const change = numericCash > 0 ? numericCash - grandTotal : 0;

  const handleScanEnter = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const exactMatch = products.find((p) => p.sku.toLowerCase() === q);
    if (exactMatch) {
      onAddToCart(exactMatch);
      setSearchQuery("");
    }
  };

  return (
    <div className="space-y-4">
      {/* Page Title */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
            Dashboard (Kasir / POS)
          </h1>
          <p className="text-[12.5px] font-medium text-slate-500">
            Terminal MM-01 • Scan SKU atau pilih produk elektronik untuk transaksi cepat
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-600">
            Katalog Aktif: <strong className="text-[#0A2558]">{products.length} SKU</strong>
          </span>
        </div>
      </div>

      {/* Main 2-Column POS Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Product Catalog (7 cols) */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <form onSubmit={handleScanEnter} className="relative">
              <Barcode className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0A2558]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari produk atau ketik SKU lalu tekan Enter (contoh: SKU-TV-43LG)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-24 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#0A2558] px-3 py-1 text-[11.5px] font-bold text-white hover:bg-blue-900"
              >
                Scan SKU
              </button>
            </form>

            {/* Category Pills */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["Semua", ...PRODUCT_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors",
                    selectedCategory === cat
                      ? "bg-[#0A2558] text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => {
              const status = getStockStatus(product.stock);
              const inCart = cart.find((c) => c.productId === product.id)?.qty ?? 0;
              const disabled = product.stock <= 0;

              return (
                <div
                  key={product.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs transition-all hover:border-blue-300 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-blue-700">
                        {product.sku}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] font-bold",
                          status === "Aman" && "bg-emerald-50 text-emerald-700",
                          status === "Menipis" && "bg-blue-50 text-blue-700",
                          status === "Habis" && "bg-rose-50 text-rose-700"
                        )}
                      >
                        Stok: {product.stock}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1">
                        {product.image ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <Package className="h-5 w-5 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-[13px] font-bold leading-snug text-[#0A2558]">
                          {product.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {product.brand}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-mono text-[14px] font-extrabold text-[#0A2558]">
                      {formatRupiah(product.sellingPrice)}
                    </span>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onAddToCart(product)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[12px] font-bold transition-colors",
                        disabled
                          ? "cursor-not-allowed bg-slate-100 text-slate-400"
                          : "bg-[#0A2558] text-white hover:bg-blue-900"
                      )}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{inCart > 0 ? `Tambah (${inCart})` : "Pilih"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Cart & Quick Cash Calculator (5 cols) */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-4 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#0A2558]" />
                <h2 className="text-[14.5px] font-bold text-[#0A2558]">
                  Keranjang Kasir
                </h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={onClearCart}
                  className="text-[11.5px] font-semibold text-rose-600 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* Customer & Promo */}
            <div className="grid grid-cols-2 gap-2 border-b border-slate-100 bg-slate-50/70 p-3">
              <div>
                <label className="mb-1 block text-[10.5px] font-bold text-slate-500 uppercase">
                  Pelanggan
                </label>
                <select
                  value={selectedCustomer.id}
                  onChange={(e) => {
                    const found = customers.find((c) => c.id === e.target.value);
                    if (found) onSelectCustomer(found);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10.5px] font-bold text-slate-500 uppercase">
                  Promo
                </label>
                <select
                  value={selectedPromo.id}
                  onChange={(e) => {
                    const found = promos.find((p) => p.id === e.target.value);
                    if (found) onSelectPromo(found);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700"
                >
                  {promos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Cart Items */}
            <div className="pos-scroll max-h-[270px] space-y-2.5 overflow-y-auto p-4">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-[12.5px] text-slate-400">
                  <Search className="mx-auto mb-2 h-6 w-6 opacity-50" />
                  Keranjang masih kosong. Pilih barang di sebelah kiri.
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold text-[#0A2558]">
                        {item.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {formatRupiah(item.price)} × {item.qty}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-[12px] font-bold text-[#0A2558]">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.productId, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFromCart(item.productId)}
                        className="ml-1 flex h-7 w-7 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Totals & Quick Cash */}
            <div className="space-y-3 border-t border-slate-200 p-4">
              <div className="space-y-1.5 text-[12.5px]">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono font-semibold">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon ({selectedPromo.shortLabel})</span>
                    <span className="font-mono font-semibold">
                      -{formatRupiah(discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>PPN (11%)</span>
                  <span className="font-mono font-semibold">
                    {formatRupiah(tax)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-[15px] font-extrabold text-[#0A2558]">
                  <span>Total Tagihan</span>
                  <span className="font-mono">{formatRupiah(grandTotal)}</span>
                </div>
              </div>

              {cart.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <label className="mb-1 block text-[11px] font-bold text-slate-600">
                    Hitung Kembalian Tunai Cepat (Opsional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={cashInput}
                    onChange={(e) => setCashInput(e.target.value)}
                    placeholder={String(grandTotal)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-[13px] font-bold text-[#0A2558]"
                  />
                  {numericCash > 0 && (
                    <div className="mt-2 flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-slate-500">
                        Kembalian:
                      </span>
                      <span
                        className={`font-mono font-extrabold ${
                          change >= 0 ? "text-emerald-700" : "text-rose-600"
                        }`}
                      >
                        {change >= 0
                          ? formatRupiah(change)
                          : `Kurang ${formatRupiah(Math.abs(change))}`}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={cart.length === 0 || (numericCash > 0 && change < 0)}
                  onClick={() => {
                    const paid = numericCash >= grandTotal ? numericCash : grandTotal;
                    const trx = onQuickCompleteCashSale(paid);
                    if (trx) {
                      setCashInput("");
                      setReceiptTrx(trx);
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[12px] font-bold text-[#0A2558] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Printer className="h-4 w-4" />
                  <span>Bayar &amp; Struk</span>
                </button>
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={onGoToCheckout}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0A2558] px-3 py-2.5 text-[12px] font-bold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Checkout</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Receipt Preview Modal */}
      {receiptTrx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div id="thermal-receipt-print" className="font-mono text-[12px] text-slate-800">
              <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                <p className="text-[14px] font-extrabold text-[#0A2558]">
                  MEGA MULYA ELEKTRONIK
                </p>
                <p className="text-[11px] text-slate-500">
                  Cabang Utama • Terminal MM-01
                </p>
                <p className="mt-1 text-[11px]">{receiptTrx.invoiceNo}</p>
                <p className="text-[10.5px] text-slate-500">{receiptTrx.completedAt}</p>
              </div>

              <div className="my-3 space-y-1.5 border-b border-dashed border-slate-300 pb-3">
                {receiptTrx.items.map((item) => (
                  <div key={item.sku} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.qty}x {item.name}
                    </span>
                    <span className="shrink-0 font-bold">
                      {formatRupiah(item.price * item.qty)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11.5px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRupiah(receiptTrx.subtotal)}</span>
                </div>
                {receiptTrx.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon</span>
                    <span>-{formatRupiah(receiptTrx.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>PPN 11%</span>
                  <span>{formatRupiah(receiptTrx.tax)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1 text-[13px] font-extrabold text-[#0A2558]">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receiptTrx.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bayar ({receiptTrx.paymentMethod})</span>
                  <span>{formatRupiah(receiptTrx.amountPaid)}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receiptTrx.change)}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12.5px] font-bold text-[#0A2558] hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                Cetak Struk
              </button>
              <button
                type="button"
                onClick={() => setReceiptTrx(null)}
                className="flex-1 rounded-xl bg-[#0A2558] px-3 py-2 text-[12.5px] font-bold text-white hover:bg-blue-900"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
