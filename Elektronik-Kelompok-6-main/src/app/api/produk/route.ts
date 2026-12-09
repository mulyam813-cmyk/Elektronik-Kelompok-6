import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

interface ProdukJoinRow {
  id: string;
  sku: string;
  nama_produk: string;
  merek: string;
  model: string;
  kategori_id: number;
  harga_beli: number;
  harga: number;
  stok: number;
  gambar_produk: string;
  garansi: string;
  deskripsi?: string;
  kategori?: { nama_kategori: string } | Array<{ nama_kategori: string }> | null;
}

function formatProdukRow(row: ProdukJoinRow) {
  const kat = Array.isArray(row.kategori) ? row.kategori[0] : row.kategori;
  return {
    id: row.id,
    sku: row.sku,
    nama_produk: row.nama_produk,
    merek: row.merek,
    model: row.model || "Standar",
    kategori_id: Number(row.kategori_id),
    nama_kategori: kat?.nama_kategori || "Lainnya",
    harga_beli: Number(row.harga_beli) || 0,
    harga: Number(row.harga) || 0,
    stok: Number(row.stok) || 0,
    gambar_produk: row.gambar_produk || "/images/default-product.svg",
    garansi: row.garansi || "1 Tahun Garansi Resmi",
    deskripsi: row.deskripsi || "",
  };
}

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { data, error } = await supabase
    .from("produk")
    .select(
      "id, sku, nama_produk, merek, model, kategori_id, harga_beli, harga, stok, gambar_produk, garansi, deskripsi, kategori(nama_kategori)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const formatted = (data as unknown as ProdukJoinRow[] | null)?.map(
    formatProdukRow
  );
  return NextResponse.json(formatted ?? []);
}

export async function POST(request: Request) {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<Record<string, unknown>>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const cleanSku = String(body.sku || "").trim().toUpperCase();

  if (!cleanSku || !String(body.nama_produk || "").trim()) {
    return NextResponse.json(
      { error: "SKU dan Nama Produk wajib diisi." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("produk")
    .insert({
      sku: cleanSku,
      nama_produk: String(body.nama_produk).trim(),
      merek: String(body.merek || "").trim(),
      model: String(body.model || "Standar").trim(),
      kategori_id: Number(body.kategori_id) || 1,
      harga_beli: Math.max(0, Number(body.harga_beli) || 0),
      harga: Math.max(0, Number(body.harga) || 0),
      stok: Math.max(0, Math.floor(Number(body.stok) || 0)),
      gambar_produk:
        String(body.gambar_produk || "").trim() || "/images/default-product.svg",
      garansi: String(body.garansi || "1 Tahun Garansi Resmi").trim(),
      deskripsi: String(body.deskripsi || "").trim(),
    })
    .select(
      "id, sku, nama_produk, merek, model, kategori_id, harga_beli, harga, stok, gambar_produk, garansi, deskripsi, kategori(nama_kategori)"
    )
    .single();

  if (error) {
    const msg =
      error.code === "23505"
        ? `SKU "${cleanSku}" sudah terdaftar di database.`
        : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json(
    formatProdukRow(data as unknown as ProdukJoinRow),
    { status: 201 }
  );
}
