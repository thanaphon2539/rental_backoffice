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
import { BadRequestException, Body, Controller, Get, Module, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { CurrentUser, Roles } from '../auth/auth.decorators.js';
class CreateStaffDto {
    name;
    username;
    password;
    role;
}
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "name", void 0);
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "username", void 0);
__decorate([
    IsString(),
    MinLength(6),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "password", void 0);
__decorate([
    IsOptional(),
    IsIn(['ADMIN', 'STAFF']),
    __metadata("design:type", String)
], CreateStaffDto.prototype, "role", void 0);
class UpdateStaffDto {
    name;
    password;
    role;
    active;
}
__decorate([
    IsOptional(),
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "name", void 0);
__decorate([
    IsOptional(),
    IsString(),
    MinLength(6),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "password", void 0);
__decorate([
    IsOptional(),
    IsIn(['ADMIN', 'STAFF']),
    __metadata("design:type", String)
], UpdateStaffDto.prototype, "role", void 0);
__decorate([
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], UpdateStaffDto.prototype, "active", void 0);
const publicFields = { id: true, name: true, username: true, role: true, active: true, createdAt: true };
let StaffController = class StaffController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    list() {
        return this.prisma.staff.findMany({ select: publicFields, orderBy: { id: 'asc' } });
    }
    async create(dto) {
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
    async update(id, dto, me) {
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
};
__decorate([
    Get(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], StaffController.prototype, "list", null);
__decorate([
    Roles('ADMIN'),
    Post(),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CreateStaffDto]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "create", null);
__decorate([
    Roles('ADMIN'),
    Patch(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __param(2, CurrentUser()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, UpdateStaffDto, Object]),
    __metadata("design:returntype", Promise)
], StaffController.prototype, "update", null);
StaffController = __decorate([
    Controller('staff'),
    __metadata("design:paramtypes", [PrismaService])
], StaffController);
export { StaffController };
let StaffModule = class StaffModule {
};
StaffModule = __decorate([
    Module({ controllers: [StaffController] })
], StaffModule);
export { StaffModule };
//# sourceMappingURL=staff.module.js.map