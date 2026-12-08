"use client";

import { useState, useMemo, useEffect } from "react";
import {
  ShoppingCart,
  Banknote,
  QrCode,
  CreditCard,
  CheckCircle2,
  Printer,
  ArrowLeft,
  Plus,
  Minus,
  Trash2,
  MapPin,
} from "lucide-react";
import type {
  ItemKeranjang,
  PaymentMethodType,
  Pelanggan,
  Promo,
  Transaksi,
  UserAccount,
} from "@/types/inventory";
import { formatRupiah } from "@/utils/formatters";
import { cn } from "@/lib/utils";

interface CheckoutPageProps {
  cart: ItemKeranjang[];
  customers: Pelanggan[];
  selectedCustomer: Pelanggan;
  promos: Promo[];
  selectedPromo: Promo;
  currentUser: UserAccount;
  taxRate: number;
  onSelectCustomer: (c: Pelanggan) => void;
  onSelectPromo: (p: Promo) => void;
  onUpdateQty: (produkId: string, delta: number) => void;
  onRemoveItem: (produkId: string) => void;
  onBackToPos: () => void;
  onCompleteTransaction: (
    metodePembayaran: PaymentMethodType,
    jumlahBayar: number,
    alamatPengiriman?: string
  ) => Promise<Transaksi | null>;
}

export function CheckoutPage({
  cart,
  customers,
  selectedCustomer,
  promos,
  selectedPromo,
  currentUser,
  taxRate,
  onSelectCustomer,
  onSelectPromo,
  onUpdateQty,
  onRemoveItem,
  onBackToPos,
  onCompleteTransaction,
}: CheckoutPageProps) {
  const isPembeli = currentUser.role === "pembeli";

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>(
    isPembeli ? "QRIS" : "Tunai"
  );
  const [cashAmount, setCashAmount] = useState<string>("");
  const [alamatPengiriman, setAlamatPengiriman] = useState<string>(
    currentUser.alamat || ""
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [completedTrx, setCompletedTrx] = useState<Transaksi | null>(null);

  useEffect(() => {
    setAlamatPengiriman(currentUser.alamat || "");
  }, [currentUser.alamat]);

  const subtotal = useMemo(
    () => cart.reduce((sum, i) => sum + i.harga * i.qty, 0),
    [cart]
  );
  const discount = Math.min(selectedPromo.nominal_diskon, subtotal);
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const tax = Math.round(Math.max(0, subtotal - discount) * (safeTaxRate / 100));
  const grandTotal = Math.max(0, subtotal - discount) + tax;

  const parsedCash = Number(cashAmount) || 0;
  const effectivePaid =
    paymentMethod === "Tunai"
      ? parsedCash > 0
        ? parsedCash
        : grandTotal
      : grandTotal;
  const change = Math.max(0, effectivePaid - grandTotal);
  const cashInsufficient =
    paymentMethod === "Tunai" && parsedCash > 0 && parsedCash < grandTotal;

  const [isProcessing, setIsProcessing] = useState(false);

  const handleConfirm = async () => {
    setFormError(null);
    if (isPembeli && !alamatPengiriman.trim()) {
      setFormError("Alamat pengiriman wajib diisi sebelum menyelesaikan pesanan.");
      return;
    }
    if (paymentMethod === "Tunai" && Number(cashAmount) < 0) {
      setFormError("Nominal pembayaran tidak boleh minus.");
      return;
    }

    setIsProcessing(true);
    const trx = await onCompleteTransaction(
      paymentMethod,
      effectivePaid,
      isPembeli ? alamatPengiriman.trim() : undefined
    );
    setIsProcessing(false);
    if (trx) {
      setCompletedTrx(trx);
      setCashAmount("");
    }
  };

  if (completedTrx) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-4 ring-emerald-100">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-[20px] font-extrabold text-[#0A2558]">
          {isPembeli
            ? "Pesanan Berhasil Dibuat!"
            : "Transaksi Berhasil & Stok Diperbarui!"}
        </h2>
        <p className="mt-1 text-[13px] text-slate-500">
          Invoice{" "}
          <span className="font-mono font-bold text-[#0A2558]">
            {completedTrx.no_invoice}
          </span>{" "}
          telah tercatat dan stok inventaris otomatis dikurangi.
        </p>

        <div
          id="thermal-receipt-print"
          className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left font-mono text-[12px]"
        >
          <div className="flex justify-between text-slate-600">
            <span>Pelanggan</span>
            <span className="font-bold text-[#0A2558]">
              {completedTrx.nama_pelanggan}
            </span>
          </div>
          {completedTrx.alamat_pengiriman && (
            <div className="mt-1 flex justify-between gap-4 text-slate-600">
              <span>Alamat</span>
              <span className="text-right font-semibold">
                {completedTrx.alamat_pengiriman}
              </span>
            </div>
          )}
          <div className="mt-1 flex justify-between text-slate-600">
            <span>Metode Pembayaran</span>
            <span className="font-bold">{completedTrx.metode_pembayaran}</span>
          </div>
          <div className="mt-3 space-y-1 border-t border-dashed border-slate-300 pt-2.5">
            {completedTrx.items.map((it) => (
              <div key={it.sku} className="flex justify-between gap-2">
                <span>
                  {it.qty}x {it.nama_produk}
                </span>
                <span className="shrink-0 font-bold">
                  {formatRupiah(it.subtotal)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 space-y-1 border-t border-dashed border-slate-300 pt-2.5">
            <div className="flex justify-between">
              <span>Total Tagihan (termasuk PPN {safeTaxRate}%)</span>
              <span className="font-extrabold text-[#0A2558]">
                {formatRupiah(completedTrx.total_bayar)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Jumlah Bayar</span>
              <span>{formatRupiah(completedTrx.jumlah_bayar)}</span>
            </div>
            <div className="flex justify-between font-bold text-emerald-700">
              <span>Kembalian</span>
              <span>{formatRupiah(completedTrx.kembalian)}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-bold text-[#0A2558] hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Cetak Struk
          </button>
          <button
            type="button"
            onClick={() => {
              setCompletedTrx(null);
              onBackToPos();
            }}
            className="rounded-xl bg-[#0A2558] px-5 py-2.5 text-[13px] font-bold text-white hover:bg-blue-900"
          >
            {isPembeli ? "Belanja Lagi" : "Transaksi Baru (Ke Kasir POS)"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
            {isPembeli ? "Keranjang & Checkout" : "Transaksi & Checkout"}
          </h1>
          <p className="text-[12.5px] font-medium text-slate-500">
            Proses pembayaran Tunai, QRIS, atau Debit/Kredit dengan pemotongan stok otomatis
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToPos}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          {isPembeli ? "Kembali ke Katalog" : "Tambah Produk di Kasir POS"}
        </button>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#0A2558]">
            <ShoppingCart className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-[16px] font-bold text-[#0A2558]">
            Belum Ada Item untuk Di-Checkout
          </h3>
          <p className="mt-1 text-[13px] text-slate-500">
            {isPembeli
              ? "Pilih produk elektronik favorit Anda di Katalog Belanja terlebih dahulu."
              : "Pilih produk elektronik di menu Dashboard (Kasir / POS) terlebih dahulu."}
          </p>
          <button
            type="button"
            onClick={onBackToPos}
            className="mt-4 rounded-xl bg-[#0A2558] px-5 py-2.5 text-[13px] font-bold text-white hover:bg-blue-900"
          >
            {isPembeli ? "Buka Katalog Belanja" : "Buka Dashboard Kasir / POS"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Order Items & Customer / Shipping */}
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-[15px] font-bold text-[#0A2558]">
                Ringkasan Belanja ({cart.reduce((s, i) => s + i.qty, 0)} Unit)
              </h2>

              <div className="mt-4 divide-y divide-slate-100">
                {cart.map((item) => (
                  <div
                    key={item.produk_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10.5px] font-bold text-blue-700">
                        {item.sku}
                      </span>
                      <p className="mt-1 font-bold text-[#0A2558]">
                        {item.nama_produk}
                      </p>
                      <p className="font-mono text-[12px] text-slate-500">
                        {formatRupiah(item.harga)} / unit
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.produk_id, -1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center font-mono text-[13px] font-bold text-[#0A2558]">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.produk_id, 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-28 text-right font-mono text-[13.5px] font-extrabold text-[#0A2558]">
                        {formatRupiah(item.harga * item.qty)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.produk_id)}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {isPembeli ? (
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div>
                  <label
                    htmlFor="alamat_pengiriman"
                    className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold text-slate-700"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#0A2558]" />
                    <span>
                      Alamat Pengiriman <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  <textarea
                    id="alamat_pengiriman"
                    name="alamat_pengiriman"
                    rows={2}
                    value={alamatPengiriman}
                    onChange={(e) => setAlamatPengiriman(e.target.value)}
                    placeholder="Masukkan alamat lengkap tujuan pengiriman barang..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="checkout_promo_id"
                    className="mb-1.5 block text-[12px] font-bold text-slate-700"
                  >
                    Promo / Potongan Harga
                  </label>
                  <select
                    id="checkout_promo_id"
                    name="promo_id"
                    value={selectedPromo.id}
                    onChange={(e) => {
                      const p = promos.find((item) => item.id === e.target.value);
                      if (p) onSelectPromo(p);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] font-semibold text-slate-800"
                  >
                    {promos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama_promo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="checkout_pelanggan_id"
                    className="mb-1.5 block text-[12px] font-bold text-slate-700"
                  >
                    Profil Pelanggan
                  </label>
                  <select
                    id="checkout_pelanggan_id"
                    name="pelanggan_id"
                    value={selectedCustomer.id}
                    onChange={(e) => {
                      const c = customers.find(
                        (item) => item.id === e.target.value
                      );
                      if (c) onSelectCustomer(c);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] font-semibold text-slate-800"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nama_pelanggan} ({c.tier})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="checkout_promo_id"
                    className="mb-1.5 block text-[12px] font-bold text-slate-700"
                  >
                    Promo / Potongan Harga
                  </label>
                  <select
                    id="checkout_promo_id"
                    name="promo_id"
                    value={selectedPromo.id}
                    onChange={(e) => {
                      const p = promos.find((item) => item.id === e.target.value);
                      if (p) onSelectPromo(p);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-[13px] font-semibold text-slate-800"
                  >
                    {promos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama_promo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Right: Payment Method & Finalize */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-[15px] font-bold text-[#0A2558]">
                Metode Pembayaran
              </h2>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: "Tunai", icon: Banknote, label: isPembeli ? "COD / Tunai" : "Tunai" },
                    { id: "QRIS", icon: QrCode, label: "QRIS" },
                    { id: "Debit/Kredit", icon: CreditCard, label: "Debit/Kredit" },
                  ] as const
                ).map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-[12px] font-bold transition-all",
                        active
                          ? "border-[#0A2558] bg-[#0A2558] text-white shadow-sm"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {formError && (
                <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-semibold text-rose-700">
                  {formError}
                </div>
              )}

              {/* Payment Method Details */}
              <div className="mt-4">
                {paymentMethod === "Tunai" && (
                  <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <label
                      htmlFor="checkout_jumlah_bayar"
                      className="block text-[12px] font-bold text-slate-700"
                    >
                      Nominal Tunai Diterima (IDR)
                    </label>
                    <input
                      id="checkout_jumlah_bayar"
                      name="jumlah_bayar"
                      type="number"
                      min={0}
                      value={cashAmount}
                      onChange={(e) => {
                        if (Number(e.target.value) < 0) return;
                        setCashAmount(e.target.value);
                      }}
                      placeholder={`Uang Pas (${formatRupiah(grandTotal)})`}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 font-mono text-[14px] font-bold text-[#0A2558]"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[grandTotal, 5000000, 10000000, 15000000].map((nom) => (
                        <button
                          key={nom}
                          type="button"
                          onClick={() => setCashAmount(String(nom))}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700 hover:border-[#0A2558]"
                        >
                          {nom === grandTotal ? "Uang Pas" : formatRupiah(nom)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {paymentMethod === "QRIS" && (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-center">
                    <QrCode className="mx-auto h-12 w-12 text-[#0A2558]" />
                    <p className="mt-2 text-[12.5px] font-bold text-[#0A2558]">
                      QRIS Dinamis Mega Mulya Siap Dipindai
                    </p>
                    <p className="mt-0.5 font-mono text-[11.5px] text-blue-700">
                      Nominal Otomatis: {formatRupiah(grandTotal)}
                    </p>
                  </div>
                )}

                {paymentMethod === "Debit/Kredit" && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-[12.5px] font-bold text-[#0A2558]">
                      Pembayaran Kartu Debit / Kredit Siap
                    </p>
                    <p className="mt-1 text-[11.5px] text-slate-500">
                      Total tagihan yang akan diproses sebesar{" "}
                      <strong className="text-[#0A2558]">
                        {formatRupiah(grandTotal)}
                      </strong>
                      .
                    </p>
                  </div>
                )}
              </div>

              {/* Breakdown */}
              <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-[13px]">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal Barang</span>
                  <span className="font-mono font-semibold">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon Promo</span>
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
                <div className="flex justify-between border-t border-slate-100 pt-2 text-[16px] font-extrabold text-[#0A2558]">
                  <span>Total Akhir</span>
                  <span className="font-mono">{formatRupiah(grandTotal)}</span>
                </div>
                {paymentMethod === "Tunai" && (
                  <div className="flex justify-between text-[13px] font-bold text-emerald-700">
                    <span>Kembalian</span>
                    <span className="font-mono">
                      {cashInsufficient
                        ? `Kurang ${formatRupiah(grandTotal - parsedCash)}`
                        : formatRupiah(change)}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={cashInsufficient || isProcessing}
                onClick={handleConfirm}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0A2558] px-4 py-3 text-[13.5px] font-bold text-white shadow-sm transition-colors hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {isProcessing
                    ? "Memproses Transaksi..."
                    : isPembeli
                    ? "Buat Pesanan Sekarang"
                    : "Selesaikan Transaksi & Potong Stok"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
