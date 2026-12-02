// =============================================================================
// SATU PINTU DATA (DATA SERVICE) — MEGA MULYA ELEKTRONIK
// =============================================================================
// Semua fungsi yang berhubungan dengan data (produk, kategori, login, register,
// profil akun, keranjang, transaksi, log stok, pengaturan toko) dikumpulkan di
// file ini agar NANTI SANGAT MUDAH disambungkan ke Database (MySQL / PHP /
// Laravel / Node.js).
//
// Saat ini seluruh data disimpan sementara di `localStorage` browser.
// Nanti saat pertemuan kelas, Anda cukup mengubah isi fungsi di file ini
// menjadi `fetch("http://localhost:8000/api/...")` tanpa perlu membongkar
// tampilan UI satu per satu.
// =============================================================================

import {
  DEFAULT_AVATAR_IMAGE,
  DEFAULT_PRODUCT_IMAGE,
  INITIAL_CATEGORIES,
  INITIAL_CUSTOMERS,
  INITIAL_PRODUCTS,
  INITIAL_PROMOS,
  INITIAL_SALES_HISTORY,
  INITIAL_STOCK_LOGS,
  INITIAL_STORE_SETTINGS,
  INITIAL_USERS,
} from "@/data/mockData";
import type {
  ItemKeranjang,
  Kategori,
  LogStok,
  Pelanggan,
  PengaturanToko,
  Produk,
  Promo,
  Transaksi,
  UserAccount,
  UserRole,
} from "@/types/inventory";
import { formatShortTimeWib } from "@/utils/formatters";

// Daftar kunci penyimpanan di localStorage
const STORAGE_KEYS = {
  PRODUK: "mm_produk_v2",
  KATEGORI: "mm_kategori_v2",
  USERS: "mm_users_v2",
  USER_AKTIF: "mm_user_aktif_v2",
  LOGGED_OUT_FLAG: "mm_logged_out_v2",
  KERANJANG: "mm_keranjang_v2",
  TRANSAKSI: "mm_transaksi_v2",
  INVOICE_SEQ: "mm_invoice_seq_v2",
  LOG_STOK: "mm_log_stok_v2",
  PENGATURAN: "mm_pengaturan_toko_v2",
  PELANGGAN: "mm_pelanggan_v2",
  PROMO: "mm_promo_v2",
};

// Helper internal baca & tulis localStorage (aman untuk Next.js SSR)
function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function bacaStorage<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      window.localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function simpanStorage<T>(key: string, data: T): boolean {
  if (!isBrowser()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (err) {
    console.error("Gagal menyimpan ke localStorage (kemungkinan kuota penuh):", err);
    return false;
  }
}

// =============================================================================
// 1. HELPER UPLOAD GAMBAR (SEMENTARA BASE64 -> NANTI FORMDATA KE SERVER)
// =============================================================================

/**
 * Mengubah file gambar dari <input type="file" accept="image/*"> menjadi string Base64
 * yang dikompres ringan agar aman disimpan di localStorage.
 *
 * TODO DATABASE: Saat nanti menyambung ke backend (Laravel / PHP / Node.js),
 * gambar JANGAN disimpan sebagai Base64 ke database. Kirim file aslinya (`File`)
 * menggunakan `FormData`:
 *   const formData = new FormData();
 *   formData.append("gambar_produk", file); // atau "foto_profil"
 *   await fetch("/api/upload", { method: "POST", body: formData });
 */
export function bacaGambarKeBase64(
  file: File,
  maxSizePx = 640
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/")) {
      resolve({
        ok: false,
        error: "Format file tidak valid. Pilih file gambar (JPG, PNG, WEBP, atau SVG).",
      });
      return;
    }

    const maxBytes = 3 * 1024 * 1024; // 3 MB
    if (file.size > maxBytes) {
      resolve({
        ok: false,
        error: "Ukuran gambar maksimal 3 MB. Silakan pilih gambar yang lebih kecil.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      resolve({ ok: false, error: "Gagal membaca file gambar dari perangkat." });
    };

    reader.onload = () => {
      const rawResult = String(reader.result || "");
      // Jika SVG, langsung pakai tanpa canvas
      if (file.type === "image/svg+xml") {
        resolve({ ok: true, dataUrl: rawResult });
        return;
      }

      // Kompres ringan lewat canvas agar ramah kapasitas localStorage
      const img = new Image();
      img.onerror = () => resolve({ ok: true, dataUrl: rawResult });
      img.onload = () => {
        const scale = Math.min(1, maxSizePx / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ ok: true, dataUrl: rawResult });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL("image/jpeg", 0.82);
        resolve({ ok: true, dataUrl: compressed });
      };
      img.src = rawResult;
    };

    reader.readAsDataURL(file);
  });
}

// =============================================================================
// 2. DATA KATEGORI & PRODUK (CRUD INVENTARIS)
// =============================================================================

export function ambilSemuaKategori(): Kategori[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/kategori"); return await res.json();
  return bacaStorage<Kategori[]>(
    STORAGE_KEYS.KATEGORI,
    INITIAL_CATEGORIES as Kategori[]
  );
}

export function ambilNamaKategoriById(kategori_id: number): string {
  const daftar = ambilSemuaKategori();
  const ditemukan = daftar.find((k) => Number(k.id) === Number(kategori_id));
  return ditemukan ? ditemukan.nama_kategori : "Lainnya";
}

export function ambilSemuaProduk(): Produk[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/produk"); return await res.json();
  return bacaStorage<Produk[]>(
    STORAGE_KEYS.PRODUK,
    INITIAL_PRODUCTS as Produk[]
  );
}

export function tambahProduk(
  data: Omit<Produk, "id" | "nama_kategori">
): { ok: true; data: Produk; daftar: Produk[] } | { ok: false; error: string } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh:
  //   const formData = new FormData(); // jika kirim file gambar asli
  //   await fetch("/api/produk", { method: "POST", body: formData });
  const daftarSekarang = ambilSemuaProduk();
  const cleanSku = data.sku.trim().toUpperCase();

  if (daftarSekarang.some((p) => p.sku.toUpperCase() === cleanSku)) {
    return {
      ok: false,
      error: `SKU "${cleanSku}" sudah terdaftar di inventaris.`,
    };
  }

  const produkBaru: Produk = {
    id: `prod-${Date.now()}`,
    ...data,
    sku: cleanSku,
    nama_kategori: ambilNamaKategoriById(data.kategori_id),
    gambar_produk: data.gambar_produk || DEFAULT_PRODUCT_IMAGE,
  };

  const daftarBaru = [produkBaru, ...daftarSekarang];
  const tersimpan = simpanStorage(STORAGE_KEYS.PRODUK, daftarBaru);
  if (!tersimpan) {
    return {
      ok: false,
      error:
        "Penyimpanan lokal penuh. Coba gunakan ukuran gambar yang lebih kecil.",
    };
  }

  return { ok: true, data: produkBaru, daftar: daftarBaru };
}

export function updateProduk(
  id: string,
  data: Omit<Produk, "id" | "nama_kategori">
): { ok: true; data: Produk; daftar: Produk[] } | { ok: false; error: string } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh:
  //   await fetch(`/api/produk/${id}`, { method: "PUT", body: formData / JSON.stringify(data) });
  const daftarSekarang = ambilSemuaProduk();
  const cleanSku = data.sku.trim().toUpperCase();

  const duplikatSku = daftarSekarang.some(
    (p) => p.id !== id && p.sku.toUpperCase() === cleanSku
  );
  if (duplikatSku) {
    return {
      ok: false,
      error: `SKU "${cleanSku}" sudah digunakan oleh produk lain.`,
    };
  }

  const produkUpdate: Produk = {
    id,
    ...data,
    sku: cleanSku,
    nama_kategori: ambilNamaKategoriById(data.kategori_id),
    gambar_produk: data.gambar_produk || DEFAULT_PRODUCT_IMAGE,
  };

  const daftarBaru = daftarSekarang.map((item) =>
    item.id === id ? produkUpdate : item
  );

  const tersimpan = simpanStorage(STORAGE_KEYS.PRODUK, daftarBaru);
  if (!tersimpan) {
    return {
      ok: false,
      error:
        "Gagal menyimpan perubahan (kapasitas localStorage penuh). Gunakan gambar lebih kecil.",
    };
  }

  return { ok: true, data: produkUpdate, daftar: daftarBaru };
}

export function hapusProduk(ids: string[]): {
  dihapus: Produk[];
  daftar: Produk[];
} {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: await fetch(`/api/produk/${id}`, { method: "DELETE" });
  const daftarSekarang = ambilSemuaProduk();
  const dihapus = daftarSekarang.filter((p) => ids.includes(p.id));
  const daftarBaru = daftarSekarang.filter((p) => !ids.includes(p.id));
  simpanStorage(STORAGE_KEYS.PRODUK, daftarBaru);
  return { dihapus, daftar: daftarBaru };
}

export function importBanyakProduk(
  rows: Array<Omit<Produk, "id" | "nama_kategori">>
): { dibuat: Produk[]; daftar: Produk[] } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: await fetch("/api/produk/import", { method: "POST", body: JSON.stringify(rows) });
  const daftarSekarang = ambilSemuaProduk();
  const dibuat: Produk[] = rows.map((row, idx) => ({
    id: `prod-imp-${Date.now()}-${idx}`,
    ...row,
    sku: row.sku.trim().toUpperCase(),
    nama_kategori: ambilNamaKategoriById(row.kategori_id),
    gambar_produk: row.gambar_produk || DEFAULT_PRODUCT_IMAGE,
  }));
  const daftarBaru = [...dibuat, ...daftarSekarang];
  simpanStorage(STORAGE_KEYS.PRODUK, daftarBaru);
  return { dibuat, daftar: daftarBaru };
}

export function kurangiStokProduk(items: ItemKeranjang[]): Produk[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Biasanya pengurangan stok dilakukan otomatis oleh backend saat `POST /api/transaksi`.
  const daftarSekarang = ambilSemuaProduk();
  const daftarBaru = daftarSekarang.map((prod) => {
    const terjual = items.find((c) => c.produk_id === prod.id);
    if (!terjual) return prod;
    return { ...prod, stok: Math.max(0, prod.stok - terjual.qty) };
  });
  simpanStorage(STORAGE_KEYS.PRODUK, daftarBaru);
  return daftarBaru;
}

// =============================================================================
// 3. AUTENTIKASI & PROFIL PENGGUNA (LOGIN, REGISTER, LOGOUT, EDIT PROFIL)
// =============================================================================

export function ambilSemuaUser(): UserAccount[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/users"); return await res.json();
  return bacaStorage<UserAccount[]>(
    STORAGE_KEYS.USERS,
    INITIAL_USERS as UserAccount[]
  );
}

export function loginUser(
  usernameAtauEmail: string,
  password: string
): { ok: true; user: UserAccount } | { ok: false; error: string } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh:
  //   const res = await fetch("/api/login", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify({ username: usernameAtauEmail, password }),
  //   });
  const users = ambilSemuaUser();
  const kunci = usernameAtauEmail.trim().toLowerCase();

  const userCocok = users.find(
    (u) =>
      (u.username.toLowerCase() === kunci || u.email.toLowerCase() === kunci) &&
      u.password === password
  );

  if (!userCocok) {
    return {
      ok: false,
      error: "Username / email atau password salah. Periksa kembali akun Anda.",
    };
  }

  simpanStorage(STORAGE_KEYS.USER_AKTIF, userCocok);
  if (isBrowser()) {
    window.localStorage.removeItem(STORAGE_KEYS.LOGGED_OUT_FLAG);
  }
  return { ok: true, user: userCocok };
}

export function registerUser(payload: {
  nama_lengkap: string;
  username: string;
  email: string;
  password: string;
  no_hp: string;
  alamat: string;
  role?: UserRole;
}): { ok: true; user: UserAccount } | { ok: false; error: string } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh:
  //   const res = await fetch("/api/register", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify(payload),
  //   });
  const users = ambilSemuaUser();
  const cleanUsername = payload.username.trim().toLowerCase();
  const cleanEmail = payload.email.trim().toLowerCase();

  if (users.some((u) => u.username.toLowerCase() === cleanUsername)) {
    return {
      ok: false,
      error: `Username "${cleanUsername}" sudah digunakan. Silakan pilih yang lain.`,
    };
  }

  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return {
      ok: false,
      error: `Email "${cleanEmail}" sudah terdaftar.`,
    };
  }

  const userBaru: UserAccount = {
    id: `usr-${Date.now()}`,
    username: cleanUsername,
    nama_lengkap: payload.nama_lengkap.trim(),
    email: cleanEmail,
    password: payload.password,
    no_hp: payload.no_hp.trim(),
    alamat: payload.alamat.trim(),
    foto_profil: DEFAULT_AVATAR_IMAGE,
    role: payload.role || "pembeli",
    created_at: new Date().toISOString().slice(0, 19).replace("T", " "),
  };

  simpanStorage(STORAGE_KEYS.USERS, [...users, userBaru]);
  simpanStorage(STORAGE_KEYS.USER_AKTIF, userBaru);
  if (isBrowser()) {
    window.localStorage.removeItem(STORAGE_KEYS.LOGGED_OUT_FLAG);
  }

  return { ok: true, user: userBaru };
}

export function ambilUserAktif(): UserAccount | null {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/me"); return await res.json();
  if (!isBrowser()) return INITIAL_USERS[0] as UserAccount;

  const sudahLogout = window.localStorage.getItem(STORAGE_KEYS.LOGGED_OUT_FLAG);
  if (sudahLogout === "true") {
    return null;
  }

  const raw = window.localStorage.getItem(STORAGE_KEYS.USER_AKTIF);
  if (!raw) {
    // Default kunjungan pertama: login otomatis sebagai Admin demo agar aplikasi langsung bisa dilihat
    const defaultAdmin = ambilSemuaUser()[0] || (INITIAL_USERS[0] as UserAccount);
    simpanStorage(STORAGE_KEYS.USER_AKTIF, defaultAdmin);
    return defaultAdmin;
  }

  try {
    const parsed = JSON.parse(raw) as UserAccount;
    // Sinkronkan dengan daftar user terbaru jika ada perubahan profil
    const latest = ambilSemuaUser().find((u) => u.id === parsed.id);
    return latest || parsed;
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: await fetch("/api/logout", { method: "POST" });
  if (!isBrowser()) return;
  window.localStorage.removeItem(STORAGE_KEYS.USER_AKTIF);
  window.localStorage.setItem(STORAGE_KEYS.LOGGED_OUT_FLAG, "true");
}

export function updateProfilUser(
  user_id: string,
  payload: {
    nama_lengkap: string;
    email: string;
    no_hp: string;
    alamat: string;
    foto_profil: string;
  }
): { ok: true; user: UserAccount } | { ok: false; error: string } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh (kirim FormData jika ada file foto_profil):
  //   const formData = new FormData();
  //   formData.append("nama_lengkap", payload.nama_lengkap);
  //   formData.append("foto_profil", fileFoto);
  //   await fetch(`/api/users/${user_id}`, { method: "PUT", body: formData });
  const users = ambilSemuaUser();
  const cleanEmail = payload.email.trim().toLowerCase();

  const emailDipakai = users.some(
    (u) => u.id !== user_id && u.email.toLowerCase() === cleanEmail
  );
  if (emailDipakai) {
    return {
      ok: false,
      error: `Email "${cleanEmail}" sudah digunakan oleh akun lain.`,
    };
  }

  let updatedUser: UserAccount | null = null;
  const usersBaru = users.map((u) => {
    if (u.id !== user_id) return u;
    updatedUser = {
      ...u,
      nama_lengkap: payload.nama_lengkap.trim(),
      email: cleanEmail,
      no_hp: payload.no_hp.trim(),
      alamat: payload.alamat.trim(),
      foto_profil: payload.foto_profil || DEFAULT_AVATAR_IMAGE,
    };
    return updatedUser;
  });

  if (!updatedUser) {
    return { ok: false, error: "Akun pengguna tidak ditemukan." };
  }

  const tersimpan = simpanStorage(STORAGE_KEYS.USERS, usersBaru);
  if (!tersimpan) {
    return {
      ok: false,
      error: "Gagal menyimpan foto profil (kapasitas localStorage penuh).",
    };
  }
  simpanStorage(STORAGE_KEYS.USER_AKTIF, updatedUser);
  return { ok: true, user: updatedUser };
}

export function gantiPasswordUser(
  user_id: string,
  password_lama: string,
  password_baru: string
): { ok: true; user: UserAccount } | { ok: false; error: string } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh:
  //   await fetch(`/api/users/${user_id}/password`, {
  //     method: "PUT",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify({ password_lama, password_baru }),
  //   });
  const users = ambilSemuaUser();
  const target = users.find((u) => u.id === user_id);
  if (!target) {
    return { ok: false, error: "Akun pengguna tidak ditemukan." };
  }
  if (target.password !== password_lama) {
    return { ok: false, error: "Password lama tidak sesuai." };
  }

  const updatedUser: UserAccount = { ...target, password: password_baru };
  const usersBaru = users.map((u) => (u.id === user_id ? updatedUser : u));
  simpanStorage(STORAGE_KEYS.USERS, usersBaru);
  simpanStorage(STORAGE_KEYS.USER_AKTIF, updatedUser);

  return { ok: true, user: updatedUser };
}

// =============================================================================
// 4. KERANJANG BELANJA, PELANGGAN, PROMO & TRANSAKSI
// =============================================================================

export function ambilKeranjang(): ItemKeranjang[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server jika keranjang disimpan di DB
  return bacaStorage<ItemKeranjang[]>(STORAGE_KEYS.KERANJANG, []);
}

export function simpanKeranjang(items: ItemKeranjang[]): void {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  simpanStorage(STORAGE_KEYS.KERANJANG, items);
}

export function kosongkanKeranjang(): void {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  simpanStorage(STORAGE_KEYS.KERANJANG, []);
}

export function ambilSemuaPelanggan(): Pelanggan[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/pelanggan"); return await res.json();
  return bacaStorage<Pelanggan[]>(
    STORAGE_KEYS.PELANGGAN,
    INITIAL_CUSTOMERS as Pelanggan[]
  );
}

export function ambilSemuaPromo(): Promo[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/promo"); return await res.json();
  return bacaStorage<Promo[]>(STORAGE_KEYS.PROMO, INITIAL_PROMOS as Promo[]);
}

export function ambilRiwayatTransaksi(): Transaksi[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/transaksi"); return await res.json();
  return bacaStorage<Transaksi[]>(
    STORAGE_KEYS.TRANSAKSI,
    INITIAL_SALES_HISTORY as Transaksi[]
  );
}

export function ambilNomorUrutInvoice(): number {
  // TODO DATABASE: Nanti nomor invoice otomatis di-generate oleh backend/database
  return bacaStorage<number>(STORAGE_KEYS.INVOICE_SEQ, 43);
}

export function simpanTransaksi(
  transaksiBaru: Transaksi
): { transaksi: Transaksi; daftar: Transaksi[]; nextSeq: number } {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh:
  //   const res = await fetch("/api/transaksi", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify(transaksiBaru),
  //   });
  const daftarSekarang = ambilRiwayatTransaksi();
  const daftarBaru = [transaksiBaru, ...daftarSekarang];
  simpanStorage(STORAGE_KEYS.TRANSAKSI, daftarBaru);

  const nextSeq = ambilNomorUrutInvoice() + 1;
  simpanStorage(STORAGE_KEYS.INVOICE_SEQ, nextSeq);
  kosongkanKeranjang();

  return { transaksi: transaksiBaru, daftar: daftarBaru, nextSeq };
}

// =============================================================================
// 5. LOG AKTIVITAS STOK & PENGATURAN TOKO
// =============================================================================

export function ambilLogStok(): LogStok[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/log-stok"); return await res.json();
  return bacaStorage<LogStok[]>(
    STORAGE_KEYS.LOG_STOK,
    INITIAL_STOCK_LOGS as LogStok[]
  );
}

export function tambahLogStok(
  entry: Omit<LogStok, "id" | "waktu">
): LogStok[] {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: await fetch("/api/log-stok", { method: "POST", body: JSON.stringify(entry) });
  const daftarSekarang = ambilLogStok();
  const logBaru: LogStok = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    waktu: formatShortTimeWib(new Date()),
    ...entry,
  };
  const daftarBaru = [logBaru, ...daftarSekarang].slice(0, 60);
  simpanStorage(STORAGE_KEYS.LOG_STOK, daftarBaru);
  return daftarBaru;
}

export function ambilPengaturanToko(): PengaturanToko {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh: const res = await fetch("/api/pengaturan"); return await res.json();
  return bacaStorage<PengaturanToko>(
    STORAGE_KEYS.PENGATURAN,
    INITIAL_STORE_SETTINGS as PengaturanToko
  );
}

export function simpanPengaturanToko(data: PengaturanToko): PengaturanToko {
  // TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server
  // Contoh:
  //   await fetch("/api/pengaturan", {
  //     method: "PUT",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify(data),
  //   });
  simpanStorage(STORAGE_KEYS.PENGATURAN, data);
  return data;
}
