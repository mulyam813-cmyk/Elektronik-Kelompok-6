"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOS,
  INITIAL_SALES_HISTORY,
  INITIAL_STOCK_LOGS,
  INITIAL_STORE_SETTINGS,
  INITIAL_USERS,
} from "@/data/mockData";
import {
  ambilKeranjang,
  ambilLogStok,
  ambilNomorUrutInvoice,
  ambilPengaturanToko,
  ambilRiwayatTransaksi,
  ambilSemuaKategori,
  ambilSemuaPelanggan,
  ambilSemuaProduk,
  ambilSemuaPromo,
  ambilUserAktif,
  hapusProduk,
  importBanyakProduk,
  kosongkanKeranjang,
  kurangiStokProduk,
  logoutUser,
  simpanKeranjang,
  simpanPengaturanToko,
  simpanTransaksi,
  tambahLogStok,
  tambahProduk,
  updateProduk,
} from "@/services/api";
import type {
  AppToast,
  ItemKeranjang,
  Kategori,
  LogStok,
  NavMenuId,
  PaymentMethodType,
  Pelanggan,
  PengaturanToko,
  Produk,
  Promo,
  Transaksi,
  UserAccount,
} from "@/types/inventory";
import { formatTanggalTransaksi, getStockStatus } from "@/utils/formatters";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { InventoryPage } from "@/components/inventory/InventoryPage";
import { PosQuickPage } from "@/components/pos/PosQuickPage";
import { CheckoutPage } from "@/components/checkout/CheckoutPage";
import { SalesHistoryPage } from "@/components/history/SalesHistoryPage";
import { SettingsReportPage } from "@/components/settings/SettingsReportPage";
import { ProfilePage } from "@/components/profile/ProfilePage";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { ToastContainer } from "@/components/pos/ToastContainer";

export function MegaMulyaApp() {
  const router = useRouter();

  // Real-time clock
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // State utama (dimuat dari satu pintu data `src/services/api.ts` saat client mount)
  const [hydrated, setHydrated] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(
    INITIAL_USERS[0] as UserAccount
  );
  const [activeMenu, setActiveMenu] = useState<NavMenuId>("inventory");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const [categories, setCategories] = useState<Kategori[]>(
    INITIAL_CATEGORIES as Kategori[]
  );
  const [products, setProducts] = useState<Produk[]>(
    INITIAL_PRODUCTS as Produk[]
  );
  const [stockFilter, setStockFilter] = useState<
    "Semua" | "Aman" | "Menipis" | "Habis"
  >("Semua");

  const [customers, setCustomers] = useState<Pelanggan[]>(
    INITIAL_CUSTOMERS as Pelanggan[]
  );
  const [promos, setPromos] = useState<Promo[]>(INITIAL_PROMOS as Promo[]);
  const [cart, setCart] = useState<ItemKeranjang[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Pelanggan>(
    INITIAL_CUSTOMERS[0] as Pelanggan
  );
  const [selectedPromo, setSelectedPromo] = useState<Promo>(
    INITIAL_PROMOS[0] as Promo
  );

  const [salesHistory, setSalesHistory] = useState<Transaksi[]>(
    INITIAL_SALES_HISTORY as Transaksi[]
  );
  const [stockLogs, setStockLogs] = useState<LogStok[]>(
    INITIAL_STOCK_LOGS as LogStok[]
  );
  const [storeSettings, setStoreSettings] = useState<PengaturanToko>(
    INITIAL_STORE_SETTINGS as PengaturanToko
  );
  const [invoiceSeq, setInvoiceSeq] = useState(43);

  // Muat seluruh data tersimpan dari localStorage lewat src/services/api.ts
  useEffect(() => {
    const user = ambilUserAktif();
    if (!user) {
      router.replace("/login");
      return;
    }

    setCurrentUser(user);
    // Sesuaikan halaman awal berdasarkan peran user
    if (user.role === "pembeli" || user.role === "kasir") {
      setActiveMenu("dashboard");
    } else {
      setActiveMenu("inventory");
    }

    const loadedCategories = ambilSemuaKategori();
    const loadedProducts = ambilSemuaProduk();
    const loadedCustomers = ambilSemuaPelanggan();
    const loadedPromos = ambilSemuaPromo();

    setCategories(loadedCategories);
    setProducts(loadedProducts);
    setCustomers(loadedCustomers);
    setPromos(loadedPromos);
    if (loadedCustomers.length > 0) setSelectedCustomer(loadedCustomers[0]);
    if (loadedPromos.length > 0) setSelectedPromo(loadedPromos[0]);

    setCart(ambilKeranjang());
    setSalesHistory(ambilRiwayatTransaksi());
    setStockLogs(ambilLogStok());
    setStoreSettings(ambilPengaturanToko());
    setInvoiceSeq(ambilNomorUrutInvoice());
    setHydrated(true);
  }, [router]);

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

  const appendLog = useCallback((entry: Omit<LogStok, "id" | "waktu">) => {
    const updatedLogs = tambahLogStok(entry);
    setStockLogs(updatedLogs);
  }, []);

  const actorName = currentUser?.nama_lengkap || "Admin";
  const canManageInventory = currentUser?.role === "admin";

  // Inventory CRUD -> terhubung ke src/services/api.ts
  const handleAddProduct = useCallback(
    (data: Omit<Produk, "id" | "nama_kategori">): boolean => {
      const res = tambahProduk(data);
      if (!res.ok) {
        pushToast("error", "Gagal Menambah Barang", res.error);
        return false;
      }
      setProducts(res.daftar);
      appendLog({
        sku: res.data.sku,
        nama_produk: res.data.nama_produk,
        aksi: "Barang Baru Ditambahkan",
        detail: `Stok awal ${res.data.stok} unit • Harga jual Rp ${res.data.harga.toLocaleString("id-ID")}`,
        pelaku: actorName,
        tipe: "add",
      });
      pushToast(
        "success",
        "Barang Berhasil Ditambahkan",
        `${res.data.nama_produk} (${res.data.sku}) tersimpan di katalog.`
      );
      return true;
    },
    [actorName, appendLog, pushToast]
  );

  const handleUpdateProduct = useCallback(
    (id: string, data: Omit<Produk, "id" | "nama_kategori">): boolean => {
      const res = updateProduk(id, data);
      if (!res.ok) {
        pushToast("error", "Gagal Memperbarui Barang", res.error);
        return false;
      }
      setProducts(res.daftar);
      appendLog({
        sku: res.data.sku,
        nama_produk: res.data.nama_produk,
        aksi: "Data Barang Diperbarui",
        detail: `Stok kini ${res.data.stok} unit • Harga jual Rp ${res.data.harga.toLocaleString("id-ID")}`,
        pelaku: actorName,
        tipe: "edit",
      });
      pushToast(
        "success",
        "Perubahan Disimpan",
        `${res.data.nama_produk} (${res.data.sku}) telah diperbarui.`
      );
      return true;
    },
    [actorName, appendLog, pushToast]
  );

  const handleDeleteProducts = useCallback(
    (ids: string[]) => {
      const { dihapus, daftar } = hapusProduk(ids);
      setProducts(daftar);

      setCart((prev) => {
        const next = prev.filter((c) => !ids.includes(c.produk_id));
        simpanKeranjang(next);
        return next;
      });

      if (dihapus.length > 0) {
        appendLog({
          sku: dihapus.length === 1 ? dihapus[0].sku : `${dihapus.length} SKU`,
          nama_produk:
            dihapus.length === 1
              ? dihapus[0].nama_produk
              : `${dihapus.length} Barang Terpilih`,
          aksi: "Hapus Barang",
          detail: "Dihapus dari daftar inventaris aktif",
          pelaku: actorName,
          tipe: "delete",
        });
      }
      pushToast(
        "info",
        "Barang Dihapus",
        `${ids.length} item berhasil dihapus dari inventaris.`
      );
    },
    [actorName, appendLog, pushToast]
  );

  const handleImportProducts = useCallback(
    (rows: Array<Omit<Produk, "id" | "nama_kategori">>) => {
      const { dibuat, daftar } = importBanyakProduk(rows);
      setProducts(daftar);
      appendLog({
        sku: "BATCH-CSV",
        nama_produk: `${dibuat.length} Item Impor`,
        aksi: "Import Massal",
        detail: `Berhasil mengimpor ${dibuat.length} produk ke inventaris`,
        pelaku: actorName,
        tipe: "restock",
      });
      pushToast(
        "success",
        "Import Data Berhasil",
        `${dibuat.length} produk ditambahkan ke tabel inventaris.`
      );
    },
    [actorName, appendLog, pushToast]
  );

  // POS / Keranjang Handlers -> tersimpan di localStorage lewat api.ts
  const handleAddToCart = useCallback(
    (product: Produk) => {
      if (product.stok <= 0) {
        pushToast("error", "Stok Habis", `${product.nama_produk} tidak tersedia.`);
        return;
      }
      const existing = cart.find((c) => c.produk_id === product.id);
      if (existing && existing.qty >= product.stok) {
        pushToast(
          "warning",
          "Batas Stok Tercapai",
          `Stok ${product.sku} hanya tersisa ${product.stok} unit.`
        );
        return;
      }
      setCart((prev) => {
        const found = prev.find((c) => c.produk_id === product.id);
        const next = found
          ? prev.map((c) =>
              c.produk_id === product.id ? { ...c, qty: c.qty + 1 } : c
            )
          : [
              ...prev,
              {
                produk_id: product.id,
                sku: product.sku,
                nama_produk: product.nama_produk,
                merek: product.merek,
                harga: product.harga,
                qty: 1,
                gambar_produk: product.gambar_produk,
              },
            ];
        simpanKeranjang(next);
        return next;
      });
    },
    [cart, pushToast]
  );

  const handleUpdateCartQty = useCallback(
    (produkId: string, delta: number) => {
      const product = products.find((p) => p.id === produkId);
      const existing = cart.find((c) => c.produk_id === produkId);
      if (!existing) return;

      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        setCart((prev) => {
          const next = prev.filter((c) => c.produk_id !== produkId);
          simpanKeranjang(next);
          return next;
        });
        return;
      }
      if (product && nextQty > product.stok) {
        pushToast(
          "warning",
          "Melebihi Stok Gudang",
          `Maksimal ${product.stok} unit untuk ${product.sku}.`
        );
        return;
      }
      setCart((prev) => {
        const next = prev.map((c) =>
          c.produk_id === produkId ? { ...c, qty: nextQty } : c
        );
        simpanKeranjang(next);
        return next;
      });
    },
    [cart, products, pushToast]
  );

  const handleRemoveFromCart = useCallback((produkId: string) => {
    setCart((prev) => {
      const next = prev.filter((c) => c.produk_id !== produkId);
      simpanKeranjang(next);
      return next;
    });
  }, []);

  const handleClearCart = useCallback(() => {
    kosongkanKeranjang();
    setCart([]);
    pushToast("info", "Keranjang Dikosongkan", "Semua item telah dihapus.");
  }, [pushToast]);

  // Complete checkout -> kurangi stok & simpan transaksi ke localStorage
  const handleCompleteTransaction = useCallback(
    (
      metodePembayaran: PaymentMethodType,
      jumlahBayar: number,
      alamatPengiriman?: string
    ): Transaksi | null => {
      if (cart.length === 0 || !currentUser) return null;

      const subtotal = cart.reduce((sum, i) => sum + i.harga * i.qty, 0);
      const diskon = Math.min(selectedPromo.nominal_diskon, subtotal);
      const safeTaxRate = Math.max(0, Number(storeSettings.tarif_ppn) || 0);
      const pajak = Math.round(
        Math.max(0, subtotal - diskon) * (safeTaxRate / 100)
      );
      const total_bayar = Math.max(0, subtotal - diskon) + pajak;
      const kembalian = Math.max(0, jumlahBayar - total_bayar);

      const nowDate = new Date();
      const yyyymmdd = `${nowDate.getFullYear()}${String(
        nowDate.getMonth() + 1
      ).padStart(2, "0")}${String(nowDate.getDate()).padStart(2, "0")}`;
      const no_invoice = `INV-${storeSettings.kode_terminal}-${yyyymmdd}-${String(
        invoiceSeq
      ).padStart(4, "0")}`;

      const isPembeli = currentUser.role === "pembeli";

      const transaksiBaru: Transaksi = {
        id: `trx-${Date.now()}`,
        no_invoice,
        user_id: currentUser.id,
        nama_kasir: isPembeli
          ? `${currentUser.nama_lengkap} (Online)`
          : currentUser.nama_lengkap,
        pelanggan_id: isPembeli ? currentUser.id : selectedCustomer.id,
        nama_pelanggan: isPembeli
          ? currentUser.nama_lengkap
          : selectedCustomer.nama_pelanggan,
        tier_pelanggan: isPembeli ? "Member Online" : selectedCustomer.tier,
        alamat_pengiriman: alamatPengiriman,
        items: cart.map((c) => ({
          produk_id: c.produk_id,
          sku: c.sku,
          nama_produk: c.nama_produk,
          harga: c.harga,
          qty: c.qty,
          subtotal: c.harga * c.qty,
        })),
        subtotal,
        diskon,
        pajak,
        total_bayar,
        metode_pembayaran: metodePembayaran,
        jumlah_bayar: jumlahBayar,
        kembalian,
        status_transaksi: "Selesai",
        tanggal_transaksi: formatTanggalTransaksi(nowDate),
      };

      // Kurangi stok produk dan simpan transaksi melalui api.ts
      const updatedProducts = kurangiStokProduk(cart);
      setProducts(updatedProducts);

      for (const item of cart) {
        appendLog({
          sku: item.sku,
          nama_produk: item.nama_produk,
          aksi: isPembeli ? "Pembelian Online" : "Penjualan Kasir",
          detail: `Stok berkurang -${item.qty} unit via ${no_invoice}`,
          pelaku: currentUser.nama_lengkap,
          tipe: "sale",
        });
      }

      const saved = simpanTransaksi(transaksiBaru);
      setSalesHistory(saved.daftar);
      setInvoiceSeq(saved.nextSeq);
      setCart([]);

      pushToast(
        "success",
        isPembeli ? "Pesanan Berhasil Dibuat" : "Transaksi Selesai",
        `${no_invoice} berhasil diproses & stok inventaris telah diperbarui.`
      );

      return transaksiBaru;
    },
    [
      cart,
      currentUser,
      selectedPromo,
      selectedCustomer,
      storeSettings,
      invoiceSeq,
      appendLog,
      pushToast,
    ]
  );

  // Simpan pengaturan toko ke localStorage
  const handleSaveStoreSettings = useCallback(
    (data: PengaturanToko) => {
      const tersimpan = simpanPengaturanToko(data);
      setStoreSettings(tersimpan);
      pushToast(
        "success",
        "Pengaturan Toko Disimpan",
        `Konfigurasi ${tersimpan.nama_toko} (${tersimpan.kode_terminal}) telah diperbarui.`
      );
    },
    [pushToast]
  );

  // Konfirmasi Logout
  const handleConfirmLogout = useCallback(() => {
    logoutUser();
    pushToast("info", "Keluar dari Sistem", "Sesi Anda telah diakhiri.");
    window.setTimeout(() => router.push("/login"), 400);
  }, [pushToast, router]);

  // Header alert counts
  const lowStockAlertCount = useMemo(
    () => products.filter((p) => getStockStatus(p.stok) === "Menipis").length,
    [products]
  );
  const outOfStockAlertCount = useMemo(
    () => products.filter((p) => getStockStatus(p.stok) === "Habis").length,
    [products]
  );
  const totalCartPcs = useMemo(
    () => cart.reduce((sum, i) => sum + i.qty, 0),
    [cart]
  );

  if (!hydrated || !currentUser) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#F8FAFC] text-slate-500">
        <p className="text-[13.5px] font-semibold">
          Memuat sistem Mega Mulya Elektronik...
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8FAFC] text-slate-900">
      {/* Fixed Left Sidebar */}
      <Sidebar
        activeMenu={activeMenu}
        userRole={currentUser.role}
        storeName={storeSettings.nama_toko}
        onSelectMenu={setActiveMenu}
        onLogoutClick={() => setLogoutModalOpen(true)}
        cartCount={totalCartPcs}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Right Shell: Topbar + Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          now={now}
          currentUser={currentUser}
          branchName={storeSettings.nama_cabang}
          terminalCode={storeSettings.kode_terminal}
          lowStockCount={lowStockAlertCount}
          outOfStockCount={outOfStockAlertCount}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onOpenProfile={() => setActiveMenu("profile")}
          onNavigateInventoryFilter={(status) => {
            if (currentUser.role === "pembeli") return;
            setStockFilter(status);
            setActiveMenu("inventory");
          }}
        />

        <main className="pos-scroll flex-1 overflow-y-auto px-4 py-5 lg:px-7 lg:py-6">
          <div className="mx-auto max-w-[1440px]">
            {activeMenu === "inventory" && currentUser.role !== "pembeli" && (
              <InventoryPage
                products={products}
                categories={categories}
                stockLogs={stockLogs}
                canManage={canManageInventory}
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
                categories={categories}
                cart={cart}
                customers={customers}
                selectedCustomer={selectedCustomer}
                promos={promos}
                selectedPromo={selectedPromo}
                userRole={currentUser.role}
                taxRate={storeSettings.tarif_ppn}
                storeName={storeSettings.nama_toko}
                branchName={storeSettings.nama_cabang}
                terminalCode={storeSettings.kode_terminal}
                onSelectCustomer={setSelectedCustomer}
                onSelectPromo={setSelectedPromo}
                onAddToCart={handleAddToCart}
                onUpdateQty={handleUpdateCartQty}
                onRemoveFromCart={handleRemoveFromCart}
                onClearCart={handleClearCart}
                onGoToCheckout={() => setActiveMenu("checkout")}
                onQuickCompleteCashSale={(paid) =>
                  handleCompleteTransaction("Tunai", paid)
                }
              />
            )}

            {activeMenu === "checkout" && (
              <CheckoutPage
                cart={cart}
                customers={customers}
                selectedCustomer={selectedCustomer}
                promos={promos}
                selectedPromo={selectedPromo}
                currentUser={currentUser}
                taxRate={storeSettings.tarif_ppn}
                onSelectCustomer={setSelectedCustomer}
                onSelectPromo={setSelectedPromo}
                onUpdateQty={handleUpdateCartQty}
                onRemoveItem={handleRemoveFromCart}
                onBackToPos={() => setActiveMenu("dashboard")}
                onCompleteTransaction={handleCompleteTransaction}
              />
            )}

            {activeMenu === "history" && (
              <SalesHistoryPage
                history={salesHistory}
                currentUser={currentUser}
              />
            )}

            {activeMenu === "settings" && currentUser.role === "admin" && (
              <SettingsReportPage
                products={products}
                categories={categories}
                history={salesHistory}
                storeSettings={storeSettings}
                onSaveStoreSettings={handleSaveStoreSettings}
                onNotify={pushToast}
              />
            )}

            {activeMenu === "profile" && (
              <ProfilePage
                currentUser={currentUser}
                onUserUpdated={setCurrentUser}
                onNotify={pushToast}
              />
            )}
          </div>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        open={logoutModalOpen}
        title="Konfirmasi Keluar (Logout)"
        description={`Anda masuk sebagai ${currentUser.nama_lengkap} (@${currentUser.username}). Yakin ingin mengakhiri sesi dan kembali ke halaman login?`}
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        variant="danger"
        onConfirm={handleConfirmLogout}
        onClose={() => setLogoutModalOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
