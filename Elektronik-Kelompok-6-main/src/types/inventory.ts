export type NavMenuId =
  | "dashboard"
  | "inventory"
  | "checkout"
  | "history"
  | "settings";

export type InventoryCategory =
  | "Televisi"
  | "AC"
  | "Kulkas"
  | "Mesin Cuci"
  | "Audio"
  | "Small Appliances";

export type StockStatus = "Aman" | "Menipis" | "Habis";

export interface InventoryProduct {
  id: string;
  sku: string;
  name: string;
  brand: string;
  model: string;
  category: InventoryCategory | string;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  image: string;
  warranty?: string;
}

export interface PosCartItem {
  productId: string;
  sku: string;
  name: string;
  brand: string;
  price: number;
  qty: number;
}

export interface CustomerProfile {
  id: string;
  name: string;
  phone?: string;
  tier: "Walk-in" | "Silver Member" | "Gold Member" | "Corporate";
  defaultPromoId?: string;
}

export interface PromoItem {
  id: string;
  label: string;
  shortLabel: string;
  amount: number;
  description: string;
}

export type PaymentMethodType = "Tunai" | "QRIS" | "Debit/Kredit";

export interface SalesTransaction {
  id: string;
  invoiceNo: string;
  customerName: string;
  customerTier: string;
  items: Array<{
    productId: string;
    sku: string;
    name: string;
    price: number;
    qty: number;
  }>;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paymentMethod: PaymentMethodType;
  amountPaid: number;
  change: number;
  cashierName: string;
  completedAt: string;
}

export interface StockActivityLog {
  id: string;
  timestamp: string;
  sku: string;
  productName: string;
  action: string;
  detail: string;
  actor: string;
  type: "add" | "edit" | "delete" | "sale" | "restock" | "alert";
}

export interface AppToast {
  id: string;
  type: "success" | "info" | "warning" | "error";
  title: string;
  description?: string;
}
