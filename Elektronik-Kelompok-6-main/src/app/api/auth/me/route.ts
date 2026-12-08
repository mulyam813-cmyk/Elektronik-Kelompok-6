import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabase } from "@/lib/supabase";

export async function GET() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("mm_session_user_id")?.value;

  if (!userId) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const { data: user, error } = await supabase
    .from("users")
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .eq("id", userId)
    .maybeSingle();

  if (error || !user) {
    return NextResponse.json({ user: null }, { status: 401 });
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
