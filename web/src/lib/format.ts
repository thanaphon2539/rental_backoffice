import type { BookingStatus, PaymentMethod, PaymentType } from "./types";

const TZ = "Asia/Bangkok";

export const baht = (n: number) => `฿${(n ?? 0).toLocaleString("th-TH")}`;

/** "2026-12-20" หรือ ISO -> "20 ธ.ค. 69" (วันที่รับ/คืนเก็บเป็นเที่ยงคืน UTC จึงแสดงแบบ UTC) */
export function thDate(value: string, withWeekday = false) {
  return new Date(value.length === 10 ? `${value}T00:00:00Z` : value).toLocaleDateString("th-TH", {
    timeZone: "UTC", day: "numeric", month: "short", year: "2-digit", ...(withWeekday ? { weekday: "short" } : {}),
  });
}

/** timestamp จริง (เช่น เวลารับเงิน) -> เวลาไทย */
export const thDateTime = (iso: string) =>
  new Date(iso).toLocaleString("th-TH", { timeZone: TZ, day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" });
export const thTime = (iso: string) => new Date(iso).toLocaleTimeString("th-TH", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });

export const dateOnly = (iso: string) => iso.slice(0, 10);
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
export function addDays(d: string, n: number) {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
}
export const diffDays = (a: string, b: string) =>
  Math.round((new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86400000);

export const STATUS_LABEL: Record<BookingStatus, string> = {
  PENDING: "รอยืนยัน", BOOKED: "จองแล้ว", PICKED_UP: "รับชุดแล้ว", RETURNED: "คืนแล้ว", CANCELLED: "ยกเลิก",
};
export const STATUS_STYLE: Record<BookingStatus, string> = {
  PENDING: "bg-violet-50 text-violet-700 ring-violet-200",
  BOOKED: "bg-blue-50 text-blue-700 ring-blue-200",
  PICKED_UP: "bg-amber-50 text-amber-800 ring-amber-200",
  RETURNED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  CANCELLED: "bg-zinc-100 text-zinc-500 ring-zinc-200",
};
export const METHOD_LABEL: Record<PaymentMethod, string> = { CASH: "เงินสด", TRANSFER: "เงินโอน" };
export const TYPE_LABEL: Record<PaymentType, string> = {
  RENTAL: "ค่าเช่า", DEPOSIT: "มัดจำ", RENTAL_DEPOSIT: "ค่าเช่า+มัดจำ", OTHER: "อื่นๆ", REFUND: "คืนเงิน",
};

/** สูตรเดียวกับฝั่ง API: 1/2/3 วัน ตามราคาชุด, เกิน 3 วัน = ราคา 3 วัน + ราคา 1 วัน x วันที่เกิน */
export function priceForDays(d: { price1Day: number; price2Days: number; price3Days: number }, days: number) {
  if (days <= 1) return d.price1Day;
  if (days === 2) return d.price2Days;
  if (days === 3) return d.price3Days;
  return d.price3Days + (days - 3) * d.price1Day;
}
export const rentalDays = (pickup: string, ret: string) => Math.max(1, diffDays(pickup, ret));
