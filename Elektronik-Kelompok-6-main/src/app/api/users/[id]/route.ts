import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

const ALLOWED_ROLES = new Set(["admin", "kasir", "pembeli"]);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (auth.user.id !== id && auth.user.role !== "admin") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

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
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  const isAdmin = auth.user.role === "admin";
  if (auth.user.id !== id && !isAdmin) {
    return NextResponse.json(
      { error: "Anda hanya dapat mengubah profil akun Anda sendiri." },
      { status: 403 }
    );
  }

  const parsed = await parseJsonBody<Record<string, unknown>>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const nama_lengkap = String(body.nama_lengkap || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const no_hp = String(body.no_hp || "").trim();
  const alamat = String(body.alamat || "").trim();
  const foto_profil =
    String(body.foto_profil || "").trim() || "/images/default-avatar.svg";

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

  // Hanya Admin yang diizinkan mengubah role akun
  if (isAdmin && typeof body.role === "string" && ALLOWED_ROLES.has(body.role)) {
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

  return NextResponse.json({ user });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const { id } = await params;
  if (auth.user.id === id) {
    return NextResponse.json(
      { error: "Tidak dapat menghapus akun yang sedang aktif dipakai." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("users").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
