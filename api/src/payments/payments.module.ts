import {
  BadRequestException, Body, Controller, Delete, Get, Module, NotFoundException, Param, ParseIntPipe, Post, Query,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { IsIn, IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthUser } from '../auth/auth.decorators.js';
import { shopDayRange, todayInShop, toShopDate } from '../common/date.util.js';

export const PAYMENT_METHODS = ['CASH', 'TRANSFER'];
export const PAYMENT_TYPES = ['RENTAL', 'DEPOSIT', 'RENTAL_DEPOSIT', 'OTHER', 'REFUND'];

/** ข้อมูลรับเงิน (ใช้ทั้งตอนบันทึกการจอง และตอนรับเงินภายหลัง) */
export class PaymentInputDto {
  @IsInt() @Min(1) amount: number;
  @IsIn(PAYMENT_METHODS) method: string;
  @IsOptional() @IsIn(PAYMENT_TYPES) type?: string;
  /** เงินโอน: สลิป (บังคับ ยกเว้นการคืนเงิน) */
  @IsOptional() @IsString() @Matches(/^\/uploads\//, { message: 'slipUrl ต้องมาจากการอัปโหลด' }) slipUrl?: string;
  /** เงินสด: รับเงินมาจากลูกค้าเท่าไหร่ (ไม่ส่ง = รับพอดี ไม่มีทอน) */
  @IsOptional() @IsInt() @Min(0) cashReceived?: number;
  @IsOptional() @IsString() note?: string;
  /** ผู้รับเงิน; ไม่ส่ง = ผู้ที่ login อยู่ */
  @IsOptional() @IsInt() receivedById?: number;
}

class CreatePaymentDto extends PaymentInputDto {
  @IsOptional() @IsInt() bookingId?: number;
}

const include = {
  receivedBy: { select: { id: true, name: true } },
  booking: { select: { id: true, bookingNo: true, customerName: true } },
} satisfies Prisma.PaymentInclude;

type PaymentRow = Prisma.PaymentGetPayload<{ include: typeof include }>;

export function summarize(rows: PaymentRow[]) {
  const sum = (f: (p: PaymentRow) => boolean) => rows.filter(f).reduce((s, p) => s + p.amount, 0);
  const isIncome = (p: PaymentRow) => p.type !== 'REFUND';
  const income = sum(isIncome);
  const refund = sum((p) => p.type === 'REFUND');

  const staffMap = new Map<number, { id: number; name: string; cash: number; transfer: number; refund: number; count: number }>();
  for (const p of rows) {
    const s = staffMap.get(p.receivedById) ?? { id: p.receivedBy.id, name: p.receivedBy.name, cash: 0, transfer: 0, refund: 0, count: 0 };
    s.count++;
    if (p.type === 'REFUND') s.refund += p.amount;
    else if (p.method === 'CASH') s.cash += p.amount;
    else s.transfer += p.amount;
    staffMap.set(p.receivedById, s);
  }

  return {
    count: rows.length,
    income,
    cash: sum((p) => isIncome(p) && p.method === 'CASH'),
    transfer: sum((p) => isIncome(p) && p.method === 'TRANSFER'),
    refund,
    refundCash: sum((p) => p.type === 'REFUND' && p.method === 'CASH'),
    /** เงินสดที่ควรมีในลิ้นชัก = รับเงินสด - คืนเงินสด */
    cashInDrawer: sum((p) => isIncome(p) && p.method === 'CASH') - sum((p) => p.type === 'REFUND' && p.method === 'CASH'),
    net: income - refund,
    byType: Object.fromEntries(PAYMENT_TYPES.map((t) => [t, sum((p) => p.type === t)])),
    byStaff: [...staffMap.values()].map((s) => ({ ...s, total: s.cash + s.transfer - s.refund })),
  };
}

/**
 * บันทึกรับเงิน 1 รายการ (เรียกภายใน transaction ได้) — กติกาเดียวกันทุกที่:
 * เงินโอนต้องมีสลิป, เงินสดถ้าระบุเงินที่รับมา ต้องไม่น้อยกว่ายอด แล้วคำนวณเงินทอนให้
 */
export async function recordPayment(
  tx: Prisma.TransactionClient,
  dto: PaymentInputDto & { bookingId?: number },
  me: AuthUser,
) {
  const type = dto.type ?? (dto.bookingId ? 'RENTAL' : 'OTHER');
  if (dto.method === 'TRANSFER' && type !== 'REFUND' && !dto.slipUrl) {
    throw new BadRequestException('เงินโอนต้องแนบสลิป');
  }
  let cashReceived: number | null = null;
  let change: number | null = null;
  if (dto.method === 'CASH' && type !== 'REFUND' && dto.cashReceived !== undefined) {
    if (dto.cashReceived < dto.amount) {
      throw new BadRequestException(`รับเงินมา ${dto.cashReceived} บาท น้อยกว่ายอดที่ต้องชำระ ${dto.amount} บาท`);
    }
    cashReceived = dto.cashReceived;
    change = dto.cashReceived - dto.amount;
  }
  if (dto.bookingId) {
    const booking = await tx.booking.findUnique({ where: { id: dto.bookingId } });
    if (!booking) throw new NotFoundException('ไม่พบการจอง');
  } else if (type !== 'OTHER') {
    throw new BadRequestException('รายการที่ไม่ผูกกับการจองต้องเป็นประเภท "อื่นๆ"');
  }
  const receivedById = dto.receivedById ?? me.id;
  const receiver = await tx.staff.findUnique({ where: { id: receivedById } });
  if (!receiver || !receiver.active) throw new BadRequestException('ไม่พบพนักงานผู้รับเงิน');

  return tx.payment.create({
    data: {
      bookingId: dto.bookingId ?? null,
      amount: dto.amount,
      method: dto.method,
      type,
      slipUrl: dto.method === 'TRANSFER' ? dto.slipUrl ?? null : null,
      cashReceived,
      change,
      note: dto.note?.trim() || null,
      receivedById,
    },
    include,
  });
}

@Controller('payments')
export class PaymentsController {
  constructor(private readonly prisma: PrismaService) {}

  /** บัญชีรายรับ: GET /payments?from=YYYY-MM-DD&to=YYYY-MM-DD&method=&receivedById= (ค่าเริ่มต้น = วันนี้) */
  @Get()
  async list(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('method') method?: string,
    @Query('receivedById') receivedById?: string,
  ) {
    const f = from ?? todayInShop();
    const t = to ?? f;
    const where: Prisma.PaymentWhereInput = { paidAt: shopDayRange(f, t) };
    if (method) where.method = method;
    if (receivedById) where.receivedById = Number(receivedById);

    const rows = await this.prisma.payment.findMany({ where, include, orderBy: { paidAt: 'asc' } });

    const days = new Map<string, PaymentRow[]>();
    for (const p of rows) {
      const d = toShopDate(p.paidAt);
      days.set(d, [...(days.get(d) ?? []), p]);
    }
    return {
      from: f,
      to: t,
      summary: summarize(rows),
      byDay: [...days.entries()].map(([date, list]) => {
        const s = summarize(list);
        return { date, income: s.income, cash: s.cash, transfer: s.transfer, refund: s.refund, net: s.net, count: s.count };
      }),
      items: rows,
    };
  }

  @Post()
  create(@Body() dto: CreatePaymentDto, @CurrentUser() me: AuthUser) {
    return recordPayment(this.prisma, dto, me);
  }

  /** ลบรายการเงิน: เฉพาะ ADMIN (กันการแก้บัญชีย้อนหลัง) */
  @Roles('ADMIN')
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.prisma.payment.delete({ where: { id } });
    return { ok: true };
  }
}

@Module({ controllers: [PaymentsController] })
export class PaymentsModule {}
