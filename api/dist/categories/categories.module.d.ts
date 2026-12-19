import { PrismaService } from '../prisma/prisma.service.js';
declare class CategoryDto {
    name: string;
    sortOrder?: number;
}
export declare class CategoriesController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(): import("@prisma/client").Prisma.PrismaPromise<({
        _count: {
            dresses: number;
        };
    } & {
        id: number;
        name: string;
        createdAt: Date;
        sortOrder: number;
    })[]>;
    create(dto: CategoryDto): import("@prisma/client").Prisma.Prisma__CategoryClient<{
        id: number;
        name: string;
        createdAt: Date;
        sortOrder: number;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    update(id: number, dto: CategoryDto): import("@prisma/client").Prisma.Prisma__CategoryClient<{
        id: number;
        name: string;
        createdAt: Date;
        sortOrder: number;
    }, never, import("@prisma/client/runtime/library").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    remove(id: number): Promise<{
        ok: boolean;
    }>;
}
export declare class CategoriesModule {
}
export {};
