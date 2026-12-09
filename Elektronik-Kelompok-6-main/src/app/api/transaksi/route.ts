import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  let query = supabase
    .from("transaksi")
    .select(
      "id, no_invoice, user_id, nama_kasir, pelanggan_id, nama_pelanggan, tier_pelanggan, alamat_pengiriman, subtotal, diskon, pajak, total_bayar, metode_pembayaran, jumlah_bayar, kembalian, status_transaksi, tanggal_transaksi, created_at, items:detail_transaksi(produk_id, sku, nama_produk, harga, qty, subtotal)"
    )
    .order("created_at", { ascending: false });

  // Isolasi data di sisi server: pembeli hanya boleh mengambil transaksinya sendiri
  if (auth.user.role === "pembeli") {
    query = query.eq("user_id", auth.user.id);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

interface CheckoutItemInput {
  produk_id: string;
  qty: number;
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    no_invoice?: string;
    pelanggan_id?: string | null;
    nama_pelanggan?: string;
    tier_pelanggan?: string;
    alamat_pengiriman?: string | null;
    promo_id?: string;
    metode_pembayaran?: string;
    jumlah_bayar?: number;
    tanggal_transaksi?: string;
    items?: CheckoutItemInput[];
  }>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (rawItems.length === 0) {
    return NextResponse.json(
      { error: "Keranjang transaksi kosong." },
      { status: 400 }
    );
  }

  // 1. Validasi stok & ambil harga resmi langsung dari tabel `produk` Supabase
  const produkIds = Array.from(
    new Set(rawItems.map((i) => String(i.produk_id || "")).filter(Boolean))
  );

  const { data: dbProducts, error: prodErr } = await supabase
    .from("produk")
    .select("id, sku, nama_produk, harga, stok")
    .in("id", produkIds);

  if (prodErr || !dbProducts) {
    return NextResponse.json(
      { error: prodErr?.message || "Gagal memverifikasi data produk." },
      { status: 500 }
    );
  }

  const verifiedItems: Array<{
    produk_id: string;
    sku: string;
    nama_produk: string;
    harga: number;
    qty: number;
    subtotal: number;
    stokSaatIni: number;
  }> = [];

  for (const reqItem of rawItems) {
    const qty = Math.floor(Number(reqItem.qty) || 0);
    if (qty <= 0) {
      return NextResponse.json(
        { error: "Jumlah pembelian (qty) harus lebih dari 0." },
        { status: 400 }
      );
    }
    const dbProd = dbProducts.find((p) => p.id === reqItem.produk_id);
    if (!dbProd) {
      return NextResponse.json(
        { error: `Produk dengan ID ${reqItem.produk_id} tidak ditemukan.` },
        { status: 404 }
      );
    }
    if (Number(dbProd.stok) < qty) {
      return NextResponse.json(
        {
          error: `Stok "${dbProd.nama_produk}" tidak mencukupi (tersisa ${dbProd.stok} unit, diminta ${qty} unit).`,
        },
        { status: 409 }
      );
    }
    const harga = Number(dbProd.harga) || 0;
    verifiedItems.push({
      produk_id: dbProd.id,
      sku: dbProd.sku,
      nama_produk: dbProd.nama_produk,
      harga,
      qty,
      subtotal: harga * qty,
      stokSaatIni: Number(dbProd.stok),
    });
  }

  // 2. Hitung ulang subtotal, diskon promo, PPN, dan total_bayar di sisi server
  const subtotal = verifiedItems.reduce((sum, i) => sum + i.subtotal, 0);

  let nominalDiskon = 0;
  if (body.promo_id && body.promo_id !== "promo-none") {
    const { data: promoRow } = await supabase
      .from("promo")
      .select("nominal_diskon")
      .eq("id", body.promo_id)
      .maybeSingle();
    nominalDiskon = Number(promoRow?.nominal_diskon) || 0;
  }
  const diskon = Math.min(nominalDiskon, subtotal);

  const { data: settingsRow } = await supabase
    .from("pengaturan_toko")
    .select("tarif_ppn, kode_terminal")
    .eq("id", 1)
    .maybeSingle();

  const tarifPpn =
    settingsRow &&
    settingsRow.tarif_ppn !== null &&
    settingsRow.tarif_ppn !== undefined
      ? Math.max(0, Number(settingsRow.tarif_ppn))
      : 11;

  const pajak = Math.round(Math.max(0, subtotal - diskon) * (tarifPpn / 100));
  const total_bayar = Math.max(0, subtotal - diskon) + pajak;

  const metodePembayaran = String(body.metode_pembayaran || "Tunai");
  const rawPaid = Number(body.jumlah_bayar);
  const jumlah_bayar =
    metodePembayaran === "Tunai" && Number.isFinite(rawPaid) && rawPaid > 0
      ? rawPaid
      : total_bayar;

  if (jumlah_bayar < total_bayar) {
    return NextResponse.json(
      { error: "Nominal pembayaran kurang dari total tagihan." },
      { status: 400 }
    );
  }
  const kembalian = Math.max(0, jumlah_bayar - total_bayar);

  const isPembeli = auth.user.role === "pembeli";
  const nama_kasir = isPembeli
    ? `${auth.user.nama_lengkap} (Online)`
    : auth.user.nama_lengkap;
  const nama_pelanggan = isPembeli
    ? auth.user.nama_lengkap
    : String(body.nama_pelanggan || "Umum / Walk-in Customer").trim();
  const tier_pelanggan = isPembeli
    ? "Member Online"
    : String(body.tier_pelanggan || "Walk-in").trim();
  const pelanggan_id = isPembeli ? null : body.pelanggan_id || null;

  // 3. Insert header transaksi
  const { data: trx, error: trxErr } = await supabase
    .from("transaksi")
    .insert({
      no_invoice:
        body.no_invoice ||
        `INV-${settingsRow?.kode_terminal || "MM-01"}-${Date.now()}`,
      user_id: auth.user.id,
      nama_kasir,
      pelanggan_id,
      nama_pelanggan,
      tier_pelanggan,
      alamat_pengiriman: isPembeli ? body.alamat_pengiriman || null : null,
      subtotal,
      diskon,
      pajak,
      total_bayar,
      metode_pembayaran: metodePembayaran,
      jumlah_bayar,
      kembalian,
      status_transaksi: "Selesai",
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

  // 4. Insert detail_transaksi (dengan rollback header jika gagal)
  const detailRows = verifiedItems.map((it) => ({
    transaksi_id: trx.id,
    produk_id: it.produk_id,
    sku: it.sku,
    nama_produk: it.nama_produk,
    harga: it.harga,
    qty: it.qty,
    subtotal: it.subtotal,
  }));

  const { error: detErr } = await supabase
    .from("detail_transaksi")
    .insert(detailRows);

  if (detErr) {
    await supabase.from("transaksi").delete().eq("id", trx.id);
    return NextResponse.json({ error: detErr.message }, { status: 400 });
  }

  // 5. Potong stok produk dengan pengecekan stok >= qty (minimalkan race condition)
  for (const it of verifiedItems) {
    const stokBaru = Math.max(0, it.stokSaatIni - it.qty);
    await supabase
      .from("produk")
      .update({ stok: stokBaru })
      .eq("id", it.produk_id)
      .gte("stok", it.qty);
  }

  // 6. Kosongkan keranjang user di tabel `keranjang` Supabase (abaikan jika tabel belum ada)
  await supabase.from("keranjang").delete().eq("user_id", auth.user.id);

  return NextResponse.json(
    {
      ...trx,
      items: detailRows.map((d) => ({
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
