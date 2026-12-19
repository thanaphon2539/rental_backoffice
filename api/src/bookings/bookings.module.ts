import {
  BadRequestException, Body, ConflictException, Controller, Get, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser } from '../auth/auth.decorators.js';
import type { AuthUser } from '../auth/auth.decorators.js';
import { diffDays, formatDateOnly, parseDateOnly } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES, BOOKING_STATUSES, priceForDays, STATUS_TRANSITIONS } from './pricing.js';
import { PaymentInputDto, recordPayment } from '../payments/payments.module.js';

class BookingItemDto {
  @IsInt() dressId: number;
  /** ไม่ส่ง = คิดราคาอัตโนมัติตามจำนวนวัน */
  @IsOptional() @IsInt() @Min(0) price?: number;
}

class CreateBookingDto {
  @IsString() @IsNotEmpty() customerName: string;
  @IsOptional() @IsString() customerPhone?: string;
  @IsOptional() @IsString() note?: string;
  @IsString() pickupDate: string;
  @IsString() returnDate: string;
  @IsArray() @ArrayMinSize(1, { message: 'ต้องเลือกชุดอย่างน้อย 1 ชุด' })
  @ValidateNested({ each: true }) @Type(() => BookingItemDto)
  items: BookingItemDto[];
  /** ไม่ส่ง = รวมมัดจำของแต่ละชุด */
  @IsOptional() @IsInt() @Min(0) deposit?: number;
  @IsOptional() @IsInt() @Min(0) discount?: number;
  /** ผู้รับ order; ไม่ส่ง = ผู้ที่ login อยู่ */
  @IsOptional() @IsInt() receivedById?: number;
}

class NewBookingDto extends CreateBookingDto {
  /** รับเงินพร้อมบันทึกการจอง (ไม่ส่ง = ยังไม่รับเงิน); type คำนวณให้จากยอด ไม่ต้องส่ง */
  @IsOptional() @ValidateNested() @Type(() => PaymentInputDto)
  payment?: PaymentInputDto;
}

class UpdateBookingDto extends CreateBookingDto {}

class StatusDto {
  @IsIn(BOOKING_STATUSES as unknown as string[]) status: string;
}

const bookingInclude = {
  receivedBy: { select: { id: true, name: true } },
  items: { include: { dress: { include: { category: true } } } },
  payments: { include: { receivedBy: { select: { id: true, name: true } } }, orderBy: { paidAt: 'asc' } },
} satisfies Prisma.BookingInclude;

export type Tx = Prisma.TransactionClient;

@Controller('bookings')
export class BookingsController {
  constructor(private readonly prisma: PrismaService) {}

  /** GET /bookings?status=&search=&from=&to=  (from/to = ช่วงวันที่การจองทับ) */
  @Get()
  async list(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const where: Prisma.BookingWhereInput = {};
    if (status) where.status = { in: status.split(',') };
    if (search) {
      where.OR = [
        { bookingNo: { contains: search, mode: "insensitive" } },
        { customerName: { contains: search, mode: "insensitive" } },
        { customerPhone: { contains: search, mode: "insensitive" } },
        { items: { some: { dress: { code: { contains: search, mode: "insensitive" } } } } },
      ];
    }
    if (from) where.returnDate = { gte: parseDateOnly(from, 'from') };
    if (to) where.pickupDate = { lte: parseDateOnly(to, 'to') };

    const bookings = await this.prisma.booking.findMany({
      where,
      include: bookingInclude,
      orderBy: [{ pickupDate: 'desc' }, { id: 'desc' }],
      take: 500,
    });
    return bookings.map(withBalance);
  }

  /** จำนวนการจองจากหน้าเว็บที่รอยืนยัน (ใช้แสดง badge ที่เมนู) */
  @Get('pending-count')
  async pendingCount() {
    return { count: await this.prisma.booking.count({ where: { status: 'PENDING' } }) };
  }

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number) {
    const booking = await this.prisma.booking.findUnique({ where: { id }, include: bookingInclude });
    if (!booking) throw new NotFoundException('ไม่พบการจอง');
    return withBalance(booking);
  }

  @Post()
  async create(@Body() dto: NewBookingDto, @CurrentUser() me: AuthUser) {
    const booking = await this.prisma.$transaction(
      async (tx) => {
        const data = await this.buildBookingData(tx, dto, me);
        const created = await tx.booking.create({
          data: { ...data.booking, bookingNo: `TMP-${Date.now()}-${Math.random()}`, items: { create: data.items } },
        });
        // รับเงินใน transaction เดียวกัน: ถ้าบันทึกเงินไม่ผ่าน (เช่น ไม่มีสลิป) การจองก็ไม่ถูกสร้าง
        if (dto.payment) {
          const { total, deposit } = data.booking;
          const p = dto.payment;
          if (p.amount > total + deposit) {
            throw new BadRequestException(`ยอดรับเงิน ${p.amount} บาท มากกว่ายอดที่ต้องชำระ ${total + deposit} บาท (ถ้าลูกค้าจ่ายเกิน ให้กรอกในช่อง "รับเงินมา" แล้วระบบคำนวณเงินทอนให้)`);
          }
          const type = p.amount <= total ? 'RENTAL' : total === 0 ? 'DEPOSIT' : 'RENTAL_DEPOSIT';
          await recordPayment(tx, { ...p, type, bookingId: created.id, receivedById: p.receivedById ?? data.booking.receivedById }, me);
        }
        return tx.booking.update({
          where: { id: created.id },
          data: { bookingNo: bookingNoFor(data.booking.pickupDate, created.id) },
          include: bookingInclude,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    return withBalance(booking);
  }

  /** แก้ไขข้อมูลการจอง (ลูกค้า วันที่ ชุด ราคา) — ตรวจการจองซ้ำใหม่ทุกครั้ง */
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookingDto, @CurrentUser() me: AuthUser) {
    const booking = await this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.booking.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException('ไม่พบการจอง');
        if (!ACTIVE_BOOKING_STATUSES.includes(existing.status)) {
          throw new BadRequestException('แก้ไขได้เฉพาะการจองที่ยังไม่คืน/ไม่ยกเลิก');
        }
        // การจองออนไลน์ที่ยังไม่มีผู้รับ order: คนที่แก้ไขเป็นผู้รับ order
        const data = await this.buildBookingData(tx, { ...dto, receivedById: dto.receivedById ?? existing.receivedById ?? undefined }, me, id);
        await tx.bookingItem.deleteMany({ where: { bookingId: id } });
        return tx.booking.update({
          where: { id },
          data: { ...data.booking, items: { create: data.items } },
          include: bookingInclude,
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    return withBalance(booking);
  }

  @Patch(':id/status')
  async setStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: StatusDto, @CurrentUser() me: AuthUser) {
    const booking = await this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.booking.findUnique({ where: { id }, include: { items: true } });
        if (!existing) throw new NotFoundException('ไม่พบการจอง');
        if (existing.status === dto.status) return tx.booking.findUniqueOrThrow({ where: { id }, include: bookingInclude });
        if (!STATUS_TRANSITIONS[existing.status]?.includes(dto.status)) {
          throw new BadRequestException(`เปลี่ยนสถานะจาก ${existing.status} เป็น ${dto.status} ไม่ได้`);
        }
        // กลับมาเป็นสถานะที่ถือครองชุด (เช่น ยกเลิก -> จอง) ต้องเช็กว่าชุดยังว่าง
        if (!ACTIVE_BOOKING_STATUSES.includes(existing.status) && ACTIVE_BOOKING_STATUSES.includes(dto.status)) {
          await assertNoConflict(tx, existing.items.map((i) => i.dressId), existing.pickupDate, existing.returnDate, id);
        }
        // ยืนยันการจองออนไลน์ (หรือกู้คืนการจองที่ยังไม่มีผู้รับ order): คนที่กดเป็นผู้รับ order
        const receivedById = existing.receivedById ?? (dto.status === 'BOOKED' ? me.id : undefined);
        // ยืนยันการจองออนไลน์ = ตรวจสลิปแล้ว: บันทึกเป็นรายรับเงินโอน (ผู้กดยืนยันเป็นผู้รับเงิน)
        if (existing.status === 'PENDING' && dto.status === 'BOOKED' && existing.slipUrl && existing.slipAmount) {
          const amount = existing.slipAmount;
          const type = amount <= existing.total ? 'RENTAL' : existing.total === 0 ? 'DEPOSIT' : 'RENTAL_DEPOSIT';
          await recordPayment(tx, { bookingId: id, amount, method: 'TRANSFER', type, slipUrl: existing.slipUrl, note: 'โอนตอนจองออนไลน์', receivedById: me.id }, me);
        }
        return tx.booking.update({ where: { id }, data: { status: dto.status, receivedById }, include: bookingInclude });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    return withBalance(booking);
  }

  private async buildBookingData(tx: Tx, dto: CreateBookingDto, me: AuthUser, excludeBookingId?: number) {
    const pickupDate = parseDateOnly(dto.pickupDate, 'วันที่มารับ');
    const returnDate = parseDateOnly(dto.returnDate, 'วันที่คืน');
    if (returnDate < pickupDate) throw new BadRequestException('วันที่คืนต้องไม่ก่อนวันที่มารับ');

    const dressIds = dto.items.map((i) => i.dressId);
    if (new Set(dressIds).size !== dressIds.length) throw new BadRequestException('เลือกชุดซ้ำกัน');

    const dresses = await tx.dress.findMany({ where: { id: { in: dressIds } } });
    if (dresses.length !== dressIds.length) throw new BadRequestException('ไม่พบชุดบางรายการ');
    const inactive = dresses.filter((d) => !d.active);
    if (inactive.length) throw new BadRequestException(`ชุดถูกปิดใช้งาน: ${inactive.map((d) => d.code).join(', ')}`);

    await assertNoConflict(tx, dressIds, pickupDate, returnDate, excludeBookingId);

    const receivedById = dto.receivedById ?? me.id;
    const receiver = await tx.staff.findUnique({ where: { id: receivedById } });
    if (!receiver || !receiver.active) throw new BadRequestException('ไม่พบพนักงานผู้รับ order');

    // รับวันนี้ คืนพรุ่งนี้ = เช่า 1 วัน; รับ-คืนวันเดียวกัน ก็นับ 1 วัน
    const rentalDays = Math.max(1, diffDays(pickupDate, returnDate));
    const byId = new Map(dresses.map((d) => [d.id, d]));
    const items = dto.items.map((i) => ({
      dressId: i.dressId,
      price: i.price ?? priceForDays(byId.get(i.dressId)!, rentalDays),
    }));
    const subtotal = items.reduce((s, i) => s + i.price, 0);
    const deposit = dto.deposit ?? dresses.reduce((s, d) => s + d.deposit, 0);
    const discount = dto.discount ?? 0;
    if (discount > subtotal) throw new BadRequestException('ส่วนลดมากกว่ายอดค่าเช่า');

    return {
      booking: {
        customerName: dto.customerName.trim(),
        customerPhone: dto.customerPhone?.trim() || null,
        note: dto.note?.trim() || null,
        pickupDate,
        returnDate,
        rentalDays,
        subtotal,
        deposit,
        discount,
        total: subtotal - discount,
        receivedById,
      },
      items,
    };
  }
}

/** การจองที่ยังถือครองชุดเหล่านี้ และทับช่วงวันที่ [pickupDate, returnDate] (นับรวมวันรับและวันคืน) */
export function findConflicts(tx: Tx | PrismaService, dressIds: number[], pickupDate: Date, returnDate: Date, excludeBookingId?: number) {
  return tx.bookingItem.findMany({
    where: {
      dressId: { in: dressIds },
      booking: {
        status: { in: ACTIVE_BOOKING_STATUSES },
        pickupDate: { lte: returnDate },
        returnDate: { gte: pickupDate },
        ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
      },
    },
    include: { dress: true, booking: true },
  });
}

/** หัวใจของระบบ: ชุดเดียวกันจองทับช่วงวันกันไม่ได้ (นับรวมวันรับและวันคืน) */
async function assertNoConflict(tx: Tx, dressIds: number[], pickupDate: Date, returnDate: Date, excludeBookingId?: number) {
  const conflicts = await findConflicts(tx, dressIds, pickupDate, returnDate, excludeBookingId);
  if (conflicts.length) {
    const detail = conflicts
      .map((c) => `${c.dress.code} (จองแล้วโดย ${c.booking.bookingNo} วันที่ ${formatDateOnly(c.booking.pickupDate)} ถึง ${formatDateOnly(c.booking.returnDate)})`)
      .join(', ');
    throw new ConflictException(`ชุดไม่ว่างในช่วงวันที่เลือก: ${detail}`);
  }
}

/** เลขที่การจอง เช่น BK261220-0042 */
export function bookingNoFor(pickupDate: Date, id: number) {
  return `BK${pickupDate.toISOString().slice(2, 10).replace(/-/g, '')}-${String(id).padStart(4, '0')}`;
}

/**
 * due = ค่าเช่าสุทธิ + มัดจำ (ยอดที่ลูกค้าต้องจ่าย)
 * received = เงินที่รับจากลูกค้าแล้ว, refunded = เงินที่คืนลูกค้า (เช่น คืนมัดจำ)
 * balance = ยอดค้างชำระ (ไม่นับการคืนมัดจำ), net = รายรับสุทธิจากการจองนี้
 */
export function withBalance<T extends { total: number; deposit: number; payments: { amount: number; type: string }[] }>(b: T) {
  const received = b.payments.filter((p) => p.type !== 'REFUND').reduce((s, p) => s + p.amount, 0);
  const refunded = b.payments.filter((p) => p.type === 'REFUND').reduce((s, p) => s + p.amount, 0);
  const due = b.total + b.deposit;
  return { ...b, due, received, refunded, balance: due - received, net: received - refunded };
}

@Module({ controllers: [BookingsController] })
export class BookingsModule {}
