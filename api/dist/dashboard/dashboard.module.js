var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Get, Module, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { addDays, parseDateOnly, shopDayRange, todayInShop, toShopDate } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES } from '../bookings/pricing.js';
import { summarize } from '../payments/payments.module.js';
const bookingBrief = {
    id: true, bookingNo: true, customerName: true, customerPhone: true, pickupDate: true, returnDate: true, status: true,
    items: { select: { dress: { select: { code: true, name: true } } } },
};
let DashboardController = class DashboardController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async get(from, to) {
        const today = todayInShop();
        const f = from ?? `${today.slice(0, 8)}01`;
        const t = to ?? today;
        const todayD = parseDateOnly(today);
        const fromD = parseDateOnly(f, 'from');
        const toD = parseDateOnly(t, 'to');
        const [pickupsToday, returnsToday, overdueReturns, missedPickups, upcoming, pending, bookingsInRange, payments, dressCount] = await Promise.all([
            this.prisma.booking.findMany({ where: { pickupDate: todayD, status: 'BOOKED' }, select: bookingBrief }),
            this.prisma.booking.findMany({ where: { returnDate: todayD, status: 'PICKED_UP' }, select: bookingBrief }),
            this.prisma.booking.findMany({ where: { returnDate: { lt: todayD }, status: 'PICKED_UP' }, select: bookingBrief, orderBy: { returnDate: 'asc' } }),
            this.prisma.booking.findMany({ where: { pickupDate: { lt: todayD }, status: 'BOOKED' }, select: bookingBrief, orderBy: { pickupDate: 'asc' } }),
            this.prisma.booking.findMany({
                where: { pickupDate: { gt: todayD, lte: parseDateOnly(addDays(today, 7)) }, status: 'BOOKED' },
                select: bookingBrief,
                orderBy: { pickupDate: 'asc' },
            }),
            this.prisma.booking.findMany({ where: { status: 'PENDING' }, select: bookingBrief, orderBy: { pickupDate: 'asc' } }),
            this.prisma.booking.findMany({
                where: { createdAt: shopDayRange(f, t) },
                include: {
                    receivedBy: { select: { id: true, name: true } },
                    items: { include: { dress: { select: { id: true, code: true, name: true, category: { select: { id: true, name: true } } } } } },
                },
            }),
            this.prisma.payment.findMany({
                where: { paidAt: shopDayRange(f, t) },
                include: { receivedBy: { select: { id: true, name: true } }, booking: { select: { id: true, bookingNo: true, customerName: true } } },
            }),
            this.prisma.dress.count({ where: { active: true } }),
        ]);
        const busyToday = await this.prisma.bookingItem.count({
            where: { booking: { status: { in: ACTIVE_BOOKING_STATUSES }, pickupDate: { lte: todayD }, returnDate: { gte: todayD } } },
        });
        const valid = bookingsInRange.filter((b) => b.status !== 'CANCELLED');
        const statusCount = { PENDING: 0, BOOKED: 0, PICKED_UP: 0, RETURNED: 0, CANCELLED: 0 };
        for (const b of bookingsInRange)
            statusCount[b.status] = (statusCount[b.status] ?? 0) + 1;
        const catMap = new Map();
        const dressMap = new Map();
        const staffMap = new Map();
        for (const b of valid) {
            const key = b.receivedBy?.id ?? 0;
            const st = staffMap.get(key) ?? { name: b.receivedBy?.name ?? 'จองออนไลน์ (รอยืนยัน)', count: 0, total: 0 };
            st.count++;
            st.total += b.total;
            staffMap.set(key, st);
            for (const i of b.items) {
                const c = catMap.get(i.dress.category.id) ?? { name: i.dress.category.name, count: 0, revenue: 0 };
                c.count++;
                c.revenue += i.price;
                catMap.set(i.dress.category.id, c);
                const d = dressMap.get(i.dress.id) ?? { code: i.dress.code, name: i.dress.name, count: 0, revenue: 0 };
                d.count++;
                d.revenue += i.price;
                dressMap.set(i.dress.id, d);
            }
        }
        const daily = [];
        for (let d = f; d <= t && daily.length < 400; d = addDays(d, 1))
            daily.push({ date: d, income: 0, refund: 0, net: 0, bookings: 0 });
        const dayIdx = new Map(daily.map((d, i) => [d.date, i]));
        for (const p of payments) {
            const row = daily[dayIdx.get(toShopDate(p.paidAt)) ?? -1];
            if (!row)
                continue;
            if (p.type === 'REFUND')
                row.refund += p.amount;
            else
                row.income += p.amount;
            row.net = row.income - row.refund;
        }
        for (const b of valid) {
            const row = daily[dayIdx.get(toShopDate(b.createdAt)) ?? -1];
            if (row)
                row.bookings++;
        }
        return {
            today,
            from: f,
            to: t,
            cards: {
                pickupsToday: pickupsToday.length,
                returnsToday: returnsToday.length,
                overdueReturns: overdueReturns.length,
                missedPickups: missedPickups.length,
                pending: pending.length,
                activeDresses: dressCount,
                dressesBusyToday: busyToday,
            },
            range: {
                bookings: valid.length,
                bookingValue: valid.reduce((s, b) => s + b.total, 0),
                statusCount,
                payments: summarize(payments),
                daily,
                byCategory: [...catMap.values()].sort((a, b) => b.count - a.count),
                topDresses: [...dressMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
                byStaff: [...staffMap.values()].sort((a, b) => b.count - a.count),
            },
            lists: { pending, pickupsToday, returnsToday, overdueReturns, missedPickups, upcoming },
        };
    }
};
__decorate([
    Get(),
    __param(0, Query('from')),
    __param(1, Query('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], DashboardController.prototype, "get", null);
DashboardController = __decorate([
    Controller('dashboard'),
    __metadata("design:paramtypes", [PrismaService])
], DashboardController);
export { DashboardController };
let DashboardModule = class DashboardModule {
};
DashboardModule = __decorate([
    Module({ controllers: [DashboardController] })
], DashboardModule);
export { DashboardModule };
//# sourceMappingURL=dashboard.module.js.map