"use client";

import { useState, useMemo, useEffect, type FormEvent } from "react";
import {
  BarChart3,
  Store,
  Printer,
  Save,
  TrendingUp,
  CheckCircle2,
} from "lucide-react";
import { WEEKLY_SALES_REPORT } from "@/data/mockData";
import type {
  Kategori,
  PengaturanToko,
  Produk,
  Transaksi,
} from "@/types/inventory";
import { formatCompactRupiah, formatRupiah } from "@/utils/formatters";

interface SettingsReportPageProps {
  products: Produk[];
  categories: Kategori[];
  history: Transaksi[];
  storeSettings: PengaturanToko;
  onSaveStoreSettings: (data: PengaturanToko) => void;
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
  storeSettings,
  onSaveStoreSettings,
  onNotify,
}: SettingsReportPageProps) {
  const [namaToko, setNamaToko] = useState(storeSettings.nama_toko);
  const [namaCabang, setNamaCabang] = useState(storeSettings.nama_cabang);
  const [kodeTerminal, setKodeTerminal] = useState(storeSettings.kode_terminal);
  const [tarifPpn, setTarifPpn] = useState(String(storeSettings.tarif_ppn));
  const [alamatToko, setAlamatToko] = useState(storeSettings.alamat_toko);
  const [noTelpToko, setNoTelpToko] = useState(storeSettings.no_telp_toko);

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

  const weeklyChartData = useMemo(() => {
    const base = [...WEEKLY_SALES_REPORT];
    if (base.length > 0) {
      base[base.length - 1] = {
        ...base[base.length - 1],
        omset: Math.max(base[base.length - 1].omset, todaySalesTotal),
        transaksi: base[base.length - 1].transaksi + history.length,
      };
    }
    return base;
  }, [todaySalesTotal, history.length]);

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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
          Pengaturan &amp; Laporan
        </h1>
        <p className="text-[12.5px] font-medium text-slate-500">
          Ringkasan penjualan harian, distribusi aset inventaris, dan konfigurasi Terminal {storeSettings.kode_terminal}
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
                  Laporan Penjualan 7 Hari Terakhir
                </h2>
                <p className="text-[11.5px] text-slate-500">
                  Omset harian {storeSettings.nama_cabang}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
              <TrendingUp className="h-3.5 w-3.5" />
              +14.2% vs pekan lalu
            </span>
          </div>

          <div className="mt-6 flex h-52 items-end justify-between gap-2.5 border-b border-slate-200 pb-3">
            {weeklyChartData.map((bar) => {
              const heightPct = Math.max(
                12,
                Math.round((bar.omset / maxOmset) * 100)
              );
              return (
                <div
                  key={bar.day}
                  className="group flex flex-1 flex-col items-center gap-2"
                >
                  <span className="font-mono text-[10.5px] font-bold text-slate-500 opacity-0 transition-opacity group-hover:opacity-100">
                    {formatCompactRupiah(bar.omset)}
                  </span>
                  <div className="flex h-36 w-full max-w-[44px] items-end rounded-t-xl bg-slate-100 p-1">
                    <div
                      className="w-full rounded-t-lg bg-[#0A2558] transition-all duration-300 group-hover:bg-blue-600"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[12px] font-bold text-slate-600">
                    {bar.day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                Omset Hari Ini
              </p>
              <p className="mt-0.5 font-mono text-[14px] font-extrabold text-[#0A2558]">
                {formatRupiah(todaySalesTotal)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                Transaksi Hari Ini
              </p>
              <p className="mt-0.5 font-mono text-[14px] font-extrabold text-[#0A2558]">
                {history.length} Struk
              </p>
            </div>
            <div className="col-span-2 rounded-xl bg-slate-50 p-3 sm:col-span-1">
              <p className="text-[11px] font-semibold text-slate-500">
                Rata-rata Keranjang
              </p>
              <p className="mt-0.5 font-mono text-[14px] font-extrabold text-emerald-700">
                {formatRupiah(
                  history.length > 0 ? todaySalesTotal / history.length : 0
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Category Stock Valuation */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <h2 className="text-[15px] font-bold text-[#0A2558]">
            Valuasi Stok per Kategori
          </h2>
          <p className="text-[11.5px] text-slate-500">
            Distribusi SKU dan total nilai HPP aktif berdasarkan kategori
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
                Informasi tercetak pada struk belanja dan header terminal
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
