"use client";

import { PlusCircle, Check } from "lucide-react";
import type { Product } from "@/types/pos";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  product: Product;
  inCartQty: number;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({
  product,
  inCartQty,
  onAddToCart,
}: ProductCardProps) {
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const isMaxedInCart = !isOutOfStock && inCartQty >= product.stock;

  // Dynamic top-left badge: always highlight low stock if <= 3, otherwise use product.badge
  const resolvedBadge = isOutOfStock
    ? { text: "Stok Habis", variant: "danger" as const }
    : product.stock <= 3
    ? { text: `Sisa ${product.stock} unit!`, variant: "warning" as const }
    : product.badge ?? null;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-3 shadow-[0_1px_2px_rgba(15,34,64,0.03)] transition-all duration-150 hover:border-[#163A70]/35 hover:shadow-md">
      {/* Product Thumbnail */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#F1F5F9]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className={cn(
            "h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]",
            isOutOfStock && "grayscale opacity-60"
          )}
        />

        {resolvedBadge && (
          <span
            className={cn(
              "absolute left-2.5 top-2.5 rounded-lg px-2 py-0.5 text-[10.5px] font-bold shadow-xs backdrop-blur-xs",
              resolvedBadge.variant === "warning" &&
                "bg-[#FFFBEB]/95 text-[#D97706] ring-1 ring-amber-200",
              resolvedBadge.variant === "danger" &&
                "bg-red-50/95 text-[#DC2626] ring-1 ring-red-200",
              resolvedBadge.variant === "eco" &&
                "bg-white/95 text-[#0F2240] ring-1 ring-slate-200/80",
              resolvedBadge.variant === "info" &&
                "bg-white/95 text-[#163A70] ring-1 ring-blue-100"
            )}
          >
            {resolvedBadge.text}
          </span>
        )}

        {inCartQty > 0 && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#163A70] px-2 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm">
            <Check className="h-3 w-3" strokeWidth={2.6} />
            {inCartQty} di keranjang
          </span>
        )}
      </div>

      {/* SKU & Stock Badge Row */}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[11px] font-medium text-slate-400">
          {product.sku}
        </span>

        <span
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
            isOutOfStock
              ? "bg-red-50 text-[#DC2626]"
              : isLowStock
              ? "bg-[#FFFBEB] text-[#D97706]"
              : "bg-[#ECFDF5] text-[#059669]"
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isOutOfStock
                ? "bg-[#EF4444]"
                : isLowStock
                ? "bg-[#F59E0B]"
                : "bg-[#10B981]"
            )}
          />
          {isOutOfStock ? "Habis" : `Stok: ${product.stock} unit`}
        </span>
      </div>

      {/* Product Name (max 2 lines) */}
      <h3 className="mt-1.5 line-clamp-2 min-h-[38px] text-[13px] font-bold leading-snug text-[#0F2240]">
        {product.name}
      </h3>

      {/* Price */}
      <p className="mt-2 text-[16px] font-extrabold tracking-tight text-[#0F2240]">
        {formatRupiah(product.price)}
      </p>

      {/* Add CTA */}
      <button
        type="button"
        disabled={isOutOfStock || isMaxedInCart}
        onClick={() => onAddToCart(product)}
        className={cn(
          "mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-semibold transition-all duration-150",
          isOutOfStock || isMaxedInCart
            ? "cursor-not-allowed bg-slate-100 text-slate-400"
            : "bg-[#1D4ED8] text-white shadow-xs hover:bg-[#1E40AF] active:scale-[0.98]"
        )}
      >
        <PlusCircle className="h-4 w-4" strokeWidth={2.2} />
        <span>
          {isOutOfStock
            ? "Stok Habis"
            : isMaxedInCart
            ? "Batas Stok Tercapai"
            : "+ Tambah"}
        </span>
      </button>
    </article>
  );
}
