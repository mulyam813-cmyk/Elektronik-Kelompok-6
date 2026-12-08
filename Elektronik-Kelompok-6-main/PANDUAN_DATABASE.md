# Panduan Penyambungan Frontend ke Next.js API Routes + Supabase — Mega Mulya Elektronik

Dokumen ini adalah pegangan lengkap untuk menyambungkan proyek frontend **Mega Mulya Elektronik** ke **Next.js (Backend API Routes)** dan **Supabase (PostgreSQL Database + Storage)** pada pertemuan kelas selanjutnya.

> **Status saat ini:** **FULL-STACK AKTIF!** Seluruh backend **Next.js API Routes (`src/app/api/`)** dan koneksi **Supabase (`src/lib/supabase.ts` & `.env.local`)** sudah tersambung penuh untuk **seluruh 9 tabel + 2 bucket Storage (`produk` & `avatars`)**:
> - **Login, Register, Logout, Ganti Akun (1 klik), & Kelola Akun (CRUD User + Role + Upload Avatar)**
> - **Inventory Produk (CRUD Barang + Upload Gambar + Restok Cepat + Import CSV) & Kelola Kategori**
> - **Kasir POS, Checkout, & Riwayat Penjualan (Simpan Transaksi + Detail + Potong Stok Otomatis + Hapus Transaksi)**
> - **Master Pelanggan, Master Promo/Voucher, Log Aktivitas Stok, & Pengaturan Toko**

---

## 1. Satu Pintu Data: Lokasi File & Fungsi yang Harus Diubah

Anda **tidak perlu** membongkar banyak file tampilan UI satu per satu. Seluruh fungsi akses data sudah dikumpulkan di satu tempat:

> **`src/services/api.ts`**

Di setiap fungsi pada file tersebut sudah ada komentar penanda:
`// TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server`

### Daftar Fungsi di `src/services/api.ts`

| No | Modul | Nama Fungsi | Endpoint Next.js API Route | Format Kirim Data |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Kategori | `ambilSemuaKategori()` | `GET /api/kategori` | - |
| 2 | Produk | `ambilSemuaProduk()` | `GET /api/produk` | - |
| 3 | Produk | `tambahProduk(data)` | `POST /api/produk` | JSON / `FormData` (`gambar_produk`) |
| 4 | Produk | `updateProduk(id, data)` | `PUT /api/produk/[id]` | JSON / `FormData` |
| 5 | Produk | `hapusProduk(ids)` | `DELETE /api/produk/[id]` | URL Param / JSON |
| 6 | Produk | `importBanyakProduk(rows)` | `POST /api/produk/import` | JSON Array |
| 7 | Produk | `kurangiStokProduk(items)` | *(Otomatis di server saat `POST /api/transaksi`)* | - |
| 8 | Auth | `loginUser(usernameAtauEmail, password)` | `POST /api/auth/login` | JSON (`username`, `password`) |
| 9 | Auth | `registerUser(payload)` | `POST /api/auth/register` | JSON (`nama_lengkap`, `username`, `email`, `no_hp`, `alamat`, `role`, `password`) |
| 10 | Auth | `ambilUserAktif()` | `GET /api/auth/me` | Cookie / Token |
| 11 | Auth | `logoutUser()` | `POST /api/auth/logout` | Cookie / Token |
| 12 | Profil | `updateProfilUser(user_id, payload)` | `PUT /api/users/[id]` | JSON / `FormData` (`foto_profil`) |
| 13 | Profil | `gantiPasswordUser(user_id, password_lama, password_baru)` | `PUT /api/users/[id]/password` | JSON (`password_lama`, `password_baru`) |
| 14 | Pelanggan | `ambilSemuaPelanggan()` | `GET /api/pelanggan` | - |
| 15 | Promo | `ambilSemuaPromo()` | `GET /api/promo` | - |
| 16 | Transaksi | `ambilRiwayatTransaksi()` | `GET /api/transaksi` | - |
| 17 | Transaksi | `simpanTransaksi(transaksiBaru)` | `POST /api/transaksi` | JSON (`transaksi` + array `items`) |
| 18 | Log Stok | `ambilLogStok()` | `GET /api/log-stok` | - |
| 19 | Log Stok | `tambahLogStok(entry)` | `POST /api/log-stok` | JSON |
| 20 | Pengaturan | `ambilPengaturanToko()` | `GET /api/pengaturan` | - |
| 21 | Pengaturan | `simpanPengaturanToko(data)` | `PUT /api/pengaturan` | JSON |

### File Frontend Pemanggil `src/services/api.ts`
Saat fungsi di `src/services/api.ts` nanti diubah menjadi `async` (karena memakai `await fetch(...)`), tambahkan `await` di pemanggilannya pada:
1. `src/components/MegaMulyaApp.tsx` (load awal di `useEffect`, CRUD produk, checkout, simpan pengaturan)
2. `src/components/auth/LoginForm.tsx` (`loginUser`)
3. `src/components/auth/RegisterForm.tsx` (`registerUser`)
4. `src/components/profile/ProfilePage.tsx` (`updateProfilUser`, `gantiPasswordUser`, upload `foto_profil`)
5. `src/components/inventory/ModalForm.tsx` (upload `gambar_produk`)

---

## 2. Daftar Rekomendasi Tabel & Kolom (`snake_case`)

Seluruh atribut `name` pada `<input>`, `<select>`, `<textarea>`, dan properti objek JavaScript di proyek ini **sudah diseragamkan ke `snake_case`** sehingga cocok 100% dengan PostgreSQL di Supabase:

| Nama Tabel | Kolom Utama (`snake_case`) |
| :--- | :--- |
| **`kategori`** | `id`, `nama_kategori` |
| **`users`** | `id`, `username`, `nama_lengkap`, `email`, `password`, `no_hp`, `alamat`, `foto_profil`, `role`, `created_at` |
| **`produk`** | `id`, `sku`, `nama_produk`, `merek`, `model`, `kategori_id`, `harga_beli`, `harga`, `stok`, `gambar_produk`, `garansi`, `deskripsi` |
| **`pelanggan`** | `id`, `nama_pelanggan`, `no_hp`, `tier`, `promo_default_id` |
| **`promo`** | `id`, `nama_promo`, `label_singkat`, `nominal_diskon`, `deskripsi` |
| **`transaksi`** | `id`, `no_invoice`, `user_id`, `nama_kasir`, `pelanggan_id`, `nama_pelanggan`, `tier_pelanggan`, `alamat_pengiriman`, `subtotal`, `diskon`, `pajak`, `total_bayar`, `metode_pembayaran`, `jumlah_bayar`, `kembalian`, `status_transaksi`, `tanggal_transaksi` |
| **`detail_transaksi`** | `id`, `transaksi_id`, `produk_id`, `sku`, `nama_produk`, `harga`, `qty`, `subtotal` |
| **`log_stok`** | `id`, `waktu`, `sku`, `nama_produk`, `aksi`, `detail`, `pelaku`, `tipe` |
| **`pengaturan_toko`** | `id`, `nama_toko`, `nama_cabang`, `kode_terminal`, `tarif_ppn`, `alamat_toko`, `no_telp_toko` |

---

## 3. Langkah Setup Supabase (SQL Editor & Storage)

### Langkah A: Buat Proyek & Salin Kunci API
1. Buka [supabase.com](https://supabase.com), klik **New Project**, beri nama misal `mega-mulya-elektronik`.
2. Masuk ke menu **Project Settings → API** dan salin:
   - **Project URL**
   - **anon public key**
   - **service_role key** *(khusus dipakai di sisi server Next.js API Route, JANGAN pakai prefix `NEXT_PUBLIC_`)*
3. Di folder proyek `Elektronik-Kelompok-6-main`, salin `.env.example` menjadi `.env.local` dan tambahkan:

```env
NEXT_PUBLIC_APP_NAME="Mega Mulya Elektronik"
NEXT_PUBLIC_APP_URL="http://localhost:3000"

NEXT_PUBLIC_SUPABASE_URL="https://xxxx-project-id.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOi..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOi..."
```

4. Install library Supabase (dan `bcryptjs` untuk enkripsi password di backend):

```bash
npm install @supabase/supabase-js bcryptjs
npm install -D @types/bcryptjs
```

---

### Langkah B: Jalankan SQL PostgreSQL di Supabase SQL Editor
Buka menu **SQL Editor → New Query** di dashboard Supabase, lalu *copy-paste* dan jalankan SQL berikut:

```sql
-- ============================================================================
-- SCHEMA DATABASE POSTGRESQL (SUPABASE) — MEGA MULYA ELEKTRONIK
-- ============================================================================

-- 1. Tabel Kategori
CREATE TABLE IF NOT EXISTS kategori (
  id BIGSERIAL PRIMARY KEY,
  nama_kategori VARCHAR(80) NOT NULL UNIQUE
);

-- 2. Tabel Users
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) NOT NULL UNIQUE,
  nama_lengkap VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  no_hp VARCHAR(25),
  alamat TEXT,
  foto_profil TEXT DEFAULT '/images/default-avatar.svg',
  role VARCHAR(20) NOT NULL DEFAULT 'pembeli' CHECK (role IN ('admin', 'kasir', 'pembeli')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Produk
CREATE TABLE IF NOT EXISTS produk (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(50) NOT NULL UNIQUE,
  nama_produk VARCHAR(160) NOT NULL,
  merek VARCHAR(80) NOT NULL,
  model VARCHAR(100) DEFAULT 'Standar',
  kategori_id BIGINT NOT NULL REFERENCES kategori(id) ON UPDATE CASCADE,
  harga_beli BIGINT NOT NULL DEFAULT 0 CHECK (harga_beli >= 0),
  harga BIGINT NOT NULL DEFAULT 0 CHECK (harga >= 0),
  stok INT NOT NULL DEFAULT 0 CHECK (stok >= 0),
  gambar_produk TEXT DEFAULT '/images/default-product.svg',
  garansi VARCHAR(120) DEFAULT '1 Tahun Garansi Resmi',
  deskripsi TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Promo
CREATE TABLE IF NOT EXISTS promo (
  id VARCHAR(50) PRIMARY KEY,
  nama_promo VARCHAR(120) NOT NULL,
  label_singkat VARCHAR(60) NOT NULL,
  nominal_diskon BIGINT NOT NULL DEFAULT 0 CHECK (nominal_diskon >= 0),
  deskripsi TEXT
);

-- 5. Tabel Pelanggan
CREATE TABLE IF NOT EXISTS pelanggan (
  id VARCHAR(50) PRIMARY KEY,
  nama_pelanggan VARCHAR(120) NOT NULL,
  no_hp VARCHAR(25),
  tier VARCHAR(40) DEFAULT 'Walk-in',
  promo_default_id VARCHAR(50) REFERENCES promo(id) ON DELETE SET NULL
);

-- 6. Tabel Transaksi
CREATE TABLE IF NOT EXISTS transaksi (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  no_invoice VARCHAR(60) NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id),
  nama_kasir VARCHAR(120),
  pelanggan_id VARCHAR(50),
  nama_pelanggan VARCHAR(120) NOT NULL,
  tier_pelanggan VARCHAR(40) DEFAULT 'Walk-in',
  alamat_pengiriman TEXT,
  subtotal BIGINT NOT NULL DEFAULT 0,
  diskon BIGINT NOT NULL DEFAULT 0,
  pajak BIGINT NOT NULL DEFAULT 0,
  total_bayar BIGINT NOT NULL DEFAULT 0,
  metode_pembayaran VARCHAR(30) NOT NULL,
  jumlah_bayar BIGINT NOT NULL DEFAULT 0,
  kembalian BIGINT NOT NULL DEFAULT 0,
  status_transaksi VARCHAR(30) NOT NULL DEFAULT 'Selesai',
  tanggal_transaksi TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tabel Detail Transaksi
CREATE TABLE IF NOT EXISTS detail_transaksi (
  id BIGSERIAL PRIMARY KEY,
  transaksi_id UUID NOT NULL REFERENCES transaksi(id) ON DELETE CASCADE,
  produk_id UUID NOT NULL REFERENCES produk(id),
  sku VARCHAR(50) NOT NULL,
  nama_produk VARCHAR(160) NOT NULL,
  harga BIGINT NOT NULL,
  qty INT NOT NULL CHECK (qty > 0),
  subtotal BIGINT NOT NULL
);

-- 8. Tabel Log Stok
CREATE TABLE IF NOT EXISTS log_stok (
  id BIGSERIAL PRIMARY KEY,
  waktu TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sku VARCHAR(50) NOT NULL,
  nama_produk VARCHAR(160) NOT NULL,
  aksi VARCHAR(80) NOT NULL,
  detail TEXT,
  pelaku VARCHAR(120),
  tipe VARCHAR(20) NOT NULL DEFAULT 'edit'
);

-- 9. Tabel Pengaturan Toko (cukup 1 baris dengan id = 1)
CREATE TABLE IF NOT EXISTS pengaturan_toko (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_toko VARCHAR(120) NOT NULL DEFAULT 'Mega Mulya Elektronik',
  nama_cabang VARCHAR(120) NOT NULL DEFAULT 'Cabang Utama - Mega Mulya',
  kode_terminal VARCHAR(30) NOT NULL DEFAULT 'MM-01',
  tarif_ppn NUMERIC(5,2) NOT NULL DEFAULT 11,
  alamat_toko TEXT,
  no_telp_toko VARCHAR(30)
);

-- ============================================================================
-- DATA AWAL (SEED) KATEGORI, PROMO, PELANGGAN, & PENGATURAN TOKO
-- ============================================================================
INSERT INTO kategori (id, nama_kategori) VALUES
  (1, 'Televisi'),
  (2, 'AC'),
  (3, 'Kulkas'),
  (4, 'Mesin Cuci'),
  (5, 'Audio'),
  (6, 'Small Appliances')
ON CONFLICT (id) DO NOTHING;

INSERT INTO promo (id, nama_promo, label_singkat, nominal_diskon, deskripsi) VALUES
  ('promo-none', 'Tanpa Promo / Harga Normal', 'Tanpa Promo', 0, 'Harga normal tanpa potongan.'),
  ('promo-member-100', 'Promo Member Aktif (-Rp 100.000)', 'Diskon Member', 100000, 'Potongan langsung Rp 100.000.'),
  ('promo-gold-250', 'Promo Gold Member (-Rp 250.000)', 'Diskon Gold', 250000, 'Potongan eksklusif member Gold.'),
  ('promo-bundle-500', 'Paket Bundling Elektronik (-Rp 500.000)', 'Diskon Bundling', 500000, 'Potongan paket bundling elektronik.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO pelanggan (id, nama_pelanggan, no_hp, tier, promo_default_id) VALUES
  ('cust-walkin', 'Umum / Walk-in Customer', '-', 'Walk-in', 'promo-none'),
  ('cust-001', 'Budi Santoso', '0812-3456-7890', 'Gold Member', 'promo-gold-250'),
  ('cust-002', 'Siti Rahmawati', '0857-8821-4402', 'Silver Member', 'promo-member-100'),
  ('cust-003', 'PT Sinar Graha Properti', '021-5590-8812', 'Corporate', 'promo-bundle-500')
ON CONFLICT (id) DO NOTHING;

INSERT INTO pengaturan_toko (id, nama_toko, nama_cabang, kode_terminal, tarif_ppn, alamat_toko, no_telp_toko)
VALUES (1, 'Mega Mulya Elektronik', 'Cabang Utama - Mega Mulya', 'MM-01', 11, 'Jl. Sudirman No. 88, Jakarta Pusat', '(021) 555-0199')
ON CONFLICT (id) DO NOTHING;
```

> **Catatan RLS (Row Level Security):**
> Karena kita mengakses Supabase melalui **Next.js API Route (Server)** menggunakan `SUPABASE_SERVICE_ROLE_KEY`, semua query dari backend Next.js akan berjalan tanpa terblokir RLS. Pastikan `SUPABASE_SERVICE_ROLE_KEY` **hanya** dipakai di folder `src/app/api/` (server), tidak pernah di komponen `"use client"`.

---

### Langkah C: Buat Bucket Supabase Storage (Untuk Upload Gambar)
Agar gambar produk (`gambar_produk`) dan foto profil (`foto_profil`) tersimpan permanen sebagai file (bukan Base64):
1. Di dashboard Supabase, buka menu **Storage → New bucket**.
2. Buat 2 bucket dengan opsi **Public bucket = ON**:
   - Nama bucket 1: **`produk`** (untuk foto barang elektronik)
   - Nama bucket 2: **`avatars`** (untuk foto profil pengguna)
3. Nanti API Route Next.js akan mengunggah file ke bucket tersebut lalu menyimpan *public URL*-nya (contoh: `https://xxxx.supabase.co/storage/v1/object/public/produk/tv-lg.jpg`) ke kolom `gambar_produk` atau `foto_profil`.

---

## 4. Contoh Kode Backend Next.js (`src/lib/supabase.ts` & `src/app/api/`)

### A. Koneksi Supabase Server — `src/lib/supabase.ts`
Buat file `src/lib/supabase.ts`:

```ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Client khusus server (dipakai di dalam src/app/api/**/route.ts)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
```

### B. API Route Produk (GET & POST) — `src/app/api/produk/route.ts`

```ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

// GET /api/produk -> ambil semua produk beserta nama_kategori
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("produk")
    .select("*, kategori(nama_kategori)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Ratakan hasil JOIN agar cocok dengan tipe `Produk` di frontend
  const formatted = (data ?? []).map((item) => ({
    ...item,
    nama_kategori: item.kategori?.nama_kategori ?? "Lainnya",
  }));

  return NextResponse.json(formatted);
}

// POST /api/produk -> tambah produk baru
export async function POST(request: Request) {
  const body = await request.json();

  const { data, error } = await supabaseAdmin
    .from("produk")
    .insert({
      sku: body.sku,
      nama_produk: body.nama_produk,
      merek: body.merek,
      model: body.model,
      kategori_id: body.kategori_id,
      harga_beli: body.harga_beli,
      harga: body.harga,
      stok: body.stok,
      gambar_produk: body.gambar_produk,
      garansi: body.garansi,
      deskripsi: body.deskripsi,
    })
    .select("*, kategori(nama_kategori)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(
    { ...data, nama_kategori: data.kategori?.nama_kategori ?? "Lainnya" },
    { status: 201 }
  );
}
```

### C. API Route Edit & Hapus Produk — `src/app/api/produk/[id]/route.ts`

```ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

// PUT /api/produk/:id
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const { data, error } = await supabaseAdmin
    .from("produk")
    .update({
      sku: body.sku,
      nama_produk: body.nama_produk,
      merek: body.merek,
      model: body.model,
      kategori_id: body.kategori_id,
      harga_beli: body.harga_beli,
      harga: body.harga,
      stok: body.stok,
      gambar_produk: body.gambar_produk,
      garansi: body.garansi,
      deskripsi: body.deskripsi,
    })
    .eq("id", id)
    .select("*, kategori(nama_kategori)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    ...data,
    nama_kategori: data.kategori?.nama_kategori ?? "Lainnya",
  });
}

// DELETE /api/produk/:id
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error } = await supabaseAdmin.from("produk").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
```

### D. API Route Upload Gambar ke Supabase Storage — `src/app/api/upload/route.ts`

```ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

// POST /api/upload -> menerima FormData berisi `file` dan `bucket` ('produk' | 'avatars')
export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const bucket = String(formData.get("bucket") || "produk");

  if (!file) {
    return NextResponse.json({ error: "File tidak ditemukan." }, { status: 400 });
  }

  const ext = file.name.split(".").pop() || "jpg";
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await supabaseAdmin.storage
    .from(bucket)
    .upload(fileName, buffer, { contentType: file.type, upsert: false });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 500 });
  }

  const { data } = supabaseAdmin.storage.from(bucket).getPublicUrl(fileName);
  return NextResponse.json({ url: data.publicUrl });
}
```

### E. API Route Login & Register — `src/app/api/auth/login/route.ts`

```ts
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabaseAdmin } from "@/lib/supabase";

export async function POST(request: Request) {
  const { username, password } = await request.json();
  const kunci = String(username || "").trim().toLowerCase();

  const { data: user, error } = await supabaseAdmin
    .from("users")
    .select("*")
    .or(`username.eq.${kunci},email.eq.${kunci}`)
    .single();

  if (error || !user) {
    return NextResponse.json(
      { error: "Username / email atau password salah." },
      { status: 401 }
    );
  }

  const cocok = await bcrypt.compare(password, user.password);
  if (!cocok) {
    return NextResponse.json(
      { error: "Username / email atau password salah." },
      { status: 401 }
    );
  }

  // Jangan kirim hash password ke frontend
  const { password: _hidden, ...safeUser } = user;
  return NextResponse.json({ user: safeUser });
}
```

### F. API Route Transaksi (Simpan Struk + Potong Stok) — `src/app/api/transaksi/route.ts`

```ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

// GET /api/transaksi -> ambil riwayat beserta detail item
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("transaksi")
    .select("*, items:detail_transaksi(*)")
    .order("tanggal_transaksi", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(data);
}

// POST /api/transaksi -> simpan header transaksi, detail item, dan kurangi stok produk
export async function POST(request: Request) {
  const body = await request.json();
  const { items, ...header } = body;

  // 1. Insert header transaksi
  const { data: trx, error: trxErr } = await supabaseAdmin
    .from("transaksi")
    .insert(header)
    .select()
    .single();

  if (trxErr || !trx) {
    return NextResponse.json({ error: trxErr?.message }, { status: 400 });
  }

  // 2. Insert detail_transaksi
  const detailRows = items.map((it: Record<string, unknown>) => ({
    transaksi_id: trx.id,
    produk_id: it.produk_id,
    sku: it.sku,
    nama_produk: it.nama_produk,
    harga: it.harga,
    qty: it.qty,
    subtotal: it.subtotal,
  }));

  const { error: detErr } = await supabaseAdmin
    .from("detail_transaksi")
    .insert(detailRows);

  if (detErr) {
    return NextResponse.json({ error: detErr.message }, { status: 400 });
  }

  // 3. Kurangi stok masing-masing produk
  for (const it of items) {
    const { data: prod } = await supabaseAdmin
      .from("produk")
      .select("stok")
      .eq("id", it.produk_id)
      .single();

    if (prod) {
      await supabaseAdmin
        .from("produk")
        .update({ stok: Math.max(0, prod.stok - it.qty) })
        .eq("id", it.produk_id);
    }
  }

  return NextResponse.json({ ...trx, items }, { status: 201 });
}
```

---

## 5. Cara Mengganti `localStorage` di `src/services/api.ts`

Contoh perbandingan sebelum dan sesudah mengganti fungsi `ambilSemuaProduk()` di `src/services/api.ts`:

```ts
// SEBELUM (localStorage sementara)
export function ambilSemuaProduk(): Produk[] {
  return bacaStorage<Produk[]>(STORAGE_KEYS.PRODUK, INITIAL_PRODUCTS as Produk[]);
}

// SESUDAH (terhubung ke Next.js API Route + Supabase)
export async function ambilSemuaProduk(): Promise<Produk[]> {
  const res = await fetch("/api/produk", { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal mengambil data produk");
  return await res.json();
}
```

Untuk upload gambar (`gambar_produk` / `foto_profil`):

```ts
export async function uploadGambarKeSupabase(
  file: File,
  bucket: "produk" | "avatars" = "produk"
): Promise<string> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("bucket", bucket);

  const res = await fetch("/api/upload", { method: "POST", body: formData });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Upload gambar gagal");
  return data.url; // Public URL dari Supabase Storage
}
```

---

## 6. Akun Demo Bawaan untuk Pengujian Frontend Saat Ini

| Peran (`role`) | Username | Password | Hak Akses di Aplikasi |
| :--- | :--- | :--- | :--- |
| **Admin** (`admin`) | `admin_mega` | `password123` | Akses penuh: Kasir POS, Kelola Barang (CRUD + Upload Gambar), Checkout, Riwayat Penjualan, Pengaturan & Laporan, Profil Akun |
| **Kasir** (`kasir`) | `kasir_mega` | `password123` | Kasir POS, Cek Stok Inventaris (*read-only*), Checkout, Riwayat Penjualan, Profil Akun |
| **Pembeli** (`pembeli`) | `pembeli_mega` | `password123` | Katalog Belanja Elektronik, Keranjang & Checkout (dengan alamat pengiriman), Riwayat Pesanan Saya, Profil Akun |
