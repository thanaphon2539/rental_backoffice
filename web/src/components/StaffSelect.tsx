"use client";

import { useFetch } from "./ui";
import type { Staff } from "@/lib/types";

/** เลือกพนักงาน (ผู้รับ order / ผู้รับเงิน) */
export function StaffSelect({ value, onChange, id }: { value: number; onChange: (id: number) => void; id?: string }) {
  const { data } = useFetch<Staff[]>("/staff");
  return (
    <select id={id} className="input" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {(data ?? []).filter((s) => s.active || s.id === value).map((s) => (
        <option key={s.id} value={s.id}>{s.name}</option>
      ))}
    </select>
  );
}
