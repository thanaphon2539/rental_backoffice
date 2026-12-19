"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { STATUS_LABEL, STATUS_STYLE } from "@/lib/format";
import type { BookingStatus } from "@/lib/types";

type Variant = "primary" | "secondary" | "ghost" | "danger-soft";
const VARIANT: Record<Variant, string> = {
  primary: "bg-rose-600 text-white shadow-sm hover:bg-rose-700 disabled:bg-rose-300",
  secondary: "bg-white text-zinc-800 border border-zinc-300 hover:bg-zinc-50 disabled:text-zinc-400",
  ghost: "text-zinc-600 hover:bg-zinc-100",
  "danger-soft": "text-red-600 hover:bg-red-50",
};

export function Button({
  variant = "primary", className = "", ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed ${VARIANT[variant]} ${className}`}
    />
  );
}

export function ErrorBox({ error }: { error?: string | null }) {
  if (!error) return null;
  return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>;
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

/** โหลดข้อมูลจาก API: path=null คือยังไม่โหลด */
export function useFetch<T>(path: string | null) {
  const [state, setState] = useState<{ key: string | null; data: T | null; error: string | null }>({ key: null, data: null, error: null });
  useEffect(() => {
    if (!path) return;
    let cancelled = false;
    api<T>(path)
      .then((data) => { if (!cancelled) setState({ key: path, data, error: null }); })
      .catch((e) => { if (!cancelled) setState({ key: path, data: null, error: e.message }); });
    return () => { cancelled = true; };
  }, [path]);
  const fresh = state.key === path;
  return { data: fresh ? state.data : null, error: fresh ? state.error : null, loading: !!path && !fresh };
}

/** รูปชุด (ไม่มีรูป = ไอคอนแทน) */
export function DressImage({ src, alt, className = "" }: { src?: string; alt: string; className?: string }) {
  if (!src) {
    return <div className={`flex items-center justify-center bg-gradient-to-br from-rose-50 to-amber-50 text-5xl ${className}`} aria-label={alt}>👗</div>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- รูปมาจาก API ผ่าน rewrites ไม่ต้องใช้ next/image
  return <img src={src} alt={alt} className={`object-cover ${className}`} loading="lazy" />;
}
