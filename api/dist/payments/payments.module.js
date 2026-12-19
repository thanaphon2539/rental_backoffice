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
import { BadRequestException, Body, Controller, Delete, Get, Module, NotFoundException, Param, ParseIntPipe, Post, Query, } from '@nestjs/common';
import { IsIn, IsInt, IsOptional, IsString, Matches, Min } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import { shopDayRange, todayInShop, toShopDate } from '../common/date.util.js';
export const PAYMENT_METHODS = ['CASH', 'TRANSFER'];
export const PAYMENT_TYPES = ['RENTAL', 'DEPOSIT', 'RENTAL_DEPOSIT', 'OTHER', 'REFUND'];
export class PaymentInputDto {
    amount;
    method;
    type;
    slipUrl;
    cashReceived;
    note;
    receivedById;
}
__decorate([
    IsInt(),
    Min(1),
    __metadata("design:type", Number)
], PaymentInputDto.prototype, "amount", void 0);
__decorate([
    IsIn(PAYMENT_METHODS),
    __metadata("design:type", String)
], PaymentInputDto.prototype, "method", void 0);
__decorate([
    IsOptional(),
    IsIn(PAYMENT_TYPES),
    __metadata("design:type", String)
], PaymentInputDto.prototype, "type", void 0);
__decorate([
    IsOptional(),
    IsString(),
    Matches(/^\/uploads\//, { message: 'slipUrl ต้องมาจากการอัปโหลด' }),
    __metadata("design:type", String)
], PaymentInputDto.prototype, "slipUrl", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], PaymentInputDto.prototype, "cashReceived", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], PaymentInputDto.prototype, "note", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    __metadata("design:type", Number)
], PaymentInputDto.prototype, "receivedById", void 0);
class CreatePaymentDto extends PaymentInputDto {
    bookingId;
}
__decorate([
    IsOptional(),
    IsInt(),
    __metadata("design:type", Number)
], CreatePaymentDto.prototype, "bookingId", void 0);
const include = {
    receivedBy: { select: { id: true, name: true } },
    booking: { select: { id: true, bookingNo: true, customerName: true } },
};
export function summarize(rows) {
    const sum = (f) => rows.filter(f).reduce((s, p) => s + p.amount, 0);
    const isIncome = (p) => p.type !== 'REFUND';
    const income = sum(isIncome);
    const refund = sum((p) => p.type === 'REFUND');
    const staffMap = new Map();
    for (const p of rows) {
        const s = staffMap.get(p.receivedById) ?? { id: p.receivedBy.id, name: p.receivedBy.name, cash: 0, transfer: 0, refund: 0, count: 0 };
        s.count++;
        if (p.type === 'REFUND')
            s.refund += p.amount;
        else if (p.method === 'CASH')
            s.cash += p.amount;
        else
            s.transfer += p.amount;
        staffMap.set(p.receivedById, s);
    }
    return {
        count: rows.length,
        income,
        cash: sum((p) => isIncome(p) && p.method === 'CASH'),
        transfer: sum((p) => isIncome(p) && p.method === 'TRANSFER'),
        refund,
        refundCash: sum((p) => p.type === 'REFUND' && p.method === 'CASH'),
        cashInDrawer: sum((p) => isIncome(p) && p.method === 'CASH') - sum((p) => p.type === 'REFUND' && p.method === 'CASH'),
        net: income - refund,
        byType: Object.fromEntries(PAYMENT_TYPES.map((t) => [t, sum((p) => p.type === t)])),
        byStaff: [...staffMap.values()].map((s) => ({ ...s, total: s.cash + s.transfer - s.refund })),
    };
}
export async function recordPayment(tx, dto, me) {
    const type = dto.type ?? (dto.bookingId ? 'RENTAL' : 'OTHER');
    if (dto.method === 'TRANSFER' && type !== 'REFUND' && !dto.slipUrl) {
        throw new BadRequestException('เงินโอนต้องแนบสลิป');
    }
    let cashReceived = null;
    let change = null;
    if (dto.method === 'CASH' && type !== 'REFUND' && dto.cashReceived !== undefined) {
        if (dto.cashReceived < dto.amount) {
            throw new BadRequestException(`รับเงินมา ${dto.cashReceived} บาท น้อยกว่ายอดที่ต้องชำระ ${dto.amount} บาท`);
        }
        cashReceived = dto.cashReceived;
        change = dto.cashReceived - dto.amount;
    }
    if (dto.bookingId) {
        const booking = await tx.booking.findUnique({ where: { id: dto.bookingId } });
        if (!booking)
            throw new NotFoundException('ไม่พบการจอง');
    }
    else if (type !== 'OTHER') {
        throw new BadRequestException('รายการที่ไม่ผูกกับการจองต้องเป็นประเภท "อื่นๆ"');
    }
    const receivedById = dto.receivedById ?? me.id;
    const receiver = await tx.staff.findUnique({ where: { id: receivedById } });
    if (!receiver || !receiver.active)
        throw new BadRequestException('ไม่พบพนักงานผู้รับเงิน');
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
let PaymentsController = class PaymentsController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(from, to, method, receivedById) {
        const f = from ?? todayInShop();
        const t = to ?? f;
        const where = { paidAt: shopDayRange(f, t) };
        if (method)
            where.method = method;
        if (receivedById)
            where.receivedById = Number(receivedById);
        const rows = await this.prisma.payment.findMany({ where, include, orderBy: { paidAt: 'asc' } });
        const days = new Map();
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
    create(dto, me) {
        return recordPayment(this.prisma, dto, me);
    }
    async remove(id) {
        await this.prisma.payment.delete({ where: { id } });
        return { ok: true };
    }
};
__decorate([
    Get(),
    __param(0, Query('from')),
    __param(1, Query('to')),
    __param(2, Query('method')),
    __param(3, Query('receivedById')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "list", null);
__decorate([
    Post(),
    __param(0, Body()),
    __param(1, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreatePaymentDto, Object]),
    __metadata("design:returntype", void 0)
], PaymentsController.prototype, "create", null);
__decorate([
    Roles('ADMIN'),
    Delete(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PaymentsController.prototype, "remove", null);
PaymentsController = __decorate([
    Controller('payments'),
    __metadata("design:paramtypes", [PrismaService])
], PaymentsController);
export { PaymentsController };
let PaymentsModule = class PaymentsModule {
};
PaymentsModule = __decorate([
    Module({ controllers: [PaymentsController] })
], PaymentsModule);
export { PaymentsModule };
//# sourceMappingURL=payments.module.js.map