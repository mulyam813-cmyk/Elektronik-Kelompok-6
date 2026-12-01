"use client";

import { X, Tag, Check } from "lucide-react";
import type { PromoOption } from "@/types/pos";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PromoModalProps {
  open: boolean;
  promos: PromoOption[];
  selectedPromoId: string;
  onSelectPromo: (promo: PromoOption) => void;
  onClose: () => void;
}

export function PromoModal({
  open,
  promos,
  selectedPromoId,
  onSelectPromo,
  onClose,
}: PromoModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="promo-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#163A70]" />
            <h3
              id="promo-modal-title"
              className="text-[15px] font-bold text-[#0F2240]"
            >
              Pilih Promo / Diskon Member
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal promo"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 p-5">
          {promos.map((promo) => {
            const isSelected = promo.id === selectedPromoId;
            return (
              <button
                key={promo.id}
                type="button"
                onClick={() => {
                  onSelectPromo(promo);
                  onClose();
                }}
                className={cn(
                  "flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all",
                  isSelected
                    ? "border-[#163A70] bg-[#EEF3FB]/70 ring-1 ring-[#163A70]/20"
                    : "border-[#E2E8F0] hover:border-[#163A70]/35 hover:bg-slate-50"
                )}
              >
                <div>
                  <p className="text-[13px] font-bold text-[#0F2240]">
                    {promo.label}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-slate-500">
                    {promo.description}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-[12px] font-bold text-[#059669]">
                    {promo.amount > 0 ? `-${formatRupiah(promo.amount)}` : "Rp 0"}
                  </span>
                  {isSelected && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#163A70] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
