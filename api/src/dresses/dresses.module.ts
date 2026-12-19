import {
  BadRequestException, Body, Controller, Delete, Get, Module, NotFoundException, Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Matches, Min } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { PrismaService } from '../prisma/prisma.service.js';
import { parseDateOnly } from '../common/date.util.js';
import { ACTIVE_BOOKING_STATUSES } from '../bookings/pricing.js';

class CreateDressDto {
  @IsString() @IsNotEmpty() code: string;
  @IsString() @IsNotEmpty() name: string;
  @IsInt() categoryId: number;
  @IsOptional() @IsString() size?: string;
  @IsOptional() @IsString() color?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() @Matches(/^\/uploads\//, { message: 'imageUrl ต้องมาจากการอัปโหลด' }) imageUrl?: string;
  @IsInt() @Min(0) price1Day: number;
  @IsInt() @Min(0) price2Days: number;
  @IsInt() @Min(0) price3Days: number;
  @IsOptional() @IsInt() @Min(0) deposit?: number;
  @IsOptional() @IsBoolean() active?: boolean;
}

class UpdateDressDto extends PartialType(CreateDressDto) {}

@Controller('dresses')
export class DressesController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /dresses?search=&categoryId=&active=true&from=YYYY-MM-DD&to=YYYY-MM-DD
   * ถ้าส่ง from/to มา จะแนบ field available + conflicts (การจองที่ทับช่วงวันนั้น) ให้แต่ละชุด
   */
  @Get()
  async list(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('active') active?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('excludeBookingId') excludeBookingId?: string,
  ) {
    const where: Prisma.DressWhereInput = {};
    if (search) where.OR = [{ name: { contains: search, mode: "insensitive" } }, { code: { contains: search, mode: "insensitive" } }];
    if (categoryId) where.categoryId = Number(categoryId);
    if (active === 'true') where.active = true;
    if (active === 'false') where.active = false;

    const dresses = await this.prisma.dress.findMany({
      where,
      include: { category: true },
      orderBy: [{ categoryId: 'asc' }, { code: 'asc' }],
    });
    if (!from || !to) return dresses;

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

  @Get(':id')
  async get(@Param('id', ParseIntPipe) id: number) {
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
    if (!dress) throw new NotFoundException('ไม่พบชุด');
    return dress;
  }

  @Post()
  async create(@Body() dto: CreateDressDto) {
    await this.assertCodeFree(dto.code);
    return this.prisma.dress.create({ data: dto, include: { category: true } });
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateDressDto) {
    if (dto.code) await this.assertCodeFree(dto.code, id);
    return this.prisma.dress.update({ where: { id }, data: dto, include: { category: true } });
  }

  /** ลบได้เฉพาะชุดที่ไม่เคยถูกจอง; ถ้าเคยจองแล้วให้ปิดใช้งาน (active=false) แทน เพื่อเก็บประวัติ */
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const used = await this.prisma.bookingItem.count({ where: { dressId: id } });
    if (used > 0) throw new BadRequestException('ชุดนี้มีประวัติการจอง ลบไม่ได้ ให้ปิดใช้งานแทน');
    await this.prisma.dress.delete({ where: { id } });
    return { ok: true };
  }

  private async assertCodeFree(code: string, exceptId?: number) {
    const existing = await this.prisma.dress.findUnique({ where: { code } });
    if (existing && existing.id !== exceptId) throw new BadRequestException(`รหัสชุด ${code} ถูกใช้แล้ว`);
  }
}

@Module({ controllers: [DressesController] })
export class DressesModule {}
