"use client";

import { useState, useMemo, type ChangeEvent, type FormEvent } from "react";
import {
  UserPlus,
  Search,
  Pencil,
  Trash2,
  ArrowRightLeft,
  ShieldCheck,
  X,
  Camera,
  CheckCircle2,
} from "lucide-react";
import { DEFAULT_AVATAR_IMAGE } from "@/data/mockData";
import {
  bacaGambarKeBase64,
  hapusUser,
  tambahUserBaru,
  updateProfilUser,
  uploadGambarKeServer,
} from "@/services/api";
import type { UserAccount, UserRole } from "@/types/inventory";
import { ConfirmModal } from "@/components/common/ConfirmModal";
import { cn } from "@/lib/utils";

interface UsersManagementPageProps {
  users: UserAccount[];
  currentUser: UserAccount;
  onUsersChanged: () => Promise<void>;
  onSwitchAccount: (userId: string) => Promise<void>;
  onNotify: (
    type: "success" | "info" | "warning" | "error",
    title: string,
    description?: string
  ) => void;
}

export function UsersManagementPage({
  users,
  currentUser,
  onUsersChanged,
  onSwitchAccount,
  onNotify,
}: UsersManagementPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"semua" | UserRole>("semua");

  // Modal tambah / edit akun
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserAccount | null>(null);
  const [namaLengkap, setNamaLengkap] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [noHp, setNoHp] = useState("");
  const [alamat, setAlamat] = useState("");
  const [role, setRole] = useState<UserRole>("kasir");
  const [password, setPassword] = useState("");
  const [fotoPreview, setFotoPreview] = useState(DEFAULT_AVATAR_IMAGE);
  const [selectedFotoFile, setSelectedFotoFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modal konfirmasi hapus
  const [deleteTarget, setDeleteTarget] = useState<UserAccount | null>(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "semua" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.nama_lengkap.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.no_hp.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, roleFilter]);

  const openAddModal = () => {
    setEditingUser(null);
    setNamaLengkap("");
    setUsername("");
    setEmail("");
    setNoHp("");
    setAlamat("");
    setRole("kasir");
    setPassword("");
    setFotoPreview(DEFAULT_AVATAR_IMAGE);
    setSelectedFotoFile(null);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (u: UserAccount) => {
    setEditingUser(u);
    setNamaLengkap(u.nama_lengkap);
    setUsername(u.username);
    setEmail(u.email);
    setNoHp(u.no_hp || "");
    setAlamat(u.alamat || "");
    setRole(u.role);
    setPassword("");
    setFotoPreview(u.foto_profil || DEFAULT_AVATAR_IMAGE);
    setSelectedFotoFile(null);
    setFormError(null);
    setModalOpen(true);
  };

  const handleFotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await bacaGambarKeBase64(file, 400);
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setSelectedFotoFile(file);
    setFotoPreview(res.dataUrl);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!namaLengkap.trim() || !email.trim() || (!editingUser && !username.trim())) {
      setFormError("Nama lengkap, username, dan email wajib diisi.");
      return;
    }
    if (!editingUser && /\s/.test(username.trim())) {
      setFormError("Username tidak boleh mengandung spasi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Format email tidak valid.");
      return;
    }
    if (!editingUser && password.length < 6) {
      setFormError("Password akun baru minimal 6 karakter.");
      return;
    }

    setIsSubmitting(true);
    let finalFotoUrl = fotoPreview || DEFAULT_AVATAR_IMAGE;

    if (selectedFotoFile) {
      const up = await uploadGambarKeServer(selectedFotoFile, "avatars");
      if (up.ok) finalFotoUrl = up.url;
    }

    if (editingUser) {
      const res = await updateProfilUser(
        editingUser.id,
        {
          nama_lengkap: namaLengkap,
          email,
          no_hp: noHp,
          alamat,
          foto_profil: finalFotoUrl,
          role,
        },
        editingUser.id === currentUser.id
      );
      setIsSubmitting(false);

      if (!res.ok) {
        setFormError(res.error);
        return;
      }

      await onUsersChanged();
      setModalOpen(false);
      onNotify(
        "success",
        "Akun Diperbarui di Supabase",
        `Data akun ${res.user.nama_lengkap} berhasil disimpan.`
      );
    } else {
      const res = await tambahUserBaru({
        nama_lengkap: namaLengkap,
        username,
        email,
        password,
        no_hp: noHp,
        alamat,
        role,
        foto_profil: finalFotoUrl,
      });
      setIsSubmitting(false);

      if (!res.ok) {
        setFormError(res.error);
        return;
      }

      await onUsersChanged();
      setModalOpen(false);
      onNotify(
        "success",
        "Akun Baru Tersimpan di Supabase",
        `Akun @${res.user.username} (${res.user.role}) siap digunakan untuk login.`
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.id === currentUser.id) {
      onNotify(
        "error",
        "Tidak Dapat Menghapus Akun Aktif",
        "Ganti ke akun lain terlebih dahulu sebelum menghapus akun ini."
      );
      return;
    }

    const res = await hapusUser(deleteTarget.id);
    if (!res.ok) {
      onNotify("error", "Gagal Menghapus Akun", res.error);
      return;
    }

    await onUsersChanged();
    onNotify(
      "info",
      "Akun Dihapus dari Supabase",
      `Akun @${deleteTarget.username} telah dihapus.`
    );
  };

  const countByRole = useMemo(
    () => ({
      total: users.length,
      admin: users.filter((u) => u.role === "admin").length,
      kasir: users.filter((u) => u.role === "kasir").length,
      pembeli: users.filter((u) => u.role === "pembeli").length,
    }),
    [users]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[21px] font-extrabold tracking-tight text-[#0A2558]">
            Kelola Akun &amp; Ganti Pengguna
          </h1>
          <p className="text-[12.5px] font-medium text-slate-500">
            Tambah akun baru, ubah peran, hapus akun, atau pindah sesi aktif langsung dari tabel <code className="font-mono">users</code> Supabase
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#0A2558] px-4 py-2.5 text-[12.5px] font-bold text-white shadow-sm hover:bg-blue-900 sm:self-auto"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah Akun Baru</span>
        </button>
      </div>

      {/* Ringkasan Akun */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            TOTAL AKUN SUPABASE
          </p>
          <p className="mt-1 font-mono text-[24px] font-extrabold text-[#0A2558]">
            {countByRole.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            ADMIN
          </p>
          <p className="mt-1 font-mono text-[24px] font-extrabold text-blue-700">
            {countByRole.admin}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            KASIR POS
          </p>
          <p className="mt-1 font-mono text-[24px] font-extrabold text-emerald-700">
            {countByRole.kasir}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
            PEMBELI
          </p>
          <p className="mt-1 font-mono text-[24px] font-extrabold text-amber-700">
            {countByRole.pembeli}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            name="cari_akun"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama lengkap, username, email, atau nomor HP..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-3 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["semua", "admin", "kasir", "pembeli"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={cn(
                "rounded-xl px-3.5 py-2 text-[12px] font-semibold capitalize transition-colors",
                roleFilter === r
                  ? "bg-[#0A2558] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              )}
            >
              {r === "semua" ? "Semua Peran" : r}
            </button>
          ))}
        </div>
      </div>

      {/* Tabel Akun */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <th className="px-4 py-3.5">PENGGUNA</th>
                <th className="px-3 py-3.5">USERNAME</th>
                <th className="px-3 py-3.5">KONTAK &amp; ALAMAT</th>
                <th className="px-3 py-3.5 text-center">PERAN</th>
                <th className="px-4 py-3.5 text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredUsers.map((u) => {
                const isSelf = u.id === currentUser.id;
                return (
                  <tr
                    key={u.id}
                    className={cn(
                      "transition-colors hover:bg-slate-50/80",
                      isSelf && "bg-blue-50/40"
                    )}
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={u.foto_profil || DEFAULT_AVATAR_IMAGE}
                          alt={u.nama_lengkap}
                          onError={(e) => {
                            e.currentTarget.src = DEFAULT_AVATAR_IMAGE;
                          }}
                          className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-bold text-[#0A2558]">
                              {u.nama_lengkap}
                            </p>
                            {isSelf && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Aktif
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11.5px] text-slate-500">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11.5px] font-bold text-slate-700">
                        @{u.username}
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <p className="font-mono text-[12px] text-slate-700">
                        {u.no_hp || "-"}
                      </p>
                      <p className="max-w-xs truncate text-[11.5px] text-slate-500">
                        {u.alamat || "-"}
                      </p>
                    </td>

                    <td className="px-3 py-3.5 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase",
                          u.role === "admin" &&
                            "bg-blue-50 text-[#0A2558] ring-1 ring-blue-200",
                          u.role === "kasir" &&
                            "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
                          u.role === "pembeli" &&
                            "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                        )}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        {u.role}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => onSwitchAccount(u.id)}
                            title="Pindah sesi ke akun ini"
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11.5px] font-bold text-[#0A2558] hover:bg-blue-100"
                          >
                            <ArrowRightLeft className="h-3.5 w-3.5" />
                            Pakai Akun
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(u)}
                          title="Edit akun"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-[#0A2558]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            title="Hapus akun"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tambah / Edit Akun */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
              <h3 className="text-[16px] font-bold text-[#0A2558]">
                {editingUser ? "Edit Akun Pengguna" : "Tambah Akun Baru (Supabase)"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="pos-scroll flex-1 space-y-4 overflow-y-auto p-5"
              noValidate
            >
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-rose-700">
                  {formError}
                </div>
              )}

              {/* Upload Foto Profil */}
              <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={fotoPreview || DEFAULT_AVATAR_IMAGE}
                  alt="Preview avatar"
                  onError={(e) => {
                    e.currentTarget.src = DEFAULT_AVATAR_IMAGE;
                  }}
                  className="h-14 w-14 shrink-0 rounded-full border border-slate-200 object-cover"
                />
                <div className="flex-1">
                  <label
                    htmlFor="modal_foto_profil"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0A2558] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-blue-900"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Upload Foto Profil
                    <input
                      id="modal_foto_profil"
                      name="foto_profil"
                      type="file"
                      accept="image/*"
                      onChange={handleFotoSelect}
                      className="hidden"
                    />
                  </label>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Opsional. Tersimpan ke Supabase Storage bucket <code className="font-mono">avatars</code>.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="nama_lengkap"
                    type="text"
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    placeholder="Contoh: Siti Aminah"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    Username <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="username"
                    type="text"
                    value={username}
                    readOnly={Boolean(editingUser)}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: kasir_siti"
                    className={`w-full rounded-xl border border-slate-200 px-3.5 py-2 font-mono text-[13px] focus:border-[#0A2558] focus:outline-none ${
                      editingUser
                        ? "cursor-not-allowed bg-slate-100 text-slate-500"
                        : "bg-slate-50 focus:bg-white"
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="siti@megamulya.id"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    Nomor HP
                  </label>
                  <input
                    name="no_hp"
                    type="tel"
                    value={noHp}
                    onChange={(e) => setNoHp(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-bold text-slate-700">
                    Peran (Role) <span className="text-rose-500">*</span>
                  </label>
                  <select
                    name="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] font-semibold focus:border-[#0A2558] focus:bg-white focus:outline-none"
                  >
                    <option value="admin">Admin (Akses Penuh)</option>
                    <option value="kasir">Kasir (POS &amp; Cek Stok)</option>
                    <option value="pembeli">Pembeli (Belanja Online)</option>
                  </select>
                </div>

                {!editingUser && (
                  <div>
                    <label className="mb-1 block text-[12px] font-bold text-slate-700">
                      Password <span className="text-rose-500">*</span>
                    </label>
                    <input
                      name="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Min. 6 karakter"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-bold text-slate-700">
                  Alamat Lengkap
                </label>
                <textarea
                  name="alamat"
                  rows={2}
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Alamat domisili / pengiriman"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-[13px] focus:border-[#0A2558] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-[#0A2558] px-5 py-2 text-[12.5px] font-bold text-white hover:bg-blue-900 disabled:opacity-60"
                >
                  {isSubmitting
                    ? "Menyimpan..."
                    : editingUser
                    ? "Simpan Perubahan"
                    : "Simpan Akun ke Supabase"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Konfirmasi Hapus Akun */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Akun dari Supabase?"
        description={`Yakin ingin menghapus akun "${deleteTarget?.nama_lengkap}" (@${deleteTarget?.username}) secara permanen dari database Supabase?`}
        confirmLabel="Ya, Hapus Akun"
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
