import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await supabase
    .from("promo")
    .select("id, nama_promo, label_singkat, nominal_diskon, deskripsi")
    .order("nominal_diskon", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const body = await request.json();
  const nama_promo = String(body.nama_promo || "").trim();
  const label_singkat = String(body.label_singkat || nama_promo).trim();
  const nominal_diskon = Math.max(0, Number(body.nominal_diskon) || 0);
  const deskripsi = String(body.deskripsi || "").trim();

  if (!nama_promo) {
    return NextResponse.json(
      { error: "Nama promo wajib diisi." },
      { status: 400 }
    );
  }

  const id = `promo-${Date.now()}`;
  const { data, error } = await supabase
    .from("promo")
    .insert({
      id,
      nama_promo,
      label_singkat,
      nominal_diskon,
      deskripsi,
    })
    .select("id, nama_promo, label_singkat, nominal_diskon, deskripsi")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}
