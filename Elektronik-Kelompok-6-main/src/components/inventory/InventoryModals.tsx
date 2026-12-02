"use client";

import { useState, type ChangeEvent } from "react";
import {
  X,
  AlertTriangle,
  Upload,
  QrCode,
  BookOpen,
  History,
  Printer,
  CheckCircle2,
  FileSpreadsheet,
} from "lucide-react";
import { DEFAULT_PRODUCT_IMAGE } from "@/data/mockData";
import type { Kategori, LogStok, Produk } from "@/types/inventory";
import { formatRupiah } from "@/utils/formatters";
import { cn } from "@/lib/utils";

interface DeleteConfirmModalProps {
  open: boolean;
  targetLabel: string;
  count?: number;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeleteConfirmModal({
  open,
  targetLabel,
  count = 1,
  onConfirm,
  onClose,
}: DeleteConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-[15.5px] font-bold text-[#0A2558]">
              Konfirmasi Hapus Barang
            </h3>
            <p className="mt-1 text-[13px] text-slate-600">
              {count > 1
                ? `Anda yakin ingin menghapus ${count} barang terpilih dari katalog inventaris?`
                : `Anda yakin ingin menghapus "${targetLabel}" dari katalog inventaris?`}
            </p>
            <p className="mt-1.5 text-[11.5px] text-slate-400">
              Tindakan ini akan memperbarui total SKU dan nilai inventaris Gudang Sentral.
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-[12.5px] font-bold text-white hover:bg-rose-700"
          >
            Ya, Hapus
          </button>
        </div>
      </div>
    </div>
  );
}

interface ImportModalProps {
  open: boolean;
  categories: Kategori[];
  onImportSampleBatch: () => void;
  onImportCsvRows: (rows: Array<Omit<Produk, "id" | "nama_kategori">>) => void;
  onClose: () => void;
}

export function ImportExcelModal({
  open,
  categories,
  onImportSampleBatch,
  onImportCsvRows,
  onClose,
}: ImportModalProps) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setStatusMsg(
        `File "${file.name}" terdeteksi. Gunakan format .csv atau klik "Muat 2 Barang Sampel" untuk simulasi cepat.`
      );
      return;
    }

    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      setStatusMsg("File CSV kosong atau hanya berisi header.");
      return;
    }

    const parsed: Array<Omit<Produk, "id" | "nama_kategori">> = [];
    for (let i = 1; i < lines.length; i += 1) {
      const cols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
      if (cols.length >= 9) {
        const matchedCat = categories.find(
          (c) => c.nama_kategori.toLowerCase() === (cols[4] || "").toLowerCase()
        );
        parsed.push({
          sku: cols[0] || `SKU-IMP-${i}`,
          nama_produk: cols[1] || "Produk Impor",
          merek: cols[2] || "Umum",
          model: cols[3] || "Standar",
          kategori_id: matchedCat ? matchedCat.id : 6,
          harga_beli: Math.max(0, Number(cols[5]) || 500000),
          harga: Math.max(0, Number(cols[6]) || 650000),
          stok: Math.max(0, Math.floor(Number(cols[8]) || 5)),
          gambar_produk: DEFAULT_PRODUCT_IMAGE,
          garansi: "1 Tahun Garansi Resmi",
          deskripsi: "Produk hasil impor CSV.",
        });
      }
    }

    if (parsed.length > 0) {
      onImportCsvRows(parsed);
      onClose();
    } else {
      setStatusMsg("Format kolom CSV tidak sesuai template Export CSV Mega Mulya.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15.5px] font-bold text-[#0A2558]">
                Import Data Inventaris (CSV)
              </h3>
              <p className="text-[12px] text-slate-500">
                Unggah berkas CSV hasil export atau gunakan batch sampel gudang
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition-colors hover:border-[#0A2558] hover:bg-blue-50/30">
            <Upload className="h-7 w-7 text-[#0A2558]" />
            <p className="mt-2.5 text-[13px] font-bold text-[#0A2558]">
              Pilih file .CSV dari perangkat Anda
            </p>
            <p className="mt-1 text-[11.5px] text-slate-500">
              Kompatibel langsung dengan template tombol Export CSV Mega Mulya
            </p>
            <input
              name="file_import_csv"
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {statusMsg && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
              {statusMsg}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                onImportSampleBatch();
                onClose();
              }}
              className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-[12.5px] font-bold text-[#0A2558] hover:bg-blue-100"
            >
              + Muat 2 Barang Sampel
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PrintLabelModalProps {
  open: boolean;
  products: Produk[];
  onClose: () => void;
  onPrintDone: () => void;
}

export function PrintLabelModal({
  open,
  products,
  onClose,
  onPrintDone,
}: PrintLabelModalProps) {
  if (!open) return null;

  const previewItems = products.slice(0, 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-[15.5px] font-bold text-[#0A2558]">
                Pratinjau Cetak Label Rak &amp; Barcode SKU
              </h3>
              <p className="text-[12px] text-slate-500">
                Menampilkan {previewItems.length} label siap cetak (ukuran 50×30mm)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="pos-scroll grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {previewItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5"
            >
              <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                <span>MEGA MULYA ELEKTRONIK</span>
                <span>{item.nama_kategori}</span>
              </div>
              <p className="mt-1 truncate text-[13px] font-bold text-[#0A2558]">
                {item.nama_produk}
              </p>
              <div className="mt-2 flex items-end justify-between">
                <div>
                  <div className="flex h-5 items-center gap-[2px]">
                    {[3, 1, 2, 1, 3, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 2].map(
                      (w, idx) => (
                        <span
                          key={idx}
                          className="h-full bg-slate-900"
                          style={{ width: `${w}px` }}
                        />
                      )
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[10.5px] font-bold text-slate-600">
                    {item.sku}
                  </p>
                </div>
                <p className="font-mono text-[15px] font-extrabold text-[#0A2558]">
                  {formatRupiah(item.harga)}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={() => {
              onPrintDone();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A2558] px-4 py-2 text-[12.5px] font-bold text-white hover:bg-blue-900"
          >
            <Printer className="h-4 w-4" />
            <span>Kirim ke Printer Label</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface InfoDrawerModalProps {
  mode: "guide" | "logs" | null;
  logs: LogStok[];
  onClose: () => void;
}

export function InventoryInfoModal({
  mode,
  logs,
  onClose,
}: InfoDrawerModalProps) {
  if (!mode) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
              {mode === "guide" ? (
                <BookOpen className="h-5 w-5" />
              ) : (
                <History className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-[15.5px] font-bold text-[#0A2558]">
                {mode === "guide"
                  ? "Panduan Manajemen Inventaris"
                  : "Log Aktivitas Stok Real-Time"}
              </h3>
              <p className="text-[12px] text-slate-500">
                {mode === "guide"
                  ? "Standar operasional pengelolaan stok Mega Mulya V.2.4"
                  : "Riwayat perubahan stok dari kasir dan Super Admin"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="pos-scroll flex-1 overflow-y-auto p-5">
          {mode === "guide" ? (
            <div className="space-y-3 text-[13px] text-slate-600">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <p className="font-bold text-emerald-800">
                  1. Klasifikasi Status Stok Otomatis
                </p>
                <p className="mt-1 text-[12.5px]">
                  Sistem menandai <strong>Aman</strong> (≥ 5 unit),{" "}
                  <strong>Menipis</strong> (1–4 unit, perlu reorder), dan{" "}
                  <strong>Habis</strong> (0 unit, Prioritas P0).
                </p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5">
                <p className="font-bold text-[#0A2558]">
                  2. Kalkulasi Margin &amp; Sinkronisasi Kasir
                </p>
                <p className="mt-1 text-[12.5px]">
                  Persentase margin dihitung otomatis dari{" "}
                  <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[11.5px]">
                    (Harga Jual - Harga Beli) / Harga Beli × 100%
                  </code>
                  . Setiap transaksi di menu Checkout otomatis mengurangi stok di tabel ini.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="font-bold text-[#0A2558]">
                  3. Pintasan Keyboard Cepat
                </p>
                <p className="mt-1 text-[12.5px]">
                  Tekan <strong>Ctrl + F</strong> untuk fokus langsung ke pencarian katalog, dan{" "}
                  <strong>Ctrl + B</strong> untuk mengaktifkan mode scan barcode SKU.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {logs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        "mt-1 h-2.5 w-2.5 shrink-0 rounded-full",
                        log.tipe === "alert" || log.tipe === "delete"
                          ? "bg-rose-500"
                          : log.tipe === "sale"
                          ? "bg-blue-600"
                          : "bg-emerald-500"
                      )}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-blue-700">
                          {log.sku}
                        </span>
                        <span className="text-[13px] font-bold text-[#0A2558]">
                          {log.aksi}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] font-medium text-slate-700">
                        {log.nama_produk}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-slate-500">
                        {log.detail}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-[11px] font-semibold text-slate-500">
                      {log.waktu}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {log.pelaku}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-5 py-3">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            Terintegrasi langsung dengan Terminal MM-01
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0A2558] px-4 py-1.5 text-[12.5px] font-bold text-white hover:bg-blue-900"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
