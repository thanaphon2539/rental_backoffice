"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/format";
import type { BookingStatus } from "@/lib/types";

/**
 * สีปุ่มตามความหมาย
 * primary = สร้าง/เพิ่มใหม่ (สีหลักของร้าน) · success = บันทึก/รับเงิน/เดินสถานะไปข้างหน้า
 * info = แก้ไข · warning = คืนเงิน/ย้อนสถานะ/เปลี่ยนรหัสผ่าน · danger = ยกเลิกการจอง/ลบ
 * secondary = ปุ่มทั่วไป เช่น ตัวกรอง ปิดหน้าต่าง · *-soft = ปุ่มเล็กในแถวตาราง
 */
type Variant =
  | "primary" | "success" | "info" | "warning" | "danger" | "secondary" | "ghost"
  | "info-soft" | "warning-soft" | "danger-soft" | "success-soft";
const VARIANT: Record<Variant, string> = {
  primary: "bg-rose-600 text-white shadow-sm hover:bg-rose-700 disabled:bg-rose-300",
  success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 disabled:bg-emerald-300",
  info: "bg-blue-600 text-white shadow-sm hover:bg-blue-700 disabled:bg-blue-300",
  warning: "bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 disabled:opacity-50",
  danger: "bg-red-600 text-white shadow-sm hover:bg-red-700 disabled:bg-red-300",
  secondary: "bg-white text-zinc-800 border border-zinc-300 hover:bg-zinc-50 disabled:text-zinc-400",
  ghost: "text-zinc-600 hover:bg-zinc-100",
  "info-soft": "text-blue-700 hover:bg-blue-50",
  "warning-soft": "text-amber-700 hover:bg-amber-50",
  "danger-soft": "text-red-600 hover:bg-red-50",
  "success-soft": "text-emerald-700 hover:bg-emerald-50",
};

export function Button({
  variant = "primary", className = "", ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed ${VARIANT[variant]} ${className}`}
    />
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 sm:p-10" onMouseDown={onClose}>
      <div className={`w-full ${wide ? "max-w-3xl" : "max-w-lg"} rounded-xl bg-white shadow-xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-zinc-500 hover:bg-zinc-100" aria-label="ปิด">✕</button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function ErrorBox({ error }: { error?: string | null }) {
  if (!error) return null;
  return <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>;
}

export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="py-10 text-center text-sm text-zinc-500">{children}</div>;
}

/** โหลดข้อมูลจาก API: const { data, error, loading, reload } = useFetch<T>(path) — path=null คือยังไม่โหลด */
export function useFetch<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [result, setResult] = useState<{ key: string | null; error: string | null }>({ key: null, error: null });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const key = path ? `${path}#${tick}` : null;

  useEffect(() => {
    if (!path || !key) return;
    let cancelled = false;
    api<T>(path)
      .then((d) => { if (!cancelled) { setData(d); setResult({ key, error: null }); } })
      .catch((e) => { if (!cancelled) setResult({ key, error: e.message }); });
    return () => { cancelled = true; };
  }, [path, key]);

  return { data, error: result.error, loading: key !== null && result.key !== key, reload, setData };
}
