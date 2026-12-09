import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

interface KeranjangJoinRow {
  produk_id: string;
  qty: number;
  produk:
    | {
        sku: string;
        nama_produk: string;
        merek: string;
        harga: number;
        stok: number;
        gambar_produk: string;
      }
    | Array<{
        sku: string;
        nama_produk: string;
        merek: string;
        harga: number;
        stok: number;
        gambar_produk: string;
      }>
    | null;
}

function formatCartRows(rows: KeranjangJoinRow[] | null) {
  return (rows ?? [])
    .map((row) => {
      const prod = Array.isArray(row.produk) ? row.produk[0] : row.produk;
      if (!prod) return null;
      return {
        produk_id: row.produk_id,
        sku: prod.sku,
        nama_produk: prod.nama_produk,
        merek: prod.merek,
        harga: Number(prod.harga) || 0,
        qty: Math.max(1, Math.floor(Number(row.qty) || 1)),
        gambar_produk: prod.gambar_produk || "/images/default-product.svg",
      };
    })
    .filter(Boolean);
}

// GET /api/keranjang -> Ambil keranjang belanja milik user aktif dari Supabase
export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { data, error } = await supabase
    .from("keranjang")
    .select(
      "produk_id, qty, produk(sku, nama_produk, merek, harga, stok, gambar_produk)"
    )
    .eq("user_id", auth.user.id)
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(
    formatCartRows(data as unknown as KeranjangJoinRow[] | null)
  );
}

// PUT /api/keranjang -> Sinkronkan seluruh isi keranjang milik user aktif ke Supabase
export async function PUT(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    items?: Array<{ produk_id: string; qty: number }>;
  }>(request);
  if (parsed.error) return parsed.error;

  const rawItems = Array.isArray(parsed.data.items) ? parsed.data.items : [];
  const cleanItems = rawItems
    .filter((i) => i.produk_id && Number(i.qty) > 0)
    .map((i) => ({
      user_id: auth.user.id,
      produk_id: String(i.produk_id),
      qty: Math.max(1, Math.floor(Number(i.qty))),
      updated_at: new Date().toISOString(),
    }));

  // Hapus item lama milik user ini, lalu simpan snapshot terbaru
  const { error: delErr } = await supabase
    .from("keranjang")
    .delete()
    .eq("user_id", auth.user.id);

  if (delErr) {
    return NextResponse.json({ error: delErr.message }, { status: 500 });
  }

  if (cleanItems.length > 0) {
    const { error: insErr } = await supabase
      .from("keranjang")
      .insert(cleanItems);

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 400 });
    }
  }

  return NextResponse.json({ ok: true, count: cleanItems.length });
}

// DELETE /api/keranjang -> Kosongkan keranjang milik user aktif di Supabase
export async function DELETE() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { error } = await supabase
    .from("keranjang")
    .delete()
    .eq("user_id", auth.user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
