const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(Math.round(amount)).replace(/\u00A0/g, " ");
}

export function formatNumber(amount: number): string {
  return numberFormatter.format(Math.round(amount));
}

export function formatShortThousands(amount: number): string {
  const thousands = Math.round(amount / 1000);
  return `${numberFormatter.format(thousands)}k`;
}

const DAYS_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAYS_LONG = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
];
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
const MONTHS_LONG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Formats a Date into WIB header pill string:
 * "WIB: Sen, 24 Mei 2025 • 09:42:15"
 */
export function formatWibHeaderClock(date: Date): string {
  const day = DAYS_SHORT[date.getDay()];
  const d = pad2(date.getDate());
  const m = MONTHS_SHORT[date.getMonth()];
  const y = date.getFullYear();
  const hh = pad2(date.getHours());
  const mm = pad2(date.getMinutes());
  const ss = pad2(date.getSeconds());
  return `WIB: ${day}, ${d} ${m} ${y} • ${hh}:${mm}:${ss}`;
}

/**
 * Formats shift banner subtitle:
 * "Kamis, 16 Oktober 2026 • 14:32 WIB • Terminal 01"
 */
export function formatShiftBannerDate(date: Date, terminal = "Terminal 01"): string {
  const day = DAYS_LONG[date.getDay()];
  const d = date.getDate();
  const m = MONTHS_LONG[date.getMonth()];
  const y = date.getFullYear();
  const hh = pad2(date.getHours());
  const mm = pad2(date.getMinutes());
  return `${day}, ${d} ${m} ${y} • ${hh}:${mm} WIB • ${terminal}`;
}

export function formatInvoiceNumber(sequence: number, dateTag = "20261016"): string {
  return `#INV-${dateTag}-${String(sequence).padStart(4, "0")}`;
}

export function computeQuickCashPresets(total: number): [number, number] {
  if (total <= 0) {
    return [100000, 500000];
  }
  // Matches reference design (for 10.710.390 -> 10.750k & 11.000k)
  const step1 = 50000;
  let first = Math.ceil(total / step1) * step1;
  if (first === total) first += step1;

  const step2 = total >= 1000000 ? 500000 : 100000;
  let second = Math.ceil(first / step2) * step2;
  if (second <= first) second = first + step2;

  return [first, second];
}
