"use client";

interface ShortcutFooterBarProps {
  onF2: () => void;
  onF4: () => void;
  onF7: () => void;
  onF9: () => void;
}

export function ShortcutFooterBar({
  onF2,
  onF4,
  onF7,
  onF9,
}: ShortcutFooterBarProps) {
  const shortcuts = [
    { key: "F2", label: "Cari/Scan", action: onF2 },
    { key: "F4", label: "Ubah Pelanggan", action: onF4 },
    { key: "F7", label: "Hold Transaksi", action: onF7 },
    { key: "F9", label: "Pembayaran", action: onF9 },
  ];

  return (
    <footer className="shrink-0 border-t border-[#E2E8F0] bg-white/95 px-4 py-2 backdrop-blur-xs lg:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          {shortcuts.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.action}
              className="group inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:text-[#163A70]"
            >
              <kbd className="rounded-md border border-[#E2E8F0] bg-[#F4F6FA] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#0F2240] group-hover:border-[#163A70]/40 group-hover:bg-[#EEF3FB]">
                {item.key}
              </kbd>
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#059669]">
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
          <span>Printer Kasir Siap (Thermal 80mm)</span>
        </div>
      </div>
    </footer>
  );
}
