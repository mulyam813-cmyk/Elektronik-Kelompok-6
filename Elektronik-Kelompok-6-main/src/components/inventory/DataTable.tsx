"use client";

import { useState } from "react";
import {
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Package,
  SearchX,
} from "lucide-react";
import type { InventoryProduct } from "@/types/inventory";
import {
  formatMarginLabel,
  formatNumber,
  formatRupiah,
  getStockStatus,
} from "@/utils/formatters";
import { cn } from "@/lib/utils";

interface DataTableProps {
  items: InventoryProduct[];
  totalCatalogCount: number;
  totalFilteredCount: number;
  currentPage: number;
  rowsPerPage: number;
  totalPages: number;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAllPage: (pageIds: string[]) => void;
  onPageChange: (page: number) => void;
  onRowsPerPageChange: (rows: number) => void;
  onEdit: (item: InventoryProduct) => void;
  onDelete: (item: InventoryProduct) => void;
  onResetFilters: () => void;
}

function ProductThumbnail({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
        <Package className="h-4 w-4" />
      </div>
    );
  }

  return (
    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-0.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="h-full w-full rounded-md object-contain"
      />
    </div>
  );
}

export function DataTable({
  items,
  totalCatalogCount,
  totalFilteredCount,
  currentPage,
  rowsPerPage,
  totalPages,
  selectedIds,
  onToggleSelect,
  onToggleSelectAllPage,
  onPageChange,
  onRowsPerPageChange,
  onEdit,
  onDelete,
  onResetFilters,
}: DataTableProps) {
  const pageIds = items.map((item) => item.id);
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const startIndex = totalFilteredCount === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endIndex = Math.min(currentPage * rowsPerPage, totalFilteredCount);

  const pageNumbers: number[] = [];
  for (let p = 1; p <= totalPages; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[940px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
              <th className="w-11 px-4 py-3.5">
                <input
                  type="checkbox"
                  aria-label="Pilih semua barang di halaman ini"
                  checked={allPageSelected}
                  onChange={() => onToggleSelectAllPage(pageIds)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0A2558] focus:ring-[#0A2558]"
                />
              </th>
              <th className="px-3 py-3.5">SKU / KODE</th>
              <th className="px-3 py-3.5">NAMA BARANG &amp; MEREK</th>
              <th className="px-3 py-3.5">KATEGORI</th>
              <th className="px-3 py-3.5 text-right">HARGA BELI</th>
              <th className="px-3 py-3.5 text-right">HARGA JUAL</th>
              <th className="px-3 py-3.5 text-center">MARGIN</th>
              <th className="px-3 py-3.5 text-center">STOK</th>
              <th className="px-4 py-3.5 text-right">AKSI</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-[13px]">
            {items.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-6 py-14 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <SearchX className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-[14.5px] font-bold text-[#0A2558]">
                      Barang Tidak Ditemukan
                    </p>
                    <p className="mt-1 text-[12.5px] text-slate-500">
                      Tidak ada produk inventaris yang cocok dengan kata kunci atau filter yang dipilih.
                    </p>
                    <button
                      type="button"
                      onClick={onResetFilters}
                      className="mt-4 rounded-xl bg-[#0A2558] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-blue-900"
                    >
                      Reset Semua Filter
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const isSelected = selectedIds.includes(item.id);
                const status = getStockStatus(item.stock);
                const marginLabel = formatMarginLabel(
                  item.purchasePrice,
                  item.sellingPrice
                );

                return (
                  <tr
                    key={item.id}
                    className={cn(
                      "group transition-colors hover:bg-slate-50/90",
                      isSelected && "bg-blue-50/40"
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        aria-label={`Pilih ${item.name}`}
                        checked={isSelected}
                        onChange={() => onToggleSelect(item.id)}
                        className="h-4 w-4 rounded border-slate-300 text-[#0A2558] focus:ring-[#0A2558]"
                      />
                    </td>

                    {/* SKU */}
                    <td className="px-3 py-3.5">
                      <span className="inline-block rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1 font-mono text-[11px] font-bold tracking-tight text-blue-700">
                        {item.sku}
                      </span>
                    </td>

                    {/* Product Name & Brand */}
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-3">
                        <ProductThumbnail src={item.image} alt={item.name} />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-[#0A2558]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] font-medium text-slate-500">
                            Merek: {item.brand} • {item.model}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="px-3 py-3.5">
                      <span className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1 text-[11.5px] font-semibold text-slate-700">
                        {item.category}
                      </span>
                    </td>

                    {/* Harga Beli */}
                    <td className="px-3 py-3.5 text-right font-mono text-[12.5px] font-medium text-slate-600">
                      {formatRupiah(item.purchasePrice)}
                    </td>

                    {/* Harga Jual */}
                    <td className="px-3 py-3.5 text-right font-mono text-[13px] font-extrabold text-[#0A2558]">
                      {formatRupiah(item.sellingPrice)}
                    </td>

                    {/* Margin */}
                    <td className="px-3 py-3.5 text-center">
                      <span className="inline-flex rounded-md bg-emerald-50 px-2 py-1 font-mono text-[11.5px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                        {marginLabel}
                      </span>
                    </td>

                    {/* Stok */}
                    <td className="px-3 py-3.5 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold",
                          status === "Aman" &&
                            "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80",
                          status === "Menipis" &&
                            "bg-blue-50 text-blue-700 ring-1 ring-blue-200/80",
                          status === "Habis" &&
                            "bg-rose-50 text-rose-700 ring-1 ring-rose-200/80"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            status === "Aman" && "bg-emerald-500",
                            status === "Menipis" && "bg-blue-600",
                            status === "Habis" && "bg-rose-600"
                          )}
                        />
                        {item.stock} Unit ({status})
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1 opacity-85 transition-opacity group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          title="Edit barang"
                          aria-label={`Edit ${item.name}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-[#0A2558]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          title="Hapus barang"
                          aria-label={`Hapus ${item.name}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 text-[12.5px] text-slate-600 sm:flex-row">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            Menampilkan{" "}
            <strong className="font-bold text-[#0A2558]">
              {startIndex}-{endIndex}
            </strong>{" "}
            dari{" "}
            <strong className="font-bold text-[#0A2558]">
              {formatNumber(totalCatalogCount)}
            </strong>{" "}
            barang inventaris
            {totalFilteredCount !== totalCatalogCount && (
              <span className="ml-1 text-slate-400">
                ({totalFilteredCount} item di katalog aktif)
              </span>
            )}
          </span>
          <span className="hidden text-slate-300 sm:inline">•</span>
          <label className="inline-flex items-center gap-1.5">
            <span>Tampilkan</span>
            <select
              aria-label="Jumlah baris per halaman"
              value={rowsPerPage}
              onChange={(e) => onRowsPerPageChange(Number(e.target.value))}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[12px] font-bold text-[#0A2558] focus:border-[#0A2558] focus:outline-none"
            >
              <option value={6}>6</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
            <span>per halaman</span>
          </label>
        </div>

        {/* Page Buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            aria-label="Halaman sebelumnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          {pageNumbers.map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              className={cn(
                "flex h-8 min-w-8 items-center justify-center rounded-lg px-2.5 text-[12px] font-bold transition-colors",
                currentPage === pageNum
                  ? "bg-[#0A2558] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
              )}
            >
              {pageNum}
            </button>
          ))}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            aria-label="Halaman berikutnya"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
