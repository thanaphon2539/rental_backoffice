"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api, fileUrl } from "@/lib/api";
import { ImageViewer } from "@/components/ImageViewer";
import { baht, METHOD_LABEL, STATUS_LABEL, thDate, thDateTime, TYPE_LABEL } from "@/lib/format";
import type { Booking, BookingStatus, PaymentType } from "@/lib/types";
import { Button, ErrorBox, Modal, PageHeader, StatusBadge, useFetch } from "@/components/ui";
import { PaymentForm } from "@/components/PaymentForm";

const ACTIONS: Record<BookingStatus, { to: BookingStatus; label: string; variant: "success" | "warning" | "danger" }[]> = {
  PENDING: [{ to: "BOOKED", label: "✓ ยืนยันการจอง", variant: "success" }, { to: "CANCELLED", label: "✕ ปฏิเสธการจอง", variant: "danger" }],
  BOOKED: [{ to: "PICKED_UP", label: "✓ ลูกค้ารับชุดแล้ว", variant: "success" }, { to: "CANCELLED", label: "ยกเลิกการจอง", variant: "danger" }],
  PICKED_UP: [{ to: "RETURNED", label: "✓ ลูกค้าคืนชุดแล้ว", variant: "success" }, { to: "BOOKED", label: "↩ ย้อนกลับเป็น จองแล้ว", variant: "warning" }],
  RETURNED: [{ to: "PICKED_UP", label: "↩ ย้อนกลับเป็น รับชุดแล้ว", variant: "warning" }],
  CANCELLED: [{ to: "BOOKED", label: "↩ กู้คืนการจอง", variant: "warning" }],
};

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: b, error, reload, setData } = useFetch<Booking>(`/bookings/${id}`);
  const [paying, setPaying] = useState<PaymentType | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  if (error) return <ErrorBox error={error} />;
  if (!b) return <div className="text-sm text-zinc-500">กำลังโหลด…</div>;

  async function setStatus(to: BookingStatus) {
    const question = b!.status === "PENDING" && to === "BOOKED" && b!.slipUrl
      ? `ตรวจสลิปแล้ว ได้รับเงินโอน ${baht(b!.slipAmount ?? 0)} จริง?\nระบบจะบันทึกเป็นรายรับเงินโอน โดยคุณเป็นผู้รับเงิน`
      : `เปลี่ยนสถานะเป็น "${STATUS_LABEL[to]}"?`;
    if (!confirm(question)) return;
    setMsg(null);
    try {
      setData(await api<Booking>(`/bookings/${b!.id}/status`, { method: "PATCH", body: { status: to } }));
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  const editable = b.status === "PENDING" || b.status === "BOOKED" || b.status === "PICKED_UP";
  const depositHeld = Math.min(b.deposit, Math.max(0, b.received - b.total)) - b.refunded;

  return (
    <>
      <PageHeader title={`การจอง ${b.bookingNo}`}>
        <StatusBadge status={b.status} />
        {editable && <Link href={`/bookings/${b.id}/edit`}><Button variant="info">✎ แก้ไข</Button></Link>}
        {ACTIONS[b.status].map((a) => <Button key={a.to} variant={a.variant} onClick={() => setStatus(a.to)}>{a.label}</Button>)}
      </PageHeader>
      <ErrorBox error={msg} />
      {b.status === "PENDING" && (
        <div className="flex flex-wrap items-center gap-4 rounded-md border border-violet-200 bg-violet-50 px-3 py-2 text-sm text-violet-800">
          {b.slipUrl && (
            <ImageViewer src={b.slipUrl} title={`สลิปจองออนไลน์ ${b.bookingNo} · ${baht(b.slipAmount ?? 0)}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl(b.slipUrl)} alt="สลิปโอนเงิน" className="h-24 w-auto rounded border border-violet-200 bg-white object-contain" />
            </ImageViewer>
          )}
          <div className="min-w-0 flex-1">
            <div className="font-semibold">🌐 ลูกค้าจองผ่านหน้าเว็บ ชุดถูกกันไว้แล้ว</div>
            {b.slipUrl
              ? <div>ลูกค้าแจ้งโอนเต็มยอด <b>{baht(b.slipAmount ?? 0)}</b>: ตรวจสลิป (คลิกรูปเพื่อดูใหญ่) แล้วกด &quot;ยืนยันการจอง&quot; ระบบจะบันทึกเป็นรายรับเงินโอนให้ (คุณเป็นผู้รับ order และผู้รับเงิน)</div>
              : <div>ไม่มีสลิป: ติดต่อลูกค้าก่อนยืนยัน</div>}
            <div className="text-xs text-violet-600">ถ้าสลิปไม่ถูกต้องกด &quot;ปฏิเสธการจอง&quot; เพื่อปล่อยชุดให้คนอื่นจอง (ถ้าลูกค้าโอนมาแล้ว ต้องโอนคืนเอง)</div>
          </div>
        </div>
      )}

      <div className="mt-3 grid gap-5 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          <section className="card grid gap-4 sm:grid-cols-2">
            <Info label="ลูกค้า">{b.customerName}<div className="text-sm text-zinc-500">{b.customerPhone}</div></Info>
            <Info label="ผู้รับ order">{b.receivedBy?.name ?? "ยังไม่มี (รอยืนยัน)"}{b.source === "ONLINE" && <span className="ml-2 text-xs text-violet-700">🌐 จองออนไลน์</span>}<div className="text-sm text-zinc-500">เมื่อ {thDateTime(b.createdAt)}</div></Info>
            <Info label="วันที่มารับ">{thDate(b.pickupDate, true)}</Info>
            <Info label="วันที่คืน">{thDate(b.returnDate, true)} <span className="text-sm text-zinc-500">({b.rentalDays} วัน)</span></Info>
            {b.note && <div className="sm:col-span-2"><Info label="หมายเหตุ">{b.note}</Info></div>}
          </section>

          <section className="card p-0">
            <h2 className="border-b border-zinc-200 px-4 py-3 font-semibold">รายการชุด</h2>
            <table className="w-full">
              <tbody className="divide-y divide-zinc-100">
                {b.items.map((i) => (
                  <tr key={i.id}>
                    <td className="td">
                      <div className="flex items-center gap-3">
                        {i.dress.imageUrl
                          ? (
                            <ImageViewer src={i.dress.imageUrl} title={`${i.dress.code} · ${i.dress.name}`} className="shrink-0">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={fileUrl(i.dress.imageUrl)} alt="" className="h-12 w-12 rounded object-cover hover:opacity-80" />
                            </ImageViewer>
                          )
                          : <div className="flex h-12 w-12 items-center justify-center rounded bg-zinc-100">👗</div>}
                        <div><div className="font-medium">{i.dress.code} · {i.dress.name}</div><div className="text-xs text-zinc-500">{i.dress.category.name}</div></div>
                      </div>
                    </td>
                    <td className="td text-right tabular-nums">{baht(i.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card p-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3">
              <h2 className="font-semibold">การชำระเงิน</h2>
              {b.status !== "CANCELLED" && (
                <div className="flex gap-2">
                  <Button variant="success" onClick={() => setPaying("RENTAL")}>+ รับเงิน</Button>
                  {depositHeld > 0 && <Button variant="warning" onClick={() => setPaying("REFUND")}>↩ คืนมัดจำ</Button>}
                </div>
              )}
            </div>
            {b.payments.length === 0 ? <div className="p-4 text-sm text-zinc-500">ยังไม่มีการชำระเงิน</div> : (
              <table className="w-full">
                <thead className="bg-zinc-50"><tr><th className="th">เวลา</th><th className="th">ประเภท</th><th className="th">ช่องทาง</th><th className="th">ผู้รับเงิน</th><th className="th text-right">จำนวน</th></tr></thead>
                <tbody className="divide-y divide-zinc-100">
                  {b.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="td whitespace-nowrap">{thDateTime(p.paidAt)}{p.note && <div className="text-xs text-zinc-500">{p.note}</div>}</td>
                      <td className="td">{TYPE_LABEL[p.type]}</td>
                      <td className="td">
                        {METHOD_LABEL[p.method]}
                        {p.cashReceived != null && <div className="text-xs text-zinc-500">รับมา {baht(p.cashReceived)} · ทอน {baht(p.change ?? 0)}</div>}
                        {p.slipUrl && <ImageViewer src={p.slipUrl} title={`สลิป ${b.bookingNo} · ${baht(p.amount)} · ${p.receivedBy.name}`} className="ml-2 text-xs font-medium text-blue-700 hover:underline">🧾 ดูสลิป</ImageViewer>}
                      </td>
                      <td className="td">{p.receivedBy.name}</td>
                      <td className={`td text-right tabular-nums ${p.type === "REFUND" ? "text-red-600" : ""}`}>{p.type === "REFUND" ? "−" : ""}{baht(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <aside className="card h-fit space-y-2 text-sm">
          <h2 className="mb-2 font-semibold">ยอดเงิน</h2>
          <Line label="ค่าเช่า">{baht(b.subtotal)}</Line>
          {b.discount > 0 && <Line label="ส่วนลด">−{baht(b.discount)}</Line>}
          <Line label="ค่าเช่าสุทธิ">{baht(b.total)}</Line>
          <Line label="มัดจำ">{baht(b.deposit)}</Line>
          <div className="border-t border-zinc-200 pt-2"><Line label={<b>ยอดที่ต้องชำระ</b>}><b>{baht(b.due)}</b></Line></div>
          <Line label="ชำระแล้ว">{baht(b.received)}</Line>
          {b.refunded > 0 && <Line label="คืนเงินแล้ว">−{baht(b.refunded)}</Line>}
          <div className={`rounded-md p-3 ${b.balance > 0 ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
            <Line label={<b>{b.balance > 0 ? "ค้างชำระ" : "ชำระครบแล้ว"}</b>}><b className="text-lg">{baht(Math.max(0, b.balance))}</b></Line>
          </div>
          {depositHeld > 0 && <div className="text-xs text-zinc-500">ถือมัดจำลูกค้าอยู่ {baht(depositHeld)}: คืนเมื่อลูกค้าคืนชุด</div>}
        </aside>
      </div>

      {paying && (
        <Modal title={paying === "REFUND" ? "คืนมัดจำ" : "รับเงิน"} onClose={() => setPaying(null)}>
          <PaymentForm
            bookingId={b.id}
            defaultType={paying}
            defaultAmount={paying === "REFUND" ? depositHeld : b.balance}
            onDone={() => { setPaying(null); reload(); }}
          />
        </Modal>
      )}
    </>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><div className="text-xs font-medium text-zinc-500">{label}</div><div className="mt-0.5">{children}</div></div>;
}
function Line({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return <div className="flex items-center justify-between"><span>{label}</span><span className="tabular-nums">{children}</span></div>;
}
