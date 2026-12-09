import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, setSessionCookie } from "@/lib/auth";

function isBcryptHash(val: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(val);
}

export async function POST(request: Request) {
  const parsed = await parseJsonBody<{
    username?: string;
    password?: string;
    remember_me?: boolean;
  }>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const kunci = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");

  if (!kunci || !password) {
    return NextResponse.json(
      { error: "Username / email dan password wajib diisi." },
      { status: 400 }
    );
  }

  // Query terpisah (aman dari PostgREST .or() filter syntax injection)
  const kolom = kunci.includes("@") ? "email" : "username";
  const { data: user, error } = await supabase
    .from("users")
    .select("*")
    .eq(kolom, kunci)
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
      no_hp: user.no_hp || "",
      alamat: user.alamat || "",
      foto_profil: user.foto_profil || "/images/default-avatar.svg",
      role: user.role,
      created_at: user.created_at || "",
    },
  });

  setSessionCookie(response, String(user.id), rememberMe);
  return response;
}
