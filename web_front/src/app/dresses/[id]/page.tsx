"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { fileUrl } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { baht, MAX_DRESSES, priceForDays, rentalDays, thDate, today } from "@/lib/format";
import type { Dress } from "@/lib/types";
import { AvailabilityCalendar } from "@/components/AvailabilityCalendar";
import { Button, DressImage, ErrorBox, useFetch } from "@/components/ui";

export default function DressPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { cart, setDates, add, remove } = useCart();
  const { data: dress, error } = useFetch<Dress>(`/public/dresses/${id}`);

  if (error) return <div className="space-y-4"><ErrorBox error={error} /><Link href="/" className="text-sm text-rose-700 hover:underline">← กลับไปดูชุดทั้งหมด</Link></div>;
  if (!dress) return <div className="py-16 text-center text-sm text-zinc-500">กำลังโหลด…</div>;

  const t0 = today();
  const pickup = cart.pickup && cart.pickup >= t0 ? cart.pickup : null;
  const ret = pickup && cart.ret && cart.ret >= pickup ? cart.ret : null;
  const days = pickup && ret ? rentalDays(pickup, ret) : null;
  const inCart = cart.dressIds.includes(dress.id);
  const others = cart.dressIds.filter((x) => x !== dress.id).length;
  const full = !inCart && cart.dressIds.length >= MAX_DRESSES;

  return (
    <>
      <Link href="/" className="text-sm text-rose-700 hover:underline">← ชุดทั้งหมด</Link>
      <div className="mt-3 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <DressImage src={fileUrl(dress.imageUrl)} alt={dress.name} className="aspect-[3/4] w-full rounded-3xl border border-zinc-200" />
        </div>

        <div className="space-y-5">
          <div>
            <div className="text-sm text-zinc-500">{dress.category.name} · รหัส {dress.code}</div>
            <h1 className="mt-1 text-2xl font-bold">{dress.name}</h1>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {dress.size && <span className="rounded-full bg-white px-3 py-1 ring-1 ring-zinc-200">ไซซ์ {dress.size}</span>}
              {dress.color && <span className="rounded-full bg-white px-3 py-1 ring-1 ring-zinc-200">สี{dress.color}</span>}
            </div>
            {dress.description && <p className="mt-3 whitespace-pre-line text-sm text-zinc-700">{dress.description}</p>}
          </div>

          <section className="card">
            <h2 className="mb-3 font-semibold">ราคาเช่า</h2>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[1, 2, 3].map((n) => (
                <div key={n} className={`rounded-xl p-3 ${days === n ? "bg-rose-50 ring-2 ring-rose-300" : "bg-zinc-50"}`}>
                  <div className="text-xs text-zinc-500">{n} วัน</div>
                  <div className="text-lg font-semibold text-rose-700">{baht(priceForDays(dress, n))}</div>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-zinc-500">
              เกิน 3 วัน คิดราคา 3 วัน + {baht(dress.price1Day)} ต่อวันที่เกิน · เงินมัดจำ {baht(dress.deposit)} (ได้คืนเมื่อคืนชุด)
            </p>
          </section>

          <section className="card">
            <h2 className="font-semibold">ตารางวันว่าง</h2>
            <p className="mb-4 text-sm text-zinc-500">คลิกวันที่มารับ แล้วคลิกวันที่คืน (วันรับและวันคืนต้องเป็นวันที่ว่าง)</p>
            <AvailabilityCalendar dressId={dress.id} pickup={pickup} ret={ret} onChange={setDates} />
          </section>

          <section className="card sticky bottom-3 border-rose-200 shadow-lg">
            {days ? (
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <div className="text-sm text-zinc-600">รับ {thDate(pickup!, { weekday: true })} → คืน {thDate(ret!, { weekday: true })} · <b>{days} วัน</b></div>
                <div className="text-lg font-bold text-rose-700">{baht(priceForDays(dress, days))}</div>
              </div>
            ) : (
              <div className="mb-3 text-sm text-zinc-600">{pickup ? "เลือกวันคืนชุดในปฏิทิน" : "เลือกวันมารับและวันคืนในปฏิทินด้านบน"}</div>
            )}
            {others > 0 && !inCart && days && (
              <p className="mb-3 text-xs text-zinc-500">ในรายการจองมีอีก {others} ชุด: ทุกชุดใช้วันรับ-คืนเดียวกัน</p>
            )}
            {full && <p className="mb-3 text-xs text-red-600">จองได้ครั้งละไม่เกิน {MAX_DRESSES} ชุด</p>}
            <div className="flex flex-wrap gap-2">
              {inCart ? (
                <>
                  <Button onClick={() => router.push("/booking")}>ไปหน้ายืนยันการจอง →</Button>
                  <Button variant="secondary" onClick={() => router.push("/")}>เลือกชุดเพิ่ม</Button>
                  <Button variant="danger-soft" onClick={() => remove(dress.id)}>นำออกจากรายการ</Button>
                </>
              ) : (
                <>
                  <Button disabled={!days || full} onClick={() => { add(dress.id); router.push("/booking"); }}>จองชุดนี้</Button>
                  <Button variant="secondary" disabled={!days || full} onClick={() => { add(dress.id); router.push("/"); }}>+ เพิ่มแล้วเลือกชุดอื่นต่อ</Button>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
