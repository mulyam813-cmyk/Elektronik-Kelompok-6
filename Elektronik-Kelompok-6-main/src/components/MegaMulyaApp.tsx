"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  INITIAL_CUSTOMERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOS,
  INITIAL_SALES_HISTORY,
  INITIAL_STOCK_LOGS,
} from "@/data/mockData";
import type {
  AppToast,
  CustomerProfile,
  InventoryProduct,
  NavMenuId,
  PaymentMethodType,
  PosCartItem,
  PromoItem,
  SalesTransaction,
  StockActivityLog,
} from "@/types/inventory";
import { formatShortTimeWib, getStockStatus } from "@/utils/formatters";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { InventoryPage } from "@/components/inventory/InventoryPage";
import { PosQuickPage } from "@/components/pos/PosQuickPage";
import { CheckoutPage } from "@/components/checkout/CheckoutPage";
import { SalesHistoryPage } from "@/components/history/SalesHistoryPage";
import { SettingsReportPage } from "@/components/settings/SettingsReportPage";
import { ToastContainer } from "@/components/pos/ToastContainer";

export function MegaMulyaApp() {
  const router = useRouter();

  // Real-time clock
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Navigation — Inventory / Kelola Barang is the default landing page
  const [activeMenu, setActiveMenu] = useState<NavMenuId>("inventory");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Shared Inventory, POS Cart, Sales History & Stock Logs state
  const [products, setProducts] = useState<InventoryProduct[]>(
    INITIAL_PRODUCTS as InventoryProduct[]
  );
  const [stockFilter, setStockFilter] = useState<
    "Semua" | "Aman" | "Menipis" | "Habis"
  >("Semua");

  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerProfile>(
    INITIAL_CUSTOMERS[0] as CustomerProfile
  );
  const [selectedPromo, setSelectedPromo] = useState<PromoItem>(
    INITIAL_PROMOS[0] as PromoItem
  );

  const [salesHistory, setSalesHistory] = useState<SalesTransaction[]>(
    INITIAL_SALES_HISTORY as SalesTransaction[]
  );
  const [stockLogs, setStockLogs] = useState<StockActivityLog[]>(
    INITIAL_STOCK_LOGS as StockActivityLog[]
  );
  const [invoiceSeq, setInvoiceSeq] = useState(43);

  // Toasts
  const [toasts, setToasts] = useState<AppToast[]>([]);

  const pushToast = useCallback(
    (type: AppToast["type"], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendLog = useCallback(
    (entry: Omit<StockActivityLog, "id" | "timestamp">) => {
      setStockLogs((prev) => [
        {
          id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          timestamp: formatShortTimeWib(new Date()),
          ...entry,
        },
        ...prev,
      ]);
    },
    []
  );

  // Inventory CRUD
  const handleAddProduct = useCallback(
    (data: Omit<InventoryProduct, "id">) => {
      const newProduct: InventoryProduct = {
        id: `prod-${Date.now()}`,
        ...data,
      };
      setProducts((prev) => [newProduct, ...prev]);
      appendLog({
        sku: data.sku,
        productName: data.name,
        action: "Barang Baru Ditambahkan",
        detail: `Stok awal ${data.stock} unit • Harga jual Rp ${data.sellingPrice.toLocaleString("id-ID")}`,
        actor: "Ahmad Subagyo",
        type: "add",
      });
      pushToast(
        "success",
        "Barang Berhasil Ditambahkan",
        `${data.name} (${data.sku}) masuk ke katalog.`
      );
    },
    [appendLog, pushToast]
  );

  const handleUpdateProduct = useCallback(
    (id: string, data: Omit<InventoryProduct, "id">) => {
      setProducts((prev) =>
        prev.map((item) => (item.id === id ? { id, ...data } : item))
      );
      appendLog({
        sku: data.sku,
        productName: data.name,
        action: "Data Barang Diperbarui",
        detail: `Stok kini ${data.stock} unit • Harga jual Rp ${data.sellingPrice.toLocaleString("id-ID")}`,
        actor: "Ahmad Subagyo",
        type: "edit",
      });
      pushToast(
        "success",
        "Perubahan Disimpan",
        `${data.name} (${data.sku}) telah diperbarui.`
      );
    },
    [appendLog, pushToast]
  );

  const handleDeleteProducts = useCallback(
    (ids: string[]) => {
      const removed = products.filter((p) => ids.includes(p.id));
      setProducts((prev) => prev.filter((p) => !ids.includes(p.id)));
      setCart((prev) => prev.filter((c) => !ids.includes(c.productId)));

      if (removed.length > 0) {
        appendLog({
          sku: removed.length === 1 ? removed[0].sku : `${removed.length} SKU`,
          productName:
            removed.length === 1
              ? removed[0].name
              : `${removed.length} Barang Terpilih`,
          action: "Hapus Barang",
          detail: "Dihapus dari daftar inventaris aktif",
          actor: "Ahmad Subagyo",
          type: "delete",
        });
      }
      pushToast(
        "info",
        "Barang Dihapus",
        `${ids.length} item berhasil dihapus dari inventaris.`
      );
    },
    [products, appendLog, pushToast]
  );

  const handleImportProducts = useCallback(
    (rows: Array<Omit<InventoryProduct, "id">>) => {
      const created = rows.map((row, idx) => ({
        id: `prod-imp-${Date.now()}-${idx}`,
        ...row,
      }));
      setProducts((prev) => [...created, ...prev]);
      appendLog({
        sku: "BATCH-CSV",
        productName: `${created.length} Item Impor`,
        action: "Import Massal",
        detail: `Berhasil mengimpor ${created.length} produk ke inventaris`,
        actor: "Super Admin",
        type: "restock",
      });
      pushToast(
        "success",
        "Import Data Berhasil",
        `${created.length} produk ditambahkan ke tabel inventaris.`
      );
    },
    [appendLog, pushToast]
  );

  // POS Cart Handlers
  const handleAddToCart = useCallback(
    (product: InventoryProduct) => {
      if (product.stock <= 0) {
        pushToast("error", "Stok Habis", `${product.name} tidak tersedia.`);
        return;
      }
      const existing = cart.find((c) => c.productId === product.id);
      if (existing && existing.qty >= product.stock) {
        pushToast(
          "warning",
          "Batas Stok Tercapai",
          `Stok ${product.sku} hanya tersisa ${product.stock} unit.`
        );
        return;
      }
      setCart((prev) => {
        const found = prev.find((c) => c.productId === product.id);
        if (found) {
          return prev.map((c) =>
            c.productId === product.id ? { ...c, qty: c.qty + 1 } : c
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            brand: product.brand,
            price: product.sellingPrice,
            qty: 1,
          },
        ];
      });
    },
    [cart, pushToast]
  );

  const handleUpdateCartQty = useCallback(
    (productId: string, delta: number) => {
      const product = products.find((p) => p.id === productId);
      const existing = cart.find((c) => c.productId === productId);
      if (!existing) return;

      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        setCart((prev) => prev.filter((c) => c.productId !== productId));
        return;
      }
      if (product && nextQty > product.stock) {
        pushToast(
          "warning",
          "Melebihi Stok Gudang",
          `Maksimal ${product.stock} unit untuk ${product.sku}.`
        );
        return;
      }
      setCart((prev) =>
        prev.map((c) =>
          c.productId === productId ? { ...c, qty: nextQty } : c
        )
      );
    },
    [cart, products, pushToast]
  );

  const handleRemoveFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  }, []);

  // Complete checkout -> deduct inventory stock & record sales history
  const handleCompleteTransaction = useCallback(
    (
      paymentMethod: PaymentMethodType,
      amountPaid: number
    ): SalesTransaction | null => {
      if (cart.length === 0) return null;

      const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
      const discount = Math.min(selectedPromo.amount, subtotal);
      const tax = Math.round(Math.max(0, subtotal - discount) * 0.11);
      const total = Math.max(0, subtotal - discount) + tax;
      const change = Math.max(0, amountPaid - total);

      const invNo = `INV-MM01-20250524-${String(invoiceSeq).padStart(4, "0")}`;
      const nowDate = new Date();
      const completedAt = `24 Mei 2025 • ${formatShortTimeWib(nowDate)}`;

      const newTrx: SalesTransaction = {
        id: `trx-${Date.now()}`,
        invoiceNo: invNo,
        customerName: selectedCustomer.name,
        customerTier: selectedCustomer.tier,
        items: cart.map((c) => ({
          productId: c.productId,
          sku: c.sku,
          name: c.name,
          price: c.price,
          qty: c.qty,
        })),
        subtotal,
        discount,
        tax,
        total,
        paymentMethod,
        amountPaid,
        change,
        cashierName: "Ahmad Subagyo",
        completedAt,
      };

      // Deduct stock from inventory state
      setProducts((prev) =>
        prev.map((prod) => {
          const sold = cart.find((c) => c.productId === prod.id);
          if (!sold) return prod;
          return { ...prod, stock: Math.max(0, prod.stock - sold.qty) };
        })
      );

      // Log stock deductions
      for (const item of cart) {
        appendLog({
          sku: item.sku,
          productName: item.name,
          action: "Penjualan Kasir",
          detail: `Stok berkurang -${item.qty} unit via ${invNo}`,
          actor: "Ahmad Subagyo",
          type: "sale",
        });
      }

      setSalesHistory((prev) => [newTrx, ...prev]);
      setInvoiceSeq((s) => s + 1);
      setCart([]);
      pushToast(
        "success",
        "Transaksi Selesai",
        `${invNo} berhasil dibayar & stok inventaris telah dikurangi.`
      );

      return newTrx;
    },
    [cart, selectedPromo, selectedCustomer, invoiceSeq, appendLog, pushToast]
  );

  // Header alert counts
  const lowStockAlertCount = useMemo(
    () => products.filter((p) => getStockStatus(p.stock) === "Menipis").length,
    [products]
  );
  const outOfStockAlertCount = useMemo(
    () => products.filter((p) => getStockStatus(p.stock) === "Habis").length,
    [products]
  );
  const totalCartPcs = useMemo(
    () => cart.reduce((sum, i) => sum + i.qty, 0),
    [cart]
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] text-slate-900">
      {/* Fixed Left Sidebar */}
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={setActiveMenu}
        onLogout={() => {
          pushToast("info", "Keluar Terminal", "Mengakhiri sesi kasir...");
          window.setTimeout(() => router.push("/login"), 450);
        }}
        cartCount={totalCartPcs}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Right Shell: Topbar + Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          now={now}
          lowStockCount={lowStockAlertCount}
          outOfStockCount={outOfStockAlertCount}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onNavigateInventoryFilter={(status) => {
            setStockFilter(status);
            setActiveMenu("inventory");
          }}
        />

        <main className="pos-scroll flex-1 overflow-y-auto px-4 py-5 lg:px-7 lg:py-6">
          <div className="mx-auto max-w-[1440px]">
            {activeMenu === "inventory" && (
              <InventoryPage
                products={products}
                stockLogs={stockLogs}
                externalStockFilter={stockFilter}
                onChangeExternalStockFilter={setStockFilter}
                onAddProduct={handleAddProduct}
                onUpdateProduct={handleUpdateProduct}
                onDeleteProducts={handleDeleteProducts}
                onImportProducts={handleImportProducts}
                onNotify={pushToast}
              />
            )}

            {activeMenu === "dashboard" && (
              <PosQuickPage
                products={products}
                cart={cart}
                customers={INITIAL_CUSTOMERS as CustomerProfile[]}
                selectedCustomer={selectedCustomer}
                promos={INITIAL_PROMOS as PromoItem[]}
                selectedPromo={selectedPromo}
                onSelectCustomer={setSelectedCustomer}
                onSelectPromo={setSelectedPromo}
                onAddToCart={handleAddToCart}
                onUpdateQty={handleUpdateCartQty}
                onRemoveFromCart={handleRemoveFromCart}
                onClearCart={() => setCart([])}
                onGoToCheckout={() => setActiveMenu("checkout")}
                onQuickCompleteCashSale={(paid) =>
                  handleCompleteTransaction("Tunai", paid)
                }
              />
            )}

            {activeMenu === "checkout" && (
              <CheckoutPage
                cart={cart}
                customers={INITIAL_CUSTOMERS as CustomerProfile[]}
                selectedCustomer={selectedCustomer}
                promos={INITIAL_PROMOS as PromoItem[]}
                selectedPromo={selectedPromo}
                onSelectCustomer={setSelectedCustomer}
                onSelectPromo={setSelectedPromo}
                onUpdateQty={handleUpdateCartQty}
                onRemoveItem={handleRemoveFromCart}
                onBackToPos={() => setActiveMenu("dashboard")}
                onCompleteTransaction={handleCompleteTransaction}
              />
            )}

            {activeMenu === "history" && (
              <SalesHistoryPage history={salesHistory} />
            )}

            {activeMenu === "settings" && (
              <SettingsReportPage
                products={products}
                history={salesHistory}
                onNotify={pushToast}
              />
            )}
          </div>
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
