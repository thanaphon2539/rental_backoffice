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
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { BadRequestException, Body, ConflictException, Controller, Get, HttpException, HttpStatus, Module, NotFoundException, Param, ParseIntPipe, Post, Query, Req, UploadedFile, UseInterceptors, } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Prisma } from '@prisma/client';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { Public } from '../auth/auth.decorators.js';
import { addDays, diffDays, formatDateOnly, parseDateOnly, todayInShop } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES, priceForDays } from '../bookings/pricing.js';
import { bookingNoFor, findConflicts } from '../bookings/bookings.module.js';
import { imageUploadOptions, UPLOAD_DIR, UPLOADED_IMAGE_PATH } from '../uploads/uploads.module.js';
const MAX_RENTAL_DAYS = 14;
const MAX_ADVANCE_DAYS = 180;
const MAX_DRESSES = 5;
const MAX_CALENDAR_DAYS = 120;
const publicDressSelect = {
    id: true, code: true, name: true, size: true, color: true, description: true, imageUrl: true,
    price1Day: true, price2Days: true, price3Days: true, deposit: true,
    category: { select: { id: true, name: true } },
};
class PublicBookingDto {
    customerName;
    customerPhone;
    note;
    pickupDate;
    returnDate;
    dressIds;
    slipUrl;
}
__decorate([
    IsString(),
    IsNotEmpty({ message: 'กรุณากรอกชื่อ' }),
    MaxLength(100),
    __metadata("design:type", String)
], PublicBookingDto.prototype, "customerName", void 0);
__decorate([
    IsString(),
    Matches(/^0\d{8,9}$/, { message: 'เบอร์โทรต้องเป็นตัวเลข 9-10 หลัก ขึ้นต้นด้วย 0' }),
    __metadata("design:type", String)
], PublicBookingDto.prototype, "customerPhone", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MaxLength(500),
    __metadata("design:type", String)
], PublicBookingDto.prototype, "note", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], PublicBookingDto.prototype, "pickupDate", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], PublicBookingDto.prototype, "returnDate", void 0);
__decorate([
    IsArray(),
    ArrayMinSize(1, { message: 'ต้องเลือกชุดอย่างน้อย 1 ชุด' }),
    ArrayMaxSize(MAX_DRESSES, { message: `จองได้ครั้งละไม่เกิน ${MAX_DRESSES} ชุด` }),
    IsInt({ each: true }),
    __metadata("design:type", Array)
], PublicBookingDto.prototype, "dressIds", void 0);
__decorate([
    IsString(),
    Matches(UPLOADED_IMAGE_PATH, { message: 'กรุณาแนบสลิปโอนเงิน' }),
    __metadata("design:type", String)
], PublicBookingDto.prototype, "slipUrl", void 0);
const WINDOW_MS = 60 * 60 * 1000;
const hits = new Map();
function rateLimit(req, bucket, limit, message) {
    const ip = String(req.headers['x-forwarded-for'] ?? req.ip ?? '').split(',')[0].trim();
    const key = `${bucket}:${ip}`;
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= limit)
        throw new HttpException(message, HttpStatus.TOO_MANY_REQUESTS);
    recent.push(now);
    hits.set(key, recent);
}
const digits = (s) => (s ?? '').replace(/\D/g, '');
let PublicController = class PublicController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async categories() {
        const cats = await this.prisma.category.findMany({
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            select: { id: true, name: true, _count: { select: { dresses: { where: { active: true } } } } },
        });
        return cats.filter((c) => c._count.dresses > 0).map((c) => ({ id: c.id, name: c.name, count: c._count.dresses }));
    }
    async dresses(categoryId, search, from, to) {
        const where = { active: true };
        if (categoryId)
            where.categoryId = Number(categoryId) || -1;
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
        if (!from || !to)
            return dresses;
        const { fromD, toD } = this.range(from, to);
        const busy = await findConflicts(this.prisma, dresses.map((d) => d.id), fromD, toD);
        const busyIds = new Set(busy.map((b) => b.dressId));
        return dresses.map((d) => ({ ...d, available: !busyIds.has(d.id) }));
    }
    async dress(id) {
        const dress = await this.prisma.dress.findFirst({ where: { id, active: true }, select: publicDressSelect });
        if (!dress)
            throw new NotFoundException('ไม่พบชุดนี้');
        return dress;
    }
    async calendar(id, from, to) {
        const f = from ?? todayInShop();
        const t = to ?? addDays(f, 41);
        const { fromD, toD } = this.range(f, t);
        if (diffDays(fromD, toD) > MAX_CALENDAR_DAYS)
            throw new BadRequestException(`ดูได้ครั้งละไม่เกิน ${MAX_CALENDAR_DAYS} วัน`);
        const bookings = await this.prisma.booking.findMany({
            where: {
                status: { in: ACTIVE_BOOKING_STATUSES },
                items: { some: { dressId: id } },
                pickupDate: { lte: toD },
                returnDate: { gte: fromD },
            },
            select: { pickupDate: true, returnDate: true },
        });
        const busy = new Set();
        for (const b of bookings) {
            for (let d = formatDateOnly(b.pickupDate); d <= formatDateOnly(b.returnDate); d = addDays(d, 1)) {
                if (d >= f && d <= t)
                    busy.add(d);
            }
        }
        return { from: f, to: t, today: todayInShop(), busy: [...busy].sort() };
    }
    shop() {
        return {
            bankName: process.env.SHOP_BANK_NAME ?? '',
            accountNo: process.env.SHOP_BANK_ACCOUNT_NO ?? '',
            accountName: process.env.SHOP_BANK_ACCOUNT_NAME ?? '',
            promptPay: process.env.SHOP_PROMPTPAY ?? '',
            qrImage: process.env.SHOP_PAYMENT_QR ?? '',
        };
    }
    upload(file, req) {
        rateLimit(req, 'upload', 15, 'อัปโหลดบ่อยเกินไป กรุณาลองใหม่ภายหลัง');
        if (!file)
            throw new BadRequestException('ไม่พบไฟล์');
        return { url: `/uploads/${file.filename}` };
    }
    async book(dto, req) {
        const pickupDate = parseDateOnly(dto.pickupDate, 'วันที่มารับ');
        const returnDate = parseDateOnly(dto.returnDate, 'วันที่คืน');
        const today = todayInShop();
        if (formatDateOnly(pickupDate) < today)
            throw new BadRequestException('วันที่มารับต้องไม่ใช่วันที่ผ่านมาแล้ว');
        if (formatDateOnly(pickupDate) > addDays(today, MAX_ADVANCE_DAYS)) {
            throw new BadRequestException(`จองล่วงหน้าได้ไม่เกิน ${MAX_ADVANCE_DAYS} วัน`);
        }
        if (returnDate < pickupDate)
            throw new BadRequestException('วันที่คืนต้องไม่ก่อนวันที่มารับ');
        if (diffDays(pickupDate, returnDate) > MAX_RENTAL_DAYS) {
            throw new BadRequestException(`จองออนไลน์ได้ไม่เกิน ${MAX_RENTAL_DAYS} วัน หากต้องการเช่านานกว่านี้กรุณาติดต่อร้าน`);
        }
        const dressIds = [...new Set(dto.dressIds)];
        if (!existsSync(join(UPLOAD_DIR, dto.slipUrl.slice('/uploads/'.length)))) {
            throw new BadRequestException('ไม่พบไฟล์สลิป กรุณาแนบสลิปใหม่อีกครั้ง');
        }
        rateLimit(req, 'booking', 5, 'จองบ่อยเกินไป กรุณาลองใหม่ภายหลัง หรือติดต่อร้านโดยตรง');
        const booking = await this.prisma.$transaction(async (tx) => {
            const dresses = await tx.dress.findMany({ where: { id: { in: dressIds }, active: true } });
            if (dresses.length !== dressIds.length)
                throw new BadRequestException('มีชุดที่ไม่เปิดให้เช่าแล้ว กรุณาเลือกใหม่');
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
                    slipAmount: subtotal + deposit,
                    items: { create: items },
                },
            });
            return tx.booking.update({ where: { id: created.id }, data: { bookingNo: bookingNoFor(pickupDate, created.id) }, select: publicBookingSelect });
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        return toPublicBooking(booking);
    }
    async lookup(bookingNo, phone) {
        const booking = await this.prisma.booking.findUnique({
            where: { bookingNo: bookingNo.trim().toUpperCase() },
            select: { ...publicBookingSelect, customerPhone: true },
        });
        if (!booking || !digits(phone) || digits(booking.customerPhone) !== digits(phone)) {
            throw new NotFoundException('ไม่พบการจอง กรุณาตรวจสอบเลขที่การจองและเบอร์โทร');
        }
        return toPublicBooking(booking);
    }
    range(from, to) {
        const fromD = parseDateOnly(from, 'from');
        const toD = parseDateOnly(to, 'to');
        if (toD < fromD)
            throw new BadRequestException('ช่วงวันที่ไม่ถูกต้อง');
        return { fromD, toD };
    }
};
__decorate([
    Get('categories'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PublicController.prototype, "categories", null);
__decorate([
    Get('dresses'),
    __param(0, Query('categoryId')),
    __param(1, Query('search')),
    __param(2, Query('from')),
    __param(3, Query('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], PublicController.prototype, "dresses", null);
__decorate([
    Get('dresses/:id'),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PublicController.prototype, "dress", null);
__decorate([
    Get('dresses/:id/calendar'),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Query('from')),
    __param(2, Query('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, String, String]),
    __metadata("design:returntype", Promise)
], PublicController.prototype, "calendar", null);
__decorate([
    Get('shop'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], PublicController.prototype, "shop", null);
__decorate([
    Post('uploads'),
    UseInterceptors(FileInterceptor('file', imageUploadOptions)),
    __param(0, UploadedFile()),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], PublicController.prototype, "upload", null);
__decorate([
    Post('bookings'),
    __param(0, Body()),
    __param(1, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PublicBookingDto, Object]),
    __metadata("design:returntype", Promise)
], PublicController.prototype, "book", null);
__decorate([
    Get('bookings/:bookingNo'),
    __param(0, Param('bookingNo')),
    __param(1, Query('phone')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], PublicController.prototype, "lookup", null);
PublicController = __decorate([
    Public(),
    Controller('public'),
    __metadata("design:paramtypes", [PrismaService])
], PublicController);
export { PublicController };
const publicBookingSelect = {
    bookingNo: true, customerName: true, pickupDate: true, returnDate: true, rentalDays: true,
    subtotal: true, deposit: true, discount: true, total: true, status: true, createdAt: true, slipUrl: true, slipAmount: true,
    items: { select: { price: true, dress: { select: { id: true, code: true, name: true, imageUrl: true } } } },
};
function toPublicBooking(b) {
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
        slipAttached: !!b.slipUrl,
        paidAmount: b.slipAmount ?? 0,
        items: b.items.map((i) => ({ price: i.price, ...i.dress })),
    };
}
let PublicModule = class PublicModule {
};
PublicModule = __decorate([
    Module({ controllers: [PublicController] })
], PublicModule);
export { PublicModule };
//# sourceMappingURL=public.module.js.map