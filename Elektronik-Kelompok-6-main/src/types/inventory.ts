// =============================================================================
// STANDAR TIPE DATA (snake_case) — SIAP DISAMBUNG KE DATABASE (MySQL / Laravel / Node.js)
// Seluruh nama properti di sini dibuat sama persis dengan atribut `name` pada form
// dan rekomendasi nama kolom pada tabel database (lihat PANDUAN_DATABASE.md).
// =============================================================================

export type NavMenuId =
  | "dashboard"
  | "inventory"
  | "checkout"
  | "history"
  | "users"
  | "settings"
  | "profile";

export type UserRole = "admin" | "kasir" | "pembeli";

export type StockStatus = "Aman" | "Menipis" | "Habis";

export type PaymentMethodType = "Tunai" | "QRIS" | "Debit/Kredit";

// Tabel: kategori
export interface Kategori {
  id: number;
  nama_kategori: string;
}

// Tabel: produk
export interface Produk {
  id: string;
  sku: string;
  nama_produk: string;
  merek: string;
  model: string;
  kategori_id: number;
  nama_kategori: string;
  harga_beli: number;
  harga: number;
  stok: number;
  gambar_produk: string;
  garansi: string;
  deskripsi?: string;
}

// Tabel: users
export interface UserAccount {
  id: string;
  username: string;
  nama_lengkap: string;
  email: string;
  password?: string;
  no_hp: string;
  alamat: string;
  foto_profil: string;
  role: UserRole;
  created_at: string;
}

// Tabel: keranjang (tersimpan per user_id di Supabase)
export interface ItemKeranjang {
  produk_id: string;
  sku: string;
  nama_produk: string;
  merek: string;
  harga: number;
  qty: number;
  gambar_produk?: string;
}

// Tabel: pelanggan
export interface Pelanggan {
  id: string;
  nama_pelanggan: string;
  no_hp?: string;
  tier: "Walk-in" | "Silver Member" | "Gold Member" | "Corporate";
  promo_default_id?: string;
}

// Tabel: promo
export interface Promo {
  id: string;
  nama_promo: string;
  label_singkat: string;
  nominal_diskon: number;
  deskripsi: string;
}

// Tabel: detail_transaksi
export interface DetailTransaksi {
  produk_id: string;
  sku: string;
  nama_produk: string;
  harga: number;
  qty: number;
  subtotal: number;
}

// Tabel: transaksi
export interface Transaksi {
  id: string;
  no_invoice: string;
  user_id: string;
  nama_kasir: string;
  pelanggan_id?: string | null;
  nama_pelanggan: string;
  tier_pelanggan: string;
  alamat_pengiriman?: string | null;
  promo_id?: string;
  items: DetailTransaksi[];
  subtotal: number;
  diskon: number;
  pajak: number;
  total_bayar: number;
  metode_pembayaran: PaymentMethodType;
  jumlah_bayar: number;
  kembalian: number;
  status_transaksi: "Selesai" | "Diproses";
  tanggal_transaksi: string;
  created_at?: string;
}

// Tabel: log_stok
export interface LogStok {
  id: string;
  waktu: string;
  sku: string;
  nama_produk: string;
  aksi: string;
  detail: string;
  pelaku: string;
  tipe: "add" | "edit" | "delete" | "sale" | "restock" | "alert";
}

// Tabel: pengaturan_toko
export interface PengaturanToko {
  nama_toko: string;
  nama_cabang: string;
  kode_terminal: string;
  tarif_ppn: number;
  alamat_toko: string;
  no_telp_toko: string;
}

export interface AppToast {
  id: string;
  type: "success" | "info" | "warning" | "error";
  title: string;
  description?: string;
}

// Alias nama lama (untuk menjaga kompatibilitas jika masih direferensikan)
export type InventoryProduct = Produk;
export type PosCartItem = ItemKeranjang;
export type CustomerProfile = Pelanggan;
export type PromoItem = Promo;
export type SalesTransaction = Transaksi;
export type StockActivityLog = LogStok;
