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
import { BadRequestException, Body, ConflictException, Controller, Get, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min, ValidateNested, } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser } from '../auth/auth.decorators.js';
import { diffDays, formatDateOnly, parseDateOnly } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES, BOOKING_STATUSES, priceForDays, STATUS_TRANSITIONS } from './pricing.js';
import { PaymentInputDto, recordPayment } from '../payments/payments.module.js';
class BookingItemDto {
    dressId;
    price;
}
__decorate([
    IsInt(),
    __metadata("design:type", Number)
], BookingItemDto.prototype, "dressId", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], BookingItemDto.prototype, "price", void 0);
class CreateBookingDto {
    customerName;
    customerPhone;
    note;
    pickupDate;
    returnDate;
    items;
    deposit;
    discount;
    receivedById;
}
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateBookingDto.prototype, "customerName", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateBookingDto.prototype, "customerPhone", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateBookingDto.prototype, "note", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], CreateBookingDto.prototype, "pickupDate", void 0);
__decorate([
    IsString(),
    __metadata("design:type", String)
], CreateBookingDto.prototype, "returnDate", void 0);
__decorate([
    IsArray(),
    ArrayMinSize(1, { message: 'ต้องเลือกชุดอย่างน้อย 1 ชุด' }),
    ValidateNested({ each: true }),
    Type(() => BookingItemDto),
    __metadata("design:type", Array)
], CreateBookingDto.prototype, "items", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateBookingDto.prototype, "deposit", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateBookingDto.prototype, "discount", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    __metadata("design:type", Number)
], CreateBookingDto.prototype, "receivedById", void 0);
class NewBookingDto extends CreateBookingDto {
    payment;
}
__decorate([
    IsOptional(),
    ValidateNested(),
    Type(() => PaymentInputDto),
    __metadata("design:type", PaymentInputDto)
], NewBookingDto.prototype, "payment", void 0);
class UpdateBookingDto extends CreateBookingDto {
}
class StatusDto {
    status;
}
__decorate([
    IsIn(BOOKING_STATUSES),
    __metadata("design:type", String)
], StatusDto.prototype, "status", void 0);
const bookingInclude = {
    receivedBy: { select: { id: true, name: true } },
    items: { include: { dress: { include: { category: true } } } },
    payments: { include: { receivedBy: { select: { id: true, name: true } } }, orderBy: { paidAt: 'asc' } },
};
let BookingsController = class BookingsController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(status, search, from, to) {
        const where = {};
        if (status)
            where.status = { in: status.split(',') };
        if (search) {
            where.OR = [
                { bookingNo: { contains: search, mode: "insensitive" } },
                { customerName: { contains: search, mode: "insensitive" } },
                { customerPhone: { contains: search, mode: "insensitive" } },
                { items: { some: { dress: { code: { contains: search, mode: "insensitive" } } } } },
            ];
        }
        if (from)
            where.returnDate = { gte: parseDateOnly(from, 'from') };
        if (to)
            where.pickupDate = { lte: parseDateOnly(to, 'to') };
        const bookings = await this.prisma.booking.findMany({
            where,
            include: bookingInclude,
            orderBy: [{ pickupDate: 'desc' }, { id: 'desc' }],
            take: 500,
        });
        return bookings.map(withBalance);
    }
    async pendingCount() {
        return { count: await this.prisma.booking.count({ where: { status: 'PENDING' } }) };
    }
    async get(id) {
        const booking = await this.prisma.booking.findUnique({ where: { id }, include: bookingInclude });
        if (!booking)
            throw new NotFoundException('ไม่พบการจอง');
        return withBalance(booking);
    }
    async create(dto, me) {
        const booking = await this.prisma.$transaction(async (tx) => {
            const data = await this.buildBookingData(tx, dto, me);
            const created = await tx.booking.create({
                data: { ...data.booking, bookingNo: `TMP-${Date.now()}-${Math.random()}`, items: { create: data.items } },
            });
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
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        return withBalance(booking);
    }
    async update(id, dto, me) {
        const booking = await this.prisma.$transaction(async (tx) => {
            const existing = await tx.booking.findUnique({ where: { id } });
            if (!existing)
                throw new NotFoundException('ไม่พบการจอง');
            if (!ACTIVE_BOOKING_STATUSES.includes(existing.status)) {
                throw new BadRequestException('แก้ไขได้เฉพาะการจองที่ยังไม่คืน/ไม่ยกเลิก');
            }
            const data = await this.buildBookingData(tx, { ...dto, receivedById: dto.receivedById ?? existing.receivedById ?? undefined }, me, id);
            await tx.bookingItem.deleteMany({ where: { bookingId: id } });
            return tx.booking.update({
                where: { id },
                data: { ...data.booking, items: { create: data.items } },
                include: bookingInclude,
            });
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        return withBalance(booking);
    }
    async setStatus(id, dto, me) {
        const booking = await this.prisma.$transaction(async (tx) => {
            const existing = await tx.booking.findUnique({ where: { id }, include: { items: true } });
            if (!existing)
                throw new NotFoundException('ไม่พบการจอง');
            if (existing.status === dto.status)
                return tx.booking.findUniqueOrThrow({ where: { id }, include: bookingInclude });
            if (!STATUS_TRANSITIONS[existing.status]?.includes(dto.status)) {
                throw new BadRequestException(`เปลี่ยนสถานะจาก ${existing.status} เป็น ${dto.status} ไม่ได้`);
            }
            if (!ACTIVE_BOOKING_STATUSES.includes(existing.status) && ACTIVE_BOOKING_STATUSES.includes(dto.status)) {
                await assertNoConflict(tx, existing.items.map((i) => i.dressId), existing.pickupDate, existing.returnDate, id);
            }
            const receivedById = existing.receivedById ?? (dto.status === 'BOOKED' ? me.id : undefined);
            if (existing.status === 'PENDING' && dto.status === 'BOOKED' && existing.slipUrl && existing.slipAmount) {
                const amount = existing.slipAmount;
                const type = amount <= existing.total ? 'RENTAL' : existing.total === 0 ? 'DEPOSIT' : 'RENTAL_DEPOSIT';
                await recordPayment(tx, { bookingId: id, amount, method: 'TRANSFER', type, slipUrl: existing.slipUrl, note: 'โอนตอนจองออนไลน์', receivedById: me.id }, me);
            }
            return tx.booking.update({ where: { id }, data: { status: dto.status, receivedById }, include: bookingInclude });
        }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
        return withBalance(booking);
    }
    async buildBookingData(tx, dto, me, excludeBookingId) {
        const pickupDate = parseDateOnly(dto.pickupDate, 'วันที่มารับ');
        const returnDate = parseDateOnly(dto.returnDate, 'วันที่คืน');
        if (returnDate < pickupDate)
            throw new BadRequestException('วันที่คืนต้องไม่ก่อนวันที่มารับ');
        const dressIds = dto.items.map((i) => i.dressId);
        if (new Set(dressIds).size !== dressIds.length)
            throw new BadRequestException('เลือกชุดซ้ำกัน');
        const dresses = await tx.dress.findMany({ where: { id: { in: dressIds } } });
        if (dresses.length !== dressIds.length)
            throw new BadRequestException('ไม่พบชุดบางรายการ');
        const inactive = dresses.filter((d) => !d.active);
        if (inactive.length)
            throw new BadRequestException(`ชุดถูกปิดใช้งาน: ${inactive.map((d) => d.code).join(', ')}`);
        await assertNoConflict(tx, dressIds, pickupDate, returnDate, excludeBookingId);
        const receivedById = dto.receivedById ?? me.id;
        const receiver = await tx.staff.findUnique({ where: { id: receivedById } });
        if (!receiver || !receiver.active)
            throw new BadRequestException('ไม่พบพนักงานผู้รับ order');
        const rentalDays = Math.max(1, diffDays(pickupDate, returnDate));
        const byId = new Map(dresses.map((d) => [d.id, d]));
        const items = dto.items.map((i) => ({
            dressId: i.dressId,
            price: i.price ?? priceForDays(byId.get(i.dressId), rentalDays),
        }));
        const subtotal = items.reduce((s, i) => s + i.price, 0);
        const deposit = dto.deposit ?? dresses.reduce((s, d) => s + d.deposit, 0);
        const discount = dto.discount ?? 0;
        if (discount > subtotal)
            throw new BadRequestException('ส่วนลดมากกว่ายอดค่าเช่า');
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
};
__decorate([
    Get(),
    __param(0, Query('status')),
    __param(1, Query('search')),
    __param(2, Query('from')),
    __param(3, Query('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], BookingsController.prototype, "list", null);
__decorate([
    Get('pending-count'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BookingsController.prototype, "pendingCount", null);
__decorate([
    Get(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], BookingsController.prototype, "get", null);
__decorate([
    Post(),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [NewBookingDto, Object]),
    __metadata("design:returntype", Promise)
], BookingsController.prototype, "create", null);
__decorate([
    Patch(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateBookingDto, Object]),
    __metadata("design:returntype", Promise)
], BookingsController.prototype, "update", null);
__decorate([
    Patch(':id/status'),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, StatusDto, Object]),
    __metadata("design:returntype", Promise)
], BookingsController.prototype, "setStatus", null);
BookingsController = __decorate([
    Controller('bookings'),
    __metadata("design:paramtypes", [PrismaService])
], BookingsController);
export { BookingsController };
export function findConflicts(tx, dressIds, pickupDate, returnDate, excludeBookingId) {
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
async function assertNoConflict(tx, dressIds, pickupDate, returnDate, excludeBookingId) {
    const conflicts = await findConflicts(tx, dressIds, pickupDate, returnDate, excludeBookingId);
    if (conflicts.length) {
        const detail = conflicts
            .map((c) => `${c.dress.code} (จองแล้วโดย ${c.booking.bookingNo} วันที่ ${formatDateOnly(c.booking.pickupDate)} ถึง ${formatDateOnly(c.booking.returnDate)})`)
            .join(', ');
        throw new ConflictException(`ชุดไม่ว่างในช่วงวันที่เลือก: ${detail}`);
    }
}
export function bookingNoFor(pickupDate, id) {
    return `BK${pickupDate.toISOString().slice(2, 10).replace(/-/g, '')}-${String(id).padStart(4, '0')}`;
}
export function withBalance(b) {
    const received = b.payments.filter((p) => p.type !== 'REFUND').reduce((s, p) => s + p.amount, 0);
    const refunded = b.payments.filter((p) => p.type === 'REFUND').reduce((s, p) => s + p.amount, 0);
    const due = b.total + b.deposit;
    return { ...b, due, received, refunded, balance: due - received, net: received - refunded };
}
let BookingsModule = class BookingsModule {
};
BookingsModule = __decorate([
    Module({ controllers: [BookingsController] })
], BookingsModule);
export { BookingsModule };
//# sourceMappingURL=bookings.module.js.map