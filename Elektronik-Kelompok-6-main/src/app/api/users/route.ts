import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

const ALLOWED_ROLES = new Set(["admin", "kasir", "pembeli"]);

// GET /api/users -> daftar akun (butuh sesi login aktif, tanpa kolom password)
export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { data, error } = await supabase
    .from("users")
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const users = (data ?? []).map((u) => ({
    ...u,
    no_hp: u.no_hp || "",
    alamat: u.alamat || "",
    foto_profil: u.foto_profil || "/images/default-avatar.svg",
  }));

  return NextResponse.json(users);
}

// POST /api/users -> Hanya Admin yang boleh membuat akun langsung dari Kelola Akun
export async function POST(request: Request) {
  const auth = await requireAuth(["admin"]);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<Record<string, unknown>>(request);
  if (parsed.error) return parsed.error;

  const body = parsed.data;
  const nama_lengkap = String(body.nama_lengkap || "").trim();
  const username = String(body.username || "").trim().toLowerCase();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const no_hp = String(body.no_hp || "").trim();
  const alamat = String(body.alamat || "").trim();
  const foto_profil =
    String(body.foto_profil || "").trim() || "/images/default-avatar.svg";
  const role =
    typeof body.role === "string" && ALLOWED_ROLES.has(body.role)
      ? body.role
      : "pembeli";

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
      foto_profil,
      role,
    })
    .select(
      "id, username, nama_lengkap, email, no_hp, alamat, foto_profil, role, created_at"
    )
    .single();

  if (error) {
    const msg =
      error.code === "23505"
        ? "Username atau email sudah digunakan oleh akun lain."
        : error.message;
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json({ user }, { status: 201 });
}
