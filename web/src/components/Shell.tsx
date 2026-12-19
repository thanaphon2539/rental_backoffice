"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api, logout } from "@/lib/api";
import { useUser } from "./auth";

const NAV = [
  { href: "/dashboard", label: "แดชบอร์ด", icon: "📊" },
  { href: "/calendar", label: "ปฏิทินชุด", icon: "🗓️" },
  { href: "/bookings", label: "การจอง", icon: "📝" },
  { href: "/income", label: "บัญชีรายรับ", icon: "💰" },
  { href: "/dresses", label: "ชุด", icon: "👗" },
  { href: "/categories", label: "หมวดหมู่", icon: "🏷️" },
  { href: "/staff", label: "พนักงาน", icon: "👤", admin: true },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const user = useUser();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const pending = usePendingCount(path);

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.filter((n) => !n.admin || user.role === "ADMIN").map((n) => {
        const active = path === n.href || path.startsWith(`${n.href}/`);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${active ? "bg-rose-50 font-semibold text-rose-700" : "text-zinc-700 hover:bg-zinc-100"}`}
          >
            <span aria-hidden>{n.icon}</span>
            {n.label}
            {n.href === "/bookings" && pending > 0 && (
              <span className="ml-auto rounded-full bg-violet-600 px-1.5 text-xs font-semibold text-white" title="จองออนไลน์ รอยืนยัน">{pending}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className={`${open ? "block" : "hidden"} border-b border-zinc-200 bg-white p-4 lg:sticky lg:top-0 lg:block lg:h-screen lg:w-56 lg:shrink-0 lg:border-r lg:border-b-0`}>
        <div className="mb-6 hidden px-3 text-lg font-bold text-rose-600 lg:block">👗 ร้านเช่าชุด</div>
        {nav}
        <div className="mt-6 border-t border-zinc-200 px-3 pt-4 text-sm">
          <div className="font-medium">{user.name}</div>
          <div className="text-xs text-zinc-500">{user.role === "ADMIN" ? "ผู้ดูแลระบบ" : "พนักงาน"}</div>
          <button onClick={logout} className="mt-2 text-xs text-rose-600 hover:underline">ออกจากระบบ</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3 lg:hidden">
          <span className="font-bold text-rose-600">👗 ร้านเช่าชุด</span>
          <button onClick={() => setOpen((o) => !o)} className="rounded border border-zinc-300 px-2 py-1 text-sm">เมนู</button>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

/** จำนวนการจองออนไลน์ที่รอยืนยัน: โหลดใหม่ทุกครั้งที่เปลี่ยนหน้า และทุก 1 นาที */
function usePendingCount(path: string) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const load = () => api<{ count: number }>("/bookings/pending-count").then((r) => !cancelled && setCount(r.count)).catch(() => {});
    load();
    const t = setInterval(load, 60_000);
    return () => { cancelled = true; clearInterval(t); };
  }, [path]);
  return count;
}
