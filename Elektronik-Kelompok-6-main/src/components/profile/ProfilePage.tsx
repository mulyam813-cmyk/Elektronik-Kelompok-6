"use client";

import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import {
  Camera,
  KeyRound,
  RotateCcw,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { DEFAULT_AVATAR_IMAGE } from "@/data/mockData";
import {
  bacaGambarKeBase64,
  gantiPasswordUser,
  updateProfilUser,
  uploadGambarKeServer,
} from "@/services/api";
import type { UserAccount } from "@/types/inventory";

interface ProfilePageProps {
  currentUser: UserAccount;
  onUserUpdated: (user: UserAccount) => void;
  onNotify: (
    type: "success" | "info" | "warning" | "error",
    title: string,
    description?: string
  ) => void;
}

export function ProfilePage({
  currentUser,
  onUserUpdated,
  onNotify,
}: ProfilePageProps) {
  // State form edit biodata & foto profil (snake_case sesuai kolom tabel `users`)
  const [namaLengkap, setNamaLengkap] = useState(currentUser.nama_lengkap);
  const [email, setEmail] = useState(currentUser.email);
  const [noHp, setNoHp] = useState(currentUser.no_hp);
  const [alamat, setAlamat] = useState(currentUser.alamat);
  const [fotoProfil, setFotoProfil] = useState(
    currentUser.foto_profil || DEFAULT_AVATAR_IMAGE
  );
  const [selectedFotoFile, setSelectedFotoFile] = useState<File | null>(null);
  const [fotoError, setFotoError] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // State form ganti password
  const [passwordLama, setPasswordLama] = useState("");
  const [passwordBaru, setPasswordBaru] = useState("");
  const [konfirmasiPasswordBaru, setKonfirmasiPasswordBaru] = useState("");

  useEffect(() => {
    setNamaLengkap(currentUser.nama_lengkap);
    setEmail(currentUser.email);
    setNoHp(currentUser.no_hp);
    setAlamat(currentUser.alamat);
    setFotoProfil(currentUser.foto_profil || DEFAULT_AVATAR_IMAGE);
    setSelectedFotoFile(null);
    setFotoError(false);
  }, [currentUser]);

  // Upload foto profil dengan live preview (saat disimpan dikirim via FormData ke /api/upload -> Supabase Storage)
  const handleUploadFoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const hasil = await bacaGambarKeBase64(file, 400);
    if (!hasil.ok) {
      onNotify("error", "Upload Foto Gagal", hasil.error);
      return;
    }

    setSelectedFotoFile(file);
    setFotoProfil(hasil.dataUrl);
    setFotoError(false);
    onNotify(
      "info",
      "Pratinjau Foto Diperbarui",
      'Klik "Simpan Perubahan Profil" untuk mengunggah ke Supabase.'
    );
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();

    if (!namaLengkap.trim() || !email.trim() || !noHp.trim() || !alamat.trim()) {
      onNotify(
        "error",
        "Data Belum Lengkap",
        "Nama lengkap, email, nomor HP, dan alamat wajib diisi."
      );
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      onNotify(
        "error",
        "Format Email Tidak Valid",
        "Masukkan alamat email yang benar (contoh: user@email.com)."
      );
      return;
    }

    setIsSavingProfile(true);
    let finalFotoUrl = fotoProfil || DEFAULT_AVATAR_IMAGE;

    if (selectedFotoFile) {
      const uploadRes = await uploadGambarKeServer(selectedFotoFile, "avatars");
      if (uploadRes.ok) {
        finalFotoUrl = uploadRes.url;
      } else {
        onNotify(
          "warning",
          "Info Storage Supabase",
          "Bucket avatars belum tersedia, foto disimpan sementara dalam format fallback."
        );
      }
    }

    const hasil = await updateProfilUser(currentUser.id, {
      nama_lengkap: namaLengkap,
      email,
      no_hp: noHp,
      alamat,
      foto_profil: finalFotoUrl,
    });
    setIsSavingProfile(false);

    if (!hasil.ok) {
      onNotify("error", "Gagal Menyimpan Profil", hasil.error);
      return;
    }

    setSelectedFotoFile(null);
    onUserUpdated(hasil.user);
    onNotify(
      "success",
      "Profil Berhasil Diperbarui",
      "Perubahan data akun dan foto profil Anda telah disimpan ke Supabase."
    );
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();

    if (!passwordLama || !passwordBaru || !konfirmasiPasswordBaru) {
      onNotify(
        "error",
        "Form Password Belum Lengkap",
        "Isi password lama, password baru, dan konfirmasi password baru."
      );
      return;
    }

    if (passwordBaru.length < 6) {
      onNotify(
        "error",
        "Password Terlalu Pendek",
        "Password baru minimal terdiri dari 6 karakter."
      );
      return;
    }

    if (passwordBaru !== konfirmasiPasswordBaru) {
      onNotify(
        "error",
        "Konfirmasi Tidak Cocok",
        "Password baru dan konfirmasi password baru harus sama."
      );
      return;
    }

    setIsSavingPassword(true);
    const hasil = await gantiPasswordUser(
      currentUser.id,
      passwordLama,
      passwordBaru
    );
    setIsSavingPassword(false);

    if (!hasil.ok) {
      onNotify("error", "Gagal Mengganti Password", hasil.error);
      return;
    }

    onUserUpdated(hasil.user);
    setPasswordLama("");
    setPasswordBaru("");
    setKonfirmasiPasswordBaru("");
    onNotify(
      "success",
      "Password Berhasil Diubah",
      "Gunakan password baru Anda saat login berikutnya."
    );
  };

  const roleBadge =
    currentUser.role === "admin"
      ? "SUPER ADMIN"
      : currentUser.role === "kasir"
      ? "KASIR POS"
      : "PEMBELI / PELANGGAN";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
          Profil &amp; Pengaturan Akun
        </h1>
        <p className="text-[12.5px] font-medium text-slate-500">
          Kelola identitas akun, foto profil, alamat, dan keamanan password Anda
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Kiri: Kartu Ringkas + Upload Foto Profil */}
        <div className="space-y-4 lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-xs">
            <div className="relative mx-auto h-28 w-28">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={
                  fotoError || !fotoProfil ? DEFAULT_AVATAR_IMAGE : fotoProfil
                }
                alt={namaLengkap}
                onError={() => setFotoError(true)}
                className="h-28 w-28 rounded-full border-4 border-blue-50 object-cover shadow-sm"
              />
              <label
                htmlFor="foto_profil"
                title="Ganti foto profil"
                className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#0A2558] text-white shadow-md transition-colors hover:bg-blue-800"
              >
                <Camera className="h-4 w-4" />
                <input
                  id="foto_profil"
                  name="foto_profil"
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFoto}
                  className="hidden"
                />
              </label>
            </div>

            <h2 className="mt-3.5 text-[16px] font-extrabold text-[#0A2558]">
              {namaLengkap || currentUser.nama_lengkap}
            </h2>
            <p className="font-mono text-[12px] text-slate-500">
              @{currentUser.username}
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-[#0A2558] ring-1 ring-blue-200/70">
              <ShieldCheck className="h-3.5 w-3.5" />
              {roleBadge}
            </span>

            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <label
                htmlFor="foto_profil_btn"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[12px] font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Camera className="h-3.5 w-3.5" />
                Pilih Foto Baru
                <input
                  id="foto_profil_btn"
                  name="foto_profil"
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFoto}
                  className="hidden"
                />
              </label>

              {fotoProfil !== DEFAULT_AVATAR_IMAGE && (
                <button
                  type="button"
                  onClick={() => {
                    setFotoProfil(DEFAULT_AVATAR_IMAGE);
                    setFotoError(false);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Default
                </button>
              )}
            </div>

            <p className="mt-3 text-[11px] text-slate-400">
              Format JPG, PNG, WEBP, atau SVG (maks. 3 MB). Live preview tampil langsung sebelum disimpan.
            </p>
          </div>
        </div>

        {/* Kanan: Form Biodata & Form Ganti Password */}
        <div className="space-y-5 lg:col-span-8">
          {/* Form Biodata */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-[#0A2558]">
                  Informasi Data Diri
                </h2>
                <p className="text-[11.5px] text-slate-500">
                  Perbarui nama, email, nomor HP, dan alamat pengiriman/domisili
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile_nama_lengkap"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Nama Lengkap <span className="text-rose-500">*</span>
                </label>
                <input
                  id="profile_nama_lengkap"
                  name="nama_lengkap"
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile_username"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Username (Tidak dapat diubah)
                </label>
                <input
                  id="profile_username"
                  name="username"
                  type="text"
                  value={currentUser.username}
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 font-mono text-[13px] text-slate-500"
                />
              </div>

              <div>
                <label
                  htmlFor="profile_email"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Email <span className="text-rose-500">*</span>
                </label>
                <input
                  id="profile_email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="profile_no_hp"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Nomor HP <span className="text-rose-500">*</span>
                </label>
                <input
                  id="profile_no_hp"
                  name="no_hp"
                  type="tel"
                  value={noHp}
                  onChange={(e) => setNoHp(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="profile_alamat"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Alamat Lengkap <span className="text-rose-500">*</span>
                </label>
                <textarea
                  id="profile_alamat"
                  name="alamat"
                  rows={2}
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={isSavingProfile}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A2558] px-5 py-2.5 text-[12.5px] font-bold text-white shadow-sm hover:bg-blue-900 disabled:opacity-60"
              >
                <Save className="h-4 w-4" />
                {isSavingProfile ? "Menyimpan..." : "Simpan Perubahan Profil"}
              </button>
            </div>
          </form>

          {/* Form Ganti Password */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-[15px] font-bold text-[#0A2558]">
                  Keamanan &amp; Ganti Password
                </h2>
                <p className="text-[11.5px] text-slate-500">
                  Gunakan kombinasi minimal 6 karakter agar akun tetap aman
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="password_lama"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Password Lama
                </label>
                <input
                  id="password_lama"
                  name="password_lama"
                  type="password"
                  value={passwordLama}
                  onChange={(e) => setPasswordLama(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="password_baru"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Password Baru
                </label>
                <input
                  id="password_baru"
                  name="password_baru"
                  type="password"
                  value={passwordBaru}
                  onChange={(e) => setPasswordBaru(e.target.value)}
                  placeholder="Min. 6 karakter"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="konfirmasi_password_baru"
                  className="mb-1.5 block text-[12px] font-bold text-slate-700"
                >
                  Konfirmasi Password Baru
                </label>
                <input
                  id="konfirmasi_password_baru"
                  name="konfirmasi_password_baru"
                  type="password"
                  value={konfirmasiPasswordBaru}
                  onChange={(e) => setKonfirmasiPasswordBaru(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-slate-800 focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={isSavingPassword}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#0A2558] bg-white px-5 py-2 text-[12.5px] font-bold text-[#0A2558] transition-colors hover:bg-blue-50 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {isSavingPassword ? "Memperbarui..." : "Perbarui Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
