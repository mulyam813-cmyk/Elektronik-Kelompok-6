import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await supabase
    .from("transaksi")
    .select(
      "id, no_invoice, user_id, nama_kasir, pelanggan_id, nama_pelanggan, tier_pelanggan, alamat_pengiriman, subtotal, diskon, pajak, total_bayar, metode_pembayaran, jumlah_bayar, kembalian, status_transaksi, tanggal_transaksi, items:detail_transaksi(produk_id, sku, nama_produk, harga, qty, subtotal)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const body = await request.json();
  const items = Array.isArray(body.items) ? body.items : [];

  if (items.length === 0) {
    return NextResponse.json(
      { error: "Keranjang transaksi kosong." },
      { status: 400 }
    );
  }

  // 1. Insert header transaksi
  const { data: trx, error: trxErr } = await supabase
    .from("transaksi")
    .insert({
      no_invoice: body.no_invoice,
      user_id: body.user_id || null,
      nama_kasir: body.nama_kasir || "",
      pelanggan_id: body.pelanggan_id || null,
      nama_pelanggan: body.nama_pelanggan || "Umum",
      tier_pelanggan: body.tier_pelanggan || "Walk-in",
      alamat_pengiriman: body.alamat_pengiriman || null,
      subtotal: Number(body.subtotal) || 0,
      diskon: Number(body.diskon) || 0,
      pajak: Number(body.pajak) || 0,
      total_bayar: Number(body.total_bayar) || 0,
      metode_pembayaran: body.metode_pembayaran || "Tunai",
      jumlah_bayar: Number(body.jumlah_bayar) || 0,
      kembalian: Number(body.kembalian) || 0,
      status_transaksi: body.status_transaksi || "Selesai",
      tanggal_transaksi: body.tanggal_transaksi || "",
    })
    .select()
    .single();

  if (trxErr || !trx) {
    return NextResponse.json(
      { error: trxErr?.message || "Gagal menyimpan transaksi." },
      { status: 400 }
    );
  }

  // 2. Insert detail_transaksi
  const detailRows = items.map(
    (it: {
      produk_id: string;
      sku: string;
      nama_produk: string;
      harga: number;
      qty: number;
      subtotal: number;
    }) => ({
      transaksi_id: trx.id,
      produk_id: it.produk_id,
      sku: it.sku,
      nama_produk: it.nama_produk,
      harga: Number(it.harga) || 0,
      qty: Math.max(1, Math.floor(Number(it.qty) || 1)),
      subtotal: Number(it.subtotal) || 0,
    })
  );

  const { error: detErr } = await supabase
    .from("detail_transaksi")
    .insert(detailRows);

  if (detErr) {
    return NextResponse.json({ error: detErr.message }, { status: 400 });
  }

  // 3. Kurangi stok produk di tabel `produk`
  for (const it of detailRows) {
    const { data: prod } = await supabase
      .from("produk")
      .select("stok")
      .eq("id", it.produk_id)
      .maybeSingle();

    if (prod) {
      await supabase
        .from("produk")
        .update({ stok: Math.max(0, Number(prod.stok) - it.qty) })
        .eq("id", it.produk_id);
    }
  }

  return NextResponse.json(
    {
      ...trx,
      items: detailRows.map((d: {
        produk_id: string;
        sku: string;
        nama_produk: string;
        harga: number;
        qty: number;
        subtotal: number;
      }) => ({
        produk_id: d.produk_id,
        sku: d.sku,
        nama_produk: d.nama_produk,
        harga: d.harga,
        qty: d.qty,
        subtotal: d.subtotal,
      })),
    },
    { status: 201 }
  );
}
