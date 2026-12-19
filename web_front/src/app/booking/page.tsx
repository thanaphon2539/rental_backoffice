"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, fileUrl, uploadSlip } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { addDays, baht, MAX_ADVANCE_DAYS, priceForDays, rentalDays, thDate, today } from "@/lib/format";
import type { Dress, PublicBooking, ShopInfo } from "@/lib/types";
import { Button, DressImage, ErrorBox, useFetch } from "@/components/ui";

/**
 * หน้ายืนยันการจอง: ตรวจชุดที่เลือกว่ายังว่าง กรอกชื่อ-เบอร์ โอนเงินเต็มยอดแล้วแนบสลิป
 * แล้วส่งการจอง (เข้าสถานะ "รอร้านยืนยัน" ร้านตรวจสลิปแล้วกดยืนยันในหลังร้าน)
 */
export default function BookingPage() {
  const router = useRouter();
  const { cart, ready, setDates, remove, clear } = useCart();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** สลิปที่อัปโหลดแล้ว และยอดรวมตอนที่แนบ (ถ้ายอดเปลี่ยนต้องแนบใหม่) */
  const [slip, setSlip] = useState<{ url: string; amount: number; preview: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const { data: shop } = useFetch<ShopInfo>("/public/shop");
  const t0 = today();

  const pickup = cart.pickup && cart.pickup >= t0 ? cart.pickup : null;
  const ret = pickup && cart.ret && cart.ret >= pickup ? cart.ret : null;
  const days = pickup && ret ? rentalDays(pickup, ret) : null;

  // โหลดชุดทั้งหมดพร้อมสถานะว่างในช่วงที่เลือก แล้วกรองเฉพาะที่อยู่ในรายการ
  const { data: all, error: loadError } = useFetch<Dress[]>(
    ready && cart.dressIds.length ? `/public/dresses${days ? `?from=${pickup}&to=${ret}` : ""}` : null,
  );
  const selected = all?.filter((d) => cart.dressIds.includes(d.id)) ?? [];
  const missing = all ? cart.dressIds.filter((id) => !all.some((d) => d.id === id)) : [];
  const unavailable = selected.filter((d) => d.available === false);
  const subtotal = days ? selected.reduce((s, d) => s + priceForDays(d, days), 0) : 0;
  const deposit = selected.reduce((s, d) => s + d.deposit, 0);
  const due = subtotal + deposit;
  const slipValid = !!slip && slip.amount === due;
  const canSubmit = !!days && selected.length > 0 && unavailable.length === 0 && slipValid && !busy && !uploading;

  async function onSlip(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const url = await uploadSlip(file);
      setSlip({ url, amount: due, preview: URL.createObjectURL(file) });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setError(null);
    setBusy(true);
    try {
      const booking = await api<PublicBooking>("/public/bookings", {
        customerName: name, customerPhone: phone.replace(/[\s-]/g, ""), note: note || undefined,
        pickupDate: pickup, returnDate: ret, dressIds: selected.map((d) => d.id), slipUrl: slip!.url,
      });
      sessionStorage.setItem("lastBooking", JSON.stringify(booking));
      clear();
      router.push("/booking/success");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  if (!ready) return null;
  if (cart.dressIds.length === 0) {
    return (
      <div className="py-16 text-center">
        <div className="text-5xl">🛍️</div>
        <p className="mt-3 text-zinc-600">ยังไม่ได้เลือกชุด</p>
        <Link href="/" className="mt-4 inline-block rounded-full bg-rose-600 px-5 py-2 text-sm font-medium text-white hover:bg-rose-700">เลือกชุด</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-5">
        <h1 className="text-2xl font-bold">ยืนยันการจอง</h1>

        <section className="card">
          <h2 className="mb-3 font-semibold">1. วันที่เช่า</h2>
          <div className="flex flex-wrap items-end gap-3">
            <label className="w-full sm:w-44">
              <span className="label">วันที่มารับชุด</span>
              <input type="date" required className="input" min={t0} max={addDays(t0, MAX_ADVANCE_DAYS)} value={pickup ?? ""}
                onChange={(e) => { const p = e.target.value || null; setDates(p, p && ret && ret >= p ? ret : p ? addDays(p, 1) : null); }} />
            </label>
            <label className="w-full sm:w-44">
              <span className="label">วันที่คืนชุด</span>
              <input type="date" required className="input" min={pickup ?? t0} value={ret ?? ""} disabled={!pickup}
                onChange={(e) => setDates(pickup, e.target.value || null)} />
            </label>
            {days && <div className="pb-2 text-sm text-zinc-700">เช่า <b>{days} วัน</b></div>}
          </div>
          <p className="mt-2 text-xs text-zinc-500">วันรับและวันคืนนับเป็นวันที่ชุดไม่ว่างด้วย (ร้านใช้เวลาซักรีด)</p>
        </section>

        <section className="card">
          <h2 className="mb-3 font-semibold">2. ชุดที่เลือก ({cart.dressIds.length})</h2>
          <ErrorBox error={loadError} />
          {!all && !loadError && <div className="text-sm text-zinc-500">กำลังตรวจสอบวันว่าง…</div>}
          <ul className="divide-y divide-zinc-100">
            {selected.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3">
                <DressImage src={fileUrl(d.imageUrl)} alt={d.name} className="h-20 w-16 shrink-0 rounded-lg text-3xl" />
                <div className="min-w-0 flex-1">
                  <Link href={`/dresses/${d.id}`} className="font-medium hover:underline">{d.name}</Link>
                  <div className="text-xs text-zinc-500">{d.code} · {d.category.name}{d.size ? ` · ไซซ์ ${d.size}` : ""}</div>
                  {d.available === false && <div className="mt-1 text-xs font-medium text-red-600">ไม่ว่างในช่วงวันที่เลือก: เปลี่ยนวันหรือนำออก</div>}
                  {d.available === true && <div className="mt-1 text-xs text-emerald-700">✓ ว่าง</div>}
                </div>
                <div className="text-right text-sm">
                  <div className="font-semibold tabular-nums">{days ? baht(priceForDays(d, days)) : "-"}</div>
                  <button type="button" className="mt-1 text-xs text-red-600 hover:underline" onClick={() => remove(d.id)}>นำออก</button>
                </div>
              </li>
            ))}
          </ul>
          {missing.length > 0 && (
            <div className="mt-2 flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-600">
              มี {missing.length} ชุดที่ไม่เปิดให้เช่าแล้ว
              <button type="button" className="text-red-600 hover:underline" onClick={() => missing.forEach(remove)}>นำออก</button>
            </div>
          )}
          <Link href="/" className="mt-3 inline-block text-sm text-rose-700 hover:underline">+ เลือกชุดเพิ่ม</Link>
        </section>

        <section className="card space-y-3">
          <h2 className="font-semibold">3. ข้อมูลผู้จอง</h2>
          <label className="block">
            <span className="label">ชื่อ-นามสกุล *</span>
            <input className="input" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="block">
            <span className="label">เบอร์โทรศัพท์ *</span>
            <input className="input" required inputMode="tel" pattern="0[0-9\s\-]{8,11}" placeholder="08xxxxxxxx" value={phone}
              onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
            <span className="mt-1 block text-xs text-zinc-500">ร้านจะโทรยืนยัน และใช้คู่กับเลขที่การจองเพื่อเช็กสถานะ</span>
          </label>
          <label className="block">
            <span className="label">หมายเหตุ</span>
            <textarea className="input" rows={2} maxLength={500} placeholder="เช่น LINE ID, เวลาที่สะดวกมารับ" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </section>

        <section className="card space-y-4">
          <h2 className="font-semibold">4. โอนเงินและแนบสลิป</h2>
          <div className="flex flex-col gap-4 rounded-xl bg-rose-50 p-4 sm:flex-row">
            {shop?.qrImage && (
              <div className="shrink-0 text-center sm:w-48">
                <a href={shop.qrImage} target="_blank" rel="noreferrer" title="เปิดรูปใหญ่">
                  {/* eslint-disable-next-line @next/next/no-img-element -- รูปคงที่จาก public */}
                  <img src={shop.qrImage} alt="QR พร้อมเพย์สำหรับโอนเงินให้ร้าน" className="mx-auto w-full max-w-56 rounded-lg shadow-sm" />
                </a>
                <a href={shop.qrImage} download="qr-โอนเงินร้านเช่าชุด.png" className="mt-2 inline-block text-xs font-medium text-rose-700 hover:underline">⬇ บันทึกรูป QR</a>
              </div>
            )}
            <div className="min-w-0 flex-1">
            <div className="text-sm text-zinc-600">โอนเต็มยอด (ค่าเช่า + มัดจำ)</div>
            <div className="text-2xl font-bold text-rose-700 tabular-nums">{days && selected.length ? baht(due) : "-"}</div>
            {shop && (shop.accountNo || shop.promptPay) ? (
              <dl className="mt-3 space-y-1 text-sm">
                {shop.accountNo && (
                  <>
                    <div><dt className="inline text-zinc-500">ธนาคาร: </dt><dd className="inline font-medium">{shop.bankName}</dd></div>
                    <div className="flex flex-wrap items-center gap-2">
                      <dt className="text-zinc-500">เลขบัญชี:</dt>
                      <dd className="font-mono text-base font-semibold tracking-wide">{shop.accountNo}</dd>
                      <button type="button" className="text-xs text-rose-700 hover:underline" onClick={() => navigator.clipboard?.writeText(shop.accountNo.replace(/\D/g, ""))}>คัดลอก</button>
                    </div>
                    <div><dt className="inline text-zinc-500">ชื่อบัญชี: </dt><dd className="inline font-medium">{shop.accountName}</dd></div>
                  </>
                )}
                {shop.promptPay && <div><dt className="inline text-zinc-500">พร้อมเพย์: </dt><dd className="inline font-mono font-semibold">{shop.promptPay}</dd></div>}
              </dl>
            ) : !shop?.qrImage && (
              <p className="mt-2 text-sm text-zinc-600">ติดต่อร้านเพื่อขอเลขบัญชีสำหรับโอน</p>
            )}
            {shop?.qrImage && <p className="mt-3 text-xs text-zinc-500">📱 บนมือถือ: กด &quot;บันทึกรูป QR&quot; แล้วเปิดแอปธนาคาร เลือกสแกนจากรูปในเครื่อง</p>}
            </div>
          </div>

          <div>
            <span className="label">สลิปโอนเงิน *</span>
            {slip && (
              <div className="mb-3 flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- รูป preview จากเครื่องลูกค้า */}
                <img src={slip.preview} alt="สลิปที่แนบ" className="h-40 w-auto rounded-lg border border-zinc-200 object-contain" />
                <div className="text-sm">
                  {slipValid
                    ? <div className="font-medium text-emerald-700">✓ แนบสลิปแล้ว</div>
                    : <div className="font-medium text-red-600">ยอดรวมเปลี่ยนจาก {baht(slip.amount)} เป็น {baht(due)}: กรุณาโอนส่วนต่างหรือแนบสลิปใหม่ที่ตรงกับยอดรวม</div>}
                </div>
              </div>
            )}
            <label className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium ${uploading || !days || !selected.length ? "pointer-events-none opacity-50" : "border-rose-300 bg-white text-rose-700 hover:bg-rose-50"}`}>
              {uploading ? "กำลังอัปโหลด…" : slip ? "เปลี่ยนสลิป" : "📎 แนบสลิป"}
              <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,.heic" className="sr-only"
                disabled={uploading || !days || !selected.length}
                onChange={(e) => { onSlip(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            <p className="mt-1 text-xs text-zinc-500">ไฟล์รูป jpg / png / webp / heic ไม่เกิน 8MB · ร้านจะตรวจสลิปแล้วยืนยันการจอง</p>
          </div>
        </section>
      </div>

      <aside className="lg:pt-12">
        <div className="card sticky top-20 space-y-3">
          <h2 className="font-semibold">สรุปยอด</h2>
          {days && <div className="text-sm text-zinc-600">{thDate(pickup!, { weekday: true })} → {thDate(ret!, { weekday: true })} ({days} วัน)</div>}
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-zinc-600">ค่าเช่า {selected.length} ชุด</dt><dd className="tabular-nums">{baht(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-600">เงินมัดจำ (ได้คืน)</dt><dd className="tabular-nums">{baht(deposit)}</dd></div>
            <div className="flex justify-between border-t border-zinc-100 pt-2 text-base font-semibold"><dt>ยอดรวม</dt><dd className="tabular-nums text-rose-700">{baht(subtotal + deposit)}</dd></div>
          </dl>
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            โอนเต็มยอดแล้วแนบสลิป ร้านจะกันชุดไว้ให้ทันที และตรวจสลิปเพื่อยืนยันการจอง (เงินมัดจำได้คืนเมื่อคืนชุด)
          </p>
          <ErrorBox error={error} />
          <Button type="submit" className="w-full py-3 text-base" disabled={!canSubmit}>
            {busy ? "กำลังส่งการจอง…" : "ยืนยันการจอง"}
          </Button>
          {!days && <p className="text-center text-xs text-zinc-500">เลือกวันรับ-คืนก่อน</p>}
          {unavailable.length > 0 && <p className="text-center text-xs text-red-600">มีชุดที่ไม่ว่างในช่วงนี้</p>}
          {days && selected.length > 0 && !slipValid && <p className="text-center text-xs text-zinc-500">แนบสลิปโอนเงินก่อนยืนยันการจอง</p>}
        </div>
      </aside>
    </form>
  );
}
