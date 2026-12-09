import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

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
  const auth = await requireAuth(["admin", "kasir"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    nama_pelanggan?: string;
    no_hp?: string;
    tier?: string;
    promo_default_id?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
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
