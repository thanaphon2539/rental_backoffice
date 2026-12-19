export interface User { id: number; name: string; username: string; role: "ADMIN" | "STAFF" }
export interface Staff extends User { active: boolean; createdAt: string }
export interface Category { id: number; name: string; sortOrder: number; _count?: { dresses: number } }
export interface BookingBrief { id: number; bookingNo: string; customerName: string; pickupDate: string; returnDate: string }
export interface Dress {
  id: number; code: string; name: string; categoryId: number; category: Category;
  size?: string | null; color?: string | null; description?: string | null; imageUrl?: string | null;
  price1Day: number; price2Days: number; price3Days: number; deposit: number; active: boolean;
  available?: boolean; conflicts?: BookingBrief[];
}
export type BookingStatus = "PENDING" | "BOOKED" | "PICKED_UP" | "RETURNED" | "CANCELLED";
export type PaymentMethod = "CASH" | "TRANSFER";
export type PaymentType = "RENTAL" | "DEPOSIT" | "RENTAL_DEPOSIT" | "OTHER" | "REFUND";
export interface Payment {
  id: number; bookingId?: number | null; amount: number; method: PaymentMethod; type: PaymentType;
  slipUrl?: string | null; cashReceived?: number | null; change?: number | null; note?: string | null; paidAt: string;
  receivedBy: { id: number; name: string };
  booking?: { id: number; bookingNo: string; customerName: string } | null;
}
export interface Booking {
  id: number; bookingNo: string; customerName: string; customerPhone?: string | null; note?: string | null;
  pickupDate: string; returnDate: string; rentalDays: number;
  subtotal: number; deposit: number; discount: number; total: number; status: BookingStatus;
  /** STAFF = พนักงานลงให้, ONLINE = ลูกค้าจองเองผ่านหน้าเว็บ */
  source: "STAFF" | "ONLINE";
  /** จองออนไลน์ที่ยังไม่ยืนยัน = null */
  receivedBy: { id: number; name: string } | null;
  /** จองออนไลน์: สลิปที่ลูกค้าแนบ และยอดที่โอน (บันทึกเป็นรายรับเมื่อกดยืนยันการจอง) */
  slipUrl?: string | null; slipAmount?: number | null;
  items: { id: number; dressId: number; price: number; dress: Dress }[];
  payments: Payment[];
  due: number; received: number; refunded: number; balance: number; net: number;
  createdAt: string;
}
export interface PaymentSummary {
  count: number; income: number; cash: number; transfer: number; refund: number; refundCash: number;
  cashInDrawer: number; net: number; byType: Record<PaymentType, number>;
  byStaff: { id: number; name: string; cash: number; transfer: number; refund: number; count: number; total: number }[];
}
