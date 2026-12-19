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
import { BadRequestException, Body, Controller, Delete, Get, Module, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';
class CategoryDto {
    name;
    sortOrder;
}
__decorate([
    IsString(),
    IsNotEmpty(),
    __metadata("design:type", String)
], CategoryDto.prototype, "name", void 0);
__decorate([
    IsOptional(),
    IsInt(),
    __metadata("design:type", Number)
], CategoryDto.prototype, "sortOrder", void 0);
let CategoriesController = class CategoriesController {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    list() {
        return this.prisma.category.findMany({
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            include: { _count: { select: { dresses: true } } },
        });
    }
    create(dto) {
        return this.prisma.category.create({ data: dto });
    }
    update(id, dto) {
        return this.prisma.category.update({ where: { id }, data: dto });
    }
    async remove(id) {
        const count = await this.prisma.dress.count({ where: { categoryId: id } });
        if (count > 0)
            throw new BadRequestException(`ลบไม่ได้ ยังมีชุดในหมวดนี้ ${count} ชุด`);
        await this.prisma.category.delete({ where: { id } });
        return { ok: true };
    }
};
__decorate([
    Get(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "list", null);
__decorate([
    Post(),
    __param(0, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [CategoryDto]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "create", null);
__decorate([
    Patch(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __param(1, Body()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, CategoryDto]),
    __metadata("design:returntype", void 0)
], CategoriesController.prototype, "update", null);
__decorate([
    Delete(':id'),
    __param(0, Param('id', ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], CategoriesController.prototype, "remove", null);
CategoriesController = __decorate([
    Controller('categories'),
    __metadata("design:paramtypes", [PrismaService])
], CategoriesController);
export { CategoriesController };
let CategoriesModule = class CategoriesModule {
};
CategoriesModule = __decorate([
    Module({ controllers: [CategoriesController] })
], CategoriesModule);
export { CategoriesModule };
//# sourceMappingURL=categories.module.js.map