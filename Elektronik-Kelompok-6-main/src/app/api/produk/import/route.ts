import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

export async function POST(request: Request) {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<
    Array<Record<string, unknown>> | { rows?: Array<Record<string, unknown>> }
  >(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const rows = Array.isArray(body) ? body : body.rows;

  if (!Array.isArray(rows) || rows.length === 0) {
    return NextResponse.json(
      { error: "Data produk untuk diimpor kosong." },
      { status: 400 }
    );
  }

  const payload = rows.map((row) => ({
    sku: String(row.sku || `SKU-IMP-${Date.now()}`)
      .trim()
      .toUpperCase(),
    nama_produk: String(row.nama_produk || "Produk Impor").trim(),
    merek: String(row.merek || "Umum").trim(),
    model: String(row.model || "Standar").trim(),
    kategori_id: Number(row.kategori_id) || 6,
    harga_beli: Math.max(0, Number(row.harga_beli) || 0),
    harga: Math.max(0, Number(row.harga) || 0),
    stok: Math.max(0, Math.floor(Number(row.stok) || 0)),
    gambar_produk:
      String(row.gambar_produk || "").trim() || "/images/default-product.svg",
    garansi: String(row.garansi || "1 Tahun Garansi Resmi").trim(),
    deskripsi: String(row.deskripsi || "").trim(),
  }));

  const { data, error } = await supabase
    .from("produk")
    .insert(payload)
    .select(
      "id, sku, nama_produk, merek, model, kategori_id, harga_beli, harga, stok, gambar_produk, garansi, deskripsi, kategori(nama_kategori)"
    );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ count: data?.length ?? 0 }, { status: 201 });
}
