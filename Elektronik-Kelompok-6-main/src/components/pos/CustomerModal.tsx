"use client";

import { useState, type FormEvent } from "react";
import { X, Search, UserPlus, Check, Phone, Award } from "lucide-react";
import type { Customer } from "@/types/pos";
import { cn } from "@/lib/utils";

interface CustomerModalProps {
  open: boolean;
  customers: Customer[];
  selectedCustomerId: string;
  onSelectCustomer: (customer: Customer) => void;
  onAddCustomer: (customer: Customer) => void;
  onClose: () => void;
}

export function CustomerModal({
  open,
  customers,
  selectedCustomerId,
  onSelectCustomer,
  onAddCustomer,
  onClose,
}: CustomerModalProps) {
  const [query, setQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newTier, setNewTier] = useState<Customer["tier"]>("Silver Member");

  if (!open) return null;

  const filtered = customers.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      (c.phone?.toLowerCase().includes(q) ?? false) ||
      c.tier.toLowerCase().includes(q)
    );
  });

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: Customer = {
      id: `cust-${Date.now()}`,
      name: newName.trim(),
      phone: newPhone.trim() || undefined,
      tier: newTier,
      defaultPromoId:
        newTier === "Gold Member"
          ? "promo-gold-250"
          : newTier === "Corporate"
          ? "promo-bundle-500"
          : "promo-member-100",
    };
    onAddCustomer(created);
    onSelectCustomer(created);
    setNewName("");
    setNewPhone("");
    setShowAddForm(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3
              id="customer-modal-title"
              className="text-[15.5px] font-bold text-[#0F2240]"
            >
              Pilih / Ubah Pelanggan [F4]
            </h3>
            <p className="text-[11.5px] text-slate-500">
              Pilih pelanggan umum atau member terdaftar Mega Mulya
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pelanggan"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 p-5">
          {!showAddForm ? (
            <>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama atau nomor HP..."
                    autoFocus
                    className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 text-[13px] text-[#0F2240] focus:border-[#163A70] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#EEF3FB] px-3 text-[12px] font-bold text-[#163A70] hover:bg-[#E0EAFF]"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Baru</span>
                </button>
              </div>

              <div className="pos-scroll max-h-72 space-y-2 overflow-y-auto pr-1">
                {filtered.map((cust) => {
                  const isSelected = cust.id === selectedCustomerId;
                  return (
                    <button
                      key={cust.id}
                      type="button"
                      onClick={() => {
                        onSelectCustomer(cust);
                        onClose();
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl border p-3 text-left transition-all",
                        isSelected
                          ? "border-[#163A70] bg-[#EEF3FB]/70 ring-1 ring-[#163A70]/20"
                          : "border-[#E2E8F0] bg-white hover:border-[#163A70]/35 hover:bg-slate-50"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[13px] font-bold text-[#0F2240]">
                            {cust.name}
                          </p>
                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              cust.tier === "Gold Member"
                                ? "bg-amber-50 text-amber-700"
                                : cust.tier === "Corporate"
                                ? "bg-indigo-50 text-indigo-700"
                                : cust.tier === "Silver Member"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {cust.tier !== "Walk-in" && (
                              <Award className="h-2.5 w-2.5" />
                            )}
                            {cust.tier}
                          </span>
                        </div>
                        {cust.phone && (
                          <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-slate-500">
                            <Phone className="h-3 w-3" />
                            {cust.phone}
                          </p>
                        )}
                      </div>
                      {isSelected && (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#163A70] text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  Nama Pelanggan / Member
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Contoh: Andi Pratama"
                  autoFocus
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 text-[13px] focus:border-[#163A70] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  No. WhatsApp / Telepon
                </label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] px-3 font-mono text-[13px] focus:border-[#163A70] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-700">
                  Kategori Pelanggan
                </label>
                <select
                  value={newTier}
                  onChange={(e) =>
                    setNewTier(e.target.value as Customer["tier"])
                  }
                  className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-[13px] focus:border-[#163A70] focus:outline-none"
                >
                  <option value="Silver Member">Silver Member</option>
                  <option value="Gold Member">Gold Member</option>
                  <option value="Corporate">Corporate / B2B</option>
                  <option value="Walk-in">Umum / Walk-in</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl border border-[#E2E8F0] px-4 py-2 text-[12.5px] font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#163A70] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#1E40AF]"
                >
                  Simpan & Pilih
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
