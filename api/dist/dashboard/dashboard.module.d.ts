import { PrismaService } from '../prisma/prisma.service.js';
export declare class DashboardController {
    private readonly prisma;
    constructor(prisma: PrismaService);
    get(from?: string, to?: string): Promise<{
        today: string;
        from: string;
        to: string;
        cards: {
            pickupsToday: number;
            returnsToday: number;
            overdueReturns: number;
            missedPickups: number;
            pending: number;
            activeDresses: number;
            dressesBusyToday: number;
        };
        range: {
            bookings: number;
            bookingValue: number;
            statusCount: Record<string, number>;
            payments: {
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
            daily: {
                date: string;
                income: number;
                refund: number;
                net: number;
                bookings: number;
            }[];
            byCategory: {
                name: string;
                count: number;
                revenue: number;
            }[];
            topDresses: {
                code: string;
                name: string;
                count: number;
                revenue: number;
            }[];
            byStaff: {
                name: string;
                count: number;
                total: number;
            }[];
        };
        lists: {
            pending: {
                id: number;
                items: {
                    dress: {
                        name: string;
                        code: string;
                    };
                }[];
                bookingNo: string;
                customerName: string;
                customerPhone: string | null;
                pickupDate: Date;
                returnDate: Date;
                status: string;
            }[];
            pickupsToday: {
                id: number;
                items: {
                    dress: {
                        name: string;
                        code: string;
                    };
                }[];
                bookingNo: string;
                customerName: string;
                customerPhone: string | null;
                pickupDate: Date;
                returnDate: Date;
                status: string;
            }[];
            returnsToday: {
                id: number;
                items: {
                    dress: {
                        name: string;
                        code: string;
                    };
                }[];
                bookingNo: string;
                customerName: string;
                customerPhone: string | null;
                pickupDate: Date;
                returnDate: Date;
                status: string;
            }[];
            overdueReturns: {
                id: number;
                items: {
                    dress: {
                        name: string;
                        code: string;
                    };
                }[];
                bookingNo: string;
                customerName: string;
                customerPhone: string | null;
                pickupDate: Date;
                returnDate: Date;
                status: string;
            }[];
            missedPickups: {
                id: number;
                items: {
                    dress: {
                        name: string;
                        code: string;
                    };
                }[];
                bookingNo: string;
                customerName: string;
                customerPhone: string | null;
                pickupDate: Date;
                returnDate: Date;
                status: string;
            }[];
            upcoming: {
                id: number;
                items: {
                    dress: {
                        name: string;
                        code: string;
                    };
                }[];
                bookingNo: string;
                customerName: string;
                customerPhone: string | null;
                pickupDate: Date;
                returnDate: Date;
                status: string;
            }[];
        };
    }>;
}
export declare class DashboardModule {
}
