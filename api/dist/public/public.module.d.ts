import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
declare class PublicBookingDto {
    customerName: string;
    customerPhone: string;
    note?: string;
    pickupDate: string;
    returnDate: string;
    dressIds: number[];
    slipUrl: string;
}
export declare class PublicController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    categories(): Promise<{
        id: number;
        name: string;
        count: number;
    }[]>;
    dresses(categoryId?: string, search?: string, from?: string, to?: string): Promise<{
        category: {
            id: number;
            name: string;
        };
        id: number;
        name: string;
        code: string;
        size: string | null;
        color: string | null;
        description: string | null;
        imageUrl: string | null;
        price1Day: number;
        price2Days: number;
        price3Days: number;
        deposit: number;
    }[]>;
    dress(id: number): Promise<{
        category: {
            id: number;
            name: string;
        };
        id: number;
        name: string;
        code: string;
        size: string | null;
        color: string | null;
        description: string | null;
        imageUrl: string | null;
        price1Day: number;
        price2Days: number;
        price3Days: number;
        deposit: number;
    }>;
    calendar(id: number, from?: string, to?: string): Promise<{
        from: string;
        to: string;
        today: string;
        busy: string[];
    }>;
    shop(): {
        bankName: string;
        accountNo: string;
        accountName: string;
        promptPay: string;
        qrImage: string;
    };
    upload(file: Express.Multer.File | undefined, req: Request): {
        url: string;
    };
    book(dto: PublicBookingDto, req: Request): Promise<{
        bookingNo: string;
        customerName: string;
        pickupDate: string;
        returnDate: string;
        rentalDays: number;
        subtotal: number;
        deposit: number;
        discount: number;
        total: number;
        due: number;
        status: string;
        createdAt: Date;
        slipAttached: boolean;
        paidAmount: number;
        items: {
            id: number;
            name: string;
            code: string;
            imageUrl: string | null;
            price: number;
        }[];
    }>;
    lookup(bookingNo: string, phone?: string): Promise<{
        bookingNo: string;
        customerName: string;
        pickupDate: string;
        returnDate: string;
        rentalDays: number;
        subtotal: number;
        deposit: number;
        discount: number;
        total: number;
        due: number;
        status: string;
        createdAt: Date;
        slipAttached: boolean;
        paidAmount: number;
        items: {
            id: number;
            name: string;
            code: string;
            imageUrl: string | null;
            price: number;
        }[];
    }>;
    private range;
}
export declare class PublicModule {
}
export {};
