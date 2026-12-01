"use client";

import { X, RotateCcw, Trash2, Clock, FolderClock } from "lucide-react";
import type { HeldTransaction } from "@/types/pos";
import { formatRupiah } from "@/lib/format";

interface HeldTransactionsModalProps {
  open: boolean;
  heldList: HeldTransaction[];
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function HeldTransactionsModal({
  open,
  heldList,
  onRestore,
  onDelete,
  onClose,
}: HeldTransactionsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="held-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <FolderClock className="h-5 w-5 text-[#163A70]" />
            <div>
              <h3
                id="held-modal-title"
                className="text-[15px] font-bold text-[#0F2240]"
              >
                Transaksi Pending / Hold [F7]
              </h3>
              <p className="text-[11.5px] text-slate-500">
                Lanjutkan keranjang yang ditunda sementara
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pending"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="pos-scroll max-h-96 space-y-2.5 overflow-y-auto p-5">
          {heldList.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-slate-500">
              Belum ada transaksi yang di-hold.
            </p>
          ) : (
            heldList.map((held) => (
              <div
                key={held.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11.5px] font-bold text-[#163A70]">
                        {held.invoiceNo}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3" />
                        {held.heldAt}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-bold text-[#0F2240]">
                      {held.customer.name}
                    </p>
                    <p className="text-[11.5px] text-slate-500">
                      {held.items.length} jenis produk (
                      {held.items.reduce((s, i) => s + i.qty, 0)} pcs)
                    </p>
                  </div>
                  <p className="font-mono text-[14px] font-extrabold text-[#163A70]">
                    {formatRupiah(held.total)}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(held.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-100 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#EF4444] hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onRestore(held.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#163A70] px-3 py-1.5 text-[11.5px] font-bold text-white hover:bg-[#1E40AF]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Muat ke Keranjang
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
