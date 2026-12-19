import { BadRequestException } from '@nestjs/common';
export const SHOP_TZ = 'Asia/Bangkok';
const DAY_MS = 24 * 60 * 60 * 1000;
export function parseDateOnly(value, field = 'date') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) {
        throw new BadRequestException(`${field} ต้องอยู่ในรูปแบบ YYYY-MM-DD`);
    }
    const d = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) {
        throw new BadRequestException(`${field} ไม่ถูกต้อง`);
    }
    return d;
}
export function formatDateOnly(d) {
    return d.toISOString().slice(0, 10);
}
export function addDays(dateOnly, days) {
    return formatDateOnly(new Date(parseDateOnly(dateOnly).getTime() + days * DAY_MS));
}
export function diffDays(from, to) {
    return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}
export function todayInShop() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TZ }).format(new Date());
}
export function shopDayRange(fromDate, toDate = fromDate) {
    parseDateOnly(fromDate, 'from');
    parseDateOnly(toDate, 'to');
    return {
        gte: new Date(`${fromDate}T00:00:00+07:00`),
        lt: new Date(`${addDays(toDate, 1)}T00:00:00+07:00`),
    };
}
export function toShopDate(d) {
    return new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TZ }).format(d);
}
//# sourceMappingURL=date.util.js.map