import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  const { data, error } = await supabase
    .from("pelanggan")
    .select("id, nama_pelanggan, no_hp, tier, promo_default_id")
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const body = await request.json();
  const nama_pelanggan = String(body.nama_pelanggan || "").trim();
  const no_hp = String(body.no_hp || "-").trim();
  const tier = String(body.tier || "Silver Member").trim();
  const promo_default_id = body.promo_default_id || "promo-none";

  if (!nama_pelanggan) {
    return NextResponse.json(
      { error: "Nama pelanggan wajib diisi." },
      { status: 400 }
    );
  }

  const id = `cust-${Date.now()}`;
  const { data, error } = await supabase
    .from("pelanggan")
    .insert({
      id,
      nama_pelanggan,
      no_hp,
      tier,
      promo_default_id,
    })
    .select("id, nama_pelanggan, no_hp, tier, promo_default_id")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}
