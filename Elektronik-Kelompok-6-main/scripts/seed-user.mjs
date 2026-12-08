// =============================================================================
// SEEDER 1 AKUN LOGIN -> TABEL `users` DI SUPABASE
// Jalankan dengan perintah: npm run seed:user
// =============================================================================

import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";

// 1. Baca variabel dari .env.local secara otomatis
function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error("File .env.local tidak ditemukan di folder proyek.");
  }

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed
      .slice(eqIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

// 2. Data 1 Akun Login yang akan di-seed (silakan ubah sesuai kebutuhan)
const AKUN_SEED = {
  id: "usr-seed-admin",
  username: "admin",
  nama_lengkap: "Admin Mega Mulya",
  email: "admin.utama@megamulya.id",
  password_plain: "admin123",
  no_hp: "0812-3456-7890",
  alamat: "Jl. Sudirman No. 88, Jakarta Pusat",
  foto_profil: "/images/default-avatar.svg",
  role: "admin", // pilihan: "admin" | "kasir" | "pembeli"
};

async function main() {
  loadEnvLocal();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum diisi di .env.local"
    );
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  // Hash password dengan bcrypt sebelum disimpan ke database
  const hashedPassword = await bcrypt.hash(AKUN_SEED.password_plain, 10);

  const { data, error } = await supabase
    .from("users")
    .upsert(
      {
        id: AKUN_SEED.id,
        username: AKUN_SEED.username,
        nama_lengkap: AKUN_SEED.nama_lengkap,
        email: AKUN_SEED.email,
        password: hashedPassword,
        no_hp: AKUN_SEED.no_hp,
        alamat: AKUN_SEED.alamat,
        foto_profil: AKUN_SEED.foto_profil,
        role: AKUN_SEED.role,
      },
      { onConflict: "username" }
    )
    .select("id, username, nama_lengkap, email, role")
    .single();

  if (error) {
    console.error("\n[GAGAL] Seeder gagal memasukkan akun ke Supabase:");
    console.error("Pesan error:", error.message);
    if (error.code === "PGRST205" || error.message.includes("public.users")) {
      console.error(
        "\nTips: Jalankan dulu file `supabase_setup.sql` di Supabase SQL Editor untuk membuat tabel `users`."
      );
    }
    process.exit(1);
  }

  console.log("\n[BERHASIL] 1 Akun login berhasil di-seed ke Supabase!");
  console.log("--------------------------------------------------");
  console.log("Nama Lengkap :", data.nama_lengkap);
  console.log("Username     :", data.username);
  console.log("Email        :", data.email);
  console.log("Password     :", AKUN_SEED.password_plain, "(tersimpan terenkripsi bcrypt)");
  console.log("Role         :", data.role);
  console.log("--------------------------------------------------\n");
}

main().catch((err) => {
  console.error("[ERROR]", err.message);
  process.exit(1);
});
