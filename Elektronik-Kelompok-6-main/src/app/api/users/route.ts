import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";

const ALLOWED_ROLES = new Set(["admin", "kasir", "pembeli"]);

// GET /api/users -> ambil seluruh daftar akun dari tabel `users` Supabase
export async function GET() {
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
    password: "",
    no_hp: u.no_hp || "",
    alamat: u.alamat || "",
    foto_profil: u.foto_profil || "/images/default-avatar.svg",
  }));

  return NextResponse.json(users);
}

// POST /api/users -> Admin menambah akun baru langsung ke Supabase `users`
export async function POST(request: Request) {
  const body = await request.json();
  const nama_lengkap = String(body.nama_lengkap || "").trim();
  const username = String(body.username || "").trim().toLowerCase();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const no_hp = String(body.no_hp || "").trim();
  const alamat = String(body.alamat || "").trim();
  const foto_profil = String(
    body.foto_profil || "/images/default-avatar.svg"
  ).trim();
  const role = ALLOWED_ROLES.has(body.role) ? body.role : "pembeli";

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

  return NextResponse.json(
    {
      user: {
        ...user,
        password: "",
      },
    },
    { status: 201 }
  );
}
