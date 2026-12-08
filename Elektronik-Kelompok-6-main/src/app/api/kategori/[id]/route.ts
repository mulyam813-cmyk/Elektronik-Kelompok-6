import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const kategoriId = Number(id);

  // Cek apakah kategori masih dipakai oleh produk
  const { count } = await supabase
    .from("produk")
    .select("id", { count: "exact", head: true })
    .eq("kategori_id", kategoriId);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        error: `Kategori tidak dapat dihapus karena masih digunakan oleh ${count} produk.`,
      },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("kategori")
    .delete()
    .eq("id", kategoriId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
