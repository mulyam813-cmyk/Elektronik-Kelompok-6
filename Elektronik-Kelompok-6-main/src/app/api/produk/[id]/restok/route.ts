import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{ jumlah_tambah?: number }>(request);
  if (parsed.error) return parsed.error;

  const { id } = await params;
  const jumlah_tambah = Math.floor(Number(parsed.data.jumlah_tambah) || 0);

  if (jumlah_tambah <= 0) {
    return NextResponse.json(
      { error: "Jumlah restok harus lebih dari 0 unit." },
      { status: 400 }
    );
  }

  const { data: prod, error: getErr } = await supabase
    .from("produk")
    .select("id, sku, nama_produk, stok")
    .eq("id", id)
    .single();

  if (getErr || !prod) {
    return NextResponse.json(
      { error: "Produk tidak ditemukan di database." },
      { status: 404 }
    );
  }

  const stokBaru = Number(prod.stok) + jumlah_tambah;

  const { data: updated, error: updErr } = await supabase
    .from("produk")
    .update({ stok: stokBaru })
    .eq("id", id)
    .select(
      "id, sku, nama_produk, merek, model, kategori_id, harga_beli, harga, stok, gambar_produk, garansi, deskripsi, kategori(nama_kategori)"
    )
    .single();

  if (updErr || !updated) {
    return NextResponse.json(
      { error: updErr?.message || "Gagal memperbarui stok." },
      { status: 400 }
    );
  }

  const kat = Array.isArray(updated.kategori)
    ? updated.kategori[0]
    : updated.kategori;

  return NextResponse.json({
    id: updated.id,
    sku: updated.sku,
    nama_produk: updated.nama_produk,
    merek: updated.merek,
    model: updated.model || "Standar",
    kategori_id: Number(updated.kategori_id),
    nama_kategori: kat?.nama_kategori || "Lainnya",
    harga_beli: Number(updated.harga_beli) || 0,
    harga: Number(updated.harga) || 0,
    stok: Number(updated.stok) || 0,
    gambar_produk: updated.gambar_produk || "/images/default-product.svg",
    garansi: updated.garansi || "1 Tahun Garansi Resmi",
    deskripsi: updated.deskripsi || "",
  });
}
