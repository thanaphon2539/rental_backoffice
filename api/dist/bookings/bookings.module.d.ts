import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.decorators.js';
import { PaymentInputDto } from '../payments/payments.module.js';
declare class BookingItemDto {
    dressId: number;
    price?: number;
}
declare class CreateBookingDto {
    customerName: string;
    customerPhone?: string;
    note?: string;
    pickupDate: string;
    returnDate: string;
    items: BookingItemDto[];
    deposit?: number;
    discount?: number;
    receivedById?: number;
}
declare class NewBookingDto extends CreateBookingDto {
    payment?: PaymentInputDto;
}
declare class UpdateBookingDto extends CreateBookingDto {
}
declare class StatusDto {
    status: string;
}
export type Tx = Prisma.TransactionClient;
export declare class BookingsController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(status?: string, search?: string, from?: string, to?: string): Promise<({
        payments: ({
            receivedBy: {
                id: number;
                name: string;
            };
        } & {
            type: string;
            id: number;
            createdAt: Date;
            bookingId: number | null;
            note: string | null;
            receivedById: number;
            slipUrl: string | null;
            amount: number;
            method: string;
            cashReceived: number | null;
            change: number | null;
            paidAt: Date;
        })[];
        items: ({
            dress: {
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
            };
        } & {
            id: number;
            bookingId: number;
            dressId: number;
            price: number;
        })[];
        receivedBy: {
            id: number;
            name: string;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        deposit: number;
        updatedAt: Date;
        bookingNo: string;
        customerName: string;
        customerPhone: string | null;
        note: string | null;
        pickupDate: Date;
        returnDate: Date;
        rentalDays: number;
        subtotal: number;
        discount: number;
        total: number;
        status: string;
        source: string;
        receivedById: number | null;
        slipUrl: string | null;
        slipAmount: number | null;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    })[]>;
    pendingCount(): Promise<{
        count: number;
    }>;
    get(id: number): Promise<{
        payments: ({
            receivedBy: {
                id: number;
                name: string;
            };
        } & {
            type: string;
            id: number;
            createdAt: Date;
            bookingId: number | null;
            note: string | null;
            receivedById: number;
            slipUrl: string | null;
            amount: number;
            method: string;
            cashReceived: number | null;
            change: number | null;
            paidAt: Date;
        })[];
        items: ({
            dress: {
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
            };
        } & {
            id: number;
            bookingId: number;
            dressId: number;
            price: number;
        })[];
        receivedBy: {
            id: number;
            name: string;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        deposit: number;
        updatedAt: Date;
        bookingNo: string;
        customerName: string;
        customerPhone: string | null;
        note: string | null;
        pickupDate: Date;
        returnDate: Date;
        rentalDays: number;
        subtotal: number;
        discount: number;
        total: number;
        status: string;
        source: string;
        receivedById: number | null;
        slipUrl: string | null;
        slipAmount: number | null;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    }>;
    create(dto: NewBookingDto, me: AuthUser): Promise<{
        payments: ({
            receivedBy: {
                id: number;
                name: string;
            };
        } & {
            type: string;
            id: number;
            createdAt: Date;
            bookingId: number | null;
            note: string | null;
            receivedById: number;
            slipUrl: string | null;
            amount: number;
            method: string;
            cashReceived: number | null;
            change: number | null;
            paidAt: Date;
        })[];
        items: ({
            dress: {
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
            };
        } & {
            id: number;
            bookingId: number;
            dressId: number;
            price: number;
        })[];
        receivedBy: {
            id: number;
            name: string;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        deposit: number;
        updatedAt: Date;
        bookingNo: string;
        customerName: string;
        customerPhone: string | null;
        note: string | null;
        pickupDate: Date;
        returnDate: Date;
        rentalDays: number;
        subtotal: number;
        discount: number;
        total: number;
        status: string;
        source: string;
        receivedById: number | null;
        slipUrl: string | null;
        slipAmount: number | null;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    }>;
    update(id: number, dto: UpdateBookingDto, me: AuthUser): Promise<{
        payments: ({
            receivedBy: {
                id: number;
                name: string;
            };
        } & {
            type: string;
            id: number;
            createdAt: Date;
            bookingId: number | null;
            note: string | null;
            receivedById: number;
            slipUrl: string | null;
            amount: number;
            method: string;
            cashReceived: number | null;
            change: number | null;
            paidAt: Date;
        })[];
        items: ({
            dress: {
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
            };
        } & {
            id: number;
            bookingId: number;
            dressId: number;
            price: number;
        })[];
        receivedBy: {
            id: number;
            name: string;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        deposit: number;
        updatedAt: Date;
        bookingNo: string;
        customerName: string;
        customerPhone: string | null;
        note: string | null;
        pickupDate: Date;
        returnDate: Date;
        rentalDays: number;
        subtotal: number;
        discount: number;
        total: number;
        status: string;
        source: string;
        receivedById: number | null;
        slipUrl: string | null;
        slipAmount: number | null;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    }>;
    setStatus(id: number, dto: StatusDto, me: AuthUser): Promise<{
        payments: ({
            receivedBy: {
                id: number;
                name: string;
            };
        } & {
            type: string;
            id: number;
            createdAt: Date;
            bookingId: number | null;
            note: string | null;
            receivedById: number;
            slipUrl: string | null;
            amount: number;
            method: string;
            cashReceived: number | null;
            change: number | null;
            paidAt: Date;
        })[];
        items: ({
            dress: {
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
            };
        } & {
            id: number;
            bookingId: number;
            dressId: number;
            price: number;
        })[];
        receivedBy: {
            id: number;
            name: string;
        } | null;
    } & {
        id: number;
        createdAt: Date;
        deposit: number;
        updatedAt: Date;
        bookingNo: string;
        customerName: string;
        customerPhone: string | null;
        note: string | null;
        pickupDate: Date;
        returnDate: Date;
        rentalDays: number;
        subtotal: number;
        discount: number;
        total: number;
        status: string;
        source: string;
        receivedById: number | null;
        slipUrl: string | null;
        slipAmount: number | null;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    }>;
    private buildBookingData;
}
export declare function findConflicts(tx: Tx | PrismaService, dressIds: number[], pickupDate: Date, returnDate: Date, excludeBookingId?: number): Prisma.PrismaPromise<({
    dress: {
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
    };
    booking: {
        id: number;
        createdAt: Date;
        deposit: number;
        updatedAt: Date;
        bookingNo: string;
        customerName: string;
        customerPhone: string | null;
        note: string | null;
        pickupDate: Date;
        returnDate: Date;
        rentalDays: number;
        subtotal: number;
        discount: number;
        total: number;
        status: string;
        source: string;
        receivedById: number | null;
        slipUrl: string | null;
        slipAmount: number | null;
    };
} & {
    id: number;
    bookingId: number;
    dressId: number;
    price: number;
})[]>;
export declare function bookingNoFor(pickupDate: Date, id: number): string;
export declare function withBalance<T extends {
    total: number;
    deposit: number;
    payments: {
        amount: number;
        type: string;
    }[];
}>(b: T): T & {
    due: number;
    received: number;
    refunded: number;
    balance: number;
    net: number;
};
export declare class BookingsModule {
}
export {};
