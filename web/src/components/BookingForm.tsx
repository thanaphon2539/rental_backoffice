"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, fileUrl } from "@/lib/api";
import { addDays, baht, dateOnly, priceForDays, rentalDays, thDate, today } from "@/lib/format";
import type { Booking, Category, Dress } from "@/lib/types";
import { useUser } from "./auth";
import { Button, ErrorBox, useFetch } from "./ui";
import { ImageViewer } from "./ImageViewer";
import { StaffSelect } from "./StaffSelect";
import { emptyPayment, PaymentFields, paymentBody, paymentError, type PaymentDraft } from "./PaymentFields";

type Item = { dressId: number; price: number | null }; // price null = คิดอัตโนมัติตามจำนวนวัน
/** รับเงินตอนจอง: เต็มจำนวน (ค่าเช่า+มัดจำ) / บางส่วน / ยังไม่รับ */
type PayMode = "FULL" | "PARTIAL" | "NONE";
const PAY_MODES: { key: PayMode; label: string }[] = [
  { key: "FULL", label: "ชำระเต็ม" }, { key: "PARTIAL", label: "ชำระบางส่วน" }, { key: "NONE", label: "ยังไม่ชำระ" },
];

/** ฟอร์มจอง/แก้ไขการจอง: เลือกวันรับ-วันคืน แล้วระบบแสดงเฉพาะชุดที่ว่างให้เลือก */
export function BookingForm({ booking, initial }: { booking?: Booking; initial?: { dressId?: number; pickup?: string } }) {
  const me = useUser();
  const router = useRouter();
  const [customerName, setCustomerName] = useState(booking?.customerName ?? "");
  const [customerPhone, setCustomerPhone] = useState(booking?.customerPhone ?? "");
  const [note, setNote] = useState(booking?.note ?? "");
  const [pickupDate, setPickupDate] = useState(booking ? dateOnly(booking.pickupDate) : initial?.pickup ?? today());
  const [returnDate, setReturnDate] = useState(booking ? dateOnly(booking.returnDate) : addDays(initial?.pickup ?? today(), 1));
  const [receivedByChoice, setReceivedById] = useState<number | null>(booking?.receivedBy?.id ?? null);
  const receivedById = receivedByChoice ?? me.id;
  const [items, setItems] = useState<Item[]>(() => {
    if (!booking) return initial?.dressId ? [{ dressId: initial.dressId, price: null }] : [];
    return booking.items.map((i) => ({ dressId: i.dressId, price: i.price === priceForDays(i.dress, booking.rentalDays) ? null : i.price }));
  });
  const [deposit, setDeposit] = useState<number | null>(booking?.deposit ?? null); // null = รวมมัดจำของชุด
  const [discount, setDiscount] = useState(booking?.discount ?? 0);
  const [payMode, setPayMode] = useState<PayMode>("FULL");
  const [payDraft, setPayDraft] = useState<PaymentDraft>(emptyPayment());
  const [payReceiverChoice, setPayReceiverId] = useState<number | null>(null); // null = คนเดียวกับผู้รับ order
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const datesValid = !!pickupDate && !!returnDate && returnDate >= pickupDate;
  const q = new URLSearchParams({ active: "true", from: pickupDate, to: returnDate, ...(booking ? { excludeBookingId: String(booking.id) } : {}) });
  const { data: dresses, loading } = useFetch<Dress[]>(datesValid ? `/dresses?${q}` : null);
  const { data: categories } = useFetch<Category[]>("/categories");

  const days = datesValid ? rentalDays(pickupDate, returnDate) : 1;
  const byId = useMemo(() => new Map((dresses ?? []).map((d) => [d.id, d])), [dresses]);
  const lines = items.map((i) => {
    const d = byId.get(i.dressId) ?? booking?.items.find((x) => x.dressId === i.dressId)?.dress;
    return { ...i, dress: d, effective: i.price ?? (d ? priceForDays(d, days) : 0) };
  });
  const subtotal = lines.reduce((s, l) => s + l.effective, 0);
  const autoDeposit = lines.reduce((s, l) => s + (l.dress?.deposit ?? 0), 0);
  const depositValue = deposit ?? autoDeposit;
  const total = subtotal - discount;
  const unavailable = lines.filter((l) => l.dress && l.dress.available === false);
  const due = total + depositValue;
  const takePayment = !booking && payMode !== "NONE" && due > 0;
  const payment: PaymentDraft = payMode === "FULL" ? { ...payDraft, amount: String(due) } : payDraft;
  const payReceiverId = payReceiverChoice ?? receivedById;

  const shown = (dresses ?? []).filter(
    (d) => (!categoryId || d.categoryId === Number(categoryId)) &&
      (!search || `${d.code} ${d.name}`.toLowerCase().includes(search.toLowerCase())),
  );

  const toggle = (d: Dress) =>
    setItems((cur) => (cur.some((i) => i.dressId === d.id) ? cur.filter((i) => i.dressId !== d.id) : [...cur, { dressId: d.id, price: null }]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!items.length) return setError("กรุณาเลือกชุดอย่างน้อย 1 ชุด");
    if (takePayment) {
      const err = paymentError(payment, { max: due });
      if (err) return setError(err);
    }
    setBusy(true);
    setError(null);
    const body = {
      customerName, customerPhone: customerPhone || undefined, note: note || undefined,
      pickupDate, returnDate, receivedById, discount,
      deposit: deposit ?? undefined,
      items: items.map((i) => ({ dressId: i.dressId, price: i.price ?? undefined })),
      ...(takePayment ? { payment: { ...paymentBody(payment), receivedById: payReceiverId } } : {}),
    };
    try {
      const saved = booking
        ? await api<Booking>(`/bookings/${booking.id}`, { method: "PATCH", body })
        : await api<Booking>("/bookings", { body });
      router.push(`/bookings/${saved.id}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <section className="card space-y-3">
          <h2 className="font-semibold">1. วันที่เช่า</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label">วันที่มารับ *</label>
              <input className="input" type="date" required value={pickupDate}
                onChange={(e) => { const v = e.target.value; setPickupDate(v); if (v && returnDate < v) setReturnDate(addDays(v, 1)); }} />
            </div>
            <div>
              <label className="label">วันที่คืน *</label>
              <input className="input" type="date" required min={pickupDate} value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
            </div>
            <div>
              <span className="label">ระยะเวลา</span>
              <div className="flex gap-1">
                {[1, 2, 3].map((n) => (
                  <button key={n} type="button" onClick={() => setReturnDate(addDays(pickupDate, n))}
                    className={`flex-1 rounded-md border px-2 py-2 text-sm ${datesValid && days === n ? "border-rose-500 bg-rose-50 font-semibold text-rose-700" : "border-zinc-300 bg-white"}`}>
                    {n} วัน
                  </button>
                ))}
              </div>
            </div>
          </div>
          {!datesValid && <ErrorBox error="วันที่คืนต้องไม่ก่อนวันที่มารับ" />}
        </section>

        <section className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">2. เลือกชุด <span className="text-sm font-normal text-zinc-500">(แสดงสถานะว่างของช่วง {thDate(pickupDate)} – {thDate(returnDate)})</span></h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <input className="input max-w-60" placeholder="ค้นหารหัส / ชื่อชุด" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="input max-w-48" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">ทุกหมวดหมู่</option>
              {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {loading && !dresses && <div className="text-sm text-zinc-500">กำลังตรวจสอบชุดว่าง…</div>}
          <div className="grid max-h-[480px] gap-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((d) => {
              const selected = items.some((i) => i.dressId === d.id);
              const busyDress = !d.available;
              return (
                <div key={d.id}
                  className={`flex gap-3 rounded-lg border p-2 text-sm transition ${selected ? (busyDress ? "border-red-400 bg-red-50" : "border-rose-500 bg-rose-50 ring-1 ring-rose-500") : busyDress ? "border-zinc-200 bg-zinc-50" : "border-zinc-200 bg-white hover:border-rose-300"}`}>
                  {d.imageUrl ? (
                    <ImageViewer src={d.imageUrl} title={`${d.code} · ${d.name}`} className="shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={fileUrl(d.imageUrl)} alt="" className={`h-14 w-14 rounded object-cover hover:opacity-80 ${busyDress && !selected ? "opacity-60" : ""}`} />
                    </ImageViewer>
                  ) : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded bg-zinc-100">👗</div>}
                  <button type="button" disabled={busyDress && !selected} onClick={() => toggle(d)}
                    className={`min-w-0 flex-1 text-left ${busyDress && !selected ? "cursor-not-allowed opacity-60" : ""}`}>
                    <div className="truncate font-medium">{selected ? "✓ " : ""}{d.code} · {d.name}</div>
                    <div className="text-xs text-zinc-500">{d.category.name}{d.size ? ` · ${d.size}` : ""}</div>
                    {busyDress
                      ? <div className="text-xs font-medium text-red-600">ไม่ว่าง: {d.conflicts?.map((c) => c.bookingNo).join(", ")}</div>
                      : <div className="text-xs text-emerald-700">ว่าง · {baht(priceForDays(d, days))}</div>}
                  </button>
                </div>
              );
            })}
          </div>
          {dresses && shown.length === 0 && <div className="text-sm text-zinc-500">ไม่พบชุด</div>}
        </section>

        <section className="card space-y-3">
          <h2 className="font-semibold">3. ข้อมูลลูกค้า</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">ชื่อลูกค้า *</label><input className="input" required value={customerName} onChange={(e) => setCustomerName(e.target.value)} /></div>
            <div><label className="label">เบอร์โทร</label><input className="input" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} /></div>
          </div>
          <div><label className="label">หมายเหตุ</label><textarea className="input" rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        </section>
      </div>

      <aside className="card h-fit space-y-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto">
        <h2 className="font-semibold">สรุปการจอง</h2>
        <div className="text-sm text-zinc-600">
          {thDate(pickupDate, true)} → {thDate(returnDate, true)} · <b>{days} วัน</b>
        </div>
        {lines.length === 0 && <div className="text-sm text-zinc-500">ยังไม่ได้เลือกชุด</div>}
        <ul className="space-y-2">
          {lines.map((l) => (
            <li key={l.dressId} className="flex items-center gap-2 text-sm">
              <div className="min-w-0 flex-1">
                <div className="truncate">{l.dress ? `${l.dress.code} · ${l.dress.name}` : `ชุด #${l.dressId}`}</div>
                {l.dress?.available === false && <div className="text-xs text-red-600">ชุดไม่ว่างในช่วงนี้</div>}
                {l.price !== null && <button type="button" className="text-xs text-rose-600 hover:underline" onClick={() => setItems(items.map((i) => i.dressId === l.dressId ? { ...i, price: null } : i))}>ใช้ราคาอัตโนมัติ</button>}
              </div>
              <input className="input w-24 py-1 text-right" type="number" min={0} value={l.effective}
                onChange={(e) => setItems(items.map((i) => i.dressId === l.dressId ? { ...i, price: Number(e.target.value) } : i))} />
              <button type="button" className="text-zinc-400 hover:text-red-600" onClick={() => setItems(items.filter((i) => i.dressId !== l.dressId))} aria-label="เอาออก">✕</button>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-zinc-200 pt-3 text-sm">
          <Row label="ค่าเช่า">{baht(subtotal)}</Row>
          <Row label="ส่วนลด">
            <input className="input w-24 py-1 text-right" type="number" min={0} value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
          </Row>
          <Row label="ค่าเช่าสุทธิ"><b>{baht(total)}</b></Row>
          <Row label={<>มัดจำ {deposit !== null && <button type="button" className="text-xs text-rose-600 hover:underline" onClick={() => setDeposit(null)}>(อัตโนมัติ)</button>}</>}>
            <input className="input w-24 py-1 text-right" type="number" min={0} value={depositValue} onChange={(e) => setDeposit(Number(e.target.value))} />
          </Row>
          <Row label="ยอดที่ต้องชำระ"><b className="text-lg text-rose-700">{baht(total + depositValue)}</b></Row>
        </div>
        <div>
          <label className="label" htmlFor="order-staff">ผู้รับ order *</label>
          <StaffSelect id="order-staff" value={receivedById} onChange={setReceivedById} />
        </div>

        {!booking && due > 0 && (
          <section className="space-y-3 border-t border-zinc-200 pt-4">
            <h3 className="font-semibold">รับชำระเงิน</h3>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-100 p-1">
              {PAY_MODES.map((m) => (
                <button type="button" key={m.key}
                  onClick={() => {
                    setPayMode(m.key);
                    if (m.key === "PARTIAL" && !payDraft.amount) setPayDraft({ ...payDraft, amount: String(total || depositValue) });
                  }}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium ${payMode === m.key ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"}`}>
                  {m.label}
                </button>
              ))}
            </div>
            {payMode === "NONE" ? (
              <p className="text-xs text-zinc-500">บันทึกการจองโดยยังไม่รับเงิน รับเงินภายหลังได้ที่หน้ารายละเอียดการจอง</p>
            ) : (
              <>
                {payMode === "PARTIAL" && (
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <button type="button" className="rounded-full border border-zinc-300 bg-white px-2.5 py-1 hover:bg-zinc-100" onClick={() => setPayDraft({ ...payDraft, amount: String(total) })}>เฉพาะค่าเช่า {baht(total)}</button>
                    {depositValue > 0 && <button type="button" className="rounded-full border border-zinc-300 bg-white px-2.5 py-1 hover:bg-zinc-100" onClick={() => setPayDraft({ ...payDraft, amount: String(depositValue) })}>เฉพาะมัดจำ {baht(depositValue)}</button>}
                  </div>
                )}
                <PaymentFields value={payment} onChange={(d) => setPayDraft(payMode === "FULL" ? { ...d, amount: payDraft.amount } : d)} amountReadOnly={payMode === "FULL"} />
                <div>
                  <label className="label" htmlFor="pay-staff">ผู้รับเงิน</label>
                  <StaffSelect id="pay-staff" value={payReceiverId} onChange={setPayReceiverId} />
                </div>
                {payMode === "PARTIAL" && Number(payment.amount) > 0 && Number(payment.amount) < due && (
                  <div className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">คงค้างชำระ {baht(due - Number(payment.amount))}</div>
                )}
              </>
            )}
          </section>
        )}

        <ErrorBox error={error} />
        <Button variant="success" className="w-full" disabled={busy || !datesValid || unavailable.length > 0 || items.length === 0}>
          {busy ? "กำลังบันทึก…" : booking ? "บันทึกการแก้ไข" : takePayment ? `ยืนยันการจอง + รับเงิน ${baht(Number(payment.amount) || 0)}` : "ยืนยันการจอง"}
        </Button>
      </aside>
    </form>
  );
}

function Row({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return <div className="flex items-center justify-between gap-2"><span className="text-zinc-600">{label}</span><span className="tabular-nums">{children}</span></div>;
}
