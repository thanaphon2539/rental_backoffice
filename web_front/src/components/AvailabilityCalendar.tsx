"use client";

import { useState } from "react";
import { addDays, diffDays, MAX_ADVANCE_DAYS, MAX_RENTAL_DAYS, thDate, thMonth, today } from "@/lib/format";
import type { DressCalendar } from "@/lib/types";
import { useFetch } from "./ui";

const WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const MONTHS_SHOWN = 2;

const monthStart = (d: string) => `${d.slice(0, 7)}-01`;
function addMonths(ym01: string, n: number) {
  const x = new Date(`${ym01}T00:00:00Z`);
  x.setUTCMonth(x.getUTCMonth() + n);
  return x.toISOString().slice(0, 10);
}

/**
 * ปฏิทินวันว่างของชุด 1 ชุด: แสดงแค่ว่าง/ไม่ว่าง (ไม่มีข้อมูลผู้จอง)
 * คลิกวันแรก = วันมารับ, คลิกวันที่สอง = วันคืน; ช่วงที่เลือกต้องไม่ทับวันที่ไม่ว่าง
 */
export function AvailabilityCalendar({
  dressId, pickup, ret, onChange,
}: { dressId: number; pickup: string | null; ret: string | null; onChange: (pickup: string | null, ret: string | null) => void }) {
  const t0 = today();
  const lastDay = addDays(t0, MAX_ADVANCE_DAYS);
  const [start, setStart] = useState(() => monthStart(pickup && pickup >= t0 ? pickup : t0));
  const [hint, setHint] = useState<string | null>(null);
  const end = addDays(addMonths(start, MONTHS_SHOWN), -1);
  const { data, error } = useFetch<DressCalendar>(`/public/dresses/${dressId}/calendar?from=${start}&to=${end}`);
  const busy = new Set(data?.busy ?? []);
  const loading = !data && !error;

  /** ช่วงวัน [a, b] มีวันไม่ว่างไหม (ใช้ได้เฉพาะช่วงที่อยู่ในปฏิทินที่โหลดมา) */
  const rangeHasBusy = (a: string, b: string) => {
    for (let d = a; d <= b; d = addDays(d, 1)) if (busy.has(d)) return true;
    return false;
  };

  function pick(d: string) {
    setHint(null);
    if (!pickup || ret || d < pickup) {
      onChange(d, null);
      setHint("เลือกวันคืนชุด");
      return;
    }
    if (diffDays(pickup, d) > MAX_RENTAL_DAYS) {
      setHint(`จองออนไลน์ได้ไม่เกิน ${MAX_RENTAL_DAYS} วัน หากต้องการเช่านานกว่านี้กรุณาติดต่อร้าน`);
      return;
    }
    if (rangeHasBusy(pickup, d)) {
      setHint("ช่วงที่เลือกมีวันที่ชุดไม่ว่าง กรุณาเลือกวันคืนให้อยู่ก่อนวันที่ไม่ว่าง หรือเลือกวันรับใหม่");
      return;
    }
    onChange(pickup, d);
  }

  const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => addMonths(start, i));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" className="rounded-full px-3 py-1 text-sm text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
          disabled={start <= monthStart(t0)} onClick={() => setStart(addMonths(start, -1))} aria-label="เดือนก่อนหน้า">‹ ก่อนหน้า</button>
        <span className="text-xs text-zinc-500">{loading ? "กำลังโหลด…" : ""}</span>
        <button type="button" className="rounded-full px-3 py-1 text-sm text-zinc-600 hover:bg-zinc-100 disabled:opacity-30"
          disabled={addMonths(start, MONTHS_SHOWN) > lastDay} onClick={() => setStart(addMonths(start, 1))} aria-label="เดือนถัดไป">ถัดไป ›</button>
      </div>
      {error && <div className="mb-2 text-sm text-red-600">{error}</div>}

      <div className="grid gap-6 sm:grid-cols-2">
        {months.map((m) => {
          const first = new Date(`${m}T00:00:00Z`).getUTCDay();
          const daysInMonth = diffDays(m, addMonths(m, 1));
          const cells: (string | null)[] = [...Array(first).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => addDays(m, i))];
          return (
            <div key={m}>
              <div className="mb-2 text-center font-semibold">{thMonth(m.slice(0, 7))}</div>
              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {WEEKDAYS.map((w) => <div key={w} className="py-1 font-medium text-zinc-400">{w}</div>)}
                {cells.map((d, i) => {
                  if (!d) return <div key={`e${i}`} />;
                  const past = d < t0 || d > lastDay;
                  const isBusy = busy.has(d);
                  const disabled = past || isBusy || loading;
                  const isEdge = d === pickup || d === ret;
                  const inRange = pickup && ret && d > pickup && d < ret;
                  const cls = isEdge
                    ? "bg-rose-600 text-white font-semibold"
                    : inRange
                      ? "bg-rose-100 text-rose-800"
                      : past
                        ? "text-zinc-300"
                        : isBusy
                          ? "bg-zinc-100 text-zinc-400 line-through decoration-zinc-400"
                          : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100";
                  return (
                    <button key={d} type="button" disabled={disabled} onClick={() => pick(d)}
                      title={past ? "" : isBusy ? `${thDate(d)}: ไม่ว่าง` : `${thDate(d)}: ว่าง`}
                      className={`aspect-square rounded-lg text-sm tabular-nums transition disabled:cursor-not-allowed ${cls}`}>
                      {Number(d.slice(8))}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded bg-emerald-100 ring-1 ring-emerald-300" /> ว่าง</span>
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded bg-zinc-200" /> ไม่ว่าง</span>
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded bg-rose-600" /> วันรับ / วันคืน ที่เลือก</span>
      </div>
      {hint && <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{hint}</div>}
    </div>
  );
}
