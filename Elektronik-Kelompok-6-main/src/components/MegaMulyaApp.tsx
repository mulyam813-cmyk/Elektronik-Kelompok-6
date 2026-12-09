"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";
import {
  ambilKeranjang,
  ambilLogStok,
  ambilPengaturanToko,
  ambilRiwayatTransaksi,
  ambilSemuaKategori,
  ambilSemuaPelanggan,
  ambilSemuaProduk,
  ambilSemuaPromo,
  ambilSemuaUser,
  ambilUserAktif,
  gantiAkunAktif,
  hapusKategori,
  hapusPelanggan,
  hapusProduk,
  hapusPromo,
  hapusTransaksi,
  importBanyakProduk,
  kosongkanKeranjang,
  logoutUser,
  restokProduk,
  simpanKeranjang,
  simpanPengaturanToko,
  simpanTransaksi,
  tambahKategori,
  tambahLogStok,
  tambahPelanggan,
  tambahProduk,
  tambahPromo,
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
import { UsersManagementPage } from "@/components/users/UsersManagementPage";
import { SwitchAccountModal } from "@/components/users/SwitchAccountModal";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { ToastContainer } from "@/components/pos/ToastContainer";

const DEFAULT_WALKIN_CUSTOMER: Pelanggan = {
  id: "cust-walkin",
  nama_pelanggan: "Umum / Walk-in Customer",
  no_hp: "-",
  tier: "Walk-in",
  promo_default_id: "promo-none",
};

const DEFAULT_NO_PROMO: Promo = {
  id: "promo-none",
  nama_promo: "Tanpa Promo / Harga Normal",
  label_singkat: "Tanpa Promo",
  nominal_diskon: 0,
  deskripsi: "Harga normal tanpa potongan.",
};

export function MegaMulyaApp() {
  const router = useRouter();

  // Real-time clock
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // State utama — 100% dimuat dari Supabase lewat Next.js API Routes (tanpa mock data)
  const [hydrated, setHydrated] = useState(false);
  const [dbWarning, setDbWarning] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [activeMenu, setActiveMenu] = useState<NavMenuId>("inventory");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [switchModalOpen, setSwitchModalOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const [categories, setCategories] = useState<Kategori[]>([]);
  const [products, setProducts] = useState<Produk[]>([]);
  const [stockFilter, setStockFilter] = useState<
    "Semua" | "Aman" | "Menipis" | "Habis"
  >("Semua");

  const [customers, setCustomers] = useState<Pelanggan[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [cart, setCart] = useState<ItemKeranjang[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Pelanggan>(
    DEFAULT_WALKIN_CUSTOMER
  );
  const [selectedPromo, setSelectedPromo] = useState<Promo>(DEFAULT_NO_PROMO);

  const [salesHistory, setSalesHistory] = useState<Transaksi[]>([]);
  const [stockLogs, setStockLogs] = useState<LogStok[]>([]);
  const [storeSettings, setStoreSettings] = useState<PengaturanToko>(
    DEFAULT_STORE_SETTINGS
  );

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

  const loadAllData = useCallback(async (role?: UserAccount["role"]) => {
    const isStaff = role !== "pembeli";

    const [
      catRes,
      prodRes,
      cartRes,
      loadedUsers,
      custRes,
      promoRes,
      historyRes,
      logsRes,
      settingsRes,
    ] = await Promise.all([
      ambilSemuaKategori(),
      ambilSemuaProduk(),
      ambilKeranjang(),
      ambilSemuaUser(),
      ambilSemuaPelanggan(),
      ambilSemuaPromo(),
      ambilRiwayatTransaksi(),
      isStaff ? ambilLogStok() : Promise.resolve({ data: [] as LogStok[] }),
      ambilPengaturanToko(),
    ]);

    const firstError =
      prodRes.dbError ||
      catRes.dbError ||
      cartRes.dbError ||
      historyRes.dbError ||
      custRes.dbError ||
      promoRes.dbError ||
      settingsRes.dbError ||
      null;
    setDbWarning(firstError);

    setCategories(catRes.data);
    setProducts(prodRes.data);
    setCart(cartRes.data);
    setUsers(loadedUsers);
    setCustomers(custRes.data);
    setPromos(promoRes.data);
    setSelectedCustomer(custRes.data[0] || DEFAULT_WALKIN_CUSTOMER);
    setSelectedPromo(promoRes.data[0] || DEFAULT_NO_PROMO);
    setSalesHistory(historyRes.data);
    setStockLogs(logsRes.data);
    setStoreSettings(settingsRes.data);
  }, []);

  const refreshUsers = useCallback(async () => {
    const loadedUsers = await ambilSemuaUser();
    setUsers(loadedUsers);
    if (currentUser) {
      const latestSelf = loadedUsers.find((u) => u.id === currentUser.id);
      if (latestSelf) setCurrentUser(latestSelf);
    }
  }, [currentUser]);

  // Muat sesi user & seluruh data langsung dari Supabase
  useEffect(() => {
    let active = true;
    (async () => {
      const user = await ambilUserAktif();
      if (!active) return;

      if (!user) {
        router.replace("/login");
        return;
      }

      setCurrentUser(user);
      if (user.role === "pembeli" || user.role === "kasir") {
        setActiveMenu("dashboard");
      } else {
        setActiveMenu("inventory");
      }

      await loadAllData(user.role);
      if (active) setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, [router, loadAllData]);

  const appendLog = useCallback(async (entry: Omit<LogStok, "id" | "waktu">) => {
    const saved = await tambahLogStok(entry);
    if (saved) {
      setStockLogs((prev) => [saved, ...prev].slice(0, 60));
    }
  }, []);

  const actorName = currentUser?.nama_lengkap || "Admin";
  const canManageInventory = currentUser?.role === "admin";

  // Ganti Akun -> update cookie sesi server + muat ulang keranjang & riwayat milik akun tujuan
  const handleSwitchAccount = useCallback(
    async (userId: string) => {
      const res = await gantiAkunAktif(userId);
      if (!res.ok) {
        pushToast("error", "Gagal Ganti Akun", res.error);
        return;
      }

      setCurrentUser(res.user);
      if (res.user.role === "pembeli" || res.user.role === "kasir") {
        setActiveMenu("dashboard");
      } else {
        setActiveMenu("inventory");
      }

      await loadAllData(res.user.role);

      pushToast(
        "success",
        "Berhasil Ganti Akun",
        `Sekarang masuk sebagai ${res.user.nama_lengkap} (${res.user.role}).`
      );
    },
    [loadAllData, pushToast]
  );

  // Inventory CRUD -> Next.js API Routes -> Supabase
  const handleAddProduct = useCallback(
    async (data: Omit<Produk, "id" | "nama_kategori">): Promise<boolean> => {
      const res = await tambahProduk(data);
      if (!res.ok) {
        pushToast("error", "Gagal Menambah Barang", res.error);
        return false;
      }
      setProducts((prev) => [res.data, ...prev]);
      await appendLog({
        sku: res.data.sku,
        nama_produk: res.data.nama_produk,
        aksi: "Barang Baru Ditambahkan",
        detail: `Stok awal ${res.data.stok} unit • Harga jual Rp ${res.data.harga.toLocaleString("id-ID")}`,
        pelaku: actorName,
        tipe: "add",
      });
      pushToast(
        "success",
        "Barang Tersimpan di Supabase",
        `${res.data.nama_produk} (${res.data.sku}) masuk ke katalog.`
      );
      return true;
    },
    [actorName, appendLog, pushToast]
  );

  const handleUpdateProduct = useCallback(
    async (
      id: string,
      data: Omit<Produk, "id" | "nama_kategori">
    ): Promise<boolean> => {
      const res = await updateProduk(id, data);
      if (!res.ok) {
        pushToast("error", "Gagal Memperbarui Barang", res.error);
        return false;
      }
      setProducts((prev) =>
        prev.map((item) => (item.id === id ? res.data : item))
      );
      await appendLog({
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
        `${res.data.nama_produk} (${res.data.sku}) telah diperbarui di Supabase.`
      );
      return true;
    },
    [actorName, appendLog, pushToast]
  );

  const handleRestockProduct = useCallback(
    async (product: Produk, jumlahTambah: number): Promise<boolean> => {
      const res = await restokProduk(product.id, jumlahTambah);
      if (!res.ok) {
        pushToast("error", "Restok Gagal", res.error);
        return false;
      }
      setProducts((prev) =>
        prev.map((item) => (item.id === product.id ? res.data : item))
      );
      await appendLog({
        sku: res.data.sku,
        nama_produk: res.data.nama_produk,
        aksi: "Restok Gudang",
        detail: `Penambahan stok +${jumlahTambah} unit (total kini ${res.data.stok} unit)`,
        pelaku: actorName,
        tipe: "restock",
      });
      pushToast(
        "success",
        "Restok Berhasil Disimpan",
        `Stok ${res.data.nama_produk} kini ${res.data.stok} unit di Supabase.`
      );
      return true;
    },
    [actorName, appendLog, pushToast]
  );

  const handleDeleteProducts = useCallback(
    async (ids: string[]) => {
      const targetItems = products.filter((p) => ids.includes(p.id));
      const res = await hapusProduk(ids);
      if (!res.ok) {
        pushToast("error", "Gagal Menghapus Barang", res.error);
        return;
      }

      setProducts((prev) => prev.filter((p) => !ids.includes(p.id)));
      const nextCart = cart.filter((c) => !ids.includes(c.produk_id));
      setCart(nextCart);
      void simpanKeranjang(nextCart);

      if (targetItems.length > 0) {
        await appendLog({
          sku:
            targetItems.length === 1
              ? targetItems[0].sku
              : `${targetItems.length} SKU`,
          nama_produk:
            targetItems.length === 1
              ? targetItems[0].nama_produk
              : `${targetItems.length} Barang Terpilih`,
          aksi: "Hapus Barang",
          detail: "Dihapus dari database inventaris aktif",
          pelaku: actorName,
          tipe: "delete",
        });
      }
      pushToast(
        "info",
        "Barang Dihapus",
        `${ids.length} item berhasil dihapus dari Supabase.`
      );
    },
    [products, cart, actorName, appendLog, pushToast]
  );

  const handleImportProducts = useCallback(
    async (rows: Array<Omit<Produk, "id" | "nama_kategori">>) => {
      const res = await importBanyakProduk(rows);
      if (!res.ok) {
        pushToast("error", "Import Gagal", res.error);
        return;
      }
      const reloaded = await ambilSemuaProduk();
      setProducts(reloaded.data);
      await appendLog({
        sku: "BATCH-CSV",
        nama_produk: `${res.count} Item Impor`,
        aksi: "Import Massal",
        detail: `Berhasil mengimpor ${res.count} produk ke Supabase`,
        pelaku: actorName,
        tipe: "restock",
      });
      pushToast(
        "success",
        "Import Data Berhasil",
        `${res.count} produk ditambahkan ke database Supabase.`
      );
    },
    [actorName, appendLog, pushToast]
  );

  // Kategori CRUD -> Supabase `kategori`
  const handleAddCategory = useCallback(
    async (namaKategori: string): Promise<boolean> => {
      const res = await tambahKategori(namaKategori);
      if (!res.ok) {
        pushToast("error", "Gagal Menambah Kategori", res.error);
        return false;
      }
      setCategories((prev) => [...prev, res.data]);
      pushToast(
        "success",
        "Kategori Ditambahkan",
        `Kategori "${res.data.nama_kategori}" tersimpan di Supabase.`
      );
      return true;
    },
    [pushToast]
  );

  const handleDeleteCategory = useCallback(
    async (id: number, namaKategori: string) => {
      const res = await hapusKategori(id);
      if (!res.ok) {
        pushToast("error", "Gagal Menghapus Kategori", res.error);
        return;
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      pushToast(
        "info",
        "Kategori Dihapus",
        `Kategori "${namaKategori}" dihapus dari Supabase.`
      );
    },
    [pushToast]
  );

  // Pelanggan & Promo CRUD -> Supabase `pelanggan` & `promo`
  const handleAddCustomer = useCallback(
    async (payload: {
      nama_pelanggan: string;
      no_hp: string;
      tier: Pelanggan["tier"];
      promo_default_id?: string;
    }): Promise<boolean> => {
      const res = await tambahPelanggan(payload);
      if (!res.ok) {
        pushToast("error", "Gagal Menambah Pelanggan", res.error);
        return false;
      }
      setCustomers((prev) => [...prev, res.data]);
      pushToast(
        "success",
        "Pelanggan Ditambahkan",
        `${res.data.nama_pelanggan} tersimpan di Supabase.`
      );
      return true;
    },
    [pushToast]
  );

  const handleDeleteCustomer = useCallback(
    async (id: string, nama: string) => {
      const res = await hapusPelanggan(id);
      if (!res.ok) {
        pushToast("error", "Gagal Menghapus Pelanggan", res.error);
        return;
      }
      setCustomers((prev) => prev.filter((c) => c.id !== id));
      pushToast("info", "Pelanggan Dihapus", `${nama} dihapus dari Supabase.`);
    },
    [pushToast]
  );

  const handleAddPromo = useCallback(
    async (payload: {
      nama_promo: string;
      label_singkat: string;
      nominal_diskon: number;
      deskripsi: string;
    }): Promise<boolean> => {
      const res = await tambahPromo(payload);
      if (!res.ok) {
        pushToast("error", "Gagal Menambah Promo", res.error);
        return false;
      }
      setPromos((prev) => [...prev, res.data]);
      pushToast(
        "success",
        "Promo Ditambahkan",
        `${res.data.nama_promo} tersimpan di Supabase.`
      );
      return true;
    },
    [pushToast]
  );

  const handleDeletePromo = useCallback(
    async (id: string, nama: string) => {
      const res = await hapusPromo(id);
      if (!res.ok) {
        pushToast("error", "Gagal Menghapus Promo", res.error);
        return;
      }
      setPromos((prev) => prev.filter((p) => p.id !== id));
      pushToast("info", "Promo Dihapus", `${nama} dihapus dari Supabase.`);
    },
    [pushToast]
  );

  // Hapus Transaksi (Admin) -> Supabase `transaksi`
  const handleDeleteTransaction = useCallback(
    async (trx: Transaksi) => {
      const res = await hapusTransaksi(trx.id);
      if (!res.ok) {
        pushToast("error", "Gagal Menghapus Transaksi", res.error);
        return;
      }
      setSalesHistory((prev) => prev.filter((t) => t.id !== trx.id));
      pushToast(
        "info",
        "Transaksi Dihapus",
        `Invoice ${trx.no_invoice} dihapus dari Supabase.`
      );
    },
    [pushToast]
  );

  // POS / Keranjang Handlers -> tersinkron langsung ke tabel `keranjang` Supabase
  const syncCartToDb = useCallback(
    async (nextCart: ItemKeranjang[]) => {
      const res = await simpanKeranjang(nextCart);
      if (!res.ok) {
        pushToast(
          "warning",
          "Sinkronisasi Keranjang Gagal",
          res.error
        );
      }
    },
    [pushToast]
  );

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
      const nextCart = existing
        ? cart.map((c) =>
            c.produk_id === product.id ? { ...c, qty: c.qty + 1 } : c
          )
        : [
            ...cart,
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
      setCart(nextCart);
      void syncCartToDb(nextCart);
    },
    [cart, pushToast, syncCartToDb]
  );

  const handleUpdateCartQty = useCallback(
    (produkId: string, delta: number) => {
      const product = products.find((p) => p.id === produkId);
      const existing = cart.find((c) => c.produk_id === produkId);
      if (!existing) return;

      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        const nextCart = cart.filter((c) => c.produk_id !== produkId);
        setCart(nextCart);
        void syncCartToDb(nextCart);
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
      const nextCart = cart.map((c) =>
        c.produk_id === produkId ? { ...c, qty: nextQty } : c
      );
      setCart(nextCart);
      void syncCartToDb(nextCart);
    },
    [cart, products, pushToast, syncCartToDb]
  );

  const handleRemoveFromCart = useCallback(
    (produkId: string) => {
      const nextCart = cart.filter((c) => c.produk_id !== produkId);
      setCart(nextCart);
      void syncCartToDb(nextCart);
    },
    [cart, syncCartToDb]
  );

  const handleClearCart = useCallback(async () => {
    setCart([]);
    await kosongkanKeranjang();
    pushToast(
      "info",
      "Keranjang Dikosongkan",
      "Semua item keranjang telah dihapus dari Supabase."
    );
  }, [pushToast]);

  // Complete checkout -> POST /api/transaksi (validasi harga & stok di server Supabase)
  const handleCompleteTransaction = useCallback(
    async (
      metodePembayaran: PaymentMethodType,
      jumlahBayar: number,
      alamatPengiriman?: string
    ): Promise<Transaksi | null> => {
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
      const uniq = String(Date.now()).slice(-4);
      const no_invoice = `INV-${storeSettings.kode_terminal}-${yyyymmdd}-${uniq}`;

      const isPembeli = currentUser.role === "pembeli";

      const payload: Omit<Transaksi, "id"> = {
        no_invoice,
        user_id: currentUser.id,
        nama_kasir: isPembeli
          ? `${currentUser.nama_lengkap} (Online)`
          : currentUser.nama_lengkap,
        pelanggan_id: isPembeli ? null : selectedCustomer.id,
        nama_pelanggan: isPembeli
          ? currentUser.nama_lengkap
          : selectedCustomer.nama_pelanggan,
        tier_pelanggan: isPembeli ? "Member Online" : selectedCustomer.tier,
        alamat_pengiriman: alamatPengiriman,
        promo_id: selectedPromo.id,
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

      const saved = await simpanTransaksi(payload);
      if (!saved.ok) {
        pushToast("error", "Transaksi Gagal", saved.error);
        return null;
      }

      // Sinkronkan stok terbaru dari Supabase
      const prodReload = await ambilSemuaProduk();
      if (!prodReload.dbError) {
        setProducts(prodReload.data);
      }

      for (const item of cart) {
        await appendLog({
          sku: item.sku,
          nama_produk: item.nama_produk,
          aksi: isPembeli ? "Pembelian Online" : "Penjualan Kasir",
          detail: `Stok berkurang -${item.qty} unit via ${saved.transaksi.no_invoice}`,
          pelaku: currentUser.nama_lengkap,
          tipe: "sale",
        });
      }

      setSalesHistory((prev) => [saved.transaksi, ...prev]);
      setCart([]);

      pushToast(
        "success",
        isPembeli ? "Pesanan Tersimpan" : "Transaksi Selesai",
        `${saved.transaksi.no_invoice} berhasil disimpan ke Supabase & stok otomatis dikurangi.`
      );

      return saved.transaksi;
    },
    [
      cart,
      currentUser,
      selectedPromo,
      selectedCustomer,
      storeSettings,
      appendLog,
      pushToast,
    ]
  );

  // Simpan pengaturan toko ke Supabase
  const handleSaveStoreSettings = useCallback(
    async (data: PengaturanToko) => {
      const res = await simpanPengaturanToko(data);
      if (!res.ok) {
        pushToast("error", "Gagal Menyimpan Pengaturan", res.error);
        return;
      }
      setStoreSettings(res.data);
      pushToast(
        "success",
        "Pengaturan Toko Disimpan",
        `Konfigurasi ${res.data.nama_toko} (${res.data.kode_terminal}) tersimpan di Supabase.`
      );
    },
    [pushToast]
  );

  // Konfirmasi Logout
  const handleConfirmLogout = useCallback(async () => {
    await logoutUser();
    pushToast("info", "Keluar dari Sistem", "Sesi Anda telah diakhiri.");
    window.setTimeout(() => router.push("/login"), 350);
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
          Menghubungkan ke database Supabase Mega Mulya Elektronik...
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
        onOpenSwitchAccount={() => {
          void refreshUsers();
          setSwitchModalOpen(true);
        }}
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
          onOpenSwitchAccount={() => {
            void refreshUsers();
            setSwitchModalOpen(true);
          }}
          onNavigateInventoryFilter={(status) => {
            if (currentUser.role === "pembeli") return;
            setStockFilter(status);
            setActiveMenu("inventory");
          }}
        />

        <main className="pos-scroll flex-1 overflow-y-auto px-4 py-5 lg:px-7 lg:py-6">
          <div className="mx-auto max-w-[1440px]">
            {dbWarning && (
              <div className="mb-4 flex items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-[12.5px] text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">
                    Peringatan Koneksi Supabase ({dbWarning})
                  </p>
                  <p className="mt-0.5 text-[12px]">
                    Pastikan seluruh tabel (termasuk tabel{" "}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-bold">
                      keranjang
                    </code>
                    ) di{" "}
                    <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono font-bold">
                      supabase_setup.sql
                    </code>{" "}
                    sudah dijalankan di Supabase SQL Editor.
                  </p>
                </div>
              </div>
            )}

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
                onRestockProduct={handleRestockProduct}
                onDeleteProducts={handleDeleteProducts}
                onImportProducts={handleImportProducts}
                onAddCategory={handleAddCategory}
                onDeleteCategory={handleDeleteCategory}
                onRefreshData={() => loadAllData(currentUser.role)}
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
                onDeleteTransaction={handleDeleteTransaction}
              />
            )}

            {activeMenu === "users" && currentUser.role === "admin" && (
              <UsersManagementPage
                users={users}
                currentUser={currentUser}
                onUsersChanged={refreshUsers}
                onSwitchAccount={handleSwitchAccount}
                onNotify={pushToast}
              />
            )}

            {activeMenu === "settings" && currentUser.role === "admin" && (
              <SettingsReportPage
                products={products}
                categories={categories}
                history={salesHistory}
                customers={customers}
                promos={promos}
                storeSettings={storeSettings}
                onSaveStoreSettings={handleSaveStoreSettings}
                onAddCustomer={handleAddCustomer}
                onDeleteCustomer={handleDeleteCustomer}
                onAddPromo={handleAddPromo}
                onDeletePromo={handleDeletePromo}
                onNotify={pushToast}
              />
            )}

            {activeMenu === "profile" && (
              <ProfilePage
                currentUser={currentUser}
                onUserUpdated={(updated) => {
                  setCurrentUser(updated);
                  void refreshUsers();
                }}
                onNotify={pushToast}
              />
            )}
          </div>
        </main>
      </div>

      {/* Switch Account Modal (Ganti Akun) */}
      <SwitchAccountModal
        open={switchModalOpen}
        users={users}
        currentUser={currentUser}
        onSelectUser={handleSwitchAccount}
        onClose={() => setSwitchModalOpen(false)}
      />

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
