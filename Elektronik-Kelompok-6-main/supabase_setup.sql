-- =============================================================================
-- SETUP DATABASE SUPABASE (POSTGRESQL) — MEGA MULYA ELEKTRONIK
-- =============================================================================
-- Cara pakai:
-- 1. Buka dashboard Supabase -> menu "SQL Editor" -> "New Query"
-- 2. Copy seluruh isi file ini, paste ke SQL Editor, lalu klik "Run"
-- 3. Semua 9 tabel, data awal (akun demo + 14 produk), dan 2 bucket Storage
--    (`produk` & `avatars`) akan otomatis dibuat dan siap dipakai!
-- =============================================================================

-- 1. Tabel Kategori
CREATE TABLE IF NOT EXISTS kategori (
  id BIGSERIAL PRIMARY KEY,
  nama_kategori VARCHAR(80) NOT NULL UNIQUE
);

-- 2. Tabel Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  username VARCHAR(50) NOT NULL UNIQUE,
  nama_lengkap VARCHAR(120) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  no_hp VARCHAR(25) DEFAULT '',
  alamat TEXT DEFAULT '',
  foto_profil TEXT DEFAULT '/images/default-avatar.svg',
  role VARCHAR(20) NOT NULL DEFAULT 'pembeli' CHECK (role IN ('admin', 'kasir', 'pembeli')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Produk
CREATE TABLE IF NOT EXISTS produk (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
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
  deskripsi TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabel Promo
CREATE TABLE IF NOT EXISTS promo (
  id TEXT PRIMARY KEY,
  nama_promo VARCHAR(120) NOT NULL,
  label_singkat VARCHAR(60) NOT NULL,
  nominal_diskon BIGINT NOT NULL DEFAULT 0 CHECK (nominal_diskon >= 0),
  deskripsi TEXT DEFAULT ''
);

-- 5. Tabel Pelanggan
CREATE TABLE IF NOT EXISTS pelanggan (
  id TEXT PRIMARY KEY,
  nama_pelanggan VARCHAR(120) NOT NULL,
  no_hp VARCHAR(25) DEFAULT '-',
  tier VARCHAR(40) DEFAULT 'Walk-in',
  promo_default_id TEXT REFERENCES promo(id) ON DELETE SET NULL
);

-- 6. Tabel Transaksi
CREATE TABLE IF NOT EXISTS transaksi (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  no_invoice VARCHAR(60) NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  nama_kasir VARCHAR(120) NOT NULL DEFAULT '',
  pelanggan_id TEXT,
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
  tanggal_transaksi TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tabel Detail Transaksi
CREATE TABLE IF NOT EXISTS detail_transaksi (
  id BIGSERIAL PRIMARY KEY,
  transaksi_id TEXT NOT NULL REFERENCES transaksi(id) ON DELETE CASCADE,
  produk_id TEXT REFERENCES produk(id) ON DELETE SET NULL,
  sku VARCHAR(50) NOT NULL,
  nama_produk VARCHAR(160) NOT NULL,
  harga BIGINT NOT NULL,
  qty INT NOT NULL CHECK (qty > 0),
  subtotal BIGINT NOT NULL
);

-- 8. Tabel Log Stok
CREATE TABLE IF NOT EXISTS log_stok (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  waktu VARCHAR(40) NOT NULL,
  sku VARCHAR(50) NOT NULL,
  nama_produk VARCHAR(160) NOT NULL,
  aksi VARCHAR(80) NOT NULL,
  detail TEXT DEFAULT '',
  pelaku VARCHAR(120) DEFAULT 'Sistem',
  tipe VARCHAR(20) NOT NULL DEFAULT 'edit',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Tabel Pengaturan Toko (hanya 1 baris id = 1)
CREATE TABLE IF NOT EXISTS pengaturan_toko (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  nama_toko VARCHAR(120) NOT NULL DEFAULT 'Mega Mulya Elektronik',
  nama_cabang VARCHAR(120) NOT NULL DEFAULT 'Cabang Utama - Mega Mulya',
  kode_terminal VARCHAR(30) NOT NULL DEFAULT 'MM-01',
  tarif_ppn NUMERIC(5,2) NOT NULL DEFAULT 11,
  alamat_toko TEXT DEFAULT '',
  no_telp_toko VARCHAR(30) DEFAULT ''
);

-- 10. Tabel Keranjang Belanja (tersimpan per user_id di Supabase)
CREATE TABLE IF NOT EXISTS keranjang (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  produk_id TEXT NOT NULL REFERENCES produk(id) ON DELETE CASCADE,
  qty INT NOT NULL CHECK (qty > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, produk_id)
);

-- =============================================================================
-- IZIN AKSES & NONAKTIFKAN RLS SEMENTARA (AGAR PUBLISHABLE KEY BISA AKSES LANGSUNG)
-- Catatan: Untuk produksi skala besar, pakai SUPABASE_SERVICE_ROLE_KEY di server
-- dan aktifkan kembali RLS pada seluruh tabel.
-- =============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER TABLE kategori DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE produk DISABLE ROW LEVEL SECURITY;
ALTER TABLE promo DISABLE ROW LEVEL SECURITY;
ALTER TABLE pelanggan DISABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi DISABLE ROW LEVEL SECURITY;
ALTER TABLE detail_transaksi DISABLE ROW LEVEL SECURITY;
ALTER TABLE log_stok DISABLE ROW LEVEL SECURITY;
ALTER TABLE pengaturan_toko DISABLE ROW LEVEL SECURITY;
ALTER TABLE keranjang DISABLE ROW LEVEL SECURITY;

-- =============================================================================
-- STORAGE BUCKETS UNTUK GAMBAR PRODUK & FOTO PROFIL
-- =============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('produk', 'produk', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read produk & avatars" ON storage.objects;
CREATE POLICY "Public read produk & avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('produk', 'avatars'));

DROP POLICY IF EXISTS "Public upload produk & avatars" ON storage.objects;
CREATE POLICY "Public upload produk & avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('produk', 'avatars'));

DROP POLICY IF EXISTS "Public update produk & avatars" ON storage.objects;
CREATE POLICY "Public update produk & avatars"
  ON storage.objects FOR UPDATE
  USING (bucket_id IN ('produk', 'avatars'));

-- =============================================================================
-- SEED DATA AWAL (KATEGORI, AKUN DEMO, PRODUK, PROMO, PELANGGAN, PENGATURAN)
-- =============================================================================

INSERT INTO kategori (id, nama_kategori) VALUES
  (1, 'Televisi'),
  (2, 'AC'),
  (3, 'Kulkas'),
  (4, 'Mesin Cuci'),
  (5, 'Audio'),
  (6, 'Small Appliances')
ON CONFLICT (id) DO NOTHING;

-- Akun Demo (password semua akun demo: password123)
INSERT INTO users (id, username, nama_lengkap, email, password, no_hp, alamat, foto_profil, role) VALUES
  ('usr-admin-01', 'admin_mega', 'Hendra Wijaya', 'admin@megamulya.id', 'password123', '0811-2233-4455', 'Jl. Sudirman No. 88, Jakarta Pusat', '/images/default-avatar.svg', 'admin'),
  ('usr-kasir-01', 'kasir_mega', 'Ahmad Subagyo', 'kasir01@megamulya.id', 'password123', '0812-8877-6655', 'Jl. Kemanggisan Raya No. 14, Jakarta Barat', '/images/default-avatar.svg', 'kasir'),
  ('usr-pembeli-01', 'pembeli_mega', 'Rina Kartika', 'rina.kartika@email.com', 'password123', '0856-9012-3344', 'Jl. Melati Indah Blok B2 No. 7, Depok', '/images/default-avatar.svg', 'pembeli')
ON CONFLICT (id) DO NOTHING;

INSERT INTO promo (id, nama_promo, label_singkat, nominal_diskon, deskripsi) VALUES
  ('promo-none', 'Tanpa Promo / Harga Normal', 'Tanpa Promo', 0, 'Tidak menerapkan potongan harga pada transaksi ini.'),
  ('promo-member-100', 'Promo Member Aktif (-Rp 100.000)', 'Diskon Member', 100000, 'Potongan langsung Rp 100.000 untuk transaksi elektronik reguler.'),
  ('promo-gold-250', 'Promo Gold Member (-Rp 250.000)', 'Diskon Gold', 250000, 'Potongan eksklusif member Gold minimal belanja Rp 5.000.000.'),
  ('promo-bundle-500', 'Paket Bundling Elektronik (-Rp 500.000)', 'Diskon Bundling', 500000, 'Potongan paket TV + AC / Kulkas Cabang Utama Mega Mulya.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO pelanggan (id, nama_pelanggan, no_hp, tier, promo_default_id) VALUES
  ('cust-walkin', 'Umum / Walk-in Customer', '-', 'Walk-in', 'promo-none'),
  ('cust-001', 'Budi Santoso', '0812-3456-7890', 'Gold Member', 'promo-gold-250'),
  ('cust-002', 'Siti Rahmawati', '0857-8821-4402', 'Silver Member', 'promo-member-100'),
  ('cust-003', 'PT Sinar Graha Properti', '021-5590-8812', 'Corporate', 'promo-bundle-500')
ON CONFLICT (id) DO NOTHING;

INSERT INTO produk (id, sku, nama_produk, merek, model, kategori_id, harga_beli, harga, stok, gambar_produk, garansi, deskripsi) VALUES
  ('prod-tv-43lg', 'SKU-TV-43LG', 'LG Smart TV 43 Inch UHD 4K', 'LG Electronics', 'Model 43UR7500PSC', 1, 3650000, 4299000, 14, '/products/lg-tv.jpg', '2 Tahun Resmi LG Indonesia', 'Smart TV 4K UHD dengan prosesor AI a5 Gen6 dan WebOS terbaru.'),
  ('prod-ac-1pkdk', 'SKU-AC-1PKDK', 'Daikin Flash Inverter 1 PK FTKQ25', 'Daikin', 'R32 Eco Tough', 2, 4300000, 5150000, 8, '/products/daikin-ac.jpg', '3 Tahun Sparepart & Kompresor', 'AC inverter hemat listrik dengan refrigeran R32 ramah lingkungan.'),
  ('prod-kl-2psm', 'SKU-KL-2PSM', 'Samsung Twin Cooling Plus 321L', 'Samsung', 'RT32K5032S8', 3, 5800000, 6999000, 3, '/products/sharp-fridge.jpg', '10 Tahun Digital Inverter Kompresor', 'Kulkas 2 pintu dengan teknologi Twin Cooling Plus menjaga kesegaran.'),
  ('prod-mc-8kspa', 'SKU-MC-8KSPA', 'Panasonic Front Load 8kg Inverter', 'Panasonic', 'NA-128XB1WNE', 4, 4100000, 4900000, 0, '/products/electrolux-washer.jpg', '12 Tahun Motor Inverter', 'Mesin cuci bukaan depan 8 kg dengan fitur cuci cepat 15 menit.'),
  ('prod-sp-sony', 'SKU-SP-SONY', 'Sony Wireless Speaker Extra Bass SRS-XB23', 'Sony', 'IP67 Waterproof', 5, 1100000, 1499000, 22, '/products/soundbar.svg', '1 Tahun Resmi Sony Indonesia', 'Speaker Bluetooth portabel tahan air dan debu dengan suara Extra Bass.'),
  ('prod-mw-shrp', 'SKU-MW-SHRP', 'Sharp Microwave Grill 25L', 'Sharp', 'R-728IN-ST', 6, 1250000, 1650000, 9, '/products/panasonic-microwave.jpg', '1 Tahun Resmi Sharp', 'Microwave 25 liter dengan fungsi pemanggang dan panel sentuh digital.'),
  ('prod-tv-55sm', 'SKU-TV-55SM', 'Samsung Smart TV 55 Inch QLED 4K', 'Samsung Electronics', 'Model QA55Q60DAKXXD', 1, 7200000, 8599000, 6, '/products/lg-tv.jpg', '2 Tahun Resmi Samsung Indonesia', 'Layar Quantum Dot 100% Color Volume dengan desain AirSlim.'),
  ('prod-ac-05pk', 'SKU-AC-05PK', 'Sharp AC Split 1/2 PK Standard R32', 'Sharp', 'AH-A5ZCY', 2, 2450000, 2999000, 2, '/products/daikin-ac.jpg', '3 Tahun Kompresor', 'AC split 0.5 PK hemat daya dengan fitur Turbo Cooling.'),
  ('prod-kl-1psg', 'SKU-KL-1PSG', 'Sharp Kulkas 2 Pintu J-Tech Inverter 256L', 'Sharp', 'SJ-316MG-GB', 3, 3150000, 3850000, 11, '/products/sharp-fridge.jpg', '10 Tahun Kompresor', 'Kulkas J-Tech Inverter dengan desain pintu kaca geometris elegan.'),
  ('prod-mc-7kel', 'SKU-MC-7KEL', 'Electrolux UltimateCare Front Load 8.5kg', 'Electrolux', 'EWF8024P5WB', 4, 5300000, 6420000, 4, '/products/electrolux-washer.jpg', '10 Tahun Motor Inverter', 'Dilengkapi UltraMix dan HygienicCare untuk pakaian lebih bersih.'),
  ('prod-au-sn40', 'SKU-AU-SN40', 'Sony Soundbar HT-S400 2.1ch Wireless', 'Sony', 'HT-S400 330W', 5, 2650000, 3290000, 9, '/products/soundbar.svg', '1 Tahun Resmi Sony', 'Soundbar 2.1ch dengan subwoofer nirkabel bertenaga 330W.'),
  ('prod-sa-phbl', 'SKU-SA-PHBL', 'Philips ProBlend Crush Blender Glass 2L', 'Philips', 'HR2223/30', 6, 510000, 680000, 25, '/products/philips-blender.jpg', '2 Tahun Garansi Dunia', 'Blender gelas kaca 2 liter dengan 4 mata pisau penghancur es.'),
  ('prod-sa-phrc', 'SKU-SA-PHRC', 'Philips Digital Rice Cooker Bakuhanseki 1.8L', 'Philips', 'HD4515/33', 6, 690000, 895000, 0, '/products/rice-cooker.svg', '2 Tahun Resmi Philips', 'Rice cooker digital dengan 8 menu memasak otomatis dan panci anti gores.'),
  ('prod-au-jbl5', 'SKU-AU-JBL5', 'JBL Flip 6 Portable Bluetooth Speaker', 'JBL', 'JBLFLIP6BLK', 5, 1450000, 1899000, 3, '/products/soundbar.svg', '1 Tahun Resmi IMS', 'Speaker portabel JBL Original Pro Sound dengan baterai hingga 12 jam.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO transaksi (id, no_invoice, user_id, nama_kasir, pelanggan_id, nama_pelanggan, tier_pelanggan, alamat_pengiriman, subtotal, diskon, pajak, total_bayar, metode_pembayaran, jumlah_bayar, kembalian, status_transaksi, tanggal_transaksi) VALUES
  ('trx-0042', 'INV-MM01-20250524-0042', 'usr-kasir-01', 'Ahmad Subagyo', 'cust-001', 'Budi Santoso', 'Gold Member', NULL, 5798000, 250000, 610280, 6158280, 'QRIS', 6158280, 0, 'Selesai', '24 Mei 2025 • 09:18 WIB'),
  ('trx-0041', 'INV-MM01-20250524-0041', 'usr-kasir-01', 'Ahmad Subagyo', 'cust-walkin', 'Umum / Walk-in Customer', 'Walk-in', NULL, 3300000, 0, 363000, 3663000, 'Tunai', 3700000, 37000, 'Selesai', '24 Mei 2025 • 08:45 WIB'),
  ('trx-0040', 'INV-MM01-20250524-0040', 'usr-pembeli-01', 'Rina Kartika (Online)', 'usr-pembeli-01', 'Rina Kartika', 'Silver Member', 'Jl. Melati Indah Blok B2 No. 7, Depok', 5150000, 100000, 555500, 5605500, 'QRIS', 5605500, 0, 'Selesai', '24 Mei 2025 • 08:12 WIB')
ON CONFLICT (id) DO NOTHING;

INSERT INTO detail_transaksi (transaksi_id, produk_id, sku, nama_produk, harga, qty, subtotal)
SELECT 'trx-0042', 'prod-tv-43lg', 'SKU-TV-43LG', 'LG Smart TV 43 Inch UHD 4K', 4299000, 1, 4299000
WHERE NOT EXISTS (SELECT 1 FROM detail_transaksi WHERE transaksi_id = 'trx-0042' AND sku = 'SKU-TV-43LG');

INSERT INTO detail_transaksi (transaksi_id, produk_id, sku, nama_produk, harga, qty, subtotal)
SELECT 'trx-0042', 'prod-sp-sony', 'SKU-SP-SONY', 'Sony Wireless Speaker Extra Bass SRS-XB23', 1499000, 1, 1499000
WHERE NOT EXISTS (SELECT 1 FROM detail_transaksi WHERE transaksi_id = 'trx-0042' AND sku = 'SKU-SP-SONY');

INSERT INTO detail_transaksi (transaksi_id, produk_id, sku, nama_produk, harga, qty, subtotal)
SELECT 'trx-0041', 'prod-mw-shrp', 'SKU-MW-SHRP', 'Sharp Microwave Grill 25L', 1650000, 2, 3300000
WHERE NOT EXISTS (SELECT 1 FROM detail_transaksi WHERE transaksi_id = 'trx-0041' AND sku = 'SKU-MW-SHRP');

INSERT INTO detail_transaksi (transaksi_id, produk_id, sku, nama_produk, harga, qty, subtotal)
SELECT 'trx-0040', 'prod-ac-1pkdk', 'SKU-AC-1PKDK', 'Daikin Flash Inverter 1 PK FTKQ25', 5150000, 1, 5150000
WHERE NOT EXISTS (SELECT 1 FROM detail_transaksi WHERE transaksi_id = 'trx-0040' AND sku = 'SKU-AC-1PKDK');

INSERT INTO log_stok (id, waktu, sku, nama_produk, aksi, detail, pelaku, tipe) VALUES
  ('log-1', '09:40 WIB', 'SKU-MC-8KSPA', 'Panasonic Front Load 8kg Inverter', 'Stok Habis (P0)', 'Terakhir terjual 1 unit — perlu pemesanan ulang segera', 'Sistem POS', 'alert'),
  ('log-2', '09:18 WIB', 'SKU-TV-43LG', 'LG Smart TV 43 Inch UHD 4K', 'Penjualan Kasir', 'Stok berkurang -1 unit via transaksi INV-MM01-20250524-0042', 'Ahmad Subagyo', 'sale'),
  ('log-3', '08:30 WIB', 'SKU-SP-SONY', 'Sony Wireless Speaker Extra Bass SRS-XB23', 'Restok Gudang', 'Penambahan stok +10 unit dari Gudang Sentral', 'Hendra Wijaya', 'restock')
ON CONFLICT (id) DO NOTHING;

INSERT INTO pengaturan_toko (id, nama_toko, nama_cabang, kode_terminal, tarif_ppn, alamat_toko, no_telp_toko)
VALUES (1, 'Mega Mulya Elektronik', 'Cabang Utama - Mega Mulya', 'MM-01', 11, 'Jl. Sudirman No. 88, Jakarta Pusat', '(021) 555-0199')
ON CONFLICT (id) DO NOTHING;
