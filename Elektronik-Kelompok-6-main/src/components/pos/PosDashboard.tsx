"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, PackageSearch, X } from "lucide-react";
import {
  INITIAL_CART_ITEMS,
  INITIAL_CUSTOMERS,
  INITIAL_HISTORY,
  INITIAL_PRODUCTS,
  INITIAL_PROMOS,
} from "@/data/posData";
import type {
  CartItem,
  CompletedTransaction,
  Customer,
  HeldTransaction,
  NavMenuId,
  PaymentMethod,
  Product,
  ProductCategory,
  PromoOption,
  QuickPayId,
  SortOption,
  ToastItem,
} from "@/types/pos";
import { formatInvoiceNumber, formatRupiah } from "@/lib/format";
import { Sidebar } from "./Sidebar";
import { TopHeader } from "./TopHeader";
import { CashierBanner } from "./CashierBanner";
import { SearchAndFilterBar } from "./SearchAndFilterBar";
import { ProductCard } from "./ProductCard";
import { ShortcutFooterBar } from "./ShortcutFooterBar";
import { CartPanel } from "./CartPanel";
import { CustomerModal } from "./CustomerModal";
import { PromoModal } from "./PromoModal";
import { CheckoutModal } from "./CheckoutModal";
import { HeldTransactionsModal } from "./HeldTransactionsModal";
import { SecondarySectionModal } from "./SecondarySectionModal";
import { ToastContainer } from "./ToastContainer";

export function PosDashboard() {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Live clock
  const [now, setNow] = useState<Date>(() => new Date());

  // Core POS state
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cart, setCart] = useState<CartItem[]>(INITIAL_CART_ITEMS);
  const [customers, setCustomers] = useState<Customer[]>(INITIAL_CUSTOMERS);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer>(
    INITIAL_CUSTOMERS[0]
  );
  const [activePromo, setActivePromo] = useState<PromoOption>(
    INITIAL_PROMOS[0]
  );
  const [selectedQuickPay, setSelectedQuickPay] = useState<QuickPayId>("pas");

  // Metrics & sequences
  const [todayTransactions, setTodayTransactions] = useState<number>(42);
  const [runningRevenue, setRunningRevenue] = useState<number>(48500000);
  const [invoiceSeq, setInvoiceSeq] = useState<number>(42);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  // Catalog search & filters
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] =
    useState<ProductCategory>("Semua");
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [onlyInStock, setOnlyInStock] = useState<boolean>(false);

  // Held & completed transactions
  const [heldTransactions, setHeldTransactions] = useState<HeldTransaction[]>(
    []
  );
  const [salesHistory, setSalesHistory] =
    useState<CompletedTransaction[]>(INITIAL_HISTORY);

  // Navigation & modals
  const [activeMenu, setActiveMenu] = useState<NavMenuId>("dashboard");
  const [secondarySection, setSecondarySection] = useState<Exclude<
    NavMenuId,
    "dashboard" | "checkout"
  > | null>(null);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [heldModalOpen, setHeldModalOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback(
    (type: ToastItem["type"], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Real-time WIB clock tick every second
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const invoiceNo = formatInvoiceNumber(invoiceSeq);

  const productsById = useMemo(() => {
    const map: Record<string, Product> = {};
    for (const p of products) {
      map[p.id] = p;
    }
    return map;
  }, [products]);

  const cartQtyByProductId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.productId] = item.qty;
    }
    return map;
  }, [cart]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.stock > 0 && p.stock <= 3).length,
    [products]
  );

  // Filtered & sorted catalog products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== "Semua" && p.category !== selectedCategory) {
        return false;
      }
      if (onlyInStock && p.stock <= 0) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === "stock-asc") {
      return [...list].sort((a, b) => a.stock - b.stock);
    }
    return list;
  }, [products, searchQuery, selectedCategory, sortBy, onlyInStock]);

  // Cart CRUD actions
  const handleAddToCart = useCallback(
    (product: Product) => {
      if (product.stock <= 0) {
        pushToast(
          "error",
          "Stok Produk Habis",
          `${product.name} tidak tersedia di gudang.`
        );
        return;
      }

      const existing = cart.find((it) => it.productId === product.id);
      if (existing && existing.qty >= product.stock) {
        pushToast(
          "warning",
          "Batas Stok Tercapai",
          `Stok ${product.sku} hanya tersisa ${product.stock} unit.`
        );
        return;
      }

      setCart((prev) => {
        const found = prev.find((it) => it.productId === product.id);
        if (found) {
          return prev.map((it) =>
            it.productId === product.id ? { ...it, qty: it.qty + 1 } : it
          );
        }
        return [
          ...prev,
          {
            productId: product.id,
            sku: product.sku,
            name: product.name,
            shortName: product.shortName,
            price: product.price,
            qty: 1,
          },
        ];
      });
    },
    [cart, pushToast]
  );

  const handleUpdateQty = useCallback(
    (productId: string, delta: number) => {
      const product = productsById[productId];
      const existing = cart.find((it) => it.productId === productId);
      if (!existing) return;

      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        setCart((prev) => prev.filter((it) => it.productId !== productId));
        return;
      }
      if (product && nextQty > product.stock) {
        pushToast(
          "warning",
          "Melebihi Stok Tersedia",
          `Maksimal ${product.stock} unit untuk ${product.sku}.`
        );
        return;
      }

      setCart((prev) =>
        prev.map((it) =>
          it.productId === productId ? { ...it, qty: nextQty } : it
        )
      );
    },
    [cart, productsById, pushToast]
  );

  const handleRemoveItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((it) => it.productId !== productId));
  }, []);

  const handleCancelTransaction = useCallback(() => {
    if (cart.length === 0) return;
    setCart([]);
    setSelectedQuickPay("pas");
    pushToast(
      "info",
      "Transaksi Dibatalkan",
      "Keranjang transaksi berhasil dikosongkan."
    );
  }, [cart.length, pushToast]);

  // Sync [F5]
  const handleSync = useCallback(() => {
    if (isSyncing) return;
    setIsSyncing(true);
    window.setTimeout(() => {
      setIsSyncing(false);
      pushToast(
        "success",
        "Sinkronisasi Berhasil",
        "Data stok, harga, dan omset Terminal 01 telah diperbarui."
      );
    }, 650);
  }, [isSyncing, pushToast]);

  // Hold / Pending [F7]
  const handleHoldTransaction = useCallback(() => {
    if (cart.length === 0) {
      if (heldTransactions.length > 0) {
        setHeldModalOpen(true);
      } else {
        pushToast(
          "warning",
          "Keranjang Kosong",
          "Tambahkan produk terlebih dahulu sebelum melakukan Hold."
        );
      }
      return;
    }

    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const disc = Math.min(activePromo.amount, subtotal);
    const tax = Math.round(Math.max(0, subtotal - disc) * 0.11);
    const total = Math.max(0, subtotal - disc) + tax;

    const heldTime = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")} WIB`;

    const newHeld: HeldTransaction = {
      id: `hold-${Date.now()}`,
      invoiceNo,
      customer: selectedCustomer,
      items: cart,
      promo: activePromo,
      total,
      heldAt: heldTime,
    };

    setHeldTransactions((prev) => [newHeld, ...prev]);
    setCart([]);
    setInvoiceSeq((s) => s + 1);
    setSelectedQuickPay("pas");
    pushToast(
      "info",
      "Transaksi Ditahan (Hold)",
      `${newHeld.invoiceNo} disimpan ke daftar pending.`
    );
  }, [
    cart,
    heldTransactions.length,
    activePromo,
    now,
    invoiceNo,
    selectedCustomer,
    pushToast,
  ]);

  const handleRestoreHeld = useCallback(
    (heldId: string) => {
      const target = heldTransactions.find((h) => h.id === heldId);
      if (!target) return;
      setCart(target.items);
      setSelectedCustomer(target.customer);
      setActivePromo(target.promo);
      setHeldTransactions((prev) => prev.filter((h) => h.id !== heldId));
      pushToast(
        "success",
        "Transaksi Pending Dimuat",
        `${target.invoiceNo} kembali aktif di keranjang.`
      );
    },
    [heldTransactions, pushToast]
  );

  const handleDeleteHeld = useCallback(
    (heldId: string) => {
      setHeldTransactions((prev) => prev.filter((h) => h.id !== heldId));
      pushToast("info", "Pending Dihapus", "Draft transaksi dihapus.");
    },
    [pushToast]
  );

  // Open Checkout [F9]
  const handleOpenCheckout = useCallback(() => {
    if (cart.length === 0) {
      pushToast(
        "warning",
        "Keranjang Masih Kosong",
        "Tambahkan minimal 1 produk untuk memproses pembayaran."
      );
      return;
    }
    setCheckoutModalOpen(true);
  }, [cart.length, pushToast]);

  // Confirm Checkout & Print Receipt
  const handleConfirmCheckout = useCallback(
    ({
      paymentMethod,
      amountPaid,
      change,
    }: {
      paymentMethod: PaymentMethod;
      amountPaid: number;
      change: number;
    }): CompletedTransaction => {
      const subtotal = cart.reduce((s, it) => s + it.price * it.qty, 0);
      const discount =
        subtotal > 0 ? Math.min(activePromo.amount, subtotal) : 0;
      const taxable = Math.max(0, subtotal - discount);
      const tax = Math.round(taxable * 0.11);
      const total = taxable + tax;

      const completedTime = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")} WIB`;

      const completed: CompletedTransaction = {
        id: `tx-${Date.now()}`,
        invoiceNo,
        customer: selectedCustomer,
        items: [...cart],
        subtotal,
        discount,
        tax,
        total,
        paymentMethod,
        amountPaid,
        change,
        cashierName: "Diah P.",
        completedAt: completedTime,
      };

      // Deduct stock for purchased items
      const qtyMap = new Map(cart.map((it) => [it.productId, it.qty]));
      setProducts((prev) =>
        prev.map((p) => {
          const bought = qtyMap.get(p.id);
          if (!bought) return p;
          return { ...p, stock: Math.max(0, p.stock - bought) };
        })
      );

      // Update metrics, history, invoice sequence, and clear cart
      setTodayTransactions((prev) => prev + 1);
      setRunningRevenue((prev) => prev + total);
      setSalesHistory((prev) => [completed, ...prev]);
      setInvoiceSeq((prev) => prev + 1);
      setCart([]);
      setSelectedQuickPay("pas");

      pushToast(
        "success",
        `Checkout ${completed.invoiceNo} Berhasil`,
        `Total ${formatRupiah(total)} (${paymentMethod}) tercatat.`
      );

      return completed;
    },
    [cart, activePromo.amount, now, invoiceNo, selectedCustomer, pushToast]
  );

  // Auto barcode scan button
  const handleAutoScan = useCallback(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const exactMatch = products.find(
        (p) => p.sku.toLowerCase() === q || p.name.toLowerCase().includes(q)
      );
      if (exactMatch) {
        handleAddToCart(exactMatch);
        setSearchQuery("");
        pushToast(
          "success",
          `Barcode Terdeteksi: ${exactMatch.sku}`,
          `${exactMatch.name} ditambahkan ke keranjang.`
        );
        return;
      }
    }

    const available = products.filter(
      (p) => p.stock > (cartQtyByProductId[p.id] ?? 0)
    );
    if (available.length === 0) {
      pushToast(
        "warning",
        "Tidak Ada Produk Tersedia",
        "Semua produk telah mencapai batas stok di keranjang."
      );
      return;
    }

    const scanned = available[Math.floor(Math.random() * available.length)];
    handleAddToCart(scanned);
    pushToast(
      "success",
      `Scan Otomatis: ${scanned.sku}`,
      `${scanned.name} berhasil dipindai ke keranjang.`
    );
  }, [searchQuery, products, cartQtyByProductId, handleAddToCart, pushToast]);

  // Sidebar menu navigation
  const handleSelectMenu = useCallback(
    (menu: NavMenuId) => {
      if (menu === "dashboard") {
        setActiveMenu("dashboard");
        setSecondarySection(null);
        return;
      }
      if (menu === "checkout") {
        setActiveMenu("dashboard");
        handleOpenCheckout();
        return;
      }
      setActiveMenu(menu);
      setSecondarySection(menu);
    },
    [handleOpenCheckout]
  );

  // Restock helper from Inventory modal
  const handleRestockProduct = useCallback(
    (productId: string, amount: number) => {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, stock: p.stock + amount } : p
        )
      );
      const prod = productsById[productId];
      pushToast(
        "success",
        "Stok Ditambahkan",
        `${prod?.sku ?? "Produk"} bertambah +${amount} unit.`
      );
    },
    [productsById, pushToast]
  );

  // Keyboard shortcuts (F2, F4, F5, F7, F9, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        setSecondarySection(null);
        setActiveMenu("dashboard");
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === "F4") {
        e.preventDefault();
        setCustomerModalOpen(true);
      } else if (e.key === "F5") {
        e.preventDefault();
        handleSync();
      } else if (e.key === "F7") {
        e.preventDefault();
        handleHoldTransaction();
      } else if (e.key === "F9") {
        e.preventDefault();
        handleOpenCheckout();
      } else if (e.key === "Escape") {
        setCustomerModalOpen(false);
        setPromoModalOpen(false);
        setCheckoutModalOpen(false);
        setHeldModalOpen(false);
        setSecondarySection(null);
        setActiveMenu("dashboard");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSync, handleHoldTransaction, handleOpenCheckout]);

  const totalPcsInCart = cart.reduce((s, it) => s + it.qty, 0);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F4F6FA] text-[#0F2240]">
      {/* Column 1: Left Sidebar (~240px) */}
      <Sidebar
        activeMenu={activeMenu}
        onSelectMenu={handleSelectMenu}
        onLogout={() => router.push("/login")}
        heldCount={heldTransactions.length}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Column 2: Center Catalog Workspace (flex-1) */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopHeader
          now={now}
          lowStockCount={lowStockCount}
          heldCount={heldTransactions.length}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onOpenHeldModal={() => setHeldModalOpen(true)}
        />

        {/* Scrollable Workspace Content */}
        <main className="pos-scroll flex-1 overflow-y-auto px-4 py-3.5 lg:px-5">
          <div className="mx-auto max-w-[1160px] space-y-3.5">
            <CashierBanner
              now={now}
              cashierName="Diah P."
              todayTransactions={todayTransactions}
              runningRevenue={runningRevenue}
              isSyncing={isSyncing}
              onSync={handleSync}
            />

            <SearchAndFilterBar
              searchInputRef={searchInputRef}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              onAutoScan={handleAutoScan}
              sortBy={sortBy}
              onSortChange={setSortBy}
              onlyInStock={onlyInStock}
              onToggleOnlyInStock={() => setOnlyInStock((p) => !p)}
            />

            {/* Product Catalog Grid */}
            {filteredProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF3FB] text-[#163A70]">
                  <PackageSearch className="h-6 w-6" />
                </div>
                <p className="mt-3 text-[14.5px] font-bold text-[#0F2240]">
                  Produk Tidak Ditemukan
                </p>
                <p className="mt-1 text-[12.5px] text-slate-500">
                  Tidak ada barang yang cocok dengan kata kunci &ldquo;
                  {searchQuery}&rdquo; pada kategori {selectedCategory}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("Semua");
                    setOnlyInStock(false);
                  }}
                  className="mt-4 rounded-xl bg-[#163A70] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Reset Filter Katalog
                </button>
              </div>
            ) : (
              <section
                aria-label="Katalog Produk Elektronik"
                className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3"
              >
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    inCartQty={cartQtyByProductId[product.id] ?? 0}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </section>
            )}
          </div>
        </main>

        {/* Bottom Keyboard Shortcut Hint Bar */}
        <ShortcutFooterBar
          onF2={() => {
            searchInputRef.current?.focus();
            searchInputRef.current?.select();
          }}
          onF4={() => setCustomerModalOpen(true)}
          onF7={handleHoldTransaction}
          onF9={handleOpenCheckout}
        />
      </div>

      {/* Column 3: Right Cart & Checkout Panel (Desktop fixed ~380px) */}
      <div className="hidden h-full lg:block">
        <CartPanel
          invoiceNo={invoiceNo}
          customer={selectedCustomer}
          items={cart}
          productsById={productsById}
          activePromo={activePromo}
          selectedQuickPay={selectedQuickPay}
          heldCount={heldTransactions.length}
          onSelectQuickPay={setSelectedQuickPay}
          onOpenCustomerModal={() => setCustomerModalOpen(true)}
          onOpenPromoModal={() => setPromoModalOpen(true)}
          onUpdateQty={handleUpdateQty}
          onRemoveItem={handleRemoveItem}
          onOpenCheckout={handleOpenCheckout}
          onHoldTransaction={handleHoldTransaction}
          onOpenHeldList={() => setHeldModalOpen(true)}
          onCancelTransaction={handleCancelTransaction}
        />
      </div>

      {/* Mobile Floating Cart Button (< lg) */}
      <button
        type="button"
        onClick={() => setMobileCartOpen(true)}
        className="fixed bottom-14 right-4 z-30 flex items-center gap-2 rounded-full bg-[#163A70] px-4 py-3 text-[13px] font-bold text-white shadow-xl lg:hidden"
      >
        <ShoppingCart className="h-4 w-4" />
        <span>Keranjang ({totalPcsInCart})</span>
      </button>

      {/* Mobile Cart Drawer */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setMobileCartOpen(false)}
          />
          <div className="relative z-10 flex h-full w-full max-w-[390px] flex-col bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              aria-label="Tutup keranjang"
              className="absolute right-3 top-3 z-20 rounded-lg bg-slate-100 p-1.5 text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
            <CartPanel
              invoiceNo={invoiceNo}
              customer={selectedCustomer}
              items={cart}
              productsById={productsById}
              activePromo={activePromo}
              selectedQuickPay={selectedQuickPay}
              heldCount={heldTransactions.length}
              onSelectQuickPay={setSelectedQuickPay}
              onOpenCustomerModal={() => setCustomerModalOpen(true)}
              onOpenPromoModal={() => setPromoModalOpen(true)}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveItem}
              onOpenCheckout={() => {
                setMobileCartOpen(false);
                handleOpenCheckout();
              }}
              onHoldTransaction={handleHoldTransaction}
              onOpenHeldList={() => setHeldModalOpen(true)}
              onCancelTransaction={handleCancelTransaction}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <CustomerModal
        open={customerModalOpen}
        customers={customers}
        selectedCustomerId={selectedCustomer.id}
        onSelectCustomer={(cust) => {
          setSelectedCustomer(cust);
          if (cust.defaultPromoId) {
            const matchedPromo = INITIAL_PROMOS.find(
              (pr) => pr.id === cust.defaultPromoId
            );
            if (matchedPromo) setActivePromo(matchedPromo);
          }
          pushToast("info", "Pelanggan Diperbarui", cust.name);
        }}
        onAddCustomer={(newCust) => setCustomers((prev) => [...prev, newCust])}
        onClose={() => setCustomerModalOpen(false)}
      />

      <PromoModal
        open={promoModalOpen}
        promos={INITIAL_PROMOS}
        selectedPromoId={activePromo.id}
        onSelectPromo={(promo) => {
          setActivePromo(promo);
          pushToast("info", "Promo Diterapkan", promo.label);
        }}
        onClose={() => setPromoModalOpen(false)}
      />

      <CheckoutModal
        open={checkoutModalOpen}
        invoiceNo={invoiceNo}
        customer={selectedCustomer}
        cashierName="Diah P."
        items={cart}
        activePromo={activePromo}
        selectedQuickPay={selectedQuickPay}
        onConfirmCheckout={handleConfirmCheckout}
        onClose={() => setCheckoutModalOpen(false)}
      />

      <HeldTransactionsModal
        open={heldModalOpen}
        heldList={heldTransactions}
        onRestore={handleRestoreHeld}
        onDelete={handleDeleteHeld}
        onClose={() => setHeldModalOpen(false)}
      />

      <SecondarySectionModal
        section={secondarySection}
        products={products}
        history={salesHistory}
        todayTransactions={todayTransactions}
        runningRevenue={runningRevenue}
        onRestockProduct={handleRestockProduct}
        onTestPrinter={() =>
          pushToast(
            "success",
            "Test Print Terkirim",
            "Printer Thermal 80mm (EPSON TM-T82X) merespons normal."
          )
        }
        onClose={() => {
          setSecondarySection(null);
          setActiveMenu("dashboard");
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
