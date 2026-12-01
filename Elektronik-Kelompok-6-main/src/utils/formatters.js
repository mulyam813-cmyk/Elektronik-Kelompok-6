const numberFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const decimalFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatNumber(value) {
  return numberFormatter.format(Math.round(Number(value) || 0));
}

export function formatRupiah(value) {
  return `Rp ${formatNumber(value)}`;
}

export function formatRupiahFull(value) {
  return `Rp ${decimalFormatter.format(Number(value) || 0)}`;
}

export function formatCompactRupiah(value) {
  const num = Number(value) || 0;
  if (num >= 1_000_000_000) {
    return `Rp ${(num / 1_000_000_000).toFixed(1)}B`;
  }
  if (num >= 1_000_000) {
    return `Rp ${(num / 1_000_000).toFixed(1)}M`;
  }
  return formatRupiah(num);
}

/**
 * Menghitung persentase margin keuntungan:
 * ((Harga Jual - Harga Beli) / Harga Beli) * 100
 */
export function calculateMarginPercent(purchasePrice, sellingPrice) {
  const buy = Number(purchasePrice) || 0;
  const sell = Number(sellingPrice) || 0;
  if (buy <= 0) return 0;
  return ((sell - buy) / buy) * 100;
}

export function formatMarginLabel(purchasePrice, sellingPrice) {
  const pct = calculateMarginPercent(purchasePrice, sellingPrice);
  const sign = pct >= 0 ? "+" : "";
  return `${sign}${pct.toFixed(1)}%`;
}

/**
 * Status stok:
 * >= 5 -> "Aman"
 * 1..4 -> "Menipis"
 * 0    -> "Habis"
 */
export function getStockStatus(stock) {
  const qty = Number(stock) || 0;
  if (qty <= 0) return "Habis";
  if (qty < 5) return "Menipis";
  return "Aman";
}

const DAYS_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function pad2(n) {
  return String(n).padStart(2, "0");
}

export function formatWibClock(date) {
  const d = date instanceof Date ? date : new Date();
  const day = DAYS_SHORT[d.getDay()];
  const dd = pad2(d.getDate());
  const mm = MONTHS_SHORT[d.getMonth()];
  const yyyy = d.getFullYear();
  const hh = pad2(d.getHours());
  const min = pad2(d.getMinutes());
  const sec = pad2(d.getSeconds());
  return `WIB: ${day}, ${dd} ${mm} ${yyyy} • ${hh}:${min}:${sec}`;
}

export function formatShortTimeWib(date) {
  const d = date instanceof Date ? date : new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())} WIB`;
}

export function exportInventoryToCsv(products, filename = "inventaris-mega-mulya.csv") {
  const headers = [
    "SKU",
    "Nama Barang",
    "Merek",
    "Model",
    "Kategori",
    "Harga Beli (IDR)",
    "Harga Jual (IDR)",
    "Margin (%)",
    "Stok (Unit)",
    "Status Stok",
  ];

  const escapeCell = (val) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = products.map((item) => {
    const margin = calculateMarginPercent(item.purchasePrice, item.sellingPrice).toFixed(1);
    const status = getStockStatus(item.stock);
    return [
      item.sku,
      item.name,
      item.brand,
      item.model,
      item.category,
      item.purchasePrice,
      item.sellingPrice,
      `${margin}%`,
      item.stock,
      status,
    ]
      .map(escapeCell)
      .join(",");
  });

  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
