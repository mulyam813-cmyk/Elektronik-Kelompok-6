import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";
import { DEFAULT_STORE_SETTINGS } from "@/lib/constants";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { data, error } = await supabase
    .from("pengaturan_toko")
    .select(
      "nama_toko, nama_cabang, kode_terminal, tarif_ppn, alamat_toko, no_telp_toko"
    )
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(DEFAULT_STORE_SETTINGS);
  }

  // Perbaikan bug falsy: tarif_ppn = 0 tetap dipertahankan sebagai 0 (bukan jatuh ke 11)
  const parsedPpn =
    data.tarif_ppn !== null && data.tarif_ppn !== undefined
      ? Number(data.tarif_ppn)
      : DEFAULT_STORE_SETTINGS.tarif_ppn;

  return NextResponse.json({
    ...data,
    tarif_ppn: Number.isFinite(parsedPpn) ? parsedPpn : 11,
  });
}

export async function PUT(request: Request) {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    nama_toko?: string;
    nama_cabang?: string;
    kode_terminal?: string;
    tarif_ppn?: number;
    alamat_toko?: string;
    no_telp_toko?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const numericPpn = Number(body.tarif_ppn);

  const payload = {
    id: 1,
    nama_toko: String(
      body.nama_toko || DEFAULT_STORE_SETTINGS.nama_toko
    ).trim(),
    nama_cabang: String(
      body.nama_cabang || DEFAULT_STORE_SETTINGS.nama_cabang
    ).trim(),
    kode_terminal: String(
      body.kode_terminal || DEFAULT_STORE_SETTINGS.kode_terminal
    )
      .trim()
      .toUpperCase(),
    tarif_ppn: Number.isFinite(numericPpn)
      ? Math.max(0, Math.min(25, numericPpn))
      : 11,
    alamat_toko: String(body.alamat_toko || "").trim(),
    no_telp_toko: String(body.no_telp_toko || "").trim(),
  };

  const { data, error } = await supabase
    .from("pengaturan_toko")
    .upsert(payload, { onConflict: "id" })
    .select(
      "nama_toko, nama_cabang, kode_terminal, tarif_ppn, alamat_toko, no_telp_toko"
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({
    ...data,
    tarif_ppn:
      data.tarif_ppn !== null && data.tarif_ppn !== undefined
        ? Number(data.tarif_ppn)
        : 0,
  });
}
