"use client";

import { useState, useMemo, useEffect, type FormEvent } from "react";
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Barcode,
  Printer,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { DEFAULT_PRODUCT_IMAGE } from "@/data/mockData";
import type {
  ItemKeranjang,
  Kategori,
  Pelanggan,
  Produk,
  Promo,
  Transaksi,
  UserRole,
} from "@/types/inventory";
import { formatRupiah, getStockStatus } from "@/utils/formatters";
import { cn } from "@/lib/utils";
import { ConfirmModal } from "@/components/common/ConfirmModal";

interface PosQuickPageProps {
  products: Produk[];
  categories: Kategori[];
  cart: ItemKeranjang[];
  customers: Pelanggan[];
  selectedCustomer: Pelanggan;
  promos: Promo[];
  selectedPromo: Promo;
  userRole: UserRole;
  taxRate: number;
  storeName: string;
  branchName: string;
  terminalCode: string;
  onSelectCustomer: (c: Pelanggan) => void;
  onSelectPromo: (p: Promo) => void;
  onAddToCart: (product: Produk) => void;
  onUpdateQty: (produkId: string, delta: number) => void;
  onRemoveFromCart: (produkId: string) => void;
  onClearCart: () => void;
  onGoToCheckout: () => void;
  onQuickCompleteCashSale: (jumlahBayar: number) => Promise<Transaksi | null>;
}

function SafeProductImg({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src || DEFAULT_PRODUCT_IMAGE);

  useEffect(() => {
    setImgSrc(src || DEFAULT_PRODUCT_IMAGE);
  }, [src]);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt}
      onError={() => setImgSrc(DEFAULT_PRODUCT_IMAGE)}
      className="h-full w-full object-contain"
    />
  );
}

export function PosQuickPage({
  products,
  categories,
  cart,
  customers,
  selectedCustomer,
  promos,
  selectedPromo,
  userRole,
  taxRate,
  storeName,
  branchName,
  terminalCode,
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
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("semua");
  const [cashInput, setCashInput] = useState("");
  const [receiptTrx, setReceiptTrx] = useState<Transaksi | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const isPembeli = userRole === "pembeli";

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (
        selectedCategoryId !== "semua" &&
        String(p.kategori_id) !== selectedCategoryId
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.nama_produk.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.merek.toLowerCase().includes(q) ||
        p.nama_kategori.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategoryId]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.harga * item.qty, 0),
    [cart]
  );
  const discount = Math.min(selectedPromo.nominal_diskon, subtotal);
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const tax = Math.round(Math.max(0, subtotal - discount) * (safeTaxRate / 100));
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
            {isPembeli
              ? "Katalog Belanja Elektronik"
              : "Dashboard (Kasir / POS)"}
          </h1>
          <p className="text-[12.5px] font-medium text-slate-500">
            {isPembeli
              ? `${storeName} • Pilih produk elektronik bergaransi resmi dan masukkan ke keranjang`
              : `Terminal ${terminalCode} • Scan SKU atau pilih produk elektronik untuk transaksi cepat`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-600">
            Katalog Aktif:{" "}
            <strong className="text-[#0A2558]">{products.length} SKU</strong>
          </span>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Product Catalog (7-8 cols) */}
        <div className="space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <form onSubmit={handleScanEnter} className="relative">
              {isPembeli ? (
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0A2558]" />
              ) : (
                <Barcode className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0A2558]" />
              )}
              <input
                name="cari_produk"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isPembeli
                    ? "Cari TV, AC, Kulkas, merek, atau kode produk..."
                    : "Cari produk atau ketik SKU lalu tekan Enter (contoh: SKU-TV-43LG)..."
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-24 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
              {!isPembeli && (
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#0A2558] px-3 py-1 text-[11.5px] font-bold text-white hover:bg-blue-900"
                >
                  Scan SKU
                </button>
              )}
            </form>

            {/* Category Pills */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("semua")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors",
                  selectedCategoryId === "semua"
                    ? "bg-[#0A2558] text-white"
                    : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                )}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(String(cat.id))}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors",
                    selectedCategoryId === String(cat.id)
                      ? "bg-[#0A2558] text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  )}
                >
                  {cat.nama_kategori}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-[13px] text-slate-500">
              Tidak ada produk yang cocok dengan pencarian atau kategori ini.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredProducts.map((product) => {
                const status = getStockStatus(product.stok);
                const inCart =
                  cart.find((c) => c.produk_id === product.id)?.qty ?? 0;
                const disabled = product.stok <= 0;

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
                            status === "Aman" &&
                              "bg-emerald-50 text-emerald-700",
                            status === "Menipis" && "bg-blue-50 text-blue-700",
                            status === "Habis" && "bg-rose-50 text-rose-700"
                          )}
                        >
                          Stok: {product.stok}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-1">
                          <SafeProductImg
                            src={product.gambar_produk}
                            alt={product.nama_produk}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-2 text-[13px] font-bold leading-snug text-[#0A2558]">
                            {product.nama_produk}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {product.merek} • {product.nama_kategori}
                          </p>
                        </div>
                      </div>

                      {isPembeli && product.garansi && (
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{product.garansi}</span>
                        </p>
                      )}
                    </div>

                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="font-mono text-[14px] font-extrabold text-[#0A2558]">
                        {formatRupiah(product.harga)}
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
                        <span>
                          {disabled
                            ? "Habis"
                            : inCart > 0
                            ? `Tambah (${inCart})`
                            : isPembeli
                            ? "Beli"
                            : "Pilih"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Cart & Quick Cash Calculator (4-5 cols) */}
        <div className="lg:col-span-5 xl:col-span-4">
          <div className="sticky top-4 flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#0A2558]" />
                <h2 className="text-[14.5px] font-bold text-[#0A2558]">
                  {isPembeli ? "Keranjang Belanja" : "Keranjang Kasir"}
                </h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(true)}
                  className="text-[11.5px] font-semibold text-rose-600 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>

            {/* Customer & Promo */}
            <div
              className={`grid gap-2 border-b border-slate-100 bg-slate-50/70 p-3 ${
                isPembeli ? "grid-cols-1" : "grid-cols-2"
              }`}
            >
              {!isPembeli && (
                <div>
                  <label
                    htmlFor="pos_pelanggan_id"
                    className="mb-1 block text-[10.5px] font-bold text-slate-500 uppercase"
                  >
                    Pelanggan
                  </label>
                  <select
                    id="pos_pelanggan_id"
                    name="pelanggan_id"
                    value={selectedCustomer.id}
                    onChange={(e) => {
                      const found = customers.find(
                        (c) => c.id === e.target.value
                      );
                      if (found) onSelectCustomer(found);
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama_pelanggan}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label
                  htmlFor="pos_promo_id"
                  className="mb-1 block text-[10.5px] font-bold text-slate-500 uppercase"
                >
                  Voucher / Promo
                </label>
                <select
                  id="pos_promo_id"
                  name="promo_id"
                  value={selectedPromo.id}
                  onChange={(e) => {
                    const found = promos.find((p) => p.id === e.target.value);
                    if (found) onSelectPromo(found);
                  }}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-700"
                >
                  {promos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label_singkat}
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
                    key={item.produk_id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold text-[#0A2558]">
                        {item.nama_produk}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {formatRupiah(item.harga)} × {item.qty}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.produk_id, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-[12px] font-bold text-[#0A2558]">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.produk_id, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFromCart(item.produk_id)}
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
                    <span>Diskon ({selectedPromo.label_singkat})</span>
                    <span className="font-mono font-semibold">
                      -{formatRupiah(discount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>PPN ({safeTaxRate}%)</span>
                  <span className="font-mono font-semibold">
                    {formatRupiah(tax)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-[15px] font-extrabold text-[#0A2558]">
                  <span>Total Tagihan</span>
                  <span className="font-mono">{formatRupiah(grandTotal)}</span>
                </div>
              </div>

              {!isPembeli && cart.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <label
                    htmlFor="jumlah_bayar_cepat"
                    className="mb-1 block text-[11px] font-bold text-slate-600"
                  >
                    Hitung Kembalian Tunai Cepat (Opsional)
                  </label>
                  <input
                    id="jumlah_bayar_cepat"
                    name="jumlah_bayar"
                    type="number"
                    min={0}
                    value={cashInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (Number(val) < 0) return;
                      setCashInput(val);
                    }}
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

              <div
                className={`grid grid-cols-1 gap-2 ${
                  isPembeli ? "" : "sm:grid-cols-2"
                }`}
              >
                {!isPembeli && (
                  <button
                    type="button"
                    disabled={
                      cart.length === 0 || (numericCash > 0 && change < 0)
                    }
                    onClick={async () => {
                      const paid =
                        numericCash >= grandTotal ? numericCash : grandTotal;
                      const trx = await onQuickCompleteCashSale(paid);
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
                )}
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={onGoToCheckout}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0A2558] px-3 py-2.5 text-[12px] font-bold text-white hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <CreditCard className="h-4 w-4" />
                  <span>{isPembeli ? "Lanjut ke Checkout" : "Checkout"}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Clear Cart Modal */}
      <ConfirmModal
        open={confirmClearOpen}
        title="Kosongkan Keranjang Belanja?"
        description="Semua produk yang ada di keranjang saat ini akan dihapus."
        confirmLabel="Ya, Kosongkan"
        onConfirm={onClearCart}
        onClose={() => setConfirmClearOpen(false)}
      />

      {/* Quick Receipt Preview Modal */}
      {receiptTrx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div
              id="thermal-receipt-print"
              className="font-mono text-[12px] text-slate-800"
            >
              <div className="border-b border-dashed border-slate-300 pb-3 text-center">
                <p className="text-[14px] font-extrabold text-[#0A2558]">
                  {storeName.toUpperCase()}
                </p>
                <p className="text-[11px] text-slate-500">
                  {branchName} • Terminal {terminalCode}
                </p>
                <p className="mt-1 text-[11px]">{receiptTrx.no_invoice}</p>
                <p className="text-[10.5px] text-slate-500">
                  {receiptTrx.tanggal_transaksi}
                </p>
              </div>

              <div className="my-3 space-y-1.5 border-b border-dashed border-slate-300 pb-3">
                {receiptTrx.items.map((item) => (
                  <div key={item.sku} className="flex justify-between gap-2">
                    <span className="truncate">
                      {item.qty}x {item.nama_produk}
                    </span>
                    <span className="shrink-0 font-bold">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11.5px]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRupiah(receiptTrx.subtotal)}</span>
                </div>
                {receiptTrx.diskon > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon</span>
                    <span>-{formatRupiah(receiptTrx.diskon)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>PPN {safeTaxRate}%</span>
                  <span>{formatRupiah(receiptTrx.pajak)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1 text-[13px] font-extrabold text-[#0A2558]">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receiptTrx.total_bayar)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bayar ({receiptTrx.metode_pembayaran})</span>
                  <span>{formatRupiah(receiptTrx.jumlah_bayar)}</span>
                </div>
                <div className="flex justify-between font-bold text-emerald-700">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receiptTrx.kembalian)}</span>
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
