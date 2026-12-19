"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";

const NAV = [
  { href: "/", label: "ชุดทั้งหมด" },
  { href: "/check", label: "เช็กสถานะการจอง" },
];

export function Header() {
  const { cart, ready } = useCart();
  const path = usePathname();
  const count = ready ? cart.dressIds.length : 0;
  return (
    <header className="sticky top-0 z-30 border-b border-rose-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
        <Link href="/" className="mr-auto text-lg font-bold text-rose-600">👗 ร้านเช่าชุด</Link>
        <nav className="hidden gap-1 sm:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href}
              className={`rounded-full px-3 py-1.5 text-sm ${path === n.href ? "bg-rose-50 font-semibold text-rose-700" : "text-zinc-600 hover:bg-zinc-100"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/booking" className="relative inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-rose-700">
          🛍️ รายการจอง
          {count > 0 && <span className="rounded-full bg-white px-1.5 text-xs font-bold text-rose-700">{count}</span>}
        </Link>
      </div>
      <nav className="flex gap-1 px-4 pb-2 sm:hidden">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}
            className={`rounded-full px-3 py-1 text-sm ${path === n.href ? "bg-rose-50 font-semibold text-rose-700" : "text-zinc-600"}`}>
            {n.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
