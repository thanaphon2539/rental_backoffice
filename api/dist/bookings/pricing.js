export const ACTIVE_BOOKING_STATUSES = ['PENDING', 'BOOKED', 'PICKED_UP'];
export const BOOKING_STATUSES = ['PENDING', 'BOOKED', 'PICKED_UP', 'RETURNED', 'CANCELLED'];
export const STATUS_TRANSITIONS = {
    PENDING: ['BOOKED', 'CANCELLED'],
    BOOKED: ['PICKED_UP', 'CANCELLED'],
    PICKED_UP: ['RETURNED', 'BOOKED'],
    RETURNED: ['PICKED_UP'],
    CANCELLED: ['BOOKED'],
};
export function priceForDays(dress, days) {
    if (days <= 1)
        return dress.price1Day;
    if (days === 2)
        return dress.price2Days;
    if (days === 3)
        return dress.price3Days;
    return dress.price3Days + (days - 3) * dress.price1Day;
}
//# sourceMappingURL=pricing.js.map