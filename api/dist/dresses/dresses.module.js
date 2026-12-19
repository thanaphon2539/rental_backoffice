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
import { BadRequestException, Body, Controller, Delete, Get, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query, } from '@nestjs/common';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Min } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { PrismaService } from '../prisma/prisma.service.js';
import { parseDateOnly } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES } from '../bookings/pricing.js';
class CreateDressDto {
    code;
    name;
    categoryId;
    size;
    color;
    description;
    imageUrl;
    price1Day;
    price2Days;
    price3Days;
    deposit;
    active;
}
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateDressDto.prototype, "code", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateDressDto.prototype, "name", void 0);
__decorate([
    IsInt(),
    __metadata("design:type", Number)
], CreateDressDto.prototype, "categoryId", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateDressDto.prototype, "size", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateDressDto.prototype, "color", void 0);
__decorate([
    IsOptional(),
    IsString(),
    __metadata("design:type", String)
], CreateDressDto.prototype, "description", void 0);
__decorate([
    IsOptional(),
    IsString(),
    Matches(/^\/uploads\//, { message: 'imageUrl ต้องมาจากการอัปโหลด' }),
    __metadata("design:type", String)
], CreateDressDto.prototype, "imageUrl", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateDressDto.prototype, "price1Day", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateDressDto.prototype, "price2Days", void 0);
__decorate([
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateDressDto.prototype, "price3Days", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    Min(0),
    __metadata("design:type", Number)
], CreateDressDto.prototype, "deposit", void 0);
__decorate([
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], CreateDressDto.prototype, "active", void 0);
class UpdateDressDto extends PartialType(CreateDressDto) {
}
let DressesController = class DressesController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async list(search, categoryId, active, from, to, excludeBookingId) {
        const where = {};
        if (search)
            where.OR = [{ name: { contains: search, mode: "insensitive" } }, { code: { contains: search, mode: "insensitive" } }];
        if (categoryId)
            where.categoryId = Number(categoryId);
        if (active === 'true')
            where.active = true;
        if (active === 'false')
            where.active = false;
        const dresses = await this.prisma.dress.findMany({
            where,
            include: { category: true },
            orderBy: [{ categoryId: 'asc' }, { code: 'asc' }],
        });
        if (!from || !to)
            return dresses;
        const fromD = parseDateOnly(from, 'from');
        const toD = parseDateOnly(to, 'to');
        const busy = await this.prisma.bookingItem.findMany({
            where: {
                dressId: { in: dresses.map((d) => d.id) },
                booking: {
                    status: { in: ACTIVE_BOOKING_STATUSES },
                    pickupDate: { lte: toD },
                    returnDate: { gte: fromD },
                    ...(excludeBookingId ? { id: { not: Number(excludeBookingId) } } : {}),
                },
            },
            select: {
                dressId: true,
                booking: { select: { id: true, bookingNo: true, customerName: true, pickupDate: true, returnDate: true } },
            },
        });
        return dresses.map((d) => {
            const conflicts = busy.filter((b) => b.dressId === d.id).map((b) => b.booking);
            return { ...d, available: d.active && conflicts.length === 0, conflicts };
        });
    }
    async get(id) {
        const dress = await this.prisma.dress.findUnique({
            where: { id },
            include: {
                category: true,
                items: {
                    where: { booking: { status: { in: ACTIVE_BOOKING_STATUSES } } },
                    include: { booking: { select: { id: true, bookingNo: true, customerName: true, pickupDate: true, returnDate: true, status: true } } },
                    orderBy: { booking: { pickupDate: 'asc' } },
                },
            },
        });
        if (!dress)
            throw new NotFoundException('ไม่พบชุด');
        return dress;
    }
    async create(dto) {
        await this.assertCodeFree(dto.code);
        return this.prisma.dress.create({ data: dto, include: { category: true } });
    }
    async update(id, dto) {
        if (dto.code)
            await this.assertCodeFree(dto.code, id);
        return this.prisma.dress.update({ where: { id }, data: dto, include: { category: true } });
    }
    async remove(id) {
        const used = await this.prisma.bookingItem.count({ where: { dressId: id } });
        if (used > 0)
            throw new BadRequestException('ชุดนี้มีประวัติการจอง ลบไม่ได้ ให้ปิดใช้งานแทน');
        await this.prisma.dress.delete({ where: { id } });
        return { ok: true };
    }
    async assertCodeFree(code, exceptId) {
        const existing = await this.prisma.dress.findUnique({ where: { code } });
        if (existing && existing.id !== exceptId)
            throw new BadRequestException(`รหัสชุด ${code} ถูกใช้แล้ว`);
    }
};
__decorate([
    Get(),
    __param(0, Query('search')),
    __param(1, Query('categoryId')),
    __param(2, Query('active')),
    __param(3, Query('from')),
    __param(4, Query('to')),
    __param(5, Query('excludeBookingId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], DressesController.prototype, "list", null);
__decorate([
    Get(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], DressesController.prototype, "get", null);
__decorate([
    Post(),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateDressDto]),
    __metadata("design:returntype", Promise)
], DressesController.prototype, "create", null);
__decorate([
    Patch(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateDressDto]),
    __metadata("design:returntype", Promise)
], DressesController.prototype, "update", null);
__decorate([
    Delete(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], DressesController.prototype, "remove", null);
DressesController = __decorate([
    Controller('dresses'),
    __metadata("design:paramtypes", [PrismaService])
], DressesController);
export { DressesController };
let DressesModule = class DressesModule {
};
DressesModule = __decorate([
    Module({ controllers: [DressesController] })
], DressesModule);
export { DressesModule };
//# sourceMappingURL=dresses.module.js.map