import { BadRequestException, Body, Controller, Get, Module, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser, Roles } from '../auth/auth.decorators.js';
import type { AuthUser } from '../auth/auth.decorators.js';

class CreateStaffDto {
  @IsString() @IsNotEmpty() name: string;
  @IsString() @IsNotEmpty() username: string;
  @IsString() @MinLength(6) password: string;
  @IsOptional() @IsIn(['ADMIN', 'STAFF']) role?: string;
}

class UpdateStaffDto {
  @IsOptional() @IsString() @IsNotEmpty() name?: string;
  @IsOptional() @IsString() @MinLength(6) password?: string;
  @IsOptional() @IsIn(['ADMIN', 'STAFF']) role?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

const publicFields = { id: true, name: true, username: true, role: true, active: true, createdAt: true };

@Controller('staff')
export class StaffController {
  constructor(private readonly prisma: PrismaService) {}

  /** รายชื่อพนักงาน (ทุกคนดูได้ เพื่อเลือกผู้รับ order / ผู้รับเงิน) */
  @Get()
  list() {
    return this.prisma.staff.findMany({ select: publicFields, orderBy: { id: 'asc' } });
  }

  @Roles('ADMIN')
  @Post()
  async create(@Body() dto: CreateStaffDto) {
    if (await this.prisma.staff.findUnique({ where: { username: dto.username } })) {
      throw new BadRequestException('ชื่อผู้ใช้นี้มีอยู่แล้ว');
    }
    return this.prisma.staff.create({
      data: {
        name: dto.name,
        username: dto.username,
        role: dto.role ?? 'STAFF',
        passwordHash: await bcrypt.hash(dto.password, 10),
      },
      select: publicFields,
    });
  }

  @Roles('ADMIN')
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStaffDto, @CurrentUser() me: AuthUser) {
    if (id === me.id && (dto.active === false || (dto.role && dto.role !== 'ADMIN'))) {
      throw new BadRequestException('ไม่สามารถปิดใช้งานหรือลดสิทธิ์บัญชีของตัวเองได้');
    }
    return this.prisma.staff.update({
      where: { id },
      data: {
        name: dto.name,
        role: dto.role,
        active: dto.active,
        passwordHash: dto.password ? await bcrypt.hash(dto.password, 10) : undefined,
      },
      select: publicFields,
    });
  }
}

@Module({ controllers: [StaffController] })
export class StaffModule {}
