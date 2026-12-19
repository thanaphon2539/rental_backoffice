"use client";

import Link from "next/link";
import { useState } from "react";
import { baht, STATUS_LABEL, thDate } from "@/lib/format";
import type { Booking, BookingStatus } from "@/lib/types";
import { Button, Empty, ErrorBox, PageHeader, StatusBadge, useFetch } from "@/components/ui";

export default function BookingsPage() {
  const [status, setStatus] = useState("PENDING,BOOKED,PICKED_UP");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const q = new URLSearchParams(Object.entries({ status, search, from, to }).filter(([, v]) => v)).toString();
  const { data, error } = useFetch<Booking[]>(`/bookings?${q}`);

  return (
    <>
      <PageHeader title="การจอง">
        <Link href="/bookings/new"><Button>+ จองชุด</Button></Link>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-end gap-2">
        <input className="input max-w-64" placeholder="ค้นหา เลขที่ / ชื่อ / เบอร์ / รหัสชุด" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input max-w-48" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="PENDING,BOOKED,PICKED_UP">ยังไม่คืนชุด</option>
          {(Object.keys(STATUS_LABEL) as BookingStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          <option value="">ทุกสถานะ</option>
        </select>
        <label className="text-sm text-zinc-600">ช่วงวันที่ <input className="input inline-block w-40" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm text-zinc-600">ถึง <input className="input inline-block w-40" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <ErrorBox error={error} />
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="border-b border-zinc-200 bg-zinc-50">
            <tr>
              <th className="th">เลขที่</th><th className="th">ลูกค้า</th><th className="th">ชุด</th><th className="th">รับ → คืน</th>
              <th className="th text-right">ยอดชำระ</th><th className="th text-right">ค้างชำระ</th><th className="th">สถานะ</th><th className="th">ผู้รับ order</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {data?.map((b) => (
              <tr key={b.id} className="hover:bg-zinc-50">
                <td className="td"><Link className="font-medium text-rose-700 hover:underline" href={`/bookings/${b.id}`}>{b.bookingNo}</Link></td>
                <td className="td">{b.customerName}<div className="text-xs text-zinc-500">{b.customerPhone}</div></td>
                <td className="td">{b.items.map((i) => i.dress.code).join(", ")}</td>
                <td className="td whitespace-nowrap">{thDate(b.pickupDate)} → {thDate(b.returnDate)}<div className="text-xs text-zinc-500">{b.rentalDays} วัน</div></td>
                <td className="td text-right tabular-nums">{baht(b.due)}</td>
                <td className={`td text-right tabular-nums ${b.balance > 0 && b.status !== "CANCELLED" ? "font-semibold text-red-600" : "text-zinc-400"}`}>{baht(b.balance)}</td>
                <td className="td"><StatusBadge status={b.status} /></td>
                <td className="td">{b.receivedBy?.name ?? <span className="text-violet-700">🌐 จองออนไลน์</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data?.length === 0 && <Empty>ไม่พบการจอง</Empty>}
      </div>
    </>
  );
}
