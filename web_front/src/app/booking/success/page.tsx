"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { PublicBooking } from "@/lib/types";
import { BookingSummary } from "@/components/BookingSummary";

export default function BookingSuccessPage() {
  const [booking, setBooking] = useState<PublicBooking | null | undefined>(undefined);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- อ่าน sessionStorage ได้หลัง hydrate เท่านั้น
      setBooking(JSON.parse(sessionStorage.getItem("lastBooking") ?? "null"));
    } catch {
      setBooking(null);
    }
  }, []);

  if (booking === undefined) return null;
  if (!booking) {
    return (
      <div className="py-16 text-center text-sm text-zinc-600">
        ไม่พบข้อมูลการจองล่าสุด · <Link href="/check" className="text-rose-700 hover:underline">เช็กสถานะการจอง</Link>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="text-center">
        <div className="text-5xl">🎉</div>
        <h1 className="mt-2 text-2xl font-bold">ส่งการจองเรียบร้อย</h1>
        <p className="mt-1 text-sm text-zinc-600">ร้านกันชุดไว้ให้แล้ว และจะตรวจสลิปเพื่อยืนยันการจองเร็วที่สุด</p>
      </div>
      <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
        📌 จดเลขที่การจอง <b>{booking.bookingNo}</b> ไว้ ใช้คู่กับเบอร์โทรเพื่อเช็กสถานะการจองได้ทุกเมื่อ
      </div>
      <BookingSummary b={booking} />
      <div className="flex justify-center gap-3 text-sm">
        <Link href="/check" className="rounded-full border border-zinc-300 bg-white px-4 py-2 hover:bg-zinc-50">เช็กสถานะการจอง</Link>
        <Link href="/" className="rounded-full bg-rose-600 px-4 py-2 font-medium text-white hover:bg-rose-700">กลับหน้าแรก</Link>
      </div>
    </div>
  );
}
