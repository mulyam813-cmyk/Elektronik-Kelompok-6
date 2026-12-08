import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (id === "cust-walkin") {
    return NextResponse.json(
      { error: "Pelanggan default Walk-in tidak boleh dihapus." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("pelanggan").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
