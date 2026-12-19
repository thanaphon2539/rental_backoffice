"use client";

import { baht, METHOD_LABEL } from "@/lib/format";
import type { PaymentMethod } from "@/lib/types";
import { ImageUpload } from "./ImageUpload";

/** ข้อมูลรับเงินที่กำลังกรอก (เก็บเป็น string ตามช่องกรอก) */
export interface PaymentDraft {
  method: PaymentMethod;
  amount: string;
  cashReceived: string; // เงินสด: รับเงินมาเท่าไหร่ (ว่าง = รับพอดี)
  slipUrl: string | null;
}
export const emptyPayment = (amount = ""): PaymentDraft => ({ method: "CASH", amount, cashReceived: "", slipUrl: null });

/** เงินทอน (null = ยังไม่ได้กรอกเงินที่รับมา) */
export function changeOf(d: PaymentDraft): number | null {
  if (d.method !== "CASH" || d.cashReceived === "") return null;
  return Number(d.cashReceived) - Number(d.amount || 0);
}

/** ตรวจก่อนส่ง: คืนข้อความผิดพลาด หรือ null ถ้าใช้ได้ */
export function paymentError(d: PaymentDraft, opts: { max?: number; refund?: boolean } = {}): string | null {
  const amount = Number(d.amount);
  if (!d.amount || !Number.isInteger(amount) || amount <= 0) return "กรุณากรอกจำนวนเงินที่รับ";
  if (opts.max !== undefined && amount > opts.max) return `ยอดรับเงินเกินยอดที่ต้องชำระ (${baht(opts.max)})`;
  if (d.method === "TRANSFER" && !opts.refund && !d.slipUrl) return "เงินโอนต้องอัปโหลดสลิป";
  const change = changeOf(d);
  if (!opts.refund && change !== null && change < 0) return "เงินที่รับมาน้อยกว่ายอดที่ต้องชำระ";
  return null;
}

/** แปลงเป็น body สำหรับ API */
export function paymentBody(d: PaymentDraft, refund = false) {
  return {
    amount: Number(d.amount),
    method: d.method,
    slipUrl: d.method === "TRANSFER" ? d.slipUrl ?? undefined : undefined,
    cashReceived: d.method === "CASH" && !refund && d.cashReceived !== "" ? Number(d.cashReceived) : undefined,
  };
}

/** ปุ่มลัดจำนวนเงินที่ลูกค้ายื่นมา: พอดี / ปัดขึ้นหลัก 100, 500, 1000 */
function cashSuggestions(amount: number) {
  const ups = [100, 500, 1000].map((u) => Math.ceil(amount / u) * u);
  return [...new Set([amount, ...ups])].filter((v) => v >= amount && v > 0).slice(0, 4);
}

/**
 * ช่องกรอกการรับเงิน: เลือกเงินสด/เงินโอน
 * - เงินสด: กรอก "รับเงินมา" แล้วแสดงเงินทอนทันที
 * - เงินโอน: อัปโหลดสลิป
 */
export function PaymentFields({
  value, onChange, amountReadOnly, refund,
}: { value: PaymentDraft; onChange: (d: PaymentDraft) => void; amountReadOnly?: boolean; refund?: boolean }) {
  const set = (patch: Partial<PaymentDraft>) => onChange({ ...value, ...patch });
  const amount = Number(value.amount || 0);
  const change = changeOf(value);

  return (
    <div className="space-y-3">
      <div>
        <label className="label">{refund ? "จำนวนเงินที่คืน (บาท)" : "ยอดที่รับชำระ (บาท)"}</label>
        <input className="input text-right text-base font-semibold" type="number" min={1} inputMode="numeric"
          value={value.amount} readOnly={amountReadOnly} onChange={(e) => set({ amount: e.target.value })} />
      </div>

      <div className="flex gap-2">
        {(["CASH", "TRANSFER"] as PaymentMethod[]).map((m) => (
          <button type="button" key={m} onClick={() => set({ method: m })}
            className={`flex-1 rounded-md border px-3 py-2 text-sm ${value.method === m ? "border-rose-500 bg-rose-50 font-semibold text-rose-700" : "border-zinc-300 bg-white hover:bg-zinc-50"}`}>
            {m === "CASH" ? "💵 " : "🏦 "}{METHOD_LABEL[m]}
          </button>
        ))}
      </div>

      {value.method === "CASH" && !refund && (
        <div className="space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <div>
            <label className="label">รับเงินมา (บาท)</label>
            <input className="input text-right" type="number" min={0} inputMode="numeric" placeholder={amount ? `${amount} (พอดี)` : ""}
              value={value.cashReceived} onChange={(e) => set({ cashReceived: e.target.value })} />
          </div>
          {amount > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {cashSuggestions(amount).map((v) => (
                <button type="button" key={v} onClick={() => set({ cashReceived: String(v) })}
                  className={`rounded-full border px-2.5 py-1 text-xs ${Number(value.cashReceived) === v && value.cashReceived !== "" ? "border-emerald-500 bg-emerald-50 text-emerald-800" : "border-zinc-300 bg-white hover:bg-zinc-100"}`}>
                  {v === amount ? `พอดี ${baht(v)}` : baht(v)}
                </button>
              ))}
            </div>
          )}
          <div className={`flex items-center justify-between rounded-md px-3 py-2 ${change !== null && change < 0 ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"}`}>
            <span className="text-sm font-medium">{change !== null && change < 0 ? "เงินไม่พอ ขาดอีก" : "เงินทอน"}</span>
            <span className="text-xl font-bold tabular-nums">{baht(Math.abs(change ?? 0))}</span>
          </div>
        </div>
      )}

      {value.method === "TRANSFER" && (
        <div>
          <span className="label">สลิปโอนเงิน {!refund && <span className="text-red-600">*</span>}</span>
          <ImageUpload value={value.slipUrl} onChange={(url) => set({ slipUrl: url })} label="อัปโหลดสลิป" />
        </div>
      )}
    </div>
  );
}
