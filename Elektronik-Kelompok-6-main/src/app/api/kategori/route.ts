import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { data, error } = await supabase
    .from("kategori")
    .select("id, nama_kategori")
    .order("id", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{ nama_kategori?: string }>(request);
  if (parsed.error) return parsed.error;

  const nama_kategori = String(parsed.data.nama_kategori || "").trim();
  if (!nama_kategori) {
    return NextResponse.json(
      { error: "Nama kategori wajib diisi." },
      { status: 400 }
    );
  }

  const { data: maxRow } = await supabase
    .from("kategori")
    .select("id")
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();

  const nextId = (Number(maxRow?.id) || 0) + 1;

  const { data, error } = await supabase
    .from("kategori")
    .insert({ id: nextId, nama_kategori })
    .select("id, nama_kategori")
    .single();

  if (error) {
    const msg =
      error.code === "23505"
        ? `Kategori "${nama_kategori}" sudah ada.`
        : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json(data, { status: 201 });
}
