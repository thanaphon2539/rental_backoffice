"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart";
import { addDays, MAX_ADVANCE_DAYS, rentalDays, thDate, today } from "@/lib/format";
import type { Category, Dress } from "@/lib/types";
import { DressCard } from "@/components/DressCard";
import { ErrorBox, useFetch } from "@/components/ui";

/** หน้าแรก: รายการชุด + ค้นหาชุดที่ว่างตามช่วงวันที่ */
export default function HomePage() {
  const { cart, setDates } = useCart();
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [onlyFree, setOnlyFree] = useState(true);
  const t0 = today();

  const pickup = cart.pickup && cart.pickup >= t0 ? cart.pickup : null;
  const ret = pickup && cart.ret && cart.ret >= pickup ? cart.ret : null;
  const days = pickup && ret ? rentalDays(pickup, ret) : null;

  const q = new URLSearchParams(
    Object.entries({ categoryId, search: search.trim(), from: days ? pickup! : "", to: days ? ret! : "" }).filter(([, v]) => v),
  ).toString();
  const { data: dresses, error, loading } = useFetch<Dress[]>(`/public/dresses${q ? `?${q}` : ""}`);
  const { data: categories } = useFetch<Category[]>("/public/categories");
  const shown = dresses?.filter((d) => !days || !onlyFree || d.available !== false);

  return (
    <>
      <section className="mb-6 rounded-3xl bg-gradient-to-br from-rose-100 via-rose-50 to-amber-50 p-6 sm:p-8">
        <h1 className="text-2xl font-bold sm:text-3xl">เช่าชุดสวย จองง่าย เช็กวันว่างได้ทันที</h1>
        <p className="mt-1 text-sm text-zinc-600">เลือกวันมารับและวันคืน แล้วดูว่าชุดไหนว่าง: จองออนไลน์ได้เลย ร้านจะติดต่อกลับเพื่อยืนยัน</p>
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="w-full sm:w-44">
            <span className="label">วันที่มารับชุด</span>
            <input type="date" className="input" min={t0} max={addDays(t0, MAX_ADVANCE_DAYS)} value={pickup ?? ""}
              onChange={(e) => {
                const p = e.target.value || null;
                setDates(p, p && ret && ret >= p ? ret : p ? addDays(p, 1) : null);
              }} />
          </label>
          <label className="w-full sm:w-44">
            <span className="label">วันที่คืนชุด</span>
            <input type="date" className="input" min={pickup ?? t0} value={ret ?? ""} disabled={!pickup}
              onChange={(e) => setDates(pickup, e.target.value || null)} />
          </label>
          {days ? (
            <div className="pb-2 text-sm text-zinc-700">
              เช่า <b>{days} วัน</b> ({thDate(pickup!)} – {thDate(ret!)})
              <button className="ml-3 text-rose-700 hover:underline" onClick={() => setDates(null, null)}>ล้างวันที่</button>
            </div>
          ) : (
            <div className="pb-2 text-sm text-zinc-500">ยังไม่เลือกวัน: แสดงชุดทั้งหมด</div>
          )}
        </div>
      </section>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button onClick={() => setCategoryId("")}
          className={`rounded-full px-3.5 py-1.5 text-sm ${categoryId === "" ? "bg-rose-600 text-white" : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50"}`}>
          ทั้งหมด
        </button>
        {categories?.map((c) => (
          <button key={c.id} onClick={() => setCategoryId(String(c.id))}
            className={`rounded-full px-3.5 py-1.5 text-sm ${categoryId === String(c.id) ? "bg-rose-600 text-white" : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50"}`}>
            {c.name} <span className="opacity-60">({c.count})</span>
          </button>
        ))}
        <input className="input ml-auto max-w-56" placeholder="ค้นหาชื่อ รหัส หรือสี" value={search} onChange={(e) => setSearch(e.target.value)} />
        {days && (
          <label className="flex items-center gap-1.5 text-sm text-zinc-700">
            <input type="checkbox" className="accent-rose-600" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} />
            เฉพาะชุดที่ว่าง
          </label>
        )}
      </div>

      <ErrorBox error={error} />
      {loading && !dresses && <div className="py-16 text-center text-sm text-zinc-500">กำลังโหลด…</div>}
      {shown && shown.length === 0 && (
        <div className="py-16 text-center text-sm text-zinc-500">
          {days && onlyFree ? "ไม่มีชุดที่ว่างตรงเงื่อนไขในช่วงนี้ ลองเปลี่ยนวันหรือหมวดหมู่" : "ไม่พบชุด"}
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {shown?.map((d) => <DressCard key={d.id} dress={d} days={days} inCart={cart.dressIds.includes(d.id)} />)}
      </div>
    </>
  );
}
