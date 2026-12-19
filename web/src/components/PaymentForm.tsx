"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { TYPE_LABEL } from "@/lib/format";
import type { PaymentType } from "@/lib/types";
import { useUser } from "./auth";
import { Button, ErrorBox } from "./ui";
import { StaffSelect } from "./StaffSelect";
import { emptyPayment, PaymentFields, paymentBody, paymentError } from "./PaymentFields";

/** บันทึกรับเงิน/คืนเงินภายหลัง (หน้ารายละเอียดการจอง และรายรับอื่นๆ) */
export function PaymentForm({
  bookingId, defaultAmount, defaultType, onDone,
}: { bookingId?: number; defaultAmount?: number; defaultType?: PaymentType; onDone: () => void }) {
  const me = useUser();
  const [draft, setDraft] = useState(emptyPayment(defaultAmount && defaultAmount > 0 ? String(defaultAmount) : ""));
  const [type, setType] = useState<PaymentType>(defaultType ?? (bookingId ? "RENTAL" : "OTHER"));
  const [note, setNote] = useState("");
  const [receivedByChoice, setReceivedById] = useState<number | null>(null);
  const receivedById = receivedByChoice ?? me.id;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refund = type === "REFUND";
  const types: PaymentType[] = bookingId ? ["RENTAL", "DEPOSIT", "REFUND", "OTHER"] : ["OTHER"];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const err = paymentError(draft, { refund });
    if (err) return setError(err);
    setBusy(true);
    setError(null);
    try {
      await api("/payments", { body: { bookingId, type, ...paymentBody(draft, refund), note: note || undefined, receivedById } });
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorBox error={error} />
      {types.length > 1 && (
        <div>
          <label className="label">ประเภท</label>
          <select className="input" value={type} onChange={(e) => setType(e.target.value as PaymentType)}>
            {types.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </select>
        </div>
      )}
      <PaymentFields value={draft} onChange={setDraft} refund={refund} />
      <div>
        <label className="label" htmlFor="pay-staff">{refund ? "ผู้คืนเงิน" : "ผู้รับเงิน"}</label>
        <StaffSelect id="pay-staff" value={receivedById} onChange={setReceivedById} />
      </div>
      <div>
        <label className="label">หมายเหตุ</label>
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <Button variant={refund ? "warning" : "success"} className="w-full" disabled={busy}>
        {busy ? "กำลังบันทึก…" : refund ? "บันทึกคืนเงิน" : "บันทึกรับเงิน"}
      </Button>
    </form>
  );
}
