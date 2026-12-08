"use client";

import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import {
  X,
  PackagePlus,
  Pencil,
  TrendingUp,
  ImagePlus,
  RotateCcw,
} from "lucide-react";
import { DEFAULT_PRODUCT_IMAGE } from "@/data/mockData";
import { bacaGambarKeBase64, uploadGambarKeServer } from "@/services/api";
import type { Kategori, Produk } from "@/types/inventory";
import {
  calculateMarginPercent,
  formatRupiah,
  getStockStatus,
} from "@/utils/formatters";

interface ModalFormProps {
  open: boolean;
  editingProduct: Produk | null;
  categories: Kategori[];
  existingSkus: string[];
  onSave: (
    data: Omit<Produk, "id" | "nama_kategori">,
    editingId?: string
  ) => Promise<boolean>;
  onClose: () => void;
}

const IMAGE_BY_CATEGORY_ID: Record<number, string> = {
  1: "/products/lg-tv.jpg",
  2: "/products/daikin-ac.jpg",
  3: "/products/sharp-fridge.jpg",
  4: "/products/electrolux-washer.jpg",
  5: "/products/soundbar.svg",
  6: "/products/panasonic-microwave.jpg",
};

export function ModalForm({
  open,
  editingProduct,
  categories,
  existingSkus,
  onSave,
  onClose,
}: ModalFormProps) {
  const defaultCategoryId = categories[0]?.id ?? 1;

  const [sku, setSku] = useState("");
  const [namaProduk, setNamaProduk] = useState("");
  const [merek, setMerek] = useState("");
  const [model, setModel] = useState("");
  const [kategoriId, setKategoriId] = useState<number>(defaultCategoryId);
  const [hargaBeli, setHargaBeli] = useState<string>("");
  const [harga, setHarga] = useState<string>("");
  const [stok, setStok] = useState<string>("5");
  const [garansi, setGaransi] = useState("1 Tahun Garansi Resmi");
  const [deskripsi, setDeskripsi] = useState("");
  const [gambarProduk, setGambarProduk] = useState<string>(DEFAULT_PRODUCT_IMAGE);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [isCustomImage, setIsCustomImage] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setImgFailed(false);
    setSelectedImageFile(null);
    setIsSubmitting(false);
    if (editingProduct) {
      setSku(editingProduct.sku);
      setNamaProduk(editingProduct.nama_produk);
      setMerek(editingProduct.merek);
      setModel(editingProduct.model);
      setKategoriId(editingProduct.kategori_id);
      setHargaBeli(String(editingProduct.harga_beli));
      setHarga(String(editingProduct.harga));
      setStok(String(editingProduct.stok));
      setGaransi(editingProduct.garansi ?? "1 Tahun Garansi Resmi");
      setDeskripsi(editingProduct.deskripsi ?? "");
      setGambarProduk(editingProduct.gambar_produk || DEFAULT_PRODUCT_IMAGE);
      setIsCustomImage(true);
    } else {
      setSku("");
      setNamaProduk("");
      setMerek("");
      setModel("");
      setKategoriId(defaultCategoryId);
      setHargaBeli("");
      setHarga("");
      setStok("10");
      setGaransi("1 Tahun Garansi Resmi");
      setDeskripsi("");
      setGambarProduk(
        IMAGE_BY_CATEGORY_ID[defaultCategoryId] || DEFAULT_PRODUCT_IMAGE
      );
      setIsCustomImage(false);
    }
  }, [open, editingProduct, defaultCategoryId]);

  if (!open) return null;

  const numBuy = Number(hargaBeli);
  const numSell = Number(harga);
  const numStock = Number(stok);
  const safeBuy = Number.isFinite(numBuy) && numBuy > 0 ? numBuy : 0;
  const safeSell = Number.isFinite(numSell) && numSell > 0 ? numSell : 0;
  const safeStock =
    Number.isFinite(numStock) && numStock >= 0 ? Math.floor(numStock) : 0;

  const marginPct = calculateMarginPercent(safeBuy, safeSell);
  const profitUnit = safeSell - safeBuy;
  const previewStatus = getStockStatus(safeStock);

  // Upload gambar produk dari komputer dengan Live Preview
  // Saat tombol Simpan diklik, file asli dikirim via FormData ke /api/upload -> Supabase Storage
  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const hasil = await bacaGambarKeBase64(file, 640);
    if (!hasil.ok) {
      setError(hasil.error);
      return;
    }

    setSelectedImageFile(file);
    setGambarProduk(hasil.dataUrl);
    setIsCustomImage(true);
    setImgFailed(false);
  };

  const handleCategoryChange = (nextCatId: number) => {
    setKategoriId(nextCatId);
    if (!isCustomImage && !editingProduct) {
      setGambarProduk(IMAGE_BY_CATEGORY_ID[nextCatId] || DEFAULT_PRODUCT_IMAGE);
      setImgFailed(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanSku = sku.trim().toUpperCase();
    const cleanName = namaProduk.trim();
    const cleanBrand = merek.trim();
    const cleanModel = model.trim();

    if (!cleanSku || !cleanName || !cleanBrand) {
      setError("SKU, Nama Produk, dan Merek wajib diisi.");
      return;
    }

    const skuSudahAda = existingSkus.some(
      (s) =>
        s.toUpperCase() === cleanSku &&
        (!editingProduct || editingProduct.sku.toUpperCase() !== cleanSku)
    );
    if (skuSudahAda) {
      setError(`SKU "${cleanSku}" sudah terdaftar di inventaris.`);
      return;
    }

    if (
      hargaBeli.trim() === "" ||
      harga.trim() === "" ||
      stok.trim() === ""
    ) {
      setError("Harga Beli, Harga Jual, dan Stok wajib diisi.");
      return;
    }

    if (numBuy < 0 || numSell < 0 || numStock < 0) {
      setError("Harga Beli, Harga Jual, dan Stok tidak boleh bernilai minus.");
      return;
    }

    if (numBuy <= 0 || numSell <= 0) {
      setError("Harga Beli dan Harga Jual harus lebih besar dari Rp 0.");
      return;
    }

    setIsSubmitting(true);
    let finalImageUrl = gambarProduk || DEFAULT_PRODUCT_IMAGE;

    if (selectedImageFile) {
      const uploaded = await uploadGambarKeServer(selectedImageFile, "produk");
      if (uploaded.ok) {
        finalImageUrl = uploaded.url;
      }
    }

    const berhasil = await onSave(
      {
        sku: cleanSku,
        nama_produk: cleanName,
        merek: cleanBrand,
        model: cleanModel || "Standar",
        kategori_id: Number(kategoriId),
        harga_beli: numBuy,
        harga: numSell,
        stok: Math.floor(numStock),
        gambar_produk: finalImageUrl,
        garansi: garansi.trim() || "1 Tahun Garansi Resmi",
        deskripsi: deskripsi.trim(),
      },
      editingProduct?.id
    );
    setIsSubmitting(false);

    if (berhasil) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558] ring-1 ring-blue-200/70">
              {editingProduct ? (
                <Pencil className="h-5 w-5" />
              ) : (
                <PackagePlus className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-[#0A2558]">
                {editingProduct
                  ? "Edit Data Barang Inventaris"
                  : "Tambah Barang Baru"}
              </h3>
              <p className="text-[12px] text-slate-500">
                {editingProduct
                  ? `Memperbarui SKU ${editingProduct.sku}`
                  : "Lengkapi spesifikasi & gambar produk elektronik untuk katalog Mega Mulya"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="pos-scroll flex-1 space-y-4 overflow-y-auto p-5"
          noValidate
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Upload Gambar Produk + Live Preview */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <label className="mb-2 block text-[12px] font-bold text-slate-700">
              Gambar Produk (Live Preview)
            </label>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="flex h-24 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    imgFailed || !gambarProduk
                      ? DEFAULT_PRODUCT_IMAGE
                      : gambarProduk
                  }
                  alt={namaProduk || "Pratinjau gambar produk"}
                  onError={() => setImgFailed(true)}
                  className="h-full w-full rounded-lg object-contain"
                />
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor="gambar_produk"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0A2558] px-3.5 py-2 text-[12px] font-bold text-white shadow-2xs transition-colors hover:bg-blue-900"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>Pilih Gambar dari Komputer</span>
                    <input
                      id="gambar_produk"
                      name="gambar_produk"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setGambarProduk(DEFAULT_PRODUCT_IMAGE);
                      setIsCustomImage(true);
                      setImgFailed(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-600 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Gambar Default
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Mendukung JPG, PNG, WEBP, atau SVG (maks. 3 MB). Disimpan sementara di browser; nanti dikirim via <code className="font-mono">FormData</code> ke server.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sku"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                SKU / Kode Barang <span className="text-rose-500">*</span>
              </label>
              <input
                id="sku"
                name="sku"
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Contoh: SKU-TV-50LG"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[13px] font-semibold text-slate-800 uppercase focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="kategori_id"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Kategori Produk <span className="text-rose-500">*</span>
              </label>
              <select
                id="kategori_id"
                name="kategori_id"
                value={kategoriId}
                onChange={(e) => handleCategoryChange(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] font-semibold text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.nama_kategori}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="nama_produk"
              className="mb-1.5 block text-[12px] font-bold text-slate-700"
            >
              Nama Produk Lengkap <span className="text-rose-500">*</span>
            </label>
            <input
              id="nama_produk"
              name="nama_produk"
              type="text"
              value={namaProduk}
              onChange={(e) => setNamaProduk(e.target.value)}
              placeholder="Contoh: Samsung Smart TV 50 Inch Crystal UHD 4K"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="merek"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Merek / Brand <span className="text-rose-500">*</span>
              </label>
              <input
                id="merek"
                name="merek"
                type="text"
                value={merek}
                onChange={(e) => setMerek(e.target.value)}
                placeholder="Contoh: Samsung Electronics"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="model"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Nomor Model / Tipe
              </label>
              <input
                id="model"
                name="model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Contoh: Model UA50DU7000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="harga_beli"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Harga Beli (HPP) <span className="text-rose-500">*</span>
              </label>
              <input
                id="harga_beli"
                name="harga_beli"
                type="number"
                min={0}
                value={hargaBeli}
                onChange={(e) => setHargaBeli(e.target.value)}
                placeholder="3650000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="harga"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Harga Jual <span className="text-rose-500">*</span>
              </label>
              <input
                id="harga"
                name="harga"
                type="number"
                min={0}
                value={harga}
                onChange={(e) => setHarga(e.target.value)}
                placeholder="4299000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="stok"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Stok (Unit) <span className="text-rose-500">*</span>
              </label>
              <input
                id="stok"
                name="stok"
                type="number"
                min={0}
                value={stok}
                onChange={(e) => setStok(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[13px] font-bold text-[#0A2558] focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Real-time Margin & Status Preview */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  Kalkulasi Margin Otomatis
                </p>
                <p className="text-[13px] font-bold text-[#0A2558]">
                  <span
                    className={
                      marginPct >= 0 ? "text-emerald-700" : "text-rose-600"
                    }
                  >
                    {marginPct >= 0 ? "+" : ""}
                    {marginPct.toFixed(1)}%
                  </span>{" "}
                  <span className="font-mono text-[12px] font-medium text-slate-500">
                    ({profitUnit >= 0 ? "+" : ""}
                    {formatRupiah(profitUnit)} / unit)
                  </span>
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[11px] font-semibold text-slate-500">
                Pratinjau Status Stok
              </p>
              <span
                className={`mt-0.5 inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  previewStatus === "Aman"
                    ? "bg-emerald-100 text-emerald-700"
                    : previewStatus === "Menipis"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                {safeStock} Unit ({previewStatus})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="garansi"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Informasi Garansi
              </label>
              <input
                id="garansi"
                name="garansi"
                type="text"
                value={garansi}
                onChange={(e) => setGaransi(e.target.value)}
                placeholder="Contoh: 2 Tahun Resmi Indonesia"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[12.5px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="deskripsi"
                className="mb-1.5 block text-[12px] font-bold text-slate-700"
              >
                Deskripsi Singkat Produk
              </label>
              <textarea
                id="deskripsi"
                name="deskripsi"
                rows={1}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Ringkasan fitur unggulan produk..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[12.5px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-[#0A2558] px-5 py-2 text-[13px] font-bold text-white shadow-sm hover:bg-blue-900 disabled:opacity-60"
            >
              {isSubmitting
                ? "Menyimpan..."
                : editingProduct
                ? "Simpan Perubahan"
                : "Simpan Barang"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
