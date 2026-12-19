/**
 * สถานะที่ยัง "ถือครอง" ชุดอยู่ — ใช้ตรวจการจองซ้ำ (ยกเลิก/คืนแล้ว ไม่บล็อก)
 * PENDING (ลูกค้าจองผ่านหน้าเว็บ รอร้านยืนยัน) กันชุดไว้ด้วย เพื่อไม่ให้ลูกค้า 2 คนจองช่วงเดียวกันได้
 */
export const ACTIVE_BOOKING_STATUSES = ['PENDING', 'BOOKED', 'PICKED_UP'];

export const BOOKING_STATUSES = ['PENDING', 'BOOKED', 'PICKED_UP', 'RETURNED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** การเปลี่ยนสถานะที่อนุญาต */
export const STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['BOOKED', 'CANCELLED'], // ยืนยัน / ปฏิเสธ การจองจากหน้าเว็บ
  BOOKED: ['PICKED_UP', 'CANCELLED'],
  PICKED_UP: ['RETURNED', 'BOOKED'],
  RETURNED: ['PICKED_UP'],
  CANCELLED: ['BOOKED'],
};

/**
 * ราคาเช่าตามจำนวนวัน: 1 / 2 / 3 วัน ตามราคาที่ตั้งไว้ของชุด
 * เกิน 3 วัน = ราคา 3 วัน + ราคา 1 วัน x จำนวนวันที่เกิน (ปรับราคารายชุดในใบจองได้)
 */
export function priceForDays(
  dress: { price1Day: number; price2Days: number; price3Days: number },
  days: number,
): number {
  if (days <= 1) return dress.price1Day;
  if (days === 2) return dress.price2Days;
  if (days === 3) return dress.price3Days;
  return dress.price3Days + (days - 3) * dress.price1Day;
}
