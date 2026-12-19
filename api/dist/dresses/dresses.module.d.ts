import { PrismaService } from '../prisma/prisma.service.js';
declare class CreateDressDto {
    code: string;
    name: string;
    categoryId: number;
    size?: string;
    color?: string;
    description?: string;
    imageUrl?: string;
    price1Day: number;
    price2Days: number;
    price3Days: number;
    deposit?: number;
    active?: boolean;
}
declare const UpdateDressDto_base: import("@nestjs/mapped-types").MappedType<Partial<CreateDressDto>>;
declare class UpdateDressDto extends UpdateDressDto_base {
}
export declare class DressesController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(search?: string, categoryId?: string, active?: string, from?: string, to?: string, excludeBookingId?: string): Promise<({
        category: {
            id: number;
            name: string;
            createdAt: Date;
            sortOrder: number;
        };
    } & {
        id: number;
        name: string;
        active: boolean;
        createdAt: Date;
        categoryId: number;
        code: string;
        size: string | null;
        color: string | null;
        description: string | null;
        imageUrl: string | null;
        price1Day: number;
        price2Days: number;
        price3Days: number;
        deposit: number;
        updatedAt: Date;
    })[]>;
    get(id: number): Promise<{
        category: {
            id: number;
            name: string;
            createdAt: Date;
            sortOrder: number;
        };
        items: ({
            booking: {
                id: number;
                bookingNo: string;
                customerName: string;
                pickupDate: Date;
                returnDate: Date;
                status: string;
            };
        } & {
            id: number;
            bookingId: number;
            dressId: number;
            price: number;
        })[];
    } & {
        id: number;
        name: string;
        active: boolean;
        createdAt: Date;
        categoryId: number;
        code: string;
        size: string | null;
        color: string | null;
        description: string | null;
        imageUrl: string | null;
        price1Day: number;
        price2Days: number;
        price3Days: number;
        deposit: number;
        updatedAt: Date;
    }>;
    create(dto: CreateDressDto): Promise<{
        category: {
            id: number;
            name: string;
            createdAt: Date;
            sortOrder: number;
        };
    } & {
        id: number;
        name: string;
        active: boolean;
        createdAt: Date;
        categoryId: number;
        code: string;
        size: string | null;
        color: string | null;
        description: string | null;
        imageUrl: string | null;
        price1Day: number;
        price2Days: number;
        price3Days: number;
        deposit: number;
        updatedAt: Date;
    }>;
    update(id: number, dto: UpdateDressDto): Promise<{
        category: {
            id: number;
            name: string;
            createdAt: Date;
            sortOrder: number;
        };
    } & {
        id: number;
        name: string;
        active: boolean;
        createdAt: Date;
        categoryId: number;
        code: string;
        size: string | null;
        color: string | null;
        description: string | null;
        imageUrl: string | null;
        price1Day: number;
        price2Days: number;
        price3Days: number;
        deposit: number;
        updatedAt: Date;
    }>;
    remove(id: number): Promise<{
        ok: boolean;
    }>;
    private assertCodeFree;
}
export declare class DressesModule {
}
export {};
