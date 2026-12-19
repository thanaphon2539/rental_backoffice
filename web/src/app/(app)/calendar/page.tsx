"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addDays, dateOnly, thDate, today } from "@/lib/format";
import type { Booking, Category, Dress } from "@/lib/types";
import { Button, ErrorBox, PageHeader, useFetch } from "@/components/ui";

const DAYS = 14;

/** ปฏิทินชุด: แถว = ชุด, คอลัมน์ = วัน; ช่องที่มีการจองแสดงเลขที่จอง, ช่องว่างคลิกเพื่อจองได้ทันที */
export default function CalendarPage() {
  const router = useRouter();
  const [start, setStart] = useState(today());
  const [categoryId, setCategoryId] = useState("");
  const end = addDays(start, DAYS - 1);
  const { data: dresses, error } = useFetch<Dress[]>(`/dresses?active=true${categoryId ? `&categoryId=${categoryId}` : ""}`);
  const { data: bookings } = useFetch<Booking[]>(`/bookings?status=PENDING,BOOKED,PICKED_UP&from=${start}&to=${end}`);
  const { data: categories } = useFetch<Category[]>("/categories");
  const days = Array.from({ length: DAYS }, (_, i) => addDays(start, i));
  const t0 = today();

  const cell = (dressId: number, day: string) =>
    bookings?.find((b) => b.items.some((i) => i.dressId === dressId) && dateOnly(b.pickupDate) <= day && dateOnly(b.returnDate) >= day);

  return (
    <>
      <PageHeader title="ปฏิทินชุด">
        <Button variant="secondary" onClick={() => setStart(addDays(start, -7))}>← 7 วัน</Button>
        <Button variant="secondary" onClick={() => setStart(t0)}>วันนี้</Button>
        <Button variant="secondary" onClick={() => setStart(addDays(start, 7))}>7 วัน →</Button>
        <input className="input w-40" type="date" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
        <select className="input w-40" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">ทุกหมวดหมู่</option>
          {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </PageHeader>
      <ErrorBox error={error} />
      <div className="mb-3 flex gap-4 text-xs text-zinc-600">
        <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded bg-violet-500" /> รอยืนยัน (จองออนไลน์)</span>
        <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded bg-blue-500" /> จองแล้ว</span>
        <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded bg-amber-500" /> รับชุดไปแล้ว</span>
        <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 rounded border border-zinc-300 bg-white" /> ว่าง (คลิกเพื่อจอง)</span>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-zinc-50">
              <th className="sticky left-0 z-10 min-w-44 border-b border-zinc-200 bg-zinc-50 px-3 py-2 text-left">ชุด</th>
              {days.map((d) => (
                <th key={d} className={`min-w-16 border-b border-l border-zinc-200 px-1 py-2 text-center font-medium ${d === t0 ? "bg-rose-50 text-rose-700" : ""}`}>
                  {thDate(d, true).split(" ").slice(0, 3).join(" ")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dresses?.map((dress) => (
              <tr key={dress.id}>
                <td className="sticky left-0 z-10 border-b border-zinc-100 bg-white px-3 py-1.5">
                  <div className="font-medium">{dress.code}</div>
                  <div className="truncate text-zinc-500">{dress.name}</div>
                </td>
                {days.map((day) => {
                  const b = cell(dress.id, day);
                  if (!b) {
                    return (
                      <td key={day} className="cursor-pointer border-b border-l border-zinc-100 hover:bg-rose-50"
                        title={`จอง ${dress.code} วันที่ ${thDate(day)}`}
                        onClick={() => router.push(`/bookings/new?dressId=${dress.id}&pickup=${day}`)} />
                    );
                  }
                  const first = dateOnly(b.pickupDate) === day || day === start;
                  return (
                    <td key={day} className="border-b border-zinc-100 p-0.5" title={`${b.bookingNo} · ${b.customerName} (${thDate(b.pickupDate)} – ${thDate(b.returnDate)})`}>
                      <Link href={`/bookings/${b.id}`}
                        className={`block h-8 truncate rounded px-1 leading-8 text-white ${b.status === "PICKED_UP" ? "bg-amber-500" : b.status === "PENDING" ? "bg-violet-500" : "bg-blue-500"}`}>
                        {first ? b.customerName : ""}
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
