"use client";

import {
  CheckCircle2,
  Info,
  AlertTriangle,
  XCircle,
  X,
} from "lucide-react";
import type { AppToast } from "@/types/inventory";
import { cn } from "@/lib/utils";

interface ToastContainerProps {
  toasts: AppToast[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-1/2 z-[60] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 sm:bottom-5"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === "success"
            ? CheckCircle2
            : toast.type === "warning"
            ? AlertTriangle
            : toast.type === "error"
            ? XCircle
            : Info;

        return (
          <div
            key={toast.id}
            className={cn(
              "pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-white px-3.5 py-3 shadow-lg transition-all",
              toast.type === "success" && "border-emerald-200",
              toast.type === "warning" && "border-amber-200",
              toast.type === "error" && "border-red-200",
              toast.type === "info" && "border-blue-200"
            )}
          >
            <Icon
              className={cn(
                "mt-0.5 h-4 w-4 shrink-0",
                toast.type === "success" && "text-[#10B981]",
                toast.type === "warning" && "text-[#F59E0B]",
                toast.type === "error" && "text-[#EF4444]",
                toast.type === "info" && "text-[#1D4ED8]"
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-bold text-[#0F2240]">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-[11.5px] text-slate-500">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Tutup notifikasi"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
