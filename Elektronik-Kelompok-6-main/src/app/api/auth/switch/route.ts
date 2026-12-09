import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth, setSessionCookie } from "@/lib/auth";

// POST /api/auth/switch -> Ganti akun aktif (hanya jika sudah memiliki sesi login aktif)
export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{ user_id?: string }>(request);
  if (parsed.error) return parsed.error;

  const user_id = String(parsed.data.user_id || "").trim();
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
      no_hp: user.no_hp || "",
      alamat: user.alamat || "",
      foto_profil: user.foto_profil || "/images/default-avatar.svg",
    },
  });

  setSessionCookie(response, String(user.id), true);
  return response;
}
