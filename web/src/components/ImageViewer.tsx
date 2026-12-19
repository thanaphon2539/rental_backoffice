"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { fileUrl } from "@/lib/api";

/**
 * กดแล้วเปิดรูปใหญ่ใน popup (ปิดด้วย Esc / คลิกพื้นหลัง / ปุ่ม ✕)
 * ใช้ได้ทั้งแบบรูปย่อ (children เป็น <img>) และแบบลิงก์ข้อความ เช่น "ดูสลิป"
 */
export function ImageViewer({
  src, title, className = "", children,
}: { src: string; title?: string; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        title="คลิกเพื่อดูรูปใหญ่"
        className={`cursor-zoom-in ${className}`}
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
      >
        {children}
      </button>
      {open && createPortal(<Lightbox src={fileUrl(src)!} title={title} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Lightbox({ src, title, onClose }: { src: string; title?: string; onClose: () => void }) {
  useEffect(() => {
    // ดักที่ capture phase เพื่อให้ Esc ปิดเฉพาะรูป ไม่ปิด modal ที่อยู่ข้างใต้ไปด้วย
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", onKey, true);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey, true); document.body.style.overflow = overflow; };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ?? "ดูรูป"}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/85 p-4"
      onMouseDown={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="mb-3 flex w-full max-w-4xl items-center justify-between gap-3 text-sm text-white">
        <span className="truncate font-medium">{title}</span>
        <div className="flex shrink-0 items-center gap-2">
          <a href={src} target="_blank" rel="noreferrer" className="rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25">เปิดในแท็บใหม่</a>
          <button type="button" onClick={onClose} className="rounded-md bg-white/15 px-3 py-1.5 hover:bg-white/25" aria-label="ปิด">✕ ปิด</button>
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={title ?? ""} className="max-h-[85vh] max-w-full rounded-lg bg-white object-contain shadow-2xl" />
    </div>
  );
}
