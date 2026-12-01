export type ProductCategory =
  | "Semua"
  | "Televisi & Audio"
  | "Kulkas & Chiller"
  | "Air Conditioner (AC)"
  | "Mesin Cuci";

export type NavMenuId =
  | "dashboard"
  | "inventory"
  | "checkout"
  | "history"
  | "settings";

export interface Product {
  id: string;
  sku: string;
  name: string;
  shortName: string;
  price: number;
  stock: number;
  category: Exclude<ProductCategory, "Semua"> | "Dapur & Rumah Tangga";
  image: string;
  badge?: {
    text: string;
    variant: "info" | "eco" | "warning";
  };
  warranty?: string;
}

export interface CartItem {
  productId: string;
  sku: string;
  name: string;
  shortName: string;
  price: number;
  qty: number;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  tier: "Walk-in" | "Silver Member" | "Gold Member" | "Corporate";
  defaultPromoId?: string;
}

export interface PromoOption {
  id: string;
  label: string;
  shortLabel: string;
  amount: number;
  description: string;
}

export type QuickPayId = "pas" | "preset1" | "preset2" | "qris";

export type PaymentMethod = "Tunai" | "QRIS" | "EDC Debit/Kredit" | "Transfer Bank";

export interface HeldTransaction {
  id: string;
  invoiceNo: string;
  customer: Customer;
  items: CartItem[];
  promo: PromoOption;
  total: number;
  heldAt: string;
  note?: string;
}

export interface CompletedTransaction {
  id: string;
  invoiceNo: string;
  customer: Customer;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  change: number;
  cashierName: string;
  completedAt: string;
}

export type SortOption = "default" | "price-asc" | "price-desc" | "stock-asc";

export interface ToastItem {
  id: string;
  type: "success" | "info" | "warning" | "error";
  title: string;
  description?: string;
}
