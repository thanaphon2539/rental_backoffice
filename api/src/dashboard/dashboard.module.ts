import { Controller, Get, Module, Query } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { addDays, parseDateOnly, shopDayRange, todayInShop, toShopDate } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES } from '../bookings/pricing.js';
import { summarize } from '../payments/payments.module.js';

const bookingBrief = {
  id: true, bookingNo: true, customerName: true, customerPhone: true, pickupDate: true, returnDate: true, status: true,
  items: { select: { dress: { select: { code: true, name: true } } } },
} as const;

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly prisma: PrismaService) {}

  /** GET /dashboard?from=&to= (ค่าเริ่มต้น: ต้นเดือนนี้ - วันนี้) */
  @Get()
  async get(@Query('from') from?: string, @Query('to') to?: string) {
    const today = todayInShop();
    const f = from ?? `${today.slice(0, 8)}01`;
    const t = to ?? today;
    const todayD = parseDateOnly(today);
    const fromD = parseDateOnly(f, 'from');
    const toD = parseDateOnly(t, 'to');

    const [pickupsToday, returnsToday, overdueReturns, missedPickups, upcoming, pending, bookingsInRange, payments, dressCount] =
      await Promise.all([
        this.prisma.booking.findMany({ where: { pickupDate: todayD, status: 'BOOKED' }, select: bookingBrief }),
        this.prisma.booking.findMany({ where: { returnDate: todayD, status: 'PICKED_UP' }, select: bookingBrief }),
        this.prisma.booking.findMany({ where: { returnDate: { lt: todayD }, status: 'PICKED_UP' }, select: bookingBrief, orderBy: { returnDate: 'asc' } }),
        this.prisma.booking.findMany({ where: { pickupDate: { lt: todayD }, status: 'BOOKED' }, select: bookingBrief, orderBy: { pickupDate: 'asc' } }),
        this.prisma.booking.findMany({
          where: { pickupDate: { gt: todayD, lte: parseDateOnly(addDays(today, 7)) }, status: 'BOOKED' },
          select: bookingBrief,
          orderBy: { pickupDate: 'asc' },
        }),
        // ลูกค้าจองผ่านหน้าเว็บ รอร้านยืนยัน
        this.prisma.booking.findMany({ where: { status: 'PENDING' }, select: bookingBrief, orderBy: { pickupDate: 'asc' } }),
        // การจองที่ "สร้าง" ในช่วงวันที่เลือก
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

    // ชุดที่ถูกใช้งานอยู่วันนี้ (จอง/รับไปแล้ว ครอบคลุมวันนี้)
    const busyToday = await this.prisma.bookingItem.count({
      where: { booking: { status: { in: ACTIVE_BOOKING_STATUSES }, pickupDate: { lte: todayD }, returnDate: { gte: todayD } } },
    });

    const valid = bookingsInRange.filter((b) => b.status !== 'CANCELLED');
    const statusCount: Record<string, number> = { PENDING: 0, BOOKED: 0, PICKED_UP: 0, RETURNED: 0, CANCELLED: 0 };
    for (const b of bookingsInRange) statusCount[b.status] = (statusCount[b.status] ?? 0) + 1;

    const catMap = new Map<number, { name: string; count: number; revenue: number }>();
    const dressMap = new Map<number, { code: string; name: string; count: number; revenue: number }>();
    const staffMap = new Map<number, { name: string; count: number; total: number }>();
    for (const b of valid) {
      // จองออนไลน์ที่ยังไม่ยืนยัน = ยังไม่มีผู้รับ order (key 0)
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

    // รายรับรายวัน (ครบทุกวันในช่วง ถึงจะไม่มีรายการ)
    const daily: { date: string; income: number; refund: number; net: number; bookings: number }[] = [];
    for (let d = f; d <= t && daily.length < 400; d = addDays(d, 1)) daily.push({ date: d, income: 0, refund: 0, net: 0, bookings: 0 });
    const dayIdx = new Map(daily.map((d, i) => [d.date, i]));
    for (const p of payments) {
      const row = daily[dayIdx.get(toShopDate(p.paidAt)) ?? -1];
      if (!row) continue;
      if (p.type === 'REFUND') row.refund += p.amount;
      else row.income += p.amount;
      row.net = row.income - row.refund;
    }
    for (const b of valid) {
      const row = daily[dayIdx.get(toShopDate(b.createdAt)) ?? -1];
      if (row) row.bookings++;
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
}

@Module({ controllers: [DashboardController] })
export class DashboardModule {}
