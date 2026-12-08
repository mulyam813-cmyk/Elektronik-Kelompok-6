import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

const ALLOWED_ROLES = new Set(["admin", "kasir", "pembeli"]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { data: user, error } = await supabase
    .from("users")
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (!user) {
    return NextResponse.json(
      { error: "Akun pengguna tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    user: {
      ...user,
      password: "",
      no_hp: user.no_hp || "",
      alamat: user.alamat || "",
      foto_profil: user.foto_profil || "/images/default-avatar.svg",
    },
  });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();

  const nama_lengkap = String(body.nama_lengkap || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const no_hp = String(body.no_hp || "").trim();
  const alamat = String(body.alamat || "").trim();
  const foto_profil = String(
    body.foto_profil || "/images/default-avatar.svg"
  ).trim();

  if (!nama_lengkap || !email) {
    return NextResponse.json(
      { error: "Nama lengkap dan email wajib diisi." },
      { status: 400 }
    );
  }

  const updateData: Record<string, string> = {
    nama_lengkap,
    email,
    no_hp,
    alamat,
    foto_profil,
  };

  if (body.role && ALLOWED_ROLES.has(body.role)) {
    updateData.role = body.role;
  }

  const { data: user, error } = await supabase
    .from("users")
    .update(updateData)
    .eq("id", id)
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .single();

  if (error) {
    const msg =
      error.code === "23505"
        ? `Email "${email}" sudah digunakan oleh akun lain.`
        : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json({
    user: {
      ...user,
      password: "",
    },
  });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { error } = await supabase.from("users").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
