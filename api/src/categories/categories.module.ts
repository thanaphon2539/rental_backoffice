import { BadRequestException, Body, Controller, Delete, Get, Module, Param, ParseIntPipe, Patch, Post } from '@nestjs/common';
import { IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';

class CategoryDto {
  @IsString() @IsNotEmpty() name: string;
  @IsOptional() @IsInt() sortOrder?: number;
}

@Controller('categories')
export class CategoriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list() {
    return this.prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { dresses: true } } },
    });
  }

  @Post()
  create(@Body() dto: CategoryDto) {
    return this.prisma.category.create({ data: dto });
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: CategoryDto) {
    return this.prisma.category.update({ where: { id }, data: dto });
  }

  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    const count = await this.prisma.dress.count({ where: { categoryId: id } });
    if (count > 0) throw new BadRequestException(`ลบไม่ได้ ยังมีชุดในหมวดนี้ ${count} ชุด`);
    await this.prisma.category.delete({ where: { id } });
    return { ok: true };
  }
}

@Module({ controllers: [CategoriesController] })
export class CategoriesModule {}
