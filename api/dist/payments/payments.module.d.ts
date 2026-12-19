import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.decorators.js';
export declare const PAYMENT_METHODS: string[];
export declare const PAYMENT_TYPES: string[];
export declare class PaymentInputDto {
    amount: number;
    method: string;
    type?: string;
    slipUrl?: string;
    cashReceived?: number;
    note?: string;
    receivedById?: number;
}
declare class CreatePaymentDto extends PaymentInputDto {
    bookingId?: number;
}
declare const include: {
    receivedBy: {
        select: {
            id: true;
            name: true;
        };
    };
    booking: {
        select: {
            id: true;
            bookingNo: true;
            customerName: true;
        };
    };
};
type PaymentRow = Prisma.PaymentGetPayload<{
    include: typeof include;
}>;
export declare function summarize(rows: PaymentRow[]): {
    count: number;
    income: number;
    cash: number;
    transfer: number;
    refund: number;
    refundCash: number;
    cashInDrawer: number;
    net: number;
    byType: {
        [k: string]: number;
    };
    byStaff: {
        total: number;
        id: number;
        name: string;
        cash: number;
        transfer: number;
        refund: number;
        count: number;
    }[];
};
export declare function recordPayment(tx: Prisma.TransactionClient, dto: PaymentInputDto & {
    bookingId?: number;
}, me: AuthUser): Promise<{
    booking: {
        id: number;
        bookingNo: string;
        customerName: string;
    } | null;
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
}>;
export declare class PaymentsController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    list(from?: string, to?: string, method?: string, receivedById?: string): Promise<{
        from: string;
        to: string;
        summary: {
            count: number;
            income: number;
            cash: number;
            transfer: number;
            refund: number;
            refundCash: number;
            cashInDrawer: number;
            net: number;
            byType: {
                [k: string]: number;
            };
            byStaff: {
                total: number;
                id: number;
                name: string;
                cash: number;
                transfer: number;
                refund: number;
                count: number;
            }[];
        };
        byDay: {
            date: string;
            income: number;
            cash: number;
            transfer: number;
            refund: number;
            net: number;
            count: number;
        }[];
        items: ({
            booking: {
                id: number;
                bookingNo: string;
                customerName: string;
            } | null;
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
    }>;
    create(dto: CreatePaymentDto, me: AuthUser): Promise<{
        booking: {
            id: number;
            bookingNo: string;
            customerName: string;
        } | null;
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
    }>;
    remove(id: number): Promise<{
        ok: boolean;
    }>;
}
export declare class PaymentsModule {
}
export {};
