"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/**
 * "ตะกร้าจอง": วันรับ-คืน และชุดที่เลือก เก็บใน localStorage ให้ข้ามหน้า/รีเฟรชได้
 * ลูกค้าเลือกได้หลายชุด แต่ทุกชุดใช้ช่วงวันเดียวกัน (1 การจอง = 1 ช่วงวัน)
 */
export interface Cart { pickup: string | null; ret: string | null; dressIds: number[] }

const EMPTY: Cart = { pickup: null, ret: null, dressIds: [] };
const KEY = "dress-cart";

interface CartApi {
  cart: Cart;
  ready: boolean;
  setDates: (pickup: string | null, ret: string | null) => void;
  add: (dressId: number) => void;
  remove: (dressId: number) => void;
  clear: () => void;
}

const Ctx = createContext<CartApi | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- อ่าน localStorage ได้หลัง hydrate เท่านั้น
      if (saved && Array.isArray(saved.dressIds)) setCart({ ...EMPTY, ...saved });
    } catch { /* ข้อมูลเสีย: เริ่มใหม่ */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(cart));
  }, [cart, ready]);

  const setDates = useCallback((pickup: string | null, ret: string | null) => setCart((c) => ({ ...c, pickup, ret })), []);
  const add = useCallback((id: number) => setCart((c) => (c.dressIds.includes(id) ? c : { ...c, dressIds: [...c.dressIds, id] })), []);
  const remove = useCallback((id: number) => setCart((c) => ({ ...c, dressIds: c.dressIds.filter((x) => x !== id) })), []);
  const clear = useCallback(() => setCart(EMPTY), []);

  const value = useMemo(() => ({ cart, ready, setDates, add, remove, clear }), [cart, ready, setDates, add, remove, clear]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart ต้องอยู่ใน CartProvider");
  return c;
}
