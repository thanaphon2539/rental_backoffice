import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/Header";
import "./globals.css";

const thai = IBM_Plex_Sans_Thai({
  variable: "--font-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ร้านเช่าชุด: ดูชุด เช็กวันว่าง จองออนไลน์",
  description: "เลือกชุดที่ชอบ ดูวันว่าง แล้วจองออนไลน์ได้เลย ร้านจะติดต่อกลับเพื่อยืนยัน",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body className={`${thai.variable} font-sans antialiased`}>
        <CartProvider>
          <Header />
          <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-6">{children}</main>
          <footer className="border-t border-rose-100 py-6 text-center text-xs text-zinc-500">
            จองออนไลน์แล้วร้านจะติดต่อกลับเพื่อยืนยันการจอง · เช็กสถานะได้ที่เมนู &quot;เช็กสถานะการจอง&quot;
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
