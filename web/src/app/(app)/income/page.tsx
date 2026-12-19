"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { ImageViewer } from "@/components/ImageViewer";
import { addDays, baht, METHOD_LABEL, thDate, thDateTime, today, TYPE_LABEL } from "@/lib/format";
import type { Payment, PaymentSummary } from "@/lib/types";
import { useUser } from "@/components/auth";
import { Button, Empty, ErrorBox, Modal, PageHeader, useFetch } from "@/components/ui";
import { PaymentForm } from "@/components/PaymentForm";

interface Ledger {
  from: string; to: string; summary: PaymentSummary;
  byDay: { date: string; income: number; cash: number; transfer: number; refund: number; net: number; count: number }[];
  items: Payment[];
}

export default function IncomePage() {
  const me = useUser();
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [method, setMethod] = useState("");
  const [adding, setAdding] = useState(false);
  const q = new URLSearchParams(Object.entries({ from, to, method }).filter(([, v]) => v)).toString();
  const { data, error, reload } = useFetch<Ledger>(from && to ? `/payments?${q}` : null);
  const s = data?.summary;

  const quick = (f: string, t: string) => { setFrom(f); setTo(t); };
  const t0 = today();

  async function remove(p: Payment) {
    if (!confirm(`ลบรายการ ${baht(p.amount)} (${p.receivedBy.name})?`)) return;
    try { await api(`/payments/${p.id}`, { method: "DELETE" }); reload(); } catch (e) { alert((e as Error).message); }
  }

  return (
    <>
      <PageHeader title="บัญชีรายรับ">
        <Button variant="success" onClick={() => setAdding(true)}>+ รายรับอื่นๆ</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className="input w-40" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <span className="text-sm text-zinc-500">ถึง</span>
        <input className="input w-40" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        <Button variant="secondary" onClick={() => quick(t0, t0)}>วันนี้</Button>
        <Button variant="secondary" onClick={() => quick(addDays(t0, -1), addDays(t0, -1))}>เมื่อวาน</Button>
        <Button variant="secondary" onClick={() => quick(`${t0.slice(0, 8)}01`, t0)}>เดือนนี้</Button>
        <select className="input w-36" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="">ทุกช่องทาง</option><option value="CASH">เงินสด</option><option value="TRANSFER">เงินโอน</option>
        </select>
      </div>
      <ErrorBox error={error} />

      {s && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Stat label="รับเงินรวม" value={s.income} />
          <Stat label="เงินสด" value={s.cash} />
          <Stat label="เงินโอน" value={s.transfer} />
          <Stat label="คืนเงิน" value={s.refund} negative />
          <Stat label="รายรับสุทธิ" value={s.net} strong />
          <Stat label="เงินสดในลิ้นชัก" value={s.cashInDrawer} hint="รับเงินสด − คืนเงินสด" />
        </div>
      )}

      {s && s.byStaff.length > 0 && (
        <div className="mb-5 grid gap-5 lg:grid-cols-2">
          <section className="card overflow-x-auto p-0">
            <h2 className="border-b border-zinc-200 px-4 py-3 font-semibold">สรุปตามผู้รับเงิน</h2>
            <table className="w-full">
              <thead className="bg-zinc-50"><tr><th className="th">ผู้รับเงิน</th><th className="th text-right">เงินสด</th><th className="th text-right">เงินโอน</th><th className="th text-right">คืนเงิน</th><th className="th text-right">สุทธิ</th></tr></thead>
              <tbody className="divide-y divide-zinc-100">
                {s.byStaff.map((r) => (
                  <tr key={r.id}>
                    <td className="td font-medium">{r.name} <span className="text-xs text-zinc-500">({r.count} รายการ)</span></td>
                    <td className="td text-right tabular-nums">{baht(r.cash)}</td>
                    <td className="td text-right tabular-nums">{baht(r.transfer)}</td>
                    <td className="td text-right tabular-nums">{baht(r.refund)}</td>
                    <td className="td text-right font-semibold tabular-nums">{baht(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          {data.byDay.length > 1 && (
            <section className="card overflow-x-auto p-0">
              <h2 className="border-b border-zinc-200 px-4 py-3 font-semibold">สรุปรายวัน</h2>
              <table className="w-full">
                <thead className="bg-zinc-50"><tr><th className="th">วันที่</th><th className="th text-right">เงินสด</th><th className="th text-right">เงินโอน</th><th className="th text-right">คืนเงิน</th><th className="th text-right">สุทธิ</th></tr></thead>
                <tbody className="divide-y divide-zinc-100">
                  {data.byDay.map((d) => (
                    <tr key={d.date} className="cursor-pointer hover:bg-zinc-50" onClick={() => quick(d.date, d.date)}>
                      <td className="td">{thDate(d.date, true)}</td>
                      <td className="td text-right tabular-nums">{baht(d.cash)}</td>
                      <td className="td text-right tabular-nums">{baht(d.transfer)}</td>
                      <td className="td text-right tabular-nums">{baht(d.refund)}</td>
                      <td className="td text-right font-semibold tabular-nums">{baht(d.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      )}

      <section className="card overflow-x-auto p-0">
        <h2 className="border-b border-zinc-200 px-4 py-3 font-semibold">รายการรับ-จ่าย</h2>
        <table className="w-full">
          <thead className="bg-zinc-50">
            <tr><th className="th">เวลา</th><th className="th">การจอง</th><th className="th">ประเภท</th><th className="th">ช่องทาง</th><th className="th">ผู้รับเงิน</th><th className="th text-right">จำนวน</th><th className="th"></th></tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {data?.items.map((p) => (
              <tr key={p.id}>
                <td className="td whitespace-nowrap">{thDateTime(p.paidAt)}</td>
                <td className="td">
                  {p.booking ? <Link className="text-rose-700 hover:underline" href={`/bookings/${p.booking.id}`}>{p.booking.bookingNo}</Link> : "-"}
                  <div className="text-xs text-zinc-500">{p.booking?.customerName}{p.note ? ` · ${p.note}` : ""}</div>
                </td>
                <td className="td">{TYPE_LABEL[p.type]}</td>
                <td className="td whitespace-nowrap">
                  {METHOD_LABEL[p.method]}
                  {p.cashReceived != null && <div className="text-xs text-zinc-500">รับมา {baht(p.cashReceived)} · ทอน {baht(p.change ?? 0)}</div>}
                        {p.slipUrl && <ImageViewer src={p.slipUrl} title={`สลิป ${p.booking?.bookingNo ?? "รายรับอื่นๆ"} · ${baht(p.amount)} · ${p.receivedBy.name}`} className="ml-2 text-xs font-medium text-blue-700 hover:underline">🧾 ดูสลิป</ImageViewer>}
                </td>
                <td className="td">{p.receivedBy.name}</td>
                <td className={`td text-right tabular-nums ${p.type === "REFUND" ? "text-red-600" : ""}`}>{p.type === "REFUND" ? "−" : ""}{baht(p.amount)}</td>
                <td className="td text-right">{me.role === "ADMIN" && <Button variant="danger-soft" className="px-2 py-1 text-xs" onClick={() => remove(p)}>ลบ</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data?.items.length === 0 && <Empty>ไม่มีรายการในช่วงนี้</Empty>}
      </section>

      {adding && (
        <Modal title="บันทึกรายรับอื่นๆ (ไม่ผูกกับการจอง)" onClose={() => setAdding(false)}>
          <PaymentForm onDone={() => { setAdding(false); reload(); }} />
        </Modal>
      )}
    </>
  );
}

function Stat({ label, value, strong, negative, hint }: { label: string; value: number; strong?: boolean; negative?: boolean; hint?: string }) {
  return (
    <div className={`card ${strong ? "border-rose-200 bg-rose-50" : ""}`}>
      <div className="text-xs text-zinc-500">{label}</div>
      <div className={`mt-1 text-xl font-semibold tabular-nums ${negative && value > 0 ? "text-red-600" : ""}`}>{negative && value > 0 ? "−" : ""}{baht(value)}</div>
      {hint && <div className="text-[11px] text-zinc-400">{hint}</div>}
    </div>
  );
}
