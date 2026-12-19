import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  BadRequestException, Body, ConflictException, Controller, Get, HttpException, HttpStatus, Module, NotFoundException, Param,
  ParseIntPipe, Post, Query, Req, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Prisma } from '@prisma/client';
import type { Request } from 'express';
import {
  ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { Public } from '../auth/auth.decorators.js';
import { addDays, diffDays, formatDateOnly, parseDateOnly, todayInShop } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES, priceForDays } from '../bookings/pricing.js';
import { bookingNoFor, findConflicts } from '../bookings/bookings.module.js';
import { imageUploadOptions, UPLOAD_DIR, UPLOADED_IMAGE_PATH } from '../uploads/uploads.module.js';

/**
 * API หน้าร้าน (ลูกค้าเปิดดูได้โดยไม่ต้อง login)
 * - ไม่ส่งข้อมูลผู้จอง (ชื่อ เบอร์ เลขที่การจอง) ของคนอื่นออกไปเด็ดขาด: บอกแค่ว่าวันไหนชุดว่าง/ไม่ว่าง
 * - ลูกค้าจองเองได้ โดยโอนเต็มยอด (ค่าเช่า+มัดจำ) แล้วแนบสลิป -> การจองเข้าสถานะ PENDING (กันชุดไว้) รอพนักงานตรวจสลิปและยืนยันในหลังร้าน
 */

const MAX_RENTAL_DAYS = 14; // จองออนไลน์ได้ไม่เกินกี่วัน (นานกว่านี้ให้ติดต่อร้าน)
const MAX_ADVANCE_DAYS = 180; // จองล่วงหน้าได้ไม่เกินกี่วัน
const MAX_DRESSES = 5; // ชุดต่อการจอง 1 ครั้ง
const MAX_CALENDAR_DAYS = 120;

/** field ของชุดที่ให้ลูกค้าเห็น */
const publicDressSelect = {
  id: true, code: true, name: true, size: true, color: true, description: true, imageUrl: true,
  price1Day: true, price2Days: true, price3Days: true, deposit: true,
  category: { select: { id: true, name: true } },
} satisfies Prisma.DressSelect;

class PublicBookingDto {
  @IsString() @IsNotEmpty({ message: 'กรุณากรอกชื่อ' }) @MaxLength(100) customerName: string;
  @IsString() @Matches(/^0\d{8,9}$/, { message: 'เบอร์โทรต้องเป็นตัวเลข 9-10 หลัก ขึ้นต้นด้วย 0' }) customerPhone: string;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsString() pickupDate: string;
  @IsString() returnDate: string;
  @IsArray() @ArrayMinSize(1, { message: 'ต้องเลือกชุดอย่างน้อย 1 ชุด' }) @ArrayMaxSize(MAX_DRESSES, { message: `จองได้ครั้งละไม่เกิน ${MAX_DRESSES} ชุด` })
  @IsInt({ each: true })
  dressIds: number[];
  /** สลิปโอนเงินเต็มยอด จาก POST /public/uploads */
  @IsString() @Matches(UPLOADED_IMAGE_PATH, { message: 'กรุณาแนบสลิปโอนเงิน' }) slipUrl: string;
}

/**
 * กันการยิงรัวๆ: ต่อ IP ไม่เกิน limit ครั้งต่อชั่วโมง แยกตามประเภท (จอง 5 / อัปโหลดสลิป 15)
 * เก็บในหน่วยความจำ รีสตาร์ต API แล้วนับใหม่
 */
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map<string, number[]>();
function rateLimit(req: Request, bucket: string, limit: number, message: string) {
  // เรียกผ่าน Next.js rewrites: IP จริงของลูกค้าอยู่ใน x-forwarded-for
  const ip = String(req.headers['x-forwarded-for'] ?? req.ip ?? '').split(',')[0].trim();
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= limit) throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
  recent.push(now);
  hits.set(key, recent);
}

const digits = (s: string | null | undefined) => (s ?? '').replace(/\D/g, '');

@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly prisma: PrismaService) {}

  /** หมวดหมู่ที่มีชุดเปิดให้เช่า */
  @Get('categories')
  async categories() {
    const cats = await this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, _count: { select: { dresses: { where: { active: true } } } } },
    });
    return cats.filter((c) => c._count.dresses > 0).map((c) => ({ id: c.id, name: c.name, count: c._count.dresses }));
  }

  /** GET /public/dresses?categoryId=&search=&from=&to= — ส่ง from/to มาจะได้ available (ว่างทั้งช่วงไหม) */
  @Get('dresses')
  async dresses(
    @Query('categoryId') categoryId?: string,
    @Query('search') search?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    const where: Prisma.DressWhereInput = { active: true };
    if (categoryId) where.categoryId = Number(categoryId) || -1;
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
        { color: { contains: search, mode: 'insensitive' } },
      ];
    }
    const dresses = await this.prisma.dress.findMany({
      where,
      select: publicDressSelect,
      orderBy: [{ category: { sortOrder: 'asc' } }, { code: 'asc' }],
    });
    if (!from || !to) return dresses;

    const { fromD, toD } = this.range(from, to);
    const busy = await findConflicts(this.prisma, dresses.map((d) => d.id), fromD, toD);
    const busyIds = new Set(busy.map((b) => b.dressId));
    return dresses.map((d) => ({ ...d, available: !busyIds.has(d.id) }));
  }

  @Get('dresses/:id')
  async dress(@Param('id', ParseIntPipe) id: number) {
    const dress = await this.prisma.dress.findFirst({ where: { id, active: true }, select: publicDressSelect });
    if (!dress) throw new NotFoundException('ไม่พบชุดนี้');
    return dress;
  }

  /**
   * GET /public/dresses/:id/calendar?from=&to= — วันที่ชุดไม่ว่าง (นับรวมวันรับและวันคืน)
   * ส่งแค่รายการวันที่ ไม่มีข้อมูลผู้จอง
   */
  @Get('dresses/:id/calendar')
  async calendar(@Param('id', ParseIntPipe) id: number, @Query('from') from?: string, @Query('to') to?: string) {
    const f = from ?? todayInShop();
    const t = to ?? addDays(f, 41);
    const { fromD, toD } = this.range(f, t);
    if (diffDays(fromD, toD) > MAX_CALENDAR_DAYS) throw new BadRequestException(`ดูได้ครั้งละไม่เกิน ${MAX_CALENDAR_DAYS} วัน`);

    const bookings = await this.prisma.booking.findMany({
      where: {
        status: { in: ACTIVE_BOOKING_STATUSES },
        items: { some: { dressId: id } },
        pickupDate: { lte: toD },
        returnDate: { gte: fromD },
      },
      select: { pickupDate: true, returnDate: true },
    });
    const busy = new Set<string>();
    for (const b of bookings) {
      for (let d = formatDateOnly(b.pickupDate); d <= formatDateOnly(b.returnDate); d = addDays(d, 1)) {
        if (d >= f && d <= t) busy.add(d);
      }
    }
    return { from: f, to: t, today: todayInShop(), busy: [...busy].sort() };
  }

  /** บัญชีสำหรับโอนเงิน (ตั้งใน api/.env) */
  @Get('shop')
  shop() {
    return {
      bankName: process.env.SHOP_BANK_NAME ?? '',
      accountNo: process.env.SHOP_BANK_ACCOUNT_NO ?? '',
      accountName: process.env.SHOP_BANK_ACCOUNT_NAME ?? '',
      promptPay: process.env.SHOP_PROMPTPAY ?? '',
      /** รูป QR สแกนจ่าย: path ของไฟล์ใน web_front/public */
      qrImage: process.env.SHOP_PAYMENT_QR ?? '',
    };
  }

  /** ลูกค้าอัปโหลดสลิปโอนเงิน -> { url } ใช้ส่งใน POST /public/bookings */
  @Post('uploads')
  @UseInterceptors(FileInterceptor('file', imageUploadOptions))
  upload(@UploadedFile() file: Express.Multer.File | undefined, @Req() req: Request) {
    rateLimit(req, 'upload', 15, 'อัปโหลดบ่อยเกินไป กรุณาลองใหม่ภายหลัง');
    if (!file) throw new BadRequestException('ไม่พบไฟล์');
    return { url: `/uploads/${file.filename}` };
  }

  /** ลูกค้าจองเอง (โอนเต็มยอดแล้วแนบสลิป) -> สถานะ PENDING รอร้านตรวจสลิปและยืนยัน */
  @Post('bookings')
  async book(@Body() dto: PublicBookingDto, @Req() req: Request) {
    const pickupDate = parseDateOnly(dto.pickupDate, 'วันที่มารับ');
    const returnDate = parseDateOnly(dto.returnDate, 'วันที่คืน');
    const today = todayInShop();
    if (formatDateOnly(pickupDate) < today) throw new BadRequestException('วันที่มารับต้องไม่ใช่วันที่ผ่านมาแล้ว');
    if (formatDateOnly(pickupDate) > addDays(today, MAX_ADVANCE_DAYS)) {
      throw new BadRequestException(`จองล่วงหน้าได้ไม่เกิน ${MAX_ADVANCE_DAYS} วัน`);
    }
    if (returnDate < pickupDate) throw new BadRequestException('วันที่คืนต้องไม่ก่อนวันที่มารับ');
    if (diffDays(pickupDate, returnDate) > MAX_RENTAL_DAYS) {
      throw new BadRequestException(`จองออนไลน์ได้ไม่เกิน ${MAX_RENTAL_DAYS} วัน หากต้องการเช่านานกว่านี้กรุณาติดต่อร้าน`);
    }
    const dressIds = [...new Set(dto.dressIds)];
    if (!existsSync(join(UPLOAD_DIR, dto.slipUrl.slice('/uploads/'.length)))) {
      throw new BadRequestException('ไม่พบไฟล์สลิป กรุณาแนบสลิปใหม่อีกครั้ง');
    }
    rateLimit(req, 'booking', 5, 'จองบ่อยเกินไป กรุณาลองใหม่ภายหลัง หรือติดต่อร้านโดยตรง');

    const booking = await this.prisma.$transaction(
      async (tx) => {
        const dresses = await tx.dress.findMany({ where: { id: { in: dressIds }, active: true } });
        if (dresses.length !== dressIds.length) throw new BadRequestException('มีชุดที่ไม่เปิดให้เช่าแล้ว กรุณาเลือกใหม่');
        if (await tx.booking.findFirst({ where: { slipUrl: dto.slipUrl } })) {
          throw new BadRequestException('สลิปนี้ถูกใช้กับการจองอื่นแล้ว');
        }

        const conflicts = await findConflicts(tx, dressIds, pickupDate, returnDate);
        if (conflicts.length) {
          const codes = [...new Set(conflicts.map((c) => c.dress.code))].join(', ');
          throw new ConflictException(`ชุด ${codes} ไม่ว่างในช่วงวันที่เลือกแล้ว กรุณาเลือกวันอื่นหรือชุดอื่น`);
        }

        const rentalDays = Math.max(1, diffDays(pickupDate, returnDate));
        const items = dresses.map((d) => ({ dressId: d.id, price: priceForDays(d, rentalDays) }));
        const subtotal = items.reduce((s, i) => s + i.price, 0);
        const deposit = dresses.reduce((s, d) => s + d.deposit, 0);
        const created = await tx.booking.create({
          data: {
            bookingNo: `TMP-${Date.now()}-${Math.random()}`,
            customerName: dto.customerName.trim(),
            customerPhone: dto.customerPhone.trim(),
            note: dto.note?.trim() || null,
            pickupDate,
            returnDate,
            rentalDays,
            subtotal,
            deposit,
            discount: 0,
            total: subtotal,
            status: 'PENDING',
            source: 'ONLINE',
            slipUrl: dto.slipUrl,
            slipAmount: subtotal + deposit, // ต้องโอนเต็มยอด
            items: { create: items },
          },
        });
        return tx.booking.update({ where: { id: created.id }, data: { bookingNo: bookingNoFor(pickupDate, created.id) }, select: publicBookingSelect });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
    return toPublicBooking(booking);
  }

  /** ลูกค้าเช็กสถานะการจองของตัวเอง: ต้องรู้ทั้งเลขที่การจองและเบอร์โทรที่ใช้จอง */
  @Get('bookings/:bookingNo')
  async lookup(@Param('bookingNo') bookingNo: string, @Query('phone') phone?: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { bookingNo: bookingNo.trim().toUpperCase() },
      select: { ...publicBookingSelect, customerPhone: true },
    });
    if (!booking || !digits(phone) || digits(booking.customerPhone) !== digits(phone)) {
      throw new NotFoundException('ไม่พบการจอง กรุณาตรวจสอบเลขที่การจองและเบอร์โทร');
    }
    return toPublicBooking(booking);
  }

  private range(from: string, to: string) {
    const fromD = parseDateOnly(from, 'from');
    const toD = parseDateOnly(to, 'to');
    if (toD < fromD) throw new BadRequestException('ช่วงวันที่ไม่ถูกต้อง');
    return { fromD, toD };
  }
}

const publicBookingSelect = {
  bookingNo: true, customerName: true, pickupDate: true, returnDate: true, rentalDays: true,
  subtotal: true, deposit: true, discount: true, total: true, status: true, createdAt: true, slipUrl: true, slipAmount: true,
  items: { select: { price: true, dress: { select: { id: true, code: true, name: true, imageUrl: true } } } },
} satisfies Prisma.BookingSelect;

function toPublicBooking(b: Prisma.BookingGetPayload<{ select: typeof publicBookingSelect }>) {
  return {
    bookingNo: b.bookingNo,
    customerName: b.customerName,
    pickupDate: formatDateOnly(b.pickupDate),
    returnDate: formatDateOnly(b.returnDate),
    rentalDays: b.rentalDays,
    subtotal: b.subtotal,
    deposit: b.deposit,
    discount: b.discount,
    total: b.total,
    due: b.total + b.deposit,
    status: b.status,
    createdAt: b.createdAt,
    /** ลูกค้าแนบสลิปแล้ว (ไม่ส่ง url สลิปออกไป) */
    slipAttached: !!b.slipUrl,
    paidAmount: b.slipAmount ?? 0,
    items: b.items.map((i) => ({ price: i.price, ...i.dress })),
  };
}

@Module({ controllers: [PublicController] })
export class PublicModule {}
