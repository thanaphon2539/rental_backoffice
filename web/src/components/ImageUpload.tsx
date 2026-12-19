"use client";

import { useState } from "react";
import { fileUrl, uploadImage } from "@/lib/api";
import { ImageViewer } from "./ImageViewer";

export function ImageUpload({ value, onChange, label = "อัปโหลดรูป" }: { value?: string | null; onChange: (url: string | null) => void; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      onChange(await uploadImage(file));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      {value ? (
        <ImageViewer src={value} title={label}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fileUrl(value)} alt="" className="h-20 w-20 rounded-md border border-zinc-200 object-cover hover:opacity-80" />
        </ImageViewer>
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-md border border-dashed border-zinc-300 text-xs text-zinc-400">ไม่มีรูป</div>
      )}
      <div className="space-y-1">
        <label className="inline-block cursor-pointer rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm hover:bg-zinc-50">
          {busy ? "กำลังอัปโหลด…" : label}
          <input type="file" accept="image/*" className="hidden" onChange={pick} disabled={busy} />
        </label>
        {value && <button type="button" className="block rounded px-1 text-xs text-red-600 hover:bg-red-50" onClick={() => onChange(null)}>ลบรูป</button>}
        {error && <div className="text-xs text-red-600">{error}</div>}
      </div>
    </div>
  );
}
