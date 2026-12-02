"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { MegaMulyaLogo } from "./MegaMulyaLogo";
import { registerUser } from "@/services/api";
import type { UserRole } from "@/types/inventory";

export function RegisterForm() {
  const router = useRouter();
  const [namaLengkap, setNamaLengkap] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [alamat, setAlamat] = useState("");
  const [role, setRole] = useState<UserRole>("pembeli");
  const [password, setPassword] = useState("");
  const [konfirmasiPassword, setKonfirmasiPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatusMessage(null);

    if (
      !namaLengkap.trim() ||
      !username.trim() ||
      !email.trim() ||
      !noHp.trim() ||
      !alamat.trim() ||
      !password
    ) {
      setStatusMessage({
        type: "error",
        text: "Semua field bertanda bintang (*) wajib diisi.",
      });
      return;
    }

    if (/\s/.test(username.trim())) {
      setStatusMessage({
        type: "error",
        text: "Username tidak boleh mengandung spasi.",
      });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatusMessage({
        type: "error",
        text: "Format email tidak valid (contoh: nama@email.com).",
      });
      return;
    }

    if (password.length < 6) {
      setStatusMessage({
        type: "error",
        text: "Password minimal 6 karakter.",
      });
      return;
    }

    if (password !== konfirmasiPassword) {
      setStatusMessage({
        type: "error",
        text: "Konfirmasi password tidak cocok dengan password.",
      });
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      const hasil = registerUser({
        nama_lengkap: namaLengkap,
        username,
        email,
        no_hp: noHp,
        alamat,
        role,
        password,
      });
      setIsSubmitting(false);

      if (!hasil.ok) {
        setStatusMessage({ type: "error", text: hasil.error });
        return;
      }

      setStatusMessage({
        type: "success",
        text: `Pendaftaran berhasil! Selamat datang, ${hasil.user.nama_lengkap}. Mengarahkan ke aplikasi...`,
      });
      window.setTimeout(() => {
        router.push("/");
      }, 500);
    }, 300);
  };

  return (
    <div className="w-full max-w-[490px] rounded-2xl border border-white/80 bg-white px-7 pb-7 pt-8 shadow-[0_14px_45px_-12px_rgba(24,39,75,0.10)] sm:px-8">
      <div className="text-center">
        <MegaMulyaLogo />
        <h1 className="mt-4 text-[21px] font-bold tracking-tight text-[#0f2240]">
          Daftar Akun Mega Mulya
        </h1>
        <p className="mt-1 text-[12.5px] font-medium text-slate-500">
          Buat akun baru untuk berbelanja atau mengakses sistem kasir
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-3.5" noValidate>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="nama_lengkap"
              className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
            >
              Nama Lengkap <span className="text-rose-500">*</span>
            </label>
            <input
              id="nama_lengkap"
              name="nama_lengkap"
              type="text"
              value={namaLengkap}
              onChange={(e) => setNamaLengkap(e.target.value)}
              placeholder="Contoh: Budi Pratama"
              className="h-[40px] w-full rounded-lg border border-transparent bg-[#eef1f8] px-3.5 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
            />
          </div>

          <div>
            <label
              htmlFor="username"
              className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
            >
              Username <span className="text-rose-500">*</span>
            </label>
            <input
              id="username"
              name="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: budi_pratama"
              className="h-[40px] w-full rounded-lg border border-transparent bg-[#eef1f8] px-3.5 font-mono text-[13px] text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="email"
              className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
            >
              Email <span className="text-rose-500">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="budi@email.com"
              className="h-[40px] w-full rounded-lg border border-transparent bg-[#eef1f8] px-3.5 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
            />
          </div>

          <div>
            <label
              htmlFor="no_hp"
              className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
            >
              Nomor HP <span className="text-rose-500">*</span>
            </label>
            <input
              id="no_hp"
              name="no_hp"
              type="tel"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
              placeholder="0812-3456-7890"
              className="h-[40px] w-full rounded-lg border border-transparent bg-[#eef1f8] px-3.5 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="alamat"
            className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
          >
            Alamat Lengkap <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="alamat"
            name="alamat"
            rows={2}
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            placeholder="Jl. Merdeka No. 10, Kecamatan, Kota"
            className="w-full rounded-lg border border-transparent bg-[#eef1f8] px-3.5 py-2 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
          />
        </div>

        <div>
          <label
            htmlFor="role"
            className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
          >
            Daftar Sebagai (Peran Akun)
          </label>
          <select
            id="role"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="h-[40px] w-full rounded-lg border border-transparent bg-[#eef1f8] px-3.5 text-[13px] font-semibold text-slate-800 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
          >
            <option value="pembeli">Pembeli / Pelanggan Toko</option>
            <option value="kasir">Kasir Terminal POS</option>
            <option value="admin">Admin Toko</option>
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="password"
              className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
            >
              Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative flex items-center">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 karakter"
                className="h-[40px] w-full rounded-lg border border-transparent bg-[#eef1f8] pl-3.5 pr-9 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label="Toggle lihat password"
                className="absolute right-2.5 text-slate-500 hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="konfirmasi_password"
              className="mb-1 block text-[12px] font-semibold text-[#1e293b]"
            >
              Konfirmasi Password <span className="text-rose-500">*</span>
            </label>
            <input
              id="konfirmasi_password"
              name="konfirmasi_password"
              type={showPassword ? "text" : "password"}
              value={konfirmasiPassword}
              onChange={(e) => setKonfirmasiPassword(e.target.value)}
              placeholder="Ulangi password"
              className="h-[40px] w-full rounded-lg border border-transparent bg-[#eef1f8] px-3.5 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-[#0b5cc5]/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0b5cc5]/15"
            />
          </div>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`rounded-lg px-3 py-2 text-[12px] font-medium ${
              statusMessage.type === "error"
                ? "bg-red-50 text-red-700 ring-1 ring-red-200/70"
                : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0b5cc5] text-[13.5px] font-semibold text-white shadow-[0_6px_16px_-4px_rgba(11,92,197,0.45)] transition-all hover:bg-[#094ea8] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
        >
          <UserPlus className="h-4 w-4" />
          <span>{isSubmitting ? "Mendaftarkan..." : "Daftar & Masuk"}</span>
        </button>
      </form>

      <p className="mt-5 text-center text-[12.5px] text-slate-600">
        Sudah memiliki akun?{" "}
        <Link
          href="/login"
          className="font-bold text-[#0b5cc5] hover:text-[#08479c] hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </div>
  );
}
