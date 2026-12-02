"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { INITIAL_PRODUCTS, INVENTORY_BASELINE } from "@/data/mockData";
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
  onAddProduct: (data: Omit<Produk, "id" | "nama_kategori">) => boolean;
  onUpdateProduct: (
    id: string,
    data: Omit<Produk, "id" | "nama_kategori">
  ) => boolean;
  onDeleteProducts: (ids: string[]) => void;
  onImportProducts: (rows: Array<Omit<Produk, "id" | "nama_kategori">>) => void;
  onNotify: (
    type: "success" | "info" | "warning" | "error",
    title: string,
    description?: string
  ) => void;
}

const INITIAL_STATS = (() => {
  const initialValue = (INITIAL_PRODUCTS as Produk[]).reduce(
    (sum, p) => sum + p.harga_beli * p.stok,
    0
  );
  const initialLow = (INITIAL_PRODUCTS as Produk[]).filter(
    (p) => getStockStatus(p.stok) === "Menipis"
  ).length;
  const initialOut = (INITIAL_PRODUCTS as Produk[]).filter(
    (p) => getStockStatus(p.stok) === "Habis"
  ).length;
  return {
    count: INITIAL_PRODUCTS.length,
    value: initialValue,
    low: initialLow,
    out: initialOut,
  };
})();

export function InventoryPage({
  products,
  categories,
  stockLogs,
  canManage,
  externalStockFilter,
  onChangeExternalStockFilter,
  onAddProduct,
  onUpdateProduct,
  onDeleteProducts,
  onImportProducts,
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

  // Live KPI computation anchored to baseline metrics
  const kpi = useMemo(() => {
    const currentValue = products.reduce(
      (sum, p) => sum + p.harga_beli * p.stok,
      0
    );
    const currentLow = products.filter(
      (p) => getStockStatus(p.stok) === "Menipis"
    ).length;
    const currentOut = products.filter(
      (p) => getStockStatus(p.stok) === "Habis"
    ).length;

    const deltaCount = products.length - INITIAL_STATS.count;
    const totalSku = Math.max(
      products.length,
      INVENTORY_BASELINE.total_sku + deltaCount
    );
    const totalValue = Math.max(
      0,
      INVENTORY_BASELINE.total_nilai_inventaris +
        (currentValue - INITIAL_STATS.value)
    );
    const lowStock = Math.max(
      0,
      INVENTORY_BASELINE.jumlah_stok_menipis + (currentLow - INITIAL_STATS.low)
    );
    const outOfStock = Math.max(
      0,
      INVENTORY_BASELINE.jumlah_stok_habis + (currentOut - INITIAL_STATS.out)
    );
    const optimal = Math.max(0, totalSku - lowStock - outOfStock);
    const newItemsThisMonth = Math.max(
      0,
      INVENTORY_BASELINE.item_baru_bulan_ini + Math.max(0, deltaCount)
    );

    return {
      totalSku,
      totalValue,
      lowStock,
      outOfStock,
      optimal,
      newItemsThisMonth,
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

  const handleSync = () => {
    if (isSyncing) return;
    setIsSyncing(true);
    window.setTimeout(() => {
      setIsSyncing(false);
      setLastSyncLabel("Baru Saja");
      onNotify(
        "success",
        "Sinkronisasi Inventaris Selesai",
        "Data stok Gudang Sentral & Terminal MM-01 telah diperbarui."
      );
    }, 500);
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
        kategori_id: 1,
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
        kategori_id: 6,
        harga_beli: 680000,
        harga: 890000,
        stok: 12,
        gambar_produk: "/products/rice-cooker.svg",
        garansi: "1 Tahun Resmi Miyako",
        deskripsi: "Dispenser galon bawah praktis dengan tangki stainless steel.",
      },
    ]);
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
          Anda masuk sebagai <strong>Kasir</strong>. Halaman ini menampilkan stok secara <em>read-only</em> (penambahan, edit, dan penghapusan produk hanya tersedia untuk <strong>Admin</strong>).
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
        totalCatalogCount={
          searchQuery ||
          selectedCategoryId !== "semua" ||
          externalStockFilter !== "Semua"
            ? filteredProducts.length
            : kpi.totalSku
        }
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
