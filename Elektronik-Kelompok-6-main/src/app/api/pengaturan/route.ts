import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const DEFAULT_SETTINGS = {
  nama_toko: "Mega Mulya Elektronik",
  nama_cabang: "Cabang Utama - Mega Mulya",
  kode_terminal: "MM-01",
  tarif_ppn: 11,
  alamat_toko: "Jl. Sudirman No. 88, Jakarta Pusat",
  no_telp_toko: "(021) 555-0199",
};

export async function GET() {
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
    return NextResponse.json(DEFAULT_SETTINGS);
  }

  return NextResponse.json({
    ...data,
    tarif_ppn: Number(data.tarif_ppn) || 11,
  });
}

export async function PUT(request: Request) {
  const body = await request.json();

  const payload = {
    id: 1,
    nama_toko: String(body.nama_toko || DEFAULT_SETTINGS.nama_toko).trim(),
    nama_cabang: String(
      body.nama_cabang || DEFAULT_SETTINGS.nama_cabang
    ).trim(),
    kode_terminal: String(
      body.kode_terminal || DEFAULT_SETTINGS.kode_terminal
    )
      .trim()
      .toUpperCase(),
    tarif_ppn: Math.max(0, Math.min(25, Number(body.tarif_ppn) || 0)),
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
    tarif_ppn: Number(data.tarif_ppn) || 0,
  });
}
