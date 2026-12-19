"use client";

import { createContext, use, useContext, useEffect, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { api, getToken } from "@/lib/api";
import type { User } from "@/lib/types";

/** ค่าชั่วคราวระหว่างโหลดผู้ใช้ (หน้าเว็บถูกซ่อนไว้จนกว่าจะรู้ว่าใคร login อยู่) */
const GUEST: User = { id: 0, name: "", username: "", role: "STAFF" };

const AuthContext = createContext<User>(GUEST);
export const useUser = () => useContext(AuthContext);

/**
 * ตรวจ login ฝั่ง browser (token เก็บใน localStorage)
 * - ทั้ง backoffice ทำงานเฉพาะใน browser: use(browser()) ทำให้ไม่ prerender ฝั่ง server (ต้องอยู่ใต้ <Suspense>)
 * - render {children} เสมอ (Next.js ต้องการเพื่อตรวจ instant navigation) แต่ซ่อนไว้จนกว่าจะโหลดผู้ใช้เสร็จ
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  use(browser("ระบบหลังร้านใช้ token ที่เก็บใน localStorage จึงแสดงผลได้เฉพาะใน browser"));
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    api<User>("/auth/me").then(setUser).catch(() => {});
  }, [router]);

  return (
    <AuthContext.Provider value={user ?? GUEST}>
      {!user && <div className="p-10 text-center text-sm text-zinc-500">กำลังโหลด…</div>}
      <div hidden={!user}>{children}</div>
    </AuthContext.Provider>
  );
}
