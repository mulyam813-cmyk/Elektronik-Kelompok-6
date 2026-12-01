"use client";

import { useState, useRef, useEffect, type RefObject } from "react";
import {
  ScanBarcode,
  X,
  ScanLine,
  SlidersHorizontal,
  Check,
} from "lucide-react";
import { CATEGORY_TABS } from "@/data/posData";
import type { ProductCategory, SortOption } from "@/types/pos";
import { cn } from "@/lib/utils";

interface SearchAndFilterBarProps {
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCategory: ProductCategory;
  onCategoryChange: (cat: ProductCategory) => void;
  onAutoScan: () => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  onlyInStock: boolean;
  onToggleOnlyInStock: () => void;
}

const SORT_LABELS: Array<{ id: SortOption; label: string }> = [
  { id: "default", label: "Urutan Default" },
  { id: "price-asc", label: "Harga Terendah" },
  { id: "price-desc", label: "Harga Tertinggi" },
  { id: "stock-asc", label: "Stok Paling Menipis" },
];

export function SearchAndFilterBar({
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onAutoScan,
  sortBy,
  onSortChange,
  onlyInStock,
  onToggleOnlyInStock,
}: SearchAndFilterBarProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const hasActiveFilter = sortBy !== "default" || onlyInStock;

  return (
    <div className="space-y-2.5">
      {/* Search Bar Row */}
      <div className="flex items-center gap-2">
        <div className="relative flex flex-1 items-center">
          <ScanBarcode
            className="pointer-events-none absolute left-3.5 h-[18px] w-[18px] text-[#163A70]"
            strokeWidth={2}
          />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari nama produk / scan barcode [F2]..."
            aria-label="Cari nama produk atau scan barcode"
            className="h-11 w-full rounded-xl border border-[#163A70]/35 bg-white pl-10 pr-9 text-[13px] font-medium text-[#0F2240] placeholder:text-slate-400 focus:border-[#163A70] focus:ring-2 focus:ring-[#163A70]/15 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                searchInputRef.current?.focus();
              }}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Scan Otomatis CTA */}
        <button
          type="button"
          onClick={onAutoScan}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[#163A70] px-4 text-[12.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1E40AF]"
        >
          <ScanLine className="h-4 w-4" />
          <span className="hidden sm:inline">Scan Otomatis</span>
        </button>

        {/* Filter Popover Button */}
        <div className="relative" ref={filterRef}>
          <button
            type="button"
            onClick={() => setFilterOpen((p) => !p)}
            aria-label="Filter dan urutkan katalog"
            className={cn(
              "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors",
              hasActiveFilter
                ? "border-[#163A70] bg-[#EEF3FB] text-[#163A70]"
                : "border-[#E2E8F0] bg-white text-slate-600 hover:bg-slate-50 hover:text-[#163A70]"
            )}
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" />
            {hasActiveFilter && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#1D4ED8]" />
            )}
          </button>

          {filterOpen && (
            <div className="absolute right-0 top-12 z-30 w-60 rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-xl">
              <p className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Urutkan Katalog
              </p>
              <div className="space-y-1">
                {SORT_LABELS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSortChange(opt.id);
                      setFilterOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors",
                      sortBy === opt.id
                        ? "bg-[#EEF3FB] font-semibold text-[#163A70]"
                        : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <span>{opt.label}</span>
                    {sortBy === opt.id && <Check className="h-3.5 w-3.5" />}
                  </button>
                ))}
              </div>
              <div className="mt-2.5 border-t border-slate-100 pt-2.5">
                <label className="flex cursor-pointer items-center gap-2 text-[12px] font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={onlyInStock}
                    onChange={onToggleOnlyInStock}
                    className="h-4 w-4 rounded border-slate-300 accent-[#163A70]"
                  />
                  <span>Tampilkan stok tersedia saja</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Category Pill Tabs */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
        {CATEGORY_TABS.map((tab) => {
          const isActive = selectedCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onCategoryChange(tab.id)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all duration-150",
                isActive
                  ? "bg-[#163A70] text-white shadow-sm shadow-[#163A70]/20"
                  : "border border-[#E2E8F0] bg-white text-slate-600 hover:border-[#163A70]/30 hover:text-[#163A70]"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
