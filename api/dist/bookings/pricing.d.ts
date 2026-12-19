export declare const ACTIVE_BOOKING_STATUSES: string[];
export declare const BOOKING_STATUSES: readonly ["PENDING", "BOOKED", "PICKED_UP", "RETURNED", "CANCELLED"];
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export declare const STATUS_TRANSITIONS: Record<string, string[]>;
export declare function priceForDays(dress: {
    price1Day: number;
    price2Days: number;
    price3Days: number;
}, days: number): number;
