import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// POST /api/auth/switch -> Ganti akun aktif langsung dari daftar akun Supabase `users`
export async function POST(request: Request) {
  const body = await request.json();
  const user_id = String(body.user_id || "").trim();

  if (!user_id) {
    return NextResponse.json(
      { error: "ID akun tujuan wajib dipilih." },
      { status: 400 }
    );
  }

  const { data: user, error } = await supabase
    .from("users")
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .eq("id", user_id)
    .maybeSingle();

  if (error || !user) {
    return NextResponse.json(
      { error: "Akun tidak ditemukan di database Supabase." },
      { status: 404 }
    );
  }

  const response = NextResponse.json({
    user: {
      ...user,
      password: "",
      no_hp: user.no_hp || "",
      alamat: user.alamat || "",
      foto_profil: user.foto_profil || "/images/default-avatar.svg",
    },
  });

  response.cookies.set("mm_session_user_id", String(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
