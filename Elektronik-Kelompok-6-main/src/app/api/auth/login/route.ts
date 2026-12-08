import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";

function isBcryptHash(val: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(val);
}

export async function POST(request: Request) {
  const body = await request.json();
  const kunci = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!kunci || !password) {
    return NextResponse.json(
      { error: "Username / email dan password wajib diisi." },
      { status: 400 }
    );
  }

  const { data: user, error } = await supabase
    .from("users")
    .select("*")
    .or(`username.eq.${kunci},email.eq.${kunci}`)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!user) {
    return NextResponse.json(
      { error: "Username / email atau password salah." },
      { status: 401 }
    );
  }

  const stored = String(user.password || "");
  const cocok = isBcryptHash(stored)
    ? await bcrypt.compare(password, stored)
    : password === stored;

  if (!cocok) {
    return NextResponse.json(
      { error: "Username / email atau password salah." },
      { status: 401 }
    );
  }

  const rememberMe = Boolean(body.remember_me);

  const response = NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      nama_lengkap: user.nama_lengkap,
      email: user.email,
      password: "",
      no_hp: user.no_hp || "",
      alamat: user.alamat || "",
      foto_profil: user.foto_profil || "/images/default-avatar.svg",
      role: user.role,
      created_at: user.created_at || "",
    },
  });

  response.cookies.set("mm_session_user_id", String(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 7 } : {}),
  });

  return response;
}
