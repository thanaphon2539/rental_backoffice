"use client";

import Link from "next/link";
import { fileUrl } from "@/lib/api";
import { baht, priceForDays } from "@/lib/format";
import type { Dress } from "@/lib/types";
import { DressImage } from "./ui";

/** การ์ดชุดในหน้ารายการ: ถ้าเลือกช่วงวันแล้ว แสดงว่าง/ไม่ว่าง และราคาตามจำนวนวัน */
export function DressCard({ dress, days, inCart }: { dress: Dress; days: number | null; inCart: boolean }) {
  const unavailable = dress.available === false;
  return (
    <Link href={`/dresses/${dress.id}`}
      className={`group overflow-hidden rounded-2xl border bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${inCart ? "border-rose-400 ring-2 ring-rose-100" : "border-zinc-200"}`}>
      <div className="relative aspect-[3/4] overflow-hidden bg-zinc-100">
        <DressImage src={fileUrl(dress.imageUrl)} alt={dress.name} className={`h-full w-full transition group-hover:scale-105 ${unavailable ? "opacity-50 grayscale" : ""}`} />
        {dress.available !== undefined && (
          <span className={`absolute left-2 top-2 rounded-full px-2.5 py-0.5 text-xs font-semibold shadow-sm ${unavailable ? "bg-zinc-800/80 text-white" : "bg-emerald-500 text-white"}`}>
            {unavailable ? "ไม่ว่างช่วงนี้" : "ว่าง"}
          </span>
        )}
        {inCart && <span className="absolute right-2 top-2 rounded-full bg-rose-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">✓ เลือกแล้ว</span>}
      </div>
      <div className="p-3">
        <div className="text-xs text-zinc-500">{dress.category.name} · {dress.code}</div>
        <div className="mt-0.5 line-clamp-1 font-medium">{dress.name}</div>
        <div className="mt-0.5 text-xs text-zinc-500">{[dress.size && `ไซซ์ ${dress.size}`, dress.color && `สี${dress.color}`].filter(Boolean).join(" · ")}&nbsp;</div>
        <div className="mt-2 text-sm">
          {days ? (
            <><b className="text-rose-700">{baht(priceForDays(dress, days))}</b> <span className="text-zinc-500">/ {days} วัน</span></>
          ) : (
            <><span className="text-zinc-500">เริ่มต้น</span> <b className="text-rose-700">{baht(dress.price1Day)}</b> <span className="text-zinc-500">/ วัน</span></>
          )}
        </div>
      </div>
    </Link>
  );
}
