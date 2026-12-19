export declare const SHOP_TZ = "Asia/Bangkok";
export declare function parseDateOnly(value: string, field?: string): Date;
export declare function formatDateOnly(d: Date): string;
export declare function addDays(dateOnly: string, days: number): string;
export declare function diffDays(from: Date, to: Date): number;
export declare function todayInShop(): string;
export declare function shopDayRange(fromDate: string, toDate?: string): {
    gte: Date;
    lt: Date;
};
export declare function toShopDate(d: Date): string;
