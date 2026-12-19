"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, baht, STATUS_LABEL, thDate, today } from "@/lib/format";
import type { BookingStatus, PaymentSummary } from "@/lib/types";
import { Button, ErrorBox, PageHeader, useFetch } from "@/components/ui";

interface Brief { id: number; bookingNo: string; customerName: string; customerPhone?: string; pickupDate: string; returnDate: string; status: BookingStatus; items: { dress: { code: string; name: string } }[] }
interface Dashboard {
  today: string; from: string; to: string;
  cards: { pending: number; pickupsToday: number; returnsToday: number; overdueReturns: number; missedPickups: number; activeDresses: number; dressesBusyToday: number };
  range: {
    bookings: number; bookingValue: number; statusCount: Record<BookingStatus, number>; payments: PaymentSummary;
    daily: { date: string; income: number; refund: number; net: number; bookings: number }[];
    byCategory: { name: string; count: number; revenue: number }[];
    topDresses: { code: string; name: string; count: number; revenue: number }[];
    byStaff: { name: string; count: number; total: number }[];
  };
  lists: { pending: Brief[]; pickupsToday: Brief[]; returnsToday: Brief[]; overdueReturns: Brief[]; missedPickups: Brief[]; upcoming: Brief[] };
}

const SERIES = "#257de0"; // ซีรีส์เดียว: ฟ้า (validated palette slot 1)

export default function DashboardPage() {
  const t0 = today();
  const [from, setFrom] = useState(`${t0.slice(0, 8)}01`);
  const [to, setTo] = useState(t0);
  const { data: d, error } = useFetch<Dashboard>(from && to ? `/dashboard?from=${from}&to=${to}` : null);

  return (
    <>
      <PageHeader title="แดชบอร์ด">
        <Link href="/bookings/new"><Button>+ จองชุด</Button></Link>
      </PageHeader>
      <ErrorBox error={error} />
      {d && (
        <div className="space-y-6">
          <section>
            <h2 className="mb-2 text-sm font-semibold text-zinc-500">วันนี้ · {thDate(d.today, true)}</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              <Card label="นัดรับชุดวันนี้" value={d.cards.pickupsToday} />
              <Card label="ต้องคืนวันนี้" value={d.cards.returnsToday} />
              <Card label="เกินกำหนดคืน" value={d.cards.overdueReturns} alert />
              <Card label="เลยวันนัดรับ ยังไม่มารับ" value={d.cards.missedPickups} alert />
              <Card label="ชุดที่ไม่ว่างวันนี้" value={`${d.cards.dressesBusyToday} / ${d.cards.activeDresses}`} />
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <BookingList title="🌐 จองออนไลน์ รอยืนยัน" items={d.lists.pending} date="pickupDate" alert tone="violet" />
            <BookingList title="⚠️ เกินกำหนดคืน" items={d.lists.overdueReturns} date="returnDate" alert />
            <BookingList title="⚠️ เลยวันนัดรับ" items={d.lists.missedPickups} date="pickupDate" alert />
            <BookingList title="นัดรับชุดวันนี้" items={d.lists.pickupsToday} date="pickupDate" />
            <BookingList title="ต้องคืนชุดวันนี้" items={d.lists.returnsToday} date="returnDate" />
            <BookingList title="นัดรับ 7 วันข้างหน้า" items={d.lists.upcoming} date="pickupDate" />
          </div>

          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 border-t border-zinc-200 pt-5">
              <h2 className="mr-2 font-semibold">รายงานช่วงวันที่</h2>
              <input className="input w-40" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              <span className="text-sm text-zinc-500">ถึง</span>
              <input className="input w-40" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
              <Button variant="secondary" onClick={() => { setFrom(addDays(t0, -6)); setTo(t0); }}>7 วัน</Button>
              <Button variant="secondary" onClick={() => { setFrom(`${t0.slice(0, 8)}01`); setTo(t0); }}>เดือนนี้</Button>
              <Button variant="secondary" onClick={() => { setFrom(addDays(t0, -29)); setTo(t0); }}>30 วัน</Button>
            </div>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Card label="จำนวนการจอง (ไม่รวมยกเลิก)" value={d.range.bookings} />
              <Card label="มูลค่าค่าเช่า" value={baht(d.range.bookingValue)} />
              <Card label="รายรับสุทธิ" value={baht(d.range.payments.net)} />
              <Card label="เงินสด / เงินโอน" value={`${baht(d.range.payments.cash)} / ${baht(d.range.payments.transfer)}`} small />
            </div>

            <DailyChart rows={d.range.daily} />

            <div className="grid gap-5 lg:grid-cols-2">
              <BarList title="การจองตามหมวดหมู่ (จำนวนชุด)" rows={d.range.byCategory.map((c) => ({ label: c.name, value: c.count, sub: baht(c.revenue) }))} />
              <BarList title="ชุดยอดนิยม" rows={d.range.topDresses.map((c) => ({ label: `${c.code} · ${c.name}`, value: c.count, sub: baht(c.revenue) }))} />
              <BarList title="การจองตามผู้รับ order" rows={d.range.byStaff.map((c) => ({ label: c.name, value: c.count, sub: baht(c.total) }))} />
              <section className="card">
                <h3 className="mb-3 font-semibold">สถานะการจอง (สร้างในช่วงนี้)</h3>
                <ul className="space-y-2 text-sm">
                  {(Object.keys(STATUS_LABEL) as BookingStatus[]).map((s) => (
                    <li key={s} className="flex justify-between"><span>{STATUS_LABEL[s]}</span><span className="font-semibold tabular-nums">{d.range.statusCount[s] ?? 0}</span></li>
                  ))}
                </ul>
              </section>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

function Card({ label, value, alert, small }: { label: string; value: React.ReactNode; alert?: boolean; small?: boolean }) {
  const hot = alert && value !== 0;
  return (
    <div className={`card ${hot ? "border-red-200 bg-red-50" : ""}`}>
      <div className="text-xs text-zinc-500">{label}</div>
      <div className={`mt-1 font-semibold tabular-nums ${small ? "text-base" : "text-2xl"} ${hot ? "text-red-700" : ""}`}>{value}</div>
    </div>
  );
}

function BookingList({ title, items, date, alert, tone }: { title: string; items: Brief[]; date: "pickupDate" | "returnDate"; alert?: boolean; tone?: "violet" }) {
  if (alert && items.length === 0) return null;
  return (
    <section className={`card p-0 ${tone === "violet" ? "border-violet-300 ring-2 ring-violet-100" : ""}`}>
      <h3 className="border-b border-zinc-200 px-4 py-2.5 text-sm font-semibold">{title} <span className="text-zinc-400">({items.length})</span></h3>
      {items.length === 0 ? <div className="px-4 py-3 text-sm text-zinc-400">ไม่มี</div> : (
        <ul className="max-h-64 divide-y divide-zinc-100 overflow-y-auto">
          {items.map((b) => (
            <li key={b.id}>
              <Link href={`/bookings/${b.id}`} className="flex items-center justify-between gap-3 px-4 py-2 text-sm hover:bg-zinc-50">
                <div className="min-w-0">
                  <div className="font-medium">{b.customerName} <span className="text-xs font-normal text-zinc-500">{b.customerPhone}</span></div>
                  <div className="truncate text-xs text-zinc-500">{b.bookingNo} · {b.items.map((i) => i.dress.code).join(", ")}</div>
                </div>
                <span className="shrink-0 text-xs text-zinc-600">{thDate(b[date])}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** กราฟแท่งรายรับสุทธิรายวัน: ซีรีส์เดียว ไม่ต้องมี legend, hover ดูตัวเลข, มีตารางให้ดูประกอบ */
function DailyChart({ rows }: { rows: Dashboard["range"]["daily"] }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const max = Math.max(1, ...rows.map((r) => r.net));
  const h = rows[hover ?? -1];
  return (
    <section className="card">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">รายรับสุทธิรายวัน</h3>
        <button className="text-xs text-zinc-500 hover:underline" onClick={() => setTable((t) => !t)}>{table ? "ดูกราฟ" : "ดูเป็นตาราง"}</button>
      </div>
      {table ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full">
            <thead><tr><th className="th">วันที่</th><th className="th text-right">รับเงิน</th><th className="th text-right">คืนเงิน</th><th className="th text-right">สุทธิ</th><th className="th text-right">การจองใหม่</th></tr></thead>
            <tbody className="divide-y divide-zinc-100">
              {rows.map((r) => (
                <tr key={r.date}><td className="td">{thDate(r.date, true)}</td><td className="td text-right tabular-nums">{baht(r.income)}</td><td className="td text-right tabular-nums">{baht(r.refund)}</td><td className="td text-right font-semibold tabular-nums">{baht(r.net)}</td><td className="td text-right tabular-nums">{r.bookings}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          <div className="mb-1 h-5 text-xs text-zinc-600">
            {h ? <>{thDate(h.date, true)} · สุทธิ <b className="text-zinc-900">{baht(h.net)}</b> · รับ {baht(h.income)} · คืน {baht(h.refund)} · จองใหม่ {h.bookings}</> : <>สูงสุด {baht(max)}: ชี้ที่แท่งเพื่อดูตัวเลข</>}
          </div>
          <div className="relative flex h-48 items-end border-b border-zinc-300" style={{ gap: rows.length > 40 ? 1 : 2 }} onMouseLeave={() => setHover(null)}>
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-zinc-200" />
            {rows.map((r, i) => (
              <div key={r.date} className="flex h-full flex-1 cursor-default items-end" onMouseEnter={() => setHover(i)}>
                <div
                  className="w-full rounded-t"
                  style={{ height: `${(Math.max(0, r.net) / max) * 100}%`, minHeight: r.net > 0 ? 2 : 0, background: SERIES, opacity: hover === null || hover === i ? 1 : 0.45 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
            <span>{rows[0] && thDate(rows[0].date)}</span>
            <span>{rows.at(-1) && thDate(rows.at(-1)!.date)}</span>
          </div>
        </>
      )}
    </section>
  );
}

function BarList({ title, rows }: { title: string; rows: { label: string; value: number; sub: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="card">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {rows.length === 0 ? <div className="text-sm text-zinc-400">ยังไม่มีข้อมูล</div> : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.label} className="text-sm" title={`${r.label}: ${r.value} · ${r.sub}`}>
              <div className="flex justify-between gap-2"><span className="truncate">{r.label}</span><span className="shrink-0 tabular-nums text-zinc-600">{r.value} · {r.sub}</span></div>
              <div className="mt-1 h-2 rounded-full bg-zinc-100"><div className="h-2 rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: SERIES }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
