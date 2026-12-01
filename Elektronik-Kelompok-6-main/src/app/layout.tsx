import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Mega Mulya — Sistem Informasi Toko Elektronik",
    template: "%s | Mega Mulya Elektronik",
  },
  description:
    "Aplikasi Point of Sale (POS) dan Manajemen Inventaris Toko Elektronik Mega Mulya (V.2.4-RETAIL-PRO)",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body
        className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} min-h-screen bg-[#F8FAFC] font-sans text-slate-900 antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
