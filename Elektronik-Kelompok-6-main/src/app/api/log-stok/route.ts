import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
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
  const body = await request.json();

  const { data, error } = await supabase
    .from("log_stok")
    .insert({
      waktu: body.waktu || "",
      sku: body.sku || "-",
      nama_produk: body.nama_produk || "-",
      aksi: body.aksi || "Aktivitas",
      detail: body.detail || "",
      pelaku: body.pelaku || "Sistem",
      tipe: body.tipe || "edit",
    })
    .select("id, waktu, sku, nama_produk, aksi, detail, pelaku, tipe")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}
