"use client";

import { useState, useEffect, type FormEvent } from "react";
import { X, PackagePlus, Pencil, TrendingUp } from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/data/mockData";
import type { InventoryProduct } from "@/types/inventory";
import {
  calculateMarginPercent,
  formatRupiah,
  getStockStatus,
} from "@/utils/formatters";

interface ModalFormProps {
  open: boolean;
  editingProduct: InventoryProduct | null;
  existingSkus: string[];
  onSave: (data: Omit<InventoryProduct, "id">, editingId?: string) => void;
  onClose: () => void;
}

const IMAGE_BY_CATEGORY: Record<string, string> = {
  Televisi: "/products/lg-tv.jpg",
  AC: "/products/daikin-ac.jpg",
  Kulkas: "/products/sharp-fridge.jpg",
  "Mesin Cuci": "/products/electrolux-washer.jpg",
  Audio: "/products/soundbar.svg",
  "Small Appliances": "/products/panasonic-microwave.jpg",
};

export function ModalForm({
  open,
  editingProduct,
  existingSkus,
  onSave,
  onClose,
}: ModalFormProps) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [purchasePrice, setPurchasePrice] = useState<string>("");
  const [sellingPrice, setSellingPrice] = useState<string>("");
  const [stock, setStock] = useState<string>("5");
  const [warranty, setWarranty] = useState("1 Tahun Garansi Resmi");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setSku(editingProduct.sku);
      setName(editingProduct.name);
      setBrand(editingProduct.brand);
      setModel(editingProduct.model);
      setCategory(editingProduct.category);
      setPurchasePrice(String(editingProduct.purchasePrice));
      setSellingPrice(String(editingProduct.sellingPrice));
      setStock(String(editingProduct.stock));
      setWarranty(editingProduct.warranty ?? "1 Tahun Garansi Resmi");
    } else {
      setSku("");
      setName("");
      setBrand("");
      setModel("");
      setCategory(PRODUCT_CATEGORIES[0]);
      setPurchasePrice("");
      setSellingPrice("");
      setStock("10");
      setWarranty("1 Tahun Garansi Resmi");
    }
  }, [open, editingProduct]);

  if (!open) return null;

  const numBuy = Number(purchasePrice) || 0;
  const numSell = Number(sellingPrice) || 0;
  const numStock = Math.max(0, Math.floor(Number(stock) || 0));
  const marginPct = calculateMarginPercent(numBuy, numSell);
  const profitUnit = numSell - numBuy;
  const previewStatus = getStockStatus(numStock);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanSku = sku.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanBrand = brand.trim();
    const cleanModel = model.trim();

    if (!cleanSku || !cleanName || !cleanBrand) {
      setError("SKU, Nama Barang, dan Merek wajib diisi.");
      return;
    }

    if (
      !editingProduct &&
      existingSkus.some((s) => s.toUpperCase() === cleanSku)
    ) {
      setError(`SKU "${cleanSku}" sudah terdaftar di inventaris.`);
      return;
    }

    if (numBuy <= 0 || numSell <= 0) {
      setError("Harga Beli dan Harga Jual harus lebih besar dari Rp 0.");
      return;
    }

    onSave(
      {
        sku: cleanSku,
        name: cleanName,
        brand: cleanBrand,
        model: cleanModel || "Standar",
        category,
        purchasePrice: numBuy,
        sellingPrice: numSell,
        stock: numStock,
        image:
          editingProduct?.image ||
          IMAGE_BY_CATEGORY[category] ||
          "/products/lg-tv.jpg",
        warranty: warranty.trim() || "1 Tahun Garansi Resmi",
      },
      editingProduct?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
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
                {editingProduct ? "Edit Data Barang Inventaris" : "Tambah Barang Baru"}
              </h3>
              <p className="text-[12px] text-slate-500">
                {editingProduct
                  ? `Memperbarui SKU ${editingProduct.sku}`
                  : "Lengkapi spesifikasi produk elektronik untuk katalog Mega Mulya"}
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
        >
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                SKU / Kode Barang <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Contoh: SKU-TV-50LG"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[13px] font-semibold text-slate-800 uppercase focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                Kategori Produk <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] font-semibold text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
              Nama Barang Lengkap <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Samsung Smart TV 50 Inch Crystal UHD 4K"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                Merek / Brand <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Contoh: Samsung Electronics"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                Nomor Model / Tipe
              </label>
              <input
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
              <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                Harga Beli (HPP) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="3650000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                Harga Jual <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="4299000"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
                Stok Awal (Unit) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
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
                {numStock} Unit ({previewStatus})
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-bold text-slate-700">
              Informasi Garansi
            </label>
            <input
              type="text"
              value={warranty}
              onChange={(e) => setWarranty(e.target.value)}
              placeholder="Contoh: 2 Tahun Resmi Indonesia"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[12.5px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
            />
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
              className="rounded-xl bg-[#0A2558] px-5 py-2 text-[13px] font-bold text-white shadow-sm hover:bg-blue-900"
            >
              {editingProduct ? "Simpan Perubahan" : "Simpan Barang"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
