import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { supabase } from "@/lib/supabase";
import { parseJsonBody, requireAuth } from "@/lib/auth";

function isBcryptHash(val: string): boolean {
  return /^\$2[aby]\$\d{2}\$/.test(val);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id } = await params;
  if (auth.user.id !== id && auth.user.role !== "admin") {
    return NextResponse.json(
      { error: "Anda hanya dapat mengganti password akun Anda sendiri." },
      { status: 403 }
    );
  }

  const parsed = await parseJsonBody<{
    password_lama?: string;
    password_baru?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const password_lama = String(parsed.data.password_lama || "");
  const password_baru = String(parsed.data.password_baru || "");

  if (!password_lama || password_baru.length < 6) {
    return NextResponse.json(
      {
        error:
          "Password lama wajib diisi dan password baru minimal 6 karakter.",
      },
      { status: 400 }
    );
  }

  const { data: user, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !user) {
    return NextResponse.json(
      { error: "Akun pengguna tidak ditemukan." },
      { status: 404 }
    );
  }

  const stored = String(user.password || "");
  const cocok = isBcryptHash(stored)
    ? await bcrypt.compare(password_lama, stored)
    : password_lama === stored;

  if (!cocok) {
    return NextResponse.json(
      { error: "Password lama tidak sesuai." },
      { status: 400 }
    );
  }

  const hashedNew = await bcrypt.hash(password_baru, 10);
  const { error: updateErr } = await supabase
    .from("users")
    .update({ password: hashedNew })
    .eq("id", id);

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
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
}
