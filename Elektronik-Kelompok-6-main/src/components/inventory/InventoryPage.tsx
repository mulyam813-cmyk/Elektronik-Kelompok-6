"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { INITIAL_PRODUCTS, INVENTORY_BASELINE } from "@/data/mockData";
import type { InventoryProduct, StockActivityLog } from "@/types/inventory";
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
  products: InventoryProduct[];
  stockLogs: StockActivityLog[];
  externalStockFilter: "Semua" | "Aman" | "Menipis" | "Habis";
  onChangeExternalStockFilter: (
    val: "Semua" | "Aman" | "Menipis" | "Habis"
  ) => void;
  onAddProduct: (data: Omit<InventoryProduct, "id">) => void;
  onUpdateProduct: (id: string, data: Omit<InventoryProduct, "id">) => void;
  onDeleteProducts: (ids: string[]) => void;
  onImportProducts: (rows: Array<Omit<InventoryProduct, "id">>) => void;
  onNotify: (
    type: "success" | "info" | "warning" | "error",
    title: string,
    description?: string
  ) => void;
}

const INITIAL_STATS = (() => {
  const initialValue = (INITIAL_PRODUCTS as InventoryProduct[]).reduce(
    (sum, p) => sum + p.purchasePrice * p.stock,
    0
  );
  const initialLow = (INITIAL_PRODUCTS as InventoryProduct[]).filter(
    (p) => getStockStatus(p.stock) === "Menipis"
  ).length;
  const initialOut = (INITIAL_PRODUCTS as InventoryProduct[]).filter(
    (p) => getStockStatus(p.stock) === "Habis"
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
  stockLogs,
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
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [barcodeMode, setBarcodeMode] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [lastSyncLabel, setLastSyncLabel] = useState("Baru Saja");
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<InventoryProduct | null>(
    null
  );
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
      (sum, p) => sum + p.purchasePrice * p.stock,
      0
    );
    const currentLow = products.filter(
      (p) => getStockStatus(p.stock) === "Menipis"
    ).length;
    const currentOut = products.filter(
      (p) => getStockStatus(p.stock) === "Habis"
    ).length;

    const deltaCount = products.length - INITIAL_STATS.count;
    const totalSku = Math.max(
      products.length,
      INVENTORY_BASELINE.totalSku + deltaCount
    );
    const totalValue = Math.max(
      0,
      INVENTORY_BASELINE.totalInventoryValue + (currentValue - INITIAL_STATS.value)
    );
    const lowStock = Math.max(
      0,
      INVENTORY_BASELINE.lowStockCount + (currentLow - INITIAL_STATS.low)
    );
    const outOfStock = Math.max(
      0,
      INVENTORY_BASELINE.outOfStockCount + (currentOut - INITIAL_STATS.out)
    );
    const optimal = Math.max(0, totalSku - lowStock - outOfStock);
    const newItemsThisMonth = Math.max(
      0,
      INVENTORY_BASELINE.newItemsThisMonth + Math.max(0, deltaCount)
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
      if (selectedCategory !== "Semua" && item.category !== selectedCategory) {
        return false;
      }
      if (externalStockFilter !== "Semua") {
        const status = getStockStatus(item.stock);
        if (status !== externalStockFilter) return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.model.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory, externalStockFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / rowsPerPage));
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
    }, 550);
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
        name: "LG OLED Evo 65 Inch 4K Smart TV",
        brand: "LG Electronics",
        model: "Model OLED65C4PSA",
        category: "Televisi",
        purchasePrice: 18900000,
        sellingPrice: 22499000,
        stock: 5,
        image: "/products/lg-tv.jpg",
        warranty: "2 Tahun Resmi LG",
      },
      {
        sku: `SKU-SA-DISP-${Math.floor(10 + Math.random() * 89)}`,
        name: "Miyako Dispenser Galon Bawah Hot & Cold",
        brand: "Miyako",
        model: "WDP-300",
        category: "Small Appliances",
        purchasePrice: 680000,
        sellingPrice: 890000,
        stock: 12,
        image: "/products/rice-cooker.svg",
        warranty: "1 Tahun Resmi Miyako",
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
        onSync={handleSync}
      />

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
        selectedCategory={selectedCategory}
        onCategoryChange={(cat) => {
          setSelectedCategory(cat);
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
          searchQuery || selectedCategory !== "Semua" || externalStockFilter !== "Semua"
            ? filteredProducts.length
            : kpi.totalSku
        }
        totalFilteredCount={filteredProducts.length}
        currentPage={safePage}
        rowsPerPage={rowsPerPage}
        totalPages={totalPages}
        selectedIds={selectedIds}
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
          setDeleteTarget({ ids: [item.id], label: item.name })
        }
        onResetFilters={() => {
          setSearchQuery("");
          setSelectedCategory("Semua");
          onChangeExternalStockFilter("Semua");
          setCurrentPage(1);
        }}
      />

      {/* Bottom Info Banner */}
      <FooterBanner
        onOpenGuide={() => setInfoModalMode("guide")}
        onOpenLogs={() => setInfoModalMode("logs")}
      />

      {/* Add / Edit Modal */}
      <ModalForm
        open={formOpen}
        editingProduct={editingProduct}
        existingSkus={products.map((p) => p.sku)}
        onSave={(data, editingId) => {
          if (editingId) {
            onUpdateProduct(editingId, data);
          } else {
            onAddProduct(data);
          }
        }}
        onClose={() => setFormOpen(false)}
      />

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
