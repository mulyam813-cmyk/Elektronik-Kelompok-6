// =============================================================================
// SATU PINTU DATA (DATA SERVICE) — MEGA MULYA ELEKTRONIK
// 100% Terhubung ke Next.js API Routes (/api/...) -> Database & Storage Supabase
// Tanpa data dummy/mock fallback dan tanpa penyimpanan data di localStorage.
// =============================================================================

import {
  DEFAULT_AVATAR_IMAGE,
  DEFAULT_PRODUCT_IMAGE,
  DEFAULT_STORE_SETTINGS,
} from "@/lib/constants";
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

async function fetchJson<T>(
  url: string,
  options?: RequestInit
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      credentials: "same-origin",
      ...options,
      headers: {
        ...(options?.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...(options?.headers || {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error:
          (json as { error?: string }).error ||
          `Request gagal (HTTP ${res.status})`,
      };
    }
    return { ok: true, data: json as T };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke server API Next.js.",
    };
  }
}

// =============================================================================
// 1. UPLOAD GAMBAR KE SUPABASE STORAGE (FormData -> /api/upload)
// =============================================================================

export function bacaGambarKeBase64(
  file: File,
  maxSizePx = 640
): Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }> {
  return new Promise((resolve) => {
    if (!file.type.startsWith("image/")) {
      resolve({
        ok: false,
        error:
          "Format file tidak valid. Pilih file gambar (JPG, PNG, WEBP, atau SVG).",
      });
      return;
    }

    if (file.size > 3 * 1024 * 1024) {
      resolve({
        ok: false,
        error:
          "Ukuran gambar maksimal 3 MB. Silakan pilih gambar yang lebih kecil.",
      });
      return;
    }

    const reader = new FileReader();
    reader.onerror = () =>
      resolve({ ok: false, error: "Gagal membaca file gambar dari perangkat." });

    reader.onload = () => {
      const rawResult = String(reader.result || "");
      if (file.type === "image/svg+xml") {
        resolve({ ok: true, dataUrl: rawResult });
        return;
      }

      const img = new Image();
      img.onerror = () => resolve({ ok: true, dataUrl: rawResult });
      img.onload = () => {
        const scale = Math.min(1, maxSizePx / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({ ok: true, dataUrl: rawResult });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({ ok: true, dataUrl: canvas.toDataURL("image/jpeg", 0.82) });
      };
      img.src = rawResult;
    };

    reader.readAsDataURL(file);
  });
}

export async function uploadGambarKeServer(
  file: File,
  bucket: "produk" | "avatars" = "produk"
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("bucket", bucket);

  const res = await fetchJson<{ url: string }>("/api/upload", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) return res;
  return { ok: true, url: res.data.url };
}

// =============================================================================
// 2. KATEGORI & PRODUK (FULL CRUD -> SUPABASE)
// =============================================================================

export async function ambilSemuaKategori(): Promise<{
  data: Kategori[];
  dbError?: string;
}> {
  const res = await fetchJson<Kategori[]>("/api/kategori");
  if (!res.ok) return { data: [], dbError: res.error };
  return { data: res.data };
}

export async function tambahKategori(
  nama_kategori: string
): Promise<{ ok: true; data: Kategori } | { ok: false; error: string }> {
  return await fetchJson<Kategori>("/api/kategori", {
    method: "POST",
    body: JSON.stringify({ nama_kategori }),
  });
}

export async function hapusKategori(
  id: number
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetchJson<{ ok: boolean }>(`/api/kategori/${id}`, {
    method: "DELETE",
  });
  return res.ok ? { ok: true } : res;
}

export async function ambilSemuaProduk(): Promise<{
  data: Produk[];
  dbError?: string;
}> {
  const res = await fetchJson<Produk[]>("/api/produk");
  if (!res.ok) return { data: [], dbError: res.error };
  return { data: res.data };
}

export async function tambahProduk(
  data: Omit<Produk, "id" | "nama_kategori">
): Promise<{ ok: true; data: Produk } | { ok: false; error: string }> {
  return await fetchJson<Produk>("/api/produk", {
    method: "POST",
    body: JSON.stringify({
      ...data,
      gambar_produk: data.gambar_produk || DEFAULT_PRODUCT_IMAGE,
    }),
  });
}

export async function updateProduk(
  id: string,
  data: Omit<Produk, "id" | "nama_kategori">
): Promise<{ ok: true; data: Produk } | { ok: false; error: string }> {
  return await fetchJson<Produk>(`/api/produk/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({
      ...data,
      gambar_produk: data.gambar_produk || DEFAULT_PRODUCT_IMAGE,
    }),
  });
}

export async function restokProduk(
  id: string,
  jumlah_tambah: number
): Promise<{ ok: true; data: Produk } | { ok: false; error: string }> {
  return await fetchJson<Produk>(
    `/api/produk/${encodeURIComponent(id)}/restok`,
    {
      method: "PATCH",
      body: JSON.stringify({ jumlah_tambah }),
    }
  );
}

export async function hapusProduk(
  ids: string[]
): Promise<{ ok: true } | { ok: false; error: string }> {
  for (const id of ids) {
    const res = await fetchJson<{ ok: boolean }>(
      `/api/produk/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (!res.ok) return res;
  }
  return { ok: true };
}

export async function importBanyakProduk(
  rows: Array<Omit<Produk, "id" | "nama_kategori">>
): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const res = await fetchJson<{ count: number }>("/api/produk/import", {
    method: "POST",
    body: JSON.stringify(rows),
  });
  if (!res.ok) return res;
  return { ok: true, count: res.data.count };
}

// =============================================================================
// 3. AUTENTIKASI, KELOLA AKUN & GANTI AKUN (FULL CRUD -> SUPABASE `users`)
// =============================================================================

export async function ambilSemuaUser(): Promise<UserAccount[]> {
  const res = await fetchJson<UserAccount[]>("/api/users");
  return res.ok ? res.data : [];
}

export async function tambahUserBaru(payload: {
  nama_lengkap: string;
  username: string;
  email: string;
  password: string;
  no_hp: string;
  alamat: string;
  role: UserRole;
  foto_profil?: string;
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const res = await fetchJson<{ user: UserAccount }>("/api/users", {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      foto_profil: payload.foto_profil || DEFAULT_AVATAR_IMAGE,
    }),
  });
  if (!res.ok) return res;
  return { ok: true, user: res.data.user };
}

export async function hapusUser(
  user_id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetchJson<{ ok: boolean }>(
    `/api/users/${encodeURIComponent(user_id)}`,
    { method: "DELETE" }
  );
  return res.ok ? { ok: true } : res;
}

export async function loginUser(
  usernameAtauEmail: string,
  password: string,
  rememberMe = false
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const res = await fetchJson<{ user: UserAccount }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      username: usernameAtauEmail,
      password,
      remember_me: rememberMe,
    }),
  });

  if (!res.ok) return res;
  return { ok: true, user: res.data.user };
}

export async function gantiAkunAktif(
  user_id: string
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const res = await fetchJson<{ user: UserAccount }>("/api/auth/switch", {
    method: "POST",
    body: JSON.stringify({ user_id }),
  });

  if (!res.ok) return res;
  return { ok: true, user: res.data.user };
}

export async function registerUser(payload: {
  nama_lengkap: string;
  username: string;
  email: string;
  password: string;
  no_hp: string;
  alamat: string;
  role?: UserRole;
}): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const res = await fetchJson<{ user: UserAccount }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (!res.ok) return res;
  return { ok: true, user: res.data.user };
}

export async function ambilUserAktif(): Promise<UserAccount | null> {
  const meRes = await fetchJson<{ user: UserAccount | null }>("/api/auth/me");
  if (meRes.ok && meRes.data.user) {
    return meRes.data.user;
  }
  return null;
}

export async function logoutUser(): Promise<void> {
  await fetchJson<{ ok: boolean }>("/api/auth/logout", { method: "POST" });
}

export async function updateProfilUser(
  user_id: string,
  payload: {
    nama_lengkap: string;
    email: string;
    no_hp: string;
    alamat: string;
    foto_profil: string;
    role?: UserRole;
  }
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const res = await fetchJson<{ user: UserAccount }>(
    `/api/users/${encodeURIComponent(user_id)}`,
    {
      method: "PUT",
      body: JSON.stringify({
        ...payload,
        foto_profil: payload.foto_profil || DEFAULT_AVATAR_IMAGE,
      }),
    }
  );

  if (!res.ok) return res;
  return { ok: true, user: res.data.user };
}

export async function gantiPasswordUser(
  user_id: string,
  password_lama: string,
  password_baru: string
): Promise<{ ok: true; user: UserAccount } | { ok: false; error: string }> {
  const res = await fetchJson<{ ok: boolean; user: UserAccount }>(
    `/api/users/${encodeURIComponent(user_id)}/password`,
    {
      method: "PUT",
      body: JSON.stringify({ password_lama, password_baru }),
    }
  );

  if (!res.ok) return res;
  return { ok: true, user: res.data.user };
}

// =============================================================================
// 4. KERANJANG (SUPABASE `keranjang`), PELANGGAN, PROMO & TRANSAKSI
// =============================================================================

export async function ambilKeranjang(): Promise<{
  data: ItemKeranjang[];
  dbError?: string;
}> {
  const res = await fetchJson<ItemKeranjang[]>("/api/keranjang");
  if (!res.ok) return { data: [], dbError: res.error };
  return { data: res.data };
}

export async function simpanKeranjang(
  items: ItemKeranjang[]
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetchJson<{ ok: boolean }>("/api/keranjang", {
    method: "PUT",
    body: JSON.stringify({
      items: items.map((i) => ({ produk_id: i.produk_id, qty: i.qty })),
    }),
  });
  return res.ok ? { ok: true } : res;
}

export async function kosongkanKeranjang(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const res = await fetchJson<{ ok: boolean }>("/api/keranjang", {
    method: "DELETE",
  });
  return res.ok ? { ok: true } : res;
}

export async function ambilSemuaPelanggan(): Promise<{
  data: Pelanggan[];
  dbError?: string;
}> {
  const res = await fetchJson<Pelanggan[]>("/api/pelanggan");
  if (!res.ok) return { data: [], dbError: res.error };
  return { data: res.data };
}

export async function tambahPelanggan(payload: {
  nama_pelanggan: string;
  no_hp: string;
  tier: Pelanggan["tier"];
  promo_default_id?: string;
}): Promise<{ ok: true; data: Pelanggan } | { ok: false; error: string }> {
  return await fetchJson<Pelanggan>("/api/pelanggan", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function hapusPelanggan(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetchJson<{ ok: boolean }>(
    `/api/pelanggan/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  return res.ok ? { ok: true } : res;
}

export async function ambilSemuaPromo(): Promise<{
  data: Promo[];
  dbError?: string;
}> {
  const res = await fetchJson<Promo[]>("/api/promo");
  if (!res.ok) return { data: [], dbError: res.error };
  return { data: res.data };
}

export async function tambahPromo(payload: {
  nama_promo: string;
  label_singkat: string;
  nominal_diskon: number;
  deskripsi: string;
}): Promise<{ ok: true; data: Promo } | { ok: false; error: string }> {
  return await fetchJson<Promo>("/api/promo", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function hapusPromo(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetchJson<{ ok: boolean }>(
    `/api/promo/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  return res.ok ? { ok: true } : res;
}

export async function ambilRiwayatTransaksi(): Promise<{
  data: Transaksi[];
  dbError?: string;
}> {
  const res = await fetchJson<Transaksi[]>("/api/transaksi");
  if (!res.ok) return { data: [], dbError: res.error };
  return { data: res.data };
}

export async function simpanTransaksi(
  transaksiBaru: Omit<Transaksi, "id">
): Promise<{ ok: true; transaksi: Transaksi } | { ok: false; error: string }> {
  const res = await fetchJson<Transaksi>("/api/transaksi", {
    method: "POST",
    body: JSON.stringify(transaksiBaru),
  });

  if (!res.ok) return res;
  return { ok: true, transaksi: res.data };
}

export async function hapusTransaksi(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await fetchJson<{ ok: boolean }>(
    `/api/transaksi/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
  return res.ok ? { ok: true } : res;
}

// =============================================================================
// 5. LOG AKTIVITAS STOK & PENGATURAN TOKO (SUPABASE)
// =============================================================================

export async function ambilLogStok(): Promise<{
  data: LogStok[];
  dbError?: string;
}> {
  const res = await fetchJson<LogStok[]>("/api/log-stok");
  if (!res.ok) return { data: [], dbError: res.error };
  return { data: res.data };
}

export async function tambahLogStok(
  entry: Omit<LogStok, "id" | "waktu">
): Promise<LogStok | null> {
  const res = await fetchJson<LogStok>("/api/log-stok", {
    method: "POST",
    body: JSON.stringify({
      waktu: formatShortTimeWib(new Date()),
      ...entry,
    }),
  });
  return res.ok ? res.data : null;
}

export async function ambilPengaturanToko(): Promise<{
  data: PengaturanToko;
  dbError?: string;
}> {
  const res = await fetchJson<PengaturanToko>("/api/pengaturan");
  if (!res.ok) return { data: DEFAULT_STORE_SETTINGS, dbError: res.error };
  return { data: res.data };
}

export async function simpanPengaturanToko(
  data: PengaturanToko
): Promise<{ ok: true; data: PengaturanToko } | { ok: false; error: string }> {
  return await fetchJson<PengaturanToko>("/api/pengaturan", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}
