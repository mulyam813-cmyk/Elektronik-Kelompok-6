"use client";

import { useState, useEffect, useMemo, useRef, type FormEvent } from "react";
import { X, PackagePlus, Tags, Trash2, Plus } from "lucide-react";
import type { Kategori, LogStok, Produk } from "@/types/inventory";
import { exportInventoryToCsv, getStockStatus } from "@/utils/formatters";
import { InventoryHeader } from "./InventoryHeader";
import { StatCards } from "./StatCards";
import { FilterToolbar } from "./FilterToolbar";
import { DataTable } from "./DataTable";
import { ModalForm } from "./ModalForm";
import { FooterBanner } from "./FooterBanner";
import {
  DeleteConfirmModal,
  ImportExcelModal,
  PrintLabelModal,
  InventoryInfoModal,
} from "./InventoryModals";

interface InventoryPageProps {
  products: Produk[];
  categories: Kategori[];
  stockLogs: LogStok[];
  canManage: boolean;
  externalStockFilter: "Semua" | "Aman" | "Menipis" | "Habis";
  onChangeExternalStockFilter: (
    val: "Semua" | "Aman" | "Menipis" | "Habis"
  ) => void;
  onAddProduct: (
    data: Omit<Produk, "id" | "nama_kategori">
  ) => Promise<boolean>;
  onUpdateProduct: (
    id: string,
    data: Omit<Produk, "id" | "nama_kategori">
  ) => Promise<boolean>;
  onRestockProduct: (product: Produk, jumlahTambah: number) => Promise<boolean>;
  onDeleteProducts: (ids: string[]) => void;
  onImportProducts: (rows: Array<Omit<Produk, "id" | "nama_kategori">>) => void;
  onAddCategory: (namaKategori: string) => Promise<boolean>;
  onDeleteCategory: (id: number, namaKategori: string) => Promise<void>;
  onRefreshData?: () => Promise<void>;
  onNotify: (
    type: "success" | "info" | "warning" | "error",
    title: string,
    description?: string
  ) => void;
}

export function InventoryPage({
  products,
  categories,
  stockLogs,
  canManage,
  externalStockFilter,
  onChangeExternalStockFilter,
  onAddProduct,
  onUpdateProduct,
  onRestockProduct,
  onDeleteProducts,
  onImportProducts,
  onAddCategory,
  onDeleteCategory,
  onRefreshData,
  onNotify,
}: InventoryPageProps) {
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("semua");
  const [barcodeMode, setBarcodeMode] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [lastSyncLabel, setLastSyncLabel] = useState("Baru Saja");
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Produk | null>(null);
  const [restockTarget, setRestockTarget] = useState<Produk | null>(null);
  const [restockQty, setRestockQty] = useState("5");
  const [isRestocking, setIsRestocking] = useState(false);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<{
    ids: string[];
    label: string;
  } | null>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [infoModalMode, setInfoModalMode] = useState<"guide" | "logs" | null>(
    null
  );

  // Keyboard shortcuts: Ctrl+F (instant search), Ctrl+B (barcode mode)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setBarcodeMode((prev) => {
          const next = !prev;
          onNotify(
            "info",
            next ? "Mode Scan Barcode Aktif" : "Mode Pencarian Standar",
            next
              ? "Arahkan scanner ke barcode SKU barang."
              : "Pencarian teks reguler diaktifkan."
          );
          return next;
        });
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onNotify]);

  // Live KPI computation 100% langsung dari data Supabase `produk`
  const kpi = useMemo(() => {
    const totalSku = products.length;
    const totalValue = products.reduce(
      (sum, p) => sum + p.harga_beli * p.stok,
      0
    );
    const lowStock = products.filter(
      (p) => getStockStatus(p.stok) === "Menipis"
    ).length;
    const outOfStock = products.filter(
      (p) => getStockStatus(p.stok) === "Habis"
    ).length;
    const optimal = Math.max(0, totalSku - lowStock - outOfStock);

    return {
      totalSku,
      totalValue,
      lowStock,
      outOfStock,
      optimal,
      newItemsThisMonth: totalSku,
    };
  }, [products]);

  // Filtering
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      if (
        selectedCategoryId !== "semua" &&
        String(item.kategori_id) !== selectedCategoryId
      ) {
        return false;
      }
      if (externalStockFilter !== "Semua") {
        const status = getStockStatus(item.stok);
        if (status !== externalStockFilter) return false;
      }
      if (!q) return true;
      return (
        item.nama_produk.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.merek.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.nama_kategori.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategoryId, externalStockFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / rowsPerPage)
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * rowsPerPage;
    return filteredProducts.slice(start, start + rowsPerPage);
  }, [filteredProducts, safePage, rowsPerPage]);

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllPage = (pageIds: string[]) => {
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await onRefreshData?.();
      setLastSyncLabel("Baru Saja");
      onNotify(
        "success",
        "Sinkronisasi Supabase Selesai",
        "Data stok terbaru dari database Supabase telah dimuat."
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportCsv = () => {
    const targetList =
      selectedIds.length > 0
        ? products.filter((p) => selectedIds.includes(p.id))
        : filteredProducts;
    exportInventoryToCsv(targetList, "katalog-inventaris-mega-mulya.csv");
    onNotify(
      "success",
      "Export CSV Berhasil",
      `${targetList.length} data barang berhasil diunduh ke berkas CSV.`
    );
  };

  const handleImportSampleBatch = () => {
    onImportProducts([
      {
        sku: `SKU-TV-65LG-${Math.floor(10 + Math.random() * 89)}`,
        nama_produk: "LG OLED Evo 65 Inch 4K Smart TV",
        merek: "LG Electronics",
        model: "Model OLED65C4PSA",
        kategori_id: categories[0]?.id ?? 1,
        harga_beli: 18900000,
        harga: 22499000,
        stok: 5,
        gambar_produk: "/products/lg-tv.jpg",
        garansi: "2 Tahun Resmi LG",
        deskripsi: "Panel OLED Evo 4K dengan kontras sempurna dan Dolby Vision.",
      },
      {
        sku: `SKU-SA-DISP-${Math.floor(10 + Math.random() * 89)}`,
        nama_produk: "Miyako Dispenser Galon Bawah Hot & Cold",
        merek: "Miyako",
        model: "WDP-300",
        kategori_id: categories[categories.length - 1]?.id ?? 6,
        harga_beli: 680000,
        harga: 890000,
        stok: 12,
        gambar_produk: "/products/rice-cooker.svg",
        garansi: "1 Tahun Resmi Miyako",
        deskripsi: "Dispenser galon bawah praktis dengan tangki stainless steel.",
      },
    ]);
  };

  const handleRestockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!restockTarget) return;
    const qty = Math.floor(Number(restockQty) || 0);
    if (qty <= 0) {
      onNotify("error", "Jumlah Tidak Valid", "Jumlah restok harus lebih dari 0.");
      return;
    }
    setIsRestocking(true);
    const ok = await onRestockProduct(restockTarget, qty);
    setIsRestocking(false);
    if (ok) {
      setRestockTarget(null);
      setRestockQty("5");
    }
  };

  const handleAddCategorySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setIsSavingCategory(true);
    const ok = await onAddCategory(newCategoryName.trim());
    setIsSavingCategory(false);
    if (ok) {
      setNewCategoryName("");
    }
  };

  const labelPreviewProducts = useMemo(() => {
    if (selectedIds.length > 0) {
      return products.filter((p) => selectedIds.includes(p.id));
    }
    return filteredProducts;
  }, [products, filteredProducts, selectedIds]);

  return (
    <div className="space-y-5">
      {/* Page Header & Stock Health */}
      <InventoryHeader
        totalSku={kpi.totalSku}
        optimalCount={kpi.optimal}
        lastSyncLabel={lastSyncLabel}
        isSyncing={isSyncing}
        canManage={canManage}
        onSync={handleSync}
      />

      {!canManage && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-[12.5px] font-medium text-[#0A2558]">
          Anda masuk sebagai <strong>Kasir</strong>. Halaman ini menampilkan stok secara <em>read-only</em> (penambahan, restok, edit, dan penghapusan produk hanya tersedia untuk <strong>Admin</strong>).
        </div>
      )}

      {/* 4 KPI Cards */}
      <StatCards
        totalSku={kpi.totalSku}
        newItemsThisMonth={kpi.newItemsThisMonth}
        totalInventoryValue={kpi.totalValue}
        lowStockCount={kpi.lowStock}
        outOfStockCount={kpi.outOfStock}
        activeStockFilter={externalStockFilter}
        onFilterByStockStatus={(status) => {
          onChangeExternalStockFilter(status);
          setCurrentPage(1);
        }}
      />

      {/* Filter Toolbar & Action Buttons */}
      <FilterToolbar
        searchInputRef={searchInputRef}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        onCategoryChange={(catId) => {
          setSelectedCategoryId(catId);
          setCurrentPage(1);
        }}
        selectedStockStatus={externalStockFilter}
        onStockStatusChange={(st) => {
          onChangeExternalStockFilter(st);
          setCurrentPage(1);
        }}
        barcodeMode={barcodeMode}
        onToggleBarcodeMode={() => {
          setBarcodeMode((prev) => !prev);
          searchInputRef.current?.focus();
        }}
        canManage={canManage}
        selectedCount={selectedIds.length}
        onBulkDelete={() =>
          setDeleteTarget({
            ids: selectedIds,
            label: `${selectedIds.length} item terpilih`,
          })
        }
        onClearSelection={() => setSelectedIds([])}
        onManageCategories={() => setCategoryModalOpen(true)}
        onImportExcel={() => setImportModalOpen(true)}
        onExportCsv={handleExportCsv}
        onPrintLabels={() => setPrintModalOpen(true)}
        onAddNew={() => {
          setEditingProduct(null);
          setFormOpen(true);
        }}
      />

      {/* Data Table */}
      <DataTable
        items={paginatedItems}
        totalCatalogCount={products.length}
        totalFilteredCount={filteredProducts.length}
        currentPage={safePage}
        rowsPerPage={rowsPerPage}
        totalPages={totalPages}
        selectedIds={selectedIds}
        canManage={canManage}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAllPage={handleToggleSelectAllPage}
        onPageChange={(page) => setCurrentPage(page)}
        onRowsPerPageChange={(rows) => {
          setRowsPerPage(rows);
          setCurrentPage(1);
        }}
        onRestock={(item) => {
          setRestockTarget(item);
          setRestockQty("5");
        }}
        onEdit={(item) => {
          setEditingProduct(item);
          setFormOpen(true);
        }}
        onDelete={(item) =>
          setDeleteTarget({ ids: [item.id], label: item.nama_produk })
        }
        onResetFilters={() => {
          setSearchQuery("");
          setSelectedCategoryId("semua");
          onChangeExternalStockFilter("Semua");
          setCurrentPage(1);
        }}
      />

      {/* Bottom Info Banner */}
      <FooterBanner
        onOpenGuide={() => setInfoModalMode("guide")}
        onOpenLogs={() => setInfoModalMode("logs")}
      />

      {/* Add / Edit Modal (Admin only) */}
      {canManage && (
        <ModalForm
          open={formOpen}
          editingProduct={editingProduct}
          categories={categories}
          existingSkus={products.map((p) => p.sku)}
          onSave={(data, editingId) => {
            if (editingId) {
              return onUpdateProduct(editingId, data);
            }
            return onAddProduct(data);
          }}
          onClose={() => setFormOpen(false)}
        />
      )}

      {/* Quick Restock Modal */}
      {restockTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <PackagePlus className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#0A2558]">
                    Restok Cepat ke Supabase
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    {restockTarget.sku} • Stok saat ini: {restockTarget.stok} unit
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRestockTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleRestockSubmit} className="space-y-4 p-5">
              <p className="text-[13px] font-bold text-[#0A2558]">
                {restockTarget.nama_produk}
              </p>

              <div>
                <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                  Jumlah Penambahan Stok (Unit)
                </label>
                <input
                  name="jumlah_tambah"
                  type="number"
                  min={1}
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[14px] font-bold text-[#0A2558] focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[5, 10, 20, 50].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRestockQty(String(n))}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11.5px] font-bold text-slate-700 hover:border-[#0A2558]"
                    >
                      +{n} Unit
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5">
                <button
                  type="button"
                  onClick={() => setRestockTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isRestocking}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-[12.5px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isRestocking ? "Menyimpan..." : "Simpan Restok"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Categories Modal (CRUD Supabase `kategori`) */}
      {categoryModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
                  <Tags className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#0A2558]">
                    Kelola Kategori Produk (Supabase)
                  </h3>
                  <p className="text-[11.5px] text-slate-500">
                    Tambah atau hapus kategori di tabel <code className="font-mono">kategori</code>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCategoryModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <form onSubmit={handleAddCategorySubmit} className="flex gap-2">
                <input
                  name="nama_kategori"
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Contoh: Laptop / Smartphone"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isSavingCategory || !newCategoryName.trim()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0A2558] px-3.5 py-2 text-[12.5px] font-bold text-white hover:bg-blue-900 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  Tambah
                </button>
              </form>

              <div className="pos-scroll max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                {categories.map((cat) => {
                  const usedCount = products.filter(
                    (p) => p.kategori_id === cat.id
                  ).length;
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-[13px]"
                    >
                      <div>
                        <p className="font-bold text-[#0A2558]">
                          {cat.nama_kategori}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          ID #{cat.id} • {usedCount} produk
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={usedCount > 0}
                        title={
                          usedCount > 0
                            ? "Tidak bisa dihapus karena masih dipakai produk"
                            : "Hapus kategori"
                        }
                        onClick={() => onDeleteCategory(cat.id, cat.nama_kategori)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        targetLabel={deleteTarget?.label ?? ""}
        count={deleteTarget?.ids.length ?? 1}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteProducts(deleteTarget.ids);
            setSelectedIds((prev) =>
              prev.filter((id) => !deleteTarget.ids.includes(id))
            );
          }
        }}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Import Modal */}
      <ImportExcelModal
        open={importModalOpen}
        categories={categories}
        onImportSampleBatch={handleImportSampleBatch}
        onImportCsvRows={onImportProducts}
        onClose={() => setImportModalOpen(false)}
      />

      {/* Print Labels Modal */}
      <PrintLabelModal
        open={printModalOpen}
        products={labelPreviewProducts}
        onPrintDone={() =>
          onNotify(
            "success",
            "Label Barcode Dikirim ke Printer",
            `${Math.min(6, labelPreviewProducts.length)} label rak siap dicetak.`
          )
        }
        onClose={() => setPrintModalOpen(false)}
      />

      {/* Guide / Logs Modal */}
      <InventoryInfoModal
        mode={infoModalMode}
        logs={stockLogs}
        onClose={() => setInfoModalMode(null)}
      />
    </div>
  );
}
