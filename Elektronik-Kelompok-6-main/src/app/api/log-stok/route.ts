import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth(["admin", "kasir"]);
  if (auth.error) return auth.error;

  const { data, error } = await supabase
    .from("log_stok")
    .select("id, waktu, sku, nama_produk, aksi, detail, pelaku, tipe")
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    waktu?: string;
    sku?: string;
    nama_produk?: string;
    aksi?: string;
    detail?: string;
    pelaku?: string;
    tipe?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const { data, error } = await supabase
    .from("log_stok")
    .insert({
      waktu: body.waktu || "",
      sku: body.sku || "-",
      nama_produk: body.nama_produk || "-",
      aksi: body.aksi || "Aktivitas",
      detail: body.detail || "",
      pelaku: body.pelaku || auth.user.nama_lengkap,
      tipe: body.tipe || "edit",
    })
    .select("id, waktu, sku, nama_produk, aksi, detail, pelaku, tipe")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}
