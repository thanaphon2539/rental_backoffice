import { fileUrl } from "@/lib/api";
import { baht, thDate } from "@/lib/format";
import type { PublicBooking } from "@/lib/types";
import { DressImage, StatusBadge } from "./ui";

/** สรุปการจองสำหรับลูกค้า (หน้าจองสำเร็จ / เช็กสถานะ) */
export function BookingSummary({ b }: { b: PublicBooking }) {
  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs text-zinc-500">เลขที่การจอง</div>
          <div className="text-xl font-bold tracking-wide">{b.bookingNo}</div>
        </div>
        <StatusBadge status={b.status} />
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div><div className="text-xs text-zinc-500">ชื่อผู้จอง</div>{b.customerName}</div>
        <div><div className="text-xs text-zinc-500">วันที่มารับ</div>{thDate(b.pickupDate, { weekday: true })}</div>
        <div><div className="text-xs text-zinc-500">วันที่คืน</div>{thDate(b.returnDate, { weekday: true })} ({b.rentalDays} วัน)</div>
      </div>
      <ul className="divide-y divide-zinc-100 border-y border-zinc-100">
        {b.items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-2">
            <DressImage src={fileUrl(i.imageUrl)} alt={i.name} className="h-14 w-11 shrink-0 rounded-lg text-2xl" />
            <div className="min-w-0 flex-1 text-sm"><div className="font-medium">{i.name}</div><div className="text-xs text-zinc-500">{i.code}</div></div>
            <div className="text-sm tabular-nums">{baht(i.price)}</div>
          </li>
        ))}
      </ul>
      <dl className="space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-zinc-600">ค่าเช่า</dt><dd className="tabular-nums">{baht(b.total)}</dd></div>
        {b.discount > 0 && <div className="flex justify-between"><dt className="text-zinc-600">ส่วนลด</dt><dd className="tabular-nums">−{baht(b.discount)}</dd></div>}
        <div className="flex justify-between"><dt className="text-zinc-600">เงินมัดจำ (ได้คืนเมื่อคืนชุด)</dt><dd className="tabular-nums">{baht(b.deposit)}</dd></div>
        <div className="flex justify-between border-t border-zinc-100 pt-2 text-base font-semibold"><dt>ยอดรวม</dt><dd className="tabular-nums text-rose-700">{baht(b.due)}</dd></div>
        {b.slipAttached && (
          <div className="flex justify-between text-emerald-700">
            <dt>🧾 โอนแล้ว{b.status === "PENDING" ? " (รอร้านตรวจสลิป)" : ""}</dt><dd className="tabular-nums">{baht(b.paidAmount)}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
