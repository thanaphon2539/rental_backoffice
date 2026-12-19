export interface Category { id: number; name: string; count: number }
export interface Dress {
  id: number; code: string; name: string;
  size?: string | null; color?: string | null; description?: string | null; imageUrl?: string | null;
  price1Day: number; price2Days: number; price3Days: number; deposit: number;
  category: { id: number; name: string };
  /** มีเมื่อค้นหาแบบระบุช่วงวันที่ */
  available?: boolean;
}
export interface DressCalendar { from: string; to: string; today: string; busy: string[] }
export type BookingStatus = "PENDING" | "BOOKED" | "PICKED_UP" | "RETURNED" | "CANCELLED";
export interface PublicBooking {
  bookingNo: string; customerName: string; pickupDate: string; returnDate: string; rentalDays: number;
  subtotal: number; deposit: number; discount: number; total: number; due: number; status: BookingStatus; createdAt: string;
  items: { id: number; code: string; name: string; imageUrl?: string | null; price: number }[];
  /** แนบสลิปแล้ว และยอดที่โอน (เต็มยอด) */
  slipAttached: boolean; paidAmount: number;
}
export interface ShopInfo { bankName: string; accountNo: string; accountName: string; promptPay: string; qrImage: string }
