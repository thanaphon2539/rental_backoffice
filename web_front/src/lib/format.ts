import type { BookingStatus } from "./types";

const TZ = "Asia/Bangkok";

export const baht = (n: number) => `฿${(n ?? 0).toLocaleString("th-TH")}`;

/** "2026-12-20" -> "20 ธ.ค. 69" */
export function thDate(value: string, opts: { weekday?: boolean; long?: boolean } = {}) {
  return new Date(`${value.slice(0, 10)}T00:00:00Z`).toLocaleDateString("th-TH", {
    timeZone: "UTC", day: "numeric", month: opts.long ? "long" : "short", year: opts.long ? "numeric" : "2-digit",
    ...(opts.weekday ? { weekday: "short" } : {}),
  });
}
export const thMonth = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("th-TH", { timeZone: "UTC", month: "long", year: "numeric" });

export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
export function addDays(d: string, n: number) {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export const diffDays = (a: string, b: string) =>
  Math.round((new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86400000);
/** รับวันนี้ คืนพรุ่งนี้ = 1 วัน; รับ-คืนวันเดียวกันก็นับ 1 วัน (เหมือนฝั่ง API) */
export const rentalDays = (pickup: string, ret: string) => Math.max(1, diffDays(pickup, ret));

/** สูตรเดียวกับฝั่ง API: 1/2/3 วันตามราคาชุด, เกิน 3 วัน = ราคา 3 วัน + ราคา 1 วัน x วันที่เกิน */
export function priceForDays(d: { price1Day: number; price2Days: number; price3Days: number }, days: number) {
  if (days <= 1) return d.price1Day;
  if (days === 2) return d.price2Days;
  if (days === 3) return d.price3Days;
  return d.price3Days + (days - 3) * d.price1Day;
}

/** จองออนไลน์ได้ไม่เกินกี่วัน / ล่วงหน้าได้กี่วัน / กี่ชุดต่อครั้ง (ต้องตรงกับ api/src/public/public.module.ts) */
export const MAX_RENTAL_DAYS = 14;
export const MAX_ADVANCE_DAYS = 180;
export const MAX_DRESSES = 5;

export const STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: "รอร้านยืนยัน", BOOKED: "ยืนยันแล้ว", PICKED_UP: "รับชุดแล้ว", RETURNED: "คืนชุดแล้ว", CANCELLED: "ยกเลิก",
};
export const STATUS_STYLE: Record<BookingStatus, string> = {
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  BOOKED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  PICKED_UP: "bg-blue-50 text-blue-700 ring-blue-200",
  RETURNED: "bg-zinc-100 text-zinc-600 ring-zinc-200",
  CANCELLED: "bg-red-50 text-red-700 ring-red-200",
};
