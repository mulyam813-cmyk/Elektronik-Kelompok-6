import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, setSessionCookie } from "@/lib/auth";

const ALLOWED_ROLES = new Set(["admin", "kasir", "pembeli"]);

export async function POST(request: Request) {
  const parsed = await parseJsonBody<{
    nama_lengkap?: string;
    username?: string;
    email?: string;
    password?: string;
    no_hp?: string;
    alamat?: string;
    role?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const nama_lengkap = String(body.nama_lengkap || "").trim();
  const username = String(body.username || "").trim().toLowerCase();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const no_hp = String(body.no_hp || "").trim();
  const alamat = String(body.alamat || "").trim();
  const role =
    body.role && ALLOWED_ROLES.has(body.role) ? body.role : "pembeli";

  if (!nama_lengkap || !username || !email || password.length < 6) {
    return NextResponse.json(
      {
        error:
          "Nama lengkap, username, email wajib diisi dan password minimal 6 karakter.",
      },
      { status: 400 }
    );
  }

  if (/\s/.test(username)) {
    return NextResponse.json(
      { error: "Username tidak boleh mengandung spasi." },
      { status: 400 }
    );
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const { data: user, error } = await supabase
    .from("users")
    .insert({
      username,
      nama_lengkap,
      email,
      password: hashedPassword,
      no_hp,
      alamat,
      foto_profil: "/images/default-avatar.svg",
      role,
    })
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .single();

  if (error) {
    const msg =
      error.code === "23505"
        ? "Username atau email sudah terdaftar. Gunakan yang lain."
        : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const response = NextResponse.json({ user }, { status: 201 });
  setSessionCookie(response, String(user.id), true);
  return response;
}
