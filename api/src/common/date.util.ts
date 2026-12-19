import { BadRequestException } from '@nestjs/common';

export const SHOP_TZ = 'Asia/Bangkok';
const DAY_MS = 24 * 60 * 60 * 1000;

/** "YYYY-MM-DD" -> Date ที่เที่ยงคืน UTC (ใช้กับวันรับ/วันคืน ซึ่งเป็น "วันที่" ไม่มีเวลา) */
export function parseDateOnly(value: string, field = 'date'): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) {
    throw new BadRequestException(`${field} ต้องอยู่ในรูปแบบ YYYY-MM-DD`);
  }
  const d = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(`${field} ไม่ถูกต้อง`);
  }
  return d;
}

export function formatDateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(dateOnly: string, days: number): string {
  return formatDateOnly(new Date(parseDateOnly(dateOnly).getTime() + days * DAY_MS));
}

export function diffDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/** วันนี้ตามเวลาร้าน (Asia/Bangkok) เป็น "YYYY-MM-DD" */
export function todayInShop(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TZ }).format(new Date());
}

/** ช่วงเวลาจริง (timestamp) ของวันตามเวลาร้าน: [start, end) — ใช้กับ paidAt */
export function shopDayRange(fromDate: string, toDate = fromDate): { gte: Date; lt: Date } {
  parseDateOnly(fromDate, 'from');
  parseDateOnly(toDate, 'to');
  return {
    gte: new Date(`${fromDate}T00:00:00+07:00`),
    lt: new Date(`${addDays(toDate, 1)}T00:00:00+07:00`),
  };
}

/** แปลง timestamp เป็น "YYYY-MM-DD" ตามเวลาร้าน */
export function toShopDate(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TZ }).format(d);
}
