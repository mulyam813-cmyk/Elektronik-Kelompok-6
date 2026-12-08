"use client";

import type { RefObject } from "react";
import {
  Search,
  Filter,
  Upload,
  Download,
  QrCode,
  Plus,
  X,
  Barcode,
  Trash2,
  Tags,
} from "lucide-react";
import type { Kategori } from "@/types/inventory";

interface FilterToolbarProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  categories: Kategori[];
  selectedCategoryId: string;
  onCategoryChange: (catId: string) => void;
  selectedStockStatus: "Semua" | "Aman" | "Menipis" | "Habis";
  onStockStatusChange: (status: "Semua" | "Aman" | "Menipis" | "Habis") => void;
  barcodeMode: boolean;
  onToggleBarcodeMode: () => void;
  canManage: boolean;
  selectedCount: number;
  onBulkDelete: () => void;
  onClearSelection: () => void;
  onManageCategories: () => void;
  onImportExcel: () => void;
  onExportCsv: () => void;
  onPrintLabels: () => void;
  onAddNew: () => void;
}

export function FilterToolbar({
  searchInputRef,
  searchQuery,
  onSearchChange,
  categories,
  selectedCategoryId,
  onCategoryChange,
  selectedStockStatus,
  onStockStatusChange,
  barcodeMode,
  onToggleBarcodeMode,
  canManage,
  selectedCount,
  onBulkDelete,
  onClearSelection,
  onManageCategories,
  onImportExcel,
  onExportCsv,
  onPrintLabels,
  onAddNew,
}: FilterToolbarProps) {
  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    selectedCategoryId !== "semua" ||
    selectedStockStatus !== "Semua";

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
      {/* Top Row: Search + Secondary & Primary Actions */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        {/* Search Input */}
        <div className="relative max-w-xl flex-1">
          {barcodeMode ? (
            <Barcode className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
          ) : (
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          )}
          <input
            ref={searchInputRef}
            name="cari_produk"
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              barcodeMode
                ? "Mode Scan Barcode aktif — scan atau ketik kode SKU..."
                : "Cari nama produk, merek, tipe, atau SKU..."
            }
            className={`w-full rounded-xl border py-2.5 pl-10 pr-20 text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              barcodeMode
                ? "border-blue-400 bg-blue-50/40 focus:border-blue-600 focus:ring-blue-100"
                : "border-slate-200 bg-slate-50 focus:border-[#0A2558] focus:bg-white focus:ring-blue-100"
            }`}
          />
          <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Hapus pencarian"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleBarcodeMode}
              title="Toggle Mode Scan Barcode (Ctrl + B)"
              className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                barcodeMode
                  ? "bg-blue-600 text-white"
                  : "border border-slate-200 bg-white text-slate-500 hover:text-[#0A2558]"
              }`}
            >
              Ctrl+F
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={onManageCategories}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Tags className="h-3.5 w-3.5 text-slate-500" />
              <span>Kategori</span>
            </button>
          )}

          {canManage && (
            <button
              type="button"
              onClick={onImportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5 text-slate-500" />
              <span>Import CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onPrintLabels}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <QrCode className="h-3.5 w-3.5 text-slate-500" />
            <span>Cetak Label</span>
          </button>

          {canManage && (
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A2558] px-4 py-2 text-[12.5px] font-bold text-white shadow-sm transition-colors hover:bg-blue-900"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Barang Baru</span>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Row: Dropdown Filters & Bulk Selection Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Filter */}
          <div className="relative">
            <select
              name="kategori_id"
              aria-label="Filter kategori"
              value={selectedCategoryId}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 pr-8 text-[12.5px] font-semibold text-slate-700 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            >
              <option value="semua">Semua Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.nama_kategori}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Status Filter */}
          <div className="relative flex items-center">
            <Filter className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400" />
            <select
              name="status_stok"
              aria-label="Filter status stok"
              value={selectedStockStatus}
              onChange={(e) =>
                onStockStatusChange(
                  e.target.value as "Semua" | "Aman" | "Menipis" | "Habis"
                )
              }
              className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-8 text-[12.5px] font-semibold text-slate-700 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            >
              <option value="Semua">Semua Status Stok</option>
              <option value="Aman">Aman (&ge; 5 Unit)</option>
              <option value="Menipis">Menipis (1–4 Unit)</option>
              <option value="Habis">Habis (0 Unit)</option>
            </select>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                onCategoryChange("semua");
                onStockStatusChange("Semua");
              }}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12px] font-semibold text-blue-700 hover:bg-blue-50"
            >
              <X className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>

        {/* Contextual Bulk Action */}
        {canManage && selectedCount > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-[12px]">
            <span className="font-bold text-[#0A2558]">
              {selectedCount} barang dipilih
            </span>
            <button
              type="button"
              onClick={onBulkDelete}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3 w-3" />
              Hapus Terpilih
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-lg px-2 py-1 font-medium text-slate-600 hover:bg-white"
            >
              Batal
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
