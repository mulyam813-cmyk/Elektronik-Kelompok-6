"use client";

import {
  Store,
  MonitorCheck,
  Package,
  ShoppingCart,
  ReceiptText,
  BarChart3,
  UserCircle2,
  Users,
  ArrowRightLeft,
  LogOut,
  X,
  ShoppingBag,
} from "lucide-react";
import type { NavMenuId, UserRole } from "@/types/inventory";
import { cn } from "@/lib/utils";

interface SidebarProps {
  activeMenu: NavMenuId;
  userRole: UserRole;
  storeName: string;
  onSelectMenu: (menu: NavMenuId) => void;
  onOpenSwitchAccount: () => void;
  onLogoutClick: () => void;
  cartCount?: number;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({
  activeMenu,
  userRole,
  storeName,
  onSelectMenu,
  onOpenSwitchAccount,
  onLogoutClick,
  cartCount = 0,
  mobileOpen = false,
  onCloseMobile,
}: SidebarProps) {
  const navItems: Array<{
    id: NavMenuId;
    label: string;
    icon: typeof MonitorCheck;
  }> =
    userRole === "pembeli"
      ? [
          { id: "dashboard", label: "Katalog Belanja", icon: ShoppingBag },
          { id: "checkout", label: "Keranjang & Checkout", icon: ShoppingCart },
          { id: "history", label: "Riwayat Pesanan Saya", icon: ReceiptText },
          { id: "profile", label: "Profil Akun", icon: UserCircle2 },
        ]
      : userRole === "kasir"
      ? [
          { id: "dashboard", label: "Dashboard (Kasir / POS)", icon: MonitorCheck },
          { id: "inventory", label: "Cek Stok Inventaris", icon: Package },
          { id: "checkout", label: "Transaksi & Checkout", icon: ShoppingCart },
          { id: "history", label: "Riwayat Penjualan", icon: ReceiptText },
          { id: "profile", label: "Profil Akun", icon: UserCircle2 },
        ]
      : [
          { id: "dashboard", label: "Dashboard (Kasir / POS)", icon: MonitorCheck },
          { id: "inventory", label: "Inventory / Kelola Barang", icon: Package },
          { id: "checkout", label: "Transaksi & Checkout", icon: ShoppingCart },
          { id: "history", label: "Riwayat Penjualan", icon: ReceiptText },
          { id: "users", label: "Kelola Akun", icon: Users },
          { id: "settings", label: "Pengaturan & Laporan", icon: BarChart3 },
          { id: "profile", label: "Profil Akun", icon: UserCircle2 },
        ];

  const roleModeLabel =
    userRole === "admin"
      ? "MODE ADMIN TOKO"
      : userRole === "kasir"
      ? "MODE KASIR POS"
      : "MODE PELANGGAN";

  const sidebarBody = (
    <aside className="flex h-full w-[256px] shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#0A2558] ring-1 ring-[#0A2558]/10">
            <Store className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15.5px] font-extrabold leading-tight tracking-tight text-[#0A2558]">
              {storeName || "Mega Mulya"}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500">
              Sistem Informasi Toko Elektronik
            </p>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation Menu */}
      <nav
        className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4"
        aria-label="Navigasi Utama"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectMenu(item.id);
                onCloseMobile?.();
              }}
              className={cn(
                "group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold transition-all duration-150",
                isActive
                  ? "bg-[#0A2558] text-white shadow-sm shadow-[#0A2558]/25"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0A2558]"
              )}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0",
                    isActive
                      ? "text-white"
                      : "text-slate-500 group-hover:text-[#0A2558]"
                  )}
                  strokeWidth={2}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === "checkout" && cartCount > 0 && (
                <span
                  className={cn(
                    "ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-blue-100 text-[#0A2558]"
                  )}
                >
                  {cartCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Status & Logout */}
      <div className="space-y-2.5 border-t border-slate-100 p-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold tracking-wider text-slate-600 uppercase">
              {roleModeLabel}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Siap
            </span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] font-medium tracking-tight text-slate-500">
            V.2.4-RETAIL-PRO
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            onOpenSwitchAccount();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-[12.5px] font-semibold text-[#0A2558] transition-colors hover:bg-blue-100"
        >
          <ArrowRightLeft className="h-4 w-4" strokeWidth={2.1} />
          <span>Ganti Akun</span>
        </button>

        <button
          type="button"
          onClick={onLogoutClick}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[12.5px] font-semibold text-rose-600 transition-colors hover:bg-rose-100"
        >
          <LogOut className="h-4 w-4" strokeWidth={2.1} />
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden h-full lg:block">{sidebarBody}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full shadow-2xl">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
