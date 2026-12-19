"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { PublicBooking } from "@/lib/types";
import { BookingSummary } from "@/components/BookingSummary";
import { Button, ErrorBox } from "@/components/ui";

const HELP: Record<PublicBooking["status"], string> = {
  PENDING: "ร้านได้รับการจองและสลิปแล้ว กำลังตรวจสอบ และจะยืนยันการจองเร็วที่สุด",
  BOOKED: "ยืนยันการจองแล้ว มารับชุดตามวันที่นัดได้เลย",
  PICKED_UP: "รับชุดไปแล้ว อย่าลืมคืนชุดตามวันที่นัดนะคะ",
  RETURNED: "คืนชุดเรียบร้อยแล้ว ขอบคุณที่ใช้บริการค่ะ",
  CANCELLED: "การจองนี้ถูกยกเลิก หากมีข้อสงสัยกรุณาติดต่อร้าน",
};

/** ลูกค้าเช็กสถานะการจองด้วยเลขที่การจอง + เบอร์โทรที่ใช้จอง */
export default function CheckPage() {
  const [no, setNo] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<PublicBooking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api<PublicBooking>(`/public/bookings/${encodeURIComponent(no.trim())}?phone=${encodeURIComponent(phone)}`));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">เช็กสถานะการจอง</h1>
      <form onSubmit={submit} className="card flex flex-wrap items-end gap-3">
        <label className="min-w-40 flex-1">
          <span className="label">เลขที่การจอง</span>
          <input className="input uppercase" required placeholder="BK..." value={no} onChange={(e) => setNo(e.target.value)} />
        </label>
        <label className="min-w-40 flex-1">
          <span className="label">เบอร์โทรที่ใช้จอง</span>
          <input className="input" required inputMode="tel" placeholder="08xxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <Button type="submit" disabled={busy}>{busy ? "กำลังค้นหา…" : "ค้นหา"}</Button>
      </form>
      <ErrorBox error={error} />
      {result && (
        <>
          <div className="rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-zinc-200">{HELP[result.status]}</div>
          <BookingSummary b={result} />
        </>
      )}
    </div>
  );
}
