import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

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
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    nama_promo?: string;
    label_singkat?: string;
    nominal_diskon?: number;
    deskripsi?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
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
