"use client";

import Link from "next/link";
import {
  X,
  ArrowRightLeft,
  CheckCircle2,
  LogIn,
  UserPlus,
  ShieldCheck,
} from "lucide-react";
import { DEFAULT_AVATAR_IMAGE } from "@/data/mockData";
import type { UserAccount } from "@/types/inventory";
import { cn } from "@/lib/utils";

interface SwitchAccountModalProps {
  open: boolean;
  users: UserAccount[];
  currentUser: UserAccount;
  onSelectUser: (userId: string) => Promise<void>;
  onClose: () => void;
}

export function SwitchAccountModal({
  open,
  users,
  currentUser,
  onSelectUser,
  onClose,
}: SwitchAccountModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558]">
              <ArrowRightLeft className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-[#0A2558]">
                Ganti Akun (Database Supabase)
              </h3>
              <p className="text-[11.5px] text-slate-500">
                Pilih akun terdaftar untuk langsung berpindah peran
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="pos-scroll flex-1 space-y-2 overflow-y-auto p-4">
          {users.map((u) => {
            const isActive = u.id === currentUser.id;
            return (
              <button
                key={u.id}
                type="button"
                disabled={isActive}
                onClick={async () => {
                  await onSelectUser(u.id);
                  onClose();
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all",
                  isActive
                    ? "cursor-default border-blue-300 bg-blue-50/60"
                    : "border-slate-200 bg-white hover:border-[#0A2558]/40 hover:bg-slate-50"
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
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
                    <p className="truncate text-[13px] font-bold text-[#0A2558]">
                      {u.nama_lengkap}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-500">
                      @{u.username} • {u.email}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                      u.role === "admin" && "bg-blue-100 text-[#0A2558]",
                      u.role === "kasir" && "bg-emerald-100 text-emerald-700",
                      u.role === "pembeli" && "bg-amber-100 text-amber-700"
                    )}
                  >
                    <ShieldCheck className="h-2.5 w-2.5" />
                    {u.role}
                  </span>
                  {isActive && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-slate-100 bg-slate-50 p-3.5">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-[12px] font-bold text-[#0A2558] hover:bg-slate-100"
          >
            <LogIn className="h-3.5 w-3.5" />
            Login Manual
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0A2558] px-3 py-2 text-[12px] font-bold text-white hover:bg-blue-900"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Daftar Akun Baru
          </Link>
        </div>
      </div>
    </div>
  );
}
