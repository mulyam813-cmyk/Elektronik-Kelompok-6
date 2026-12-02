# Panduan Penyambungan Frontend ke Database — Mega Mulya Elektronik

Dokumen ini disiapkan khusus agar proyek frontend **Mega Mulya Elektronik** sangat mudah disambungkan secara manual ke backend & database (MySQL + PHP / Laravel / Node.js / Express) pada pertemuan kelas berikutnya.

Saat ini seluruh perubahan data (tambah/edit/hapus produk, upload gambar produk, register/login, edit profil & foto profil, ganti password, transaksi, pengaturan toko) disimpan sementara di **`localStorage`** browser agar semua fitur berjalan realistis saat diuji.

---

## 1. Satu Pintu Data: Lokasi File & Fungsi yang Harus Diubah

Anda **tidak perlu** membongkar banyak file UI satu per satu. Seluruh akses data sudah dikumpulkan di **satu file terpusat**:

> **`src/services/api.ts`**

Di setiap fungsi pada file tersebut sudah terdapat komentar penanda:
`// TODO DATABASE: Ganti bagian localStorage ini dengan fetch() / API ke server`

### Daftar Fungsi di `src/services/api.ts`

| No | Modul | Nama Fungsi | Rekomendasi Endpoint API | Format Kirim Data |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Kategori | `ambilSemuaKategori()` | `GET /api/kategori` | - |
| 2 | Produk | `ambilSemuaProduk()` | `GET /api/produk` | - |
| 3 | Produk | `tambahProduk(data)` | `POST /api/produk` | `FormData` (jika ada file `gambar_produk`) |
| 4 | Produk | `updateProduk(id, data)` | `PUT /api/produk/:id` | `FormData` / JSON |
| 5 | Produk | `hapusProduk(ids)` | `DELETE /api/produk/:id` | JSON / URL Param |
| 6 | Produk | `importBanyakProduk(rows)` | `POST /api/produk/import` | JSON Array |
| 7 | Produk | `kurangiStokProduk(items)` | *(Otomatis di backend saat `POST /api/transaksi`)* | - |
| 8 | Auth | `loginUser(usernameAtauEmail, password)` | `POST /api/login` | JSON (`username`, `password`) |
| 9 | Auth | `registerUser(payload)` | `POST /api/register` | JSON (`nama_lengkap`, `username`, `email`, `no_hp`, `alamat`, `role`, `password`) |
| 10 | Auth | `ambilUserAktif()` | `GET /api/me` | Header `Authorization: Bearer <token>` / Session Cookie |
| 11 | Auth | `logoutUser()` | `POST /api/logout` | Header `Authorization` / Session Cookie |
| 12 | Profil | `updateProfilUser(user_id, payload)` | `PUT /api/users/:id` | `FormData` (jika ada file `foto_profil`) |
| 13 | Profil | `gantiPasswordUser(user_id, password_lama, password_baru)` | `PUT /api/users/:id/password` | JSON (`password_lama`, `password_baru`) |
| 14 | Pelanggan | `ambilSemuaPelanggan()` | `GET /api/pelanggan` | - |
| 15 | Promo | `ambilSemuaPromo()` | `GET /api/promo` | - |
| 16 | Transaksi | `ambilRiwayatTransaksi()` | `GET /api/transaksi` | - |
| 17 | Transaksi | `simpanTransaksi(transaksiBaru)` | `POST /api/transaksi` | JSON (`transaksi` + array `items`) |
| 18 | Log Stok | `ambilLogStok()` | `GET /api/log-stok` | - |
| 19 | Log Stok | `tambahLogStok(entry)` | `POST /api/log-stok` | JSON |
| 20 | Pengaturan | `ambilPengaturanToko()` | `GET /api/pengaturan` | - |
| 21 | Pengaturan | `simpanPengaturanToko(data)` | `PUT /api/pengaturan` | JSON |

### File Tambahan yang Perlu Diperhatikan (Saat Mengubah ke `async/await`)
1. **`src/components/MegaMulyaApp.tsx`** — Tempat memanggil fungsi dari `src/services/api.ts`. Saat fungsi di `api.ts` diubah menjadi `async` (karena memakai `fetch()`), tambahkan `await` di pemanggilannya pada `useEffect` dan handler CRUD/transaksi.
2. **`src/components/auth/LoginForm.tsx`** — Memanggil `loginUser()`.
3. **`src/components/auth/RegisterForm.tsx`** — Memanggil `registerUser()`.
4. **`src/components/profile/ProfilePage.tsx`** — Memanggil `updateProfilUser()`, `gantiPasswordUser()`, dan `bacaGambarKeBase64()`.
5. **`src/components/inventory/ModalForm.tsx`** — Memanggil `bacaGambarKeBase64()` untuk upload `gambar_produk`.

### Catatan Khusus Upload Gambar (`gambar_produk` & `foto_profil`)
Saat ini gambar diubah menjadi string **Base64** oleh `bacaGambarKeBase64()` agar bisa disimpan sementara di `localStorage`.
Saat menyambung ke server/database:
1. Simpan objek `File` asli dari `e.target.files[0]` ke state (misal `selectedFile`).
2. Gunakan `FormData` saat mengirim ke backend agar backend menyimpan file ke folder `uploads/` atau `storage/public/`, lalu hanya **path/URL gambarnya** (contoh: `/uploads/produk/tv-lg.jpg`) yang disimpan di kolom database (`VARCHAR(255)`):

```js
const formData = new FormData();
formData.append("nama_produk", namaProduk);
formData.append("harga", String(harga));
if (selectedFile) {
  formData.append("gambar_produk", selectedFile);
}
await fetch("http://localhost:8000/api/produk", {
  method: "POST",
  body: formData,
});
```

---

## 2. Rekomendasi Struktur Tabel & Kolom Database (`snake_case`)

Seluruh atribut `name` pada `<input>`, `<select>`, `<textarea>`, serta properti objek JavaScript di proyek ini **sudah diseragamkan ke `snake_case`**. Anda tinggal mencocokkannya saat membuat tabel di MySQL / phpMyAdmin / Migration Laravel bersama dosen.

### A. Tabel `users`
Dipakai di: `LoginForm.tsx`, `RegisterForm.tsx`, `ProfilePage.tsx`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan / Atribut Form (`name`) |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` / `VARCHAR(50)` | Primary Key |
| `username` | `VARCHAR(50) UNIQUE NOT NULL` | `name="username"` |
| `nama_lengkap` | `VARCHAR(120) NOT NULL` | `name="nama_lengkap"` |
| `email` | `VARCHAR(120) UNIQUE NOT NULL` | `name="email"` |
| `password` | `VARCHAR(255) NOT NULL` | `name="password"` (simpan hash bcrypt di server!) |
| `no_hp` | `VARCHAR(25)` | `name="no_hp"` |
| `alamat` | `TEXT` | `name="alamat"` |
| `foto_profil` | `VARCHAR(255)` | `name="foto_profil"` (path file / URL) |
| `role` | `ENUM('admin','kasir','pembeli')` | `name="role"`, default `'pembeli'` |
| `created_at` | `TIMESTAMP DEFAULT CURRENT_TIMESTAMP` | Waktu daftar akun |

### B. Tabel `kategori`
Dipakai di: `ModalForm.tsx`, `FilterToolbar.tsx`, `PosQuickPage.tsx`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` | Primary Key (direferensikan oleh `produk.kategori_id`) |
| `nama_kategori` | `VARCHAR(80) NOT NULL` | Televisi, AC, Kulkas, Mesin Cuci, Audio, Small Appliances |

### C. Tabel `produk`
Dipakai di: `ModalForm.tsx`, `DataTable.tsx`, `PosQuickPage.tsx`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan / Atribut Form (`name`) |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` / `VARCHAR(50)` | Primary Key |
| `sku` | `VARCHAR(50) UNIQUE NOT NULL` | `name="sku"` |
| `nama_produk` | `VARCHAR(160) NOT NULL` | `name="nama_produk"` |
| `merek` | `VARCHAR(80) NOT NULL` | `name="merek"` |
| `model` | `VARCHAR(100)` | `name="model"` |
| `kategori_id` | `INT NOT NULL` | Foreign Key -> `kategori(id)`, `name="kategori_id"` |
| `harga_beli` | `BIGINT NOT NULL DEFAULT 0` | Harga modal / HPP, `name="harga_beli"` |
| `harga` | `BIGINT NOT NULL DEFAULT 0` | Harga jual (IDR), `name="harga"` |
| `stok` | `INT NOT NULL DEFAULT 0` | Jumlah stok unit, `name="stok"` |
| `gambar_produk` | `VARCHAR(255)` | Path / URL file gambar, `name="gambar_produk"` |
| `garansi` | `VARCHAR(120)` | `name="garansi"` |
| `deskripsi` | `TEXT` | `name="deskripsi"` |

### D. Tabel `pelanggan`
Dipakai di: `PosQuickPage.tsx`, `CheckoutPage.tsx`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` / `VARCHAR(50)` | Primary Key |
| `nama_pelanggan` | `VARCHAR(120) NOT NULL` | Nama pelanggan / walk-in |
| `no_hp` | `VARCHAR(25)` | Nomor HP pelanggan |
| `tier` | `VARCHAR(40)` | Walk-in, Silver Member, Gold Member, Corporate |
| `promo_default_id` | `VARCHAR(50)` | Foreign Key opsional -> `promo(id)` |

### E. Tabel `promo`
Dipakai di: `PosQuickPage.tsx`, `CheckoutPage.tsx`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` / `VARCHAR(50)` | Primary Key |
| `nama_promo` | `VARCHAR(120) NOT NULL` | Nama lengkap promo |
| `label_singkat` | `VARCHAR(60)` | Label singkat di dropdown |
| `nominal_diskon` | `BIGINT NOT NULL DEFAULT 0` | Besaran potongan (IDR) |
| `deskripsi` | `TEXT` | Keterangan syarat promo |

### F. Tabel `transaksi`
Dipakai di: `CheckoutPage.tsx`, `PosQuickPage.tsx`, `SalesHistoryPage.tsx`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` / `VARCHAR(50)` | Primary Key |
| `no_invoice` | `VARCHAR(60) UNIQUE NOT NULL` | Nomor struk unik |
| `user_id` | `VARCHAR(50) NOT NULL` | Foreign Key -> `users(id)` (kasir / pembeli) |
| `nama_kasir` | `VARCHAR(120)` | Nama operator / pemesan |
| `pelanggan_id` | `VARCHAR(50)` | Foreign Key opsional -> `pelanggan(id)` |
| `nama_pelanggan` | `VARCHAR(120)` | Nama pelanggan saat transaksi |
| `tier_pelanggan` | `VARCHAR(40)` | Tier pelanggan |
| `alamat_pengiriman` | `TEXT` | `name="alamat_pengiriman"` (khusus pembeli online) |
| `subtotal` | `BIGINT NOT NULL` | Total harga item sebelum diskon & pajak |
| `diskon` | `BIGINT NOT NULL DEFAULT 0` | Potongan promo |
| `pajak` | `BIGINT NOT NULL DEFAULT 0` | Nilai PPN |
| `total_bayar` | `BIGINT NOT NULL` | Total tagihan akhir |
| `metode_pembayaran` | `VARCHAR(30) NOT NULL` | Tunai, QRIS, Debit/Kredit |
| `jumlah_bayar` | `BIGINT NOT NULL` | `name="jumlah_bayar"` |
| `kembalian` | `BIGINT NOT NULL DEFAULT 0` | Kembalian tunai |
| `status_transaksi` | `VARCHAR(30) DEFAULT 'Selesai'` | Selesai / Diproses |
| `tanggal_transaksi` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | Waktu transaksi |

### G. Tabel `detail_transaksi`
Dipakai di: array `items` di dalam `Transaksi`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` | Primary Key |
| `transaksi_id` | `VARCHAR(50) NOT NULL` | Foreign Key -> `transaksi(id)` |
| `produk_id` | `VARCHAR(50) NOT NULL` | Foreign Key -> `produk(id)` |
| `sku` | `VARCHAR(50)` | Snapshot SKU saat transaksi |
| `nama_produk` | `VARCHAR(160)` | Snapshot nama produk saat transaksi |
| `harga` | `BIGINT NOT NULL` | Harga satuan saat transaksi |
| `qty` | `INT NOT NULL` | Jumlah unit dibeli |
| `subtotal` | `BIGINT NOT NULL` | `harga * qty` |

### H. Tabel `log_stok`
Dipakai di: `InventoryModals.tsx` (Log Aktivitas Stok).

| Nama Kolom | Tipe Data Rekomendasi | Keterangan |
| :--- | :--- | :--- |
| `id` | `INT AUTO_INCREMENT` | Primary Key |
| `waktu` | `DATETIME DEFAULT CURRENT_TIMESTAMP` | Waktu aktivitas |
| `sku` | `VARCHAR(50)` | SKU produk terkait |
| `nama_produk` | `VARCHAR(160)` | Nama produk terkait |
| `aksi` | `VARCHAR(80)` | Tambah, Edit, Hapus, Penjualan, Restok |
| `detail` | `TEXT` | Keterangan perubahan |
| `pelaku` | `VARCHAR(120)` | Nama user yang melakukan aksi |
| `tipe` | `VARCHAR(20)` | `add`, `edit`, `delete`, `sale`, `restock`, `alert` |

### I. Tabel `pengaturan_toko`
Dipakai di: `SettingsReportPage.tsx`.

| Nama Kolom | Tipe Data Rekomendasi | Keterangan / Atribut Form (`name`) |
| :--- | :--- | :--- |
| `id` | `INT PRIMARY KEY DEFAULT 1` | Satu baris konfigurasi toko |
| `nama_toko` | `VARCHAR(120) NOT NULL` | `name="nama_toko"` |
| `nama_cabang` | `VARCHAR(120)` | `name="nama_cabang"` |
| `kode_terminal` | `VARCHAR(30)` | `name="kode_terminal"` |
| `tarif_ppn` | `DECIMAL(5,2) DEFAULT 11` | `name="tarif_ppn"` |
| `alamat_toko` | `TEXT` | `name="alamat_toko"` |
| `no_telp_toko` | `VARCHAR(30)` | `name="no_telp_toko"` |

---

## 3. Contoh Cepat SQL (MySQL) Siap Import

```sql
CREATE DATABASE IF NOT EXISTS db_mega_mulya;
USE db_mega_mulya;

CREATE TABLE kategori (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_kategori VARCHAR(80) NOT NULL
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  nama_lengkap VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  no_hp VARCHAR(25),
  alamat TEXT,
  foto_profil VARCHAR(255),
  role ENUM('admin', 'kasir', 'pembeli') NOT NULL DEFAULT 'pembeli',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE produk (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sku VARCHAR(50) NOT NULL UNIQUE,
  nama_produk VARCHAR(160) NOT NULL,
  merek VARCHAR(80) NOT NULL,
  model VARCHAR(100),
  kategori_id INT NOT NULL,
  harga_beli BIGINT NOT NULL DEFAULT 0,
  harga BIGINT NOT NULL DEFAULT 0,
  stok INT NOT NULL DEFAULT 0,
  gambar_produk VARCHAR(255),
  garansi VARCHAR(120),
  deskripsi TEXT,
  FOREIGN KEY (kategori_id) REFERENCES kategori(id)
);

CREATE TABLE transaksi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  no_invoice VARCHAR(60) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  nama_kasir VARCHAR(120),
  nama_pelanggan VARCHAR(120),
  tier_pelanggan VARCHAR(40),
  alamat_pengiriman TEXT,
  subtotal BIGINT NOT NULL,
  diskon BIGINT NOT NULL DEFAULT 0,
  pajak BIGINT NOT NULL DEFAULT 0,
  total_bayar BIGINT NOT NULL,
  metode_pembayaran VARCHAR(30) NOT NULL,
  jumlah_bayar BIGINT NOT NULL,
  kembalian BIGINT NOT NULL DEFAULT 0,
  status_transaksi VARCHAR(30) DEFAULT 'Selesai',
  tanggal_transaksi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE detail_transaksi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaksi_id INT NOT NULL,
  produk_id INT NOT NULL,
  sku VARCHAR(50),
  nama_produk VARCHAR(160),
  harga BIGINT NOT NULL,
  qty INT NOT NULL,
  subtotal BIGINT NOT NULL,
  FOREIGN KEY (transaksi_id) REFERENCES transaksi(id) ON DELETE CASCADE,
  FOREIGN KEY (produk_id) REFERENCES produk(id)
);
```

---

## 4. Akun Demo Bawaan untuk Pengujian

| Peran (`role`) | Username | Password | Hak Akses di Aplikasi |
| :--- | :--- | :--- | :--- |
| **Admin** (`admin`) | `admin_mega` | `password123` | Akses penuh: Kasir POS, Kelola Barang (CRUD + Upload Gambar), Checkout, Riwayat Penjualan, Pengaturan & Laporan, Profil Akun |
| **Kasir** (`kasir`) | `kasir_mega` | `password123` | Kasir POS, Cek Stok Inventaris (*read-only*), Checkout, Riwayat Penjualan, Profil Akun |
| **Pembeli** (`pembeli`) | `pembeli_mega` | `password123` | Katalog Belanja Elektronik, Keranjang & Checkout (dengan alamat pengiriman), Riwayat Pesanan Saya, Profil Akun |
