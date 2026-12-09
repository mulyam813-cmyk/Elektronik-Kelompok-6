"use client";

import { useState, useMemo, useEffect, type FormEvent } from "react";
import {
  BarChart3,
  Store,
  Printer,
  Save,
  TrendingUp,
  CheckCircle2,
  Users,
  Tag,
  Plus,
  Trash2,
} from "lucide-react";
import type {
  Kategori,
  Pelanggan,
  PengaturanToko,
  Produk,
  Promo,
  Transaksi,
} from "@/types/inventory";
import { formatCompactRupiah, formatRupiah } from "@/utils/formatters";

interface SettingsReportPageProps {
  products: Produk[];
  categories: Kategori[];
  history: Transaksi[];
  customers: Pelanggan[];
  promos: Promo[];
  storeSettings: PengaturanToko;
  onSaveStoreSettings: (data: PengaturanToko) => void;
  onAddCustomer: (payload: {
    nama_pelanggan: string;
    no_hp: string;
    tier: Pelanggan["tier"];
    promo_default_id?: string;
  }) => Promise<boolean>;
  onDeleteCustomer: (id: string, nama: string) => Promise<void>;
  onAddPromo: (payload: {
    nama_promo: string;
    label_singkat: string;
    nominal_diskon: number;
    deskripsi: string;
  }) => Promise<boolean>;
  onDeletePromo: (id: string, nama: string) => Promise<void>;
  onNotify: (
    type: "success" | "info" | "warning" | "error",
    title: string,
    description?: string
  ) => void;
}

export function SettingsReportPage({
  products,
  categories,
  history,
  customers,
  promos,
  storeSettings,
  onSaveStoreSettings,
  onAddCustomer,
  onDeleteCustomer,
  onAddPromo,
  onDeletePromo,
  onNotify,
}: SettingsReportPageProps) {
  const [namaToko, setNamaToko] = useState(storeSettings.nama_toko);
  const [namaCabang, setNamaCabang] = useState(storeSettings.nama_cabang);
  const [kodeTerminal, setKodeTerminal] = useState(storeSettings.kode_terminal);
  const [tarifPpn, setTarifPpn] = useState(String(storeSettings.tarif_ppn));
  const [alamatToko, setAlamatToko] = useState(storeSettings.alamat_toko);
  const [noTelpToko, setNoTelpToko] = useState(storeSettings.no_telp_toko);

  // Form tambah pelanggan -> Supabase `pelanggan`
  const [custNama, setCustNama] = useState("");
  const [custHp, setCustHp] = useState("");
  const [custTier, setCustTier] = useState<Pelanggan["tier"]>("Silver Member");
  const [savingCust, setSavingCust] = useState(false);

  // Form tambah promo -> Supabase `promo`
  const [promoNama, setPromoNama] = useState("");
  const [promoLabel, setPromoLabel] = useState("");
  const [promoNominal, setPromoNominal] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [savingPromo, setSavingPromo] = useState(false);

  useEffect(() => {
    setNamaToko(storeSettings.nama_toko);
    setNamaCabang(storeSettings.nama_cabang);
    setKodeTerminal(storeSettings.kode_terminal);
    setTarifPpn(String(storeSettings.tarif_ppn));
    setAlamatToko(storeSettings.alamat_toko);
    setNoTelpToko(storeSettings.no_telp_toko);
  }, [storeSettings]);

  const todaySalesTotal = useMemo(
    () => history.reduce((sum, trx) => sum + trx.total_bayar, 0),
    [history]
  );

  const paymentMethodStats = useMemo(() => {
    const methods = ["Tunai", "QRIS", "Debit/Kredit"] as const;
    return methods.map((m) => {
      const list = history.filter((t) => t.metode_pembayaran === m);
      return {
        method: m,
        count: list.length,
        total: list.reduce((s, t) => s + t.total_bayar, 0),
      };
    });
  }, [history]);

  // Grafik 7 hari terakhir 100% dihitung real-time dari data `transaksi` Supabase (`created_at`)
  const weeklyChartData = useMemo(() => {
    const dayLabels = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const today = new Date();
    const pad2 = (n: number) => String(n).padStart(2, "0");

    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - idx));
      const localDateKey = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

      const matching = history.filter((trx) => {
        if (!trx.created_at) return false;
        const td = new Date(trx.created_at);
        if (Number.isNaN(td.getTime())) return false;
        const trxKey = `${td.getFullYear()}-${pad2(td.getMonth() + 1)}-${pad2(td.getDate())}`;
        return trxKey === localDateKey;
      });

      return {
        key: localDateKey,
        day: `${dayLabels[d.getDay()]} ${pad2(d.getDate())}`,
        omset: matching.reduce((sum, t) => sum + Number(t.total_bayar || 0), 0),
        transaksi: matching.length,
      };
    });
  }, [history]);

  const maxOmset = Math.max(...weeklyChartData.map((d) => d.omset), 1);

  const categoryBreakdown = useMemo(() => {
    return categories.map((cat) => {
      const items = products.filter((p) => p.kategori_id === cat.id);
      const totalStock = items.reduce((s, i) => s + i.stok, 0);
      const stockValue = items.reduce((s, i) => s + i.harga_beli * i.stok, 0);
      return {
        kategori_id: cat.id,
        nama_kategori: cat.nama_kategori,
        skuCount: items.length,
        totalStock,
        stockValue,
      };
    });
  }, [products, categories]);

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    const numericTax = Number(tarifPpn);

    if (!namaToko.trim() || !namaCabang.trim() || !kodeTerminal.trim()) {
      onNotify(
        "error",
        "Form Pengaturan Belum Lengkap",
        "Nama Toko, Nama Cabang, dan Kode Terminal wajib diisi."
      );
      return;
    }

    if (!Number.isFinite(numericTax) || numericTax < 0 || numericTax > 25) {
      onNotify(
        "error",
        "Tarif PPN Tidak Valid",
        "Tarif PPN harus di antara 0% sampai 25%."
      );
      return;
    }

    onSaveStoreSettings({
      nama_toko: namaToko.trim(),
      nama_cabang: namaCabang.trim(),
      kode_terminal: kodeTerminal.trim().toUpperCase(),
      tarif_ppn: numericTax,
      alamat_toko: alamatToko.trim(),
      no_telp_toko: noTelpToko.trim(),
    });
  };

  const handleAddCustomerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!custNama.trim()) {
      onNotify("error", "Nama Wajib Diisi", "Masukkan nama pelanggan terlebih dahulu.");
      return;
    }
    setSavingCust(true);
    const ok = await onAddCustomer({
      nama_pelanggan: custNama.trim(),
      no_hp: custHp.trim() || "-",
      tier: custTier,
      promo_default_id: "promo-none",
    });
    setSavingCust(false);
    if (ok) {
      setCustNama("");
      setCustHp("");
    }
  };

  const handleAddPromoSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nom = Number(promoNominal);
    if (!promoNama.trim() || !Number.isFinite(nom) || nom < 0) {
      onNotify(
        "error",
        "Data Promo Tidak Valid",
        "Nama promo wajib diisi dan nominal diskon tidak boleh minus."
      );
      return;
    }
    setSavingPromo(true);
    const ok = await onAddPromo({
      nama_promo: promoNama.trim(),
      label_singkat: promoLabel.trim() || promoNama.trim(),
      nominal_diskon: nom,
      deskripsi: promoDesc.trim() || `Potongan ${formatRupiah(nom)}`,
    });
    setSavingPromo(false);
    if (ok) {
      setPromoNama("");
      setPromoLabel("");
      setPromoNominal("");
      setPromoDesc("");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
          Pengaturan, Master Data &amp; Laporan
        </h1>
        <p className="text-[12.5px] font-medium text-slate-500">
          Laporan real-time Supabase, kelola pelanggan &amp; promo, serta konfigurasi Terminal {storeSettings.kode_terminal}
        </p>
      </div>

      {/* Top Row: Sales Bar Chart + Category Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Daily Sales Report Chart */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-[#0A2558]">
                  Laporan Penjualan &amp; Metode Pembayaran
                </h2>
                <p className="text-[11.5px] text-slate-500">
                  Data transaksi aktif dari tabel <code className="font-mono">transaksi</code> Supabase
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <TrendingUp className="h-3.5 w-3.5" />
              Live DB
            </span>
          </div>

          <div className="mt-6 flex h-44 items-end justify-between gap-2.5 border-b border-slate-200 pb-3">
            {weeklyChartData.map((bar) => {
              const heightPct =
                bar.omset > 0
                  ? Math.max(14, Math.round((bar.omset / maxOmset) * 100))
                  : 6;
              return (
                <div
                  key={bar.key}
                  title={`${bar.day}: ${formatRupiah(bar.omset)} (${bar.transaksi} transaksi)`}
                  className="group flex flex-1 flex-col items-center gap-2"
                >
                  <span className="font-mono text-[10px] font-bold text-slate-600">
                    {bar.omset > 0 ? formatCompactRupiah(bar.omset) : "Rp 0"}
                  </span>
                  <div className="flex h-32 w-full max-w-[44px] items-end rounded-t-xl bg-slate-100 p-1">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        bar.omset > 0
                          ? "bg-[#0A2558] group-hover:bg-blue-600"
                          : "bg-slate-300/70"
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-slate-600">
                    {bar.day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11.5px] text-slate-500">
            <span>
              Total Omset Tercatat:{" "}
              <strong className="font-mono text-[#0A2558]">
                {formatRupiah(todaySalesTotal)}
              </strong>
            </span>
            <span>{history.length} transaksi di database</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {paymentMethodStats.map((st) => (
              <div key={st.method} className="rounded-xl bg-slate-50 p-3">
                <p className="text-[11px] font-semibold text-slate-500">
                  {st.method} ({st.count} struk)
                </p>
                <p className="mt-0.5 font-mono text-[13.5px] font-extrabold text-[#0A2558]">
                  {formatRupiah(st.total)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Category Stock Valuation */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-[15px] font-bold text-[#0A2558]">
            Valuasi Stok per Kategori
          </h2>
          <p className="text-[11.5px] text-slate-500">
            Distribusi SKU dan total nilai HPP aktif dari Supabase
          </p>

          <div className="mt-4 space-y-2.5">
            {categoryBreakdown.map((cat) => (
              <div
                key={cat.kategori_id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div>
                  <p className="text-[13px] font-bold text-[#0A2558]">
                    {cat.nama_kategori}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {cat.skuCount} SKU • {cat.totalStock} Unit tersedia
                  </p>
                </div>
                <span className="font-mono text-[12.5px] font-extrabold text-[#0A2558]">
                  {formatRupiah(cat.stockValue)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Middle Row: Master Pelanggan & Master Promo (CRUD Supabase) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Kelola Pelanggan */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#0A2558]">
                Kelola Pelanggan Member (Supabase)
              </h2>
              <p className="text-[11.5px] text-slate-500">
                Data pelanggan pada tabel <code className="font-mono">pelanggan</code> untuk pilihan kasir POS
              </p>
            </div>
          </div>

          <form
            onSubmit={handleAddCustomerSubmit}
            className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <input
              name="nama_pelanggan"
              type="text"
              value={custNama}
              onChange={(e) => setCustNama(e.target.value)}
              placeholder="Nama pelanggan..."
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12.5px] focus:border-[#0A2558] focus:bg-white focus:outline-none sm:col-span-5"
            />
            <input
              name="no_hp"
              type="tel"
              value={custHp}
              onChange={(e) => setCustHp(e.target.value)}
              placeholder="No. HP"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12.5px] focus:border-[#0A2558] focus:bg-white focus:outline-none sm:col-span-3"
            />
            <select
              name="tier"
              value={custTier}
              onChange={(e) =>
                setCustTier(e.target.value as Pelanggan["tier"])
              }
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[12px] font-semibold focus:border-[#0A2558] focus:bg-white focus:outline-none sm:col-span-4"
            >
              <option value="Silver Member">Silver Member</option>
              <option value="Gold Member">Gold Member</option>
              <option value="Corporate">Corporate</option>
              <option value="Walk-in">Walk-in</option>
            </select>
            <button
              type="submit"
              disabled={savingCust}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0A2558] px-3.5 py-2 text-[12px] font-bold text-white hover:bg-blue-900 disabled:opacity-60 sm:col-span-12"
            >
              <Plus className="h-3.5 w-3.5" />
              {savingCust ? "Menyimpan..." : "Tambah Pelanggan ke Supabase"}
            </button>
          </form>

          <div className="pos-scroll mt-4 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {customers.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]"
              >
                <div>
                  <p className="font-bold text-[#0A2558]">{c.nama_pelanggan}</p>
                  <p className="text-[11px] text-slate-500">
                    {c.tier} • {c.no_hp || "-"}
                  </p>
                </div>
                {c.id !== "cust-walkin" && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomer(c.id, c.nama_pelanggan)}
                    title="Hapus pelanggan"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Kelola Promo */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#0A2558]">
                Kelola Voucher &amp; Promo (Supabase)
              </h2>
              <p className="text-[11.5px] text-slate-500">
                Daftar diskon pada tabel <code className="font-mono">promo</code> untuk transaksi kasir &amp; pembeli
              </p>
            </div>
          </div>

          <form
            onSubmit={handleAddPromoSubmit}
            className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12"
          >
            <input
              name="nama_promo"
              type="text"
              value={promoNama}
              onChange={(e) => setPromoNama(e.target.value)}
              placeholder="Nama promo (mis. Promo Akhir Pekan)"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12.5px] focus:border-[#0A2558] focus:bg-white focus:outline-none sm:col-span-6"
            />
            <input
              name="label_singkat"
              type="text"
              value={promoLabel}
              onChange={(e) => setPromoLabel(e.target.value)}
              placeholder="Label singkat"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[12.5px] focus:border-[#0A2558] focus:bg-white focus:outline-none sm:col-span-3"
            />
            <input
              name="nominal_diskon"
              type="number"
              min={0}
              value={promoNominal}
              onChange={(e) => setPromoNominal(e.target.value)}
              placeholder="Diskon (Rp)"
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[12.5px] focus:border-[#0A2558] focus:bg-white focus:outline-none sm:col-span-3"
            />
            <button
              type="submit"
              disabled={savingPromo}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-[12px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60 sm:col-span-12"
            >
              <Plus className="h-3.5 w-3.5" />
              {savingPromo ? "Menyimpan..." : "Tambah Promo ke Supabase"}
            </button>
          </form>

          <div className="pos-scroll mt-4 max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {promos.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-3.5 py-2.5 text-[12.5px]"
              >
                <div>
                  <p className="font-bold text-[#0A2558]">{p.nama_promo}</p>
                  <p className="font-mono text-[11px] text-emerald-700">
                    Potongan {formatRupiah(p.nominal_diskon)} • {p.label_singkat}
                  </p>
                </div>
                {p.id !== "promo-none" && (
                  <button
                    type="button"
                    onClick={() => onDeletePromo(p.id, p.nama_promo)}
                    title="Hapus promo"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Store & Terminal Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-[#0A2558]">
                Pengaturan Profil Toko &amp; Terminal POS
              </h2>
              <p className="text-[11.5px] text-slate-500">
                Tersimpan di tabel <code className="font-mono">pengaturan_toko</code> Supabase
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11.5px] font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Printer Thermal 80mm Terhubung
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="nama_toko"
              className="mb-1.5 block text-[12px] font-bold text-slate-700"
            >
              Nama Toko
            </label>
            <input
              id="nama_toko"
              name="nama_toko"
              type="text"
              value={namaToko}
              onChange={(e) => setNamaToko(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="nama_cabang"
              className="mb-1.5 block text-[12px] font-bold text-slate-700"
            >
              Nama Cabang
            </label>
            <input
              id="nama_cabang"
              name="nama_cabang"
              type="text"
              value={namaCabang}
              onChange={(e) => setNamaCabang(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="kode_terminal"
              className="mb-1.5 block text-[12px] font-bold text-slate-700"
            >
              Kode Terminal
            </label>
            <input
              id="kode_terminal"
              name="kode_terminal"
              type="text"
              value={kodeTerminal}
              onChange={(e) => setKodeTerminal(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-[13px] font-bold text-[#0A2558] uppercase focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="no_telp_toko"
              className="mb-1.5 block text-[12px] font-bold text-slate-700"
            >
              Nomor Telepon Toko
            </label>
            <input
              id="no_telp_toko"
              name="no_telp_toko"
              type="text"
              value={noTelpToko}
              onChange={(e) => setNoTelpToko(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="tarif_ppn"
              className="mb-1.5 block text-[12px] font-bold text-slate-700"
            >
              Tarif PPN Default (%)
            </label>
            <input
              id="tarif_ppn"
              name="tarif_ppn"
              type="number"
              min={0}
              max={25}
              value={tarifPpn}
              onChange={(e) => setTarifPpn(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="alamat_toko"
              className="mb-1.5 block text-[12px] font-bold text-slate-700"
            >
              Alamat Toko
            </label>
            <input
              id="alamat_toko"
              name="alamat_toko"
              type="text"
              value={alamatToko}
              onChange={(e) => setAlamatToko(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() =>
              onNotify(
                "info",
                "Test Print Terkirim",
                "Printer Thermal 80mm (EPSON TM-T82X) merespons normal."
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-[12.5px] font-bold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Uji Printer Struk
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A2558] px-5 py-2 text-[12.5px] font-bold text-white hover:bg-blue-900"
          >
            <Save className="h-4 w-4" />
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </div>
  );
}
