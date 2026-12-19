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
            amount: number;
            method: string;
            slipUrl: string | null;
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
        };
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
        receivedById: number;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    })[]>;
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
            amount: number;
            method: string;
            slipUrl: string | null;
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
        };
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
        receivedById: number;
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
            amount: number;
            method: string;
            slipUrl: string | null;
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
        };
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
        receivedById: number;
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
            amount: number;
            method: string;
            slipUrl: string | null;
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
        };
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
        receivedById: number;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    }>;
    setStatus(id: number, dto: StatusDto): Promise<{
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
            amount: number;
            method: string;
            slipUrl: string | null;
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
        };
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
        receivedById: number;
    } & {
        due: number;
        received: number;
        refunded: number;
        balance: number;
        net: number;
    }>;
    private buildBookingData;
    private assertNoConflict;
}
export declare class BookingsModule {
}
export {};
