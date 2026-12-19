"use client";

import { useState } from "react";
import { api, fileUrl } from "@/lib/api";
import { baht } from "@/lib/format";
import type { Category, Dress } from "@/lib/types";
import { Button, Empty, ErrorBox, Modal, PageHeader, useFetch } from "@/components/ui";
import { ImageUpload } from "@/components/ImageUpload";
import { ImageViewer } from "@/components/ImageViewer";

export default function DressesPage() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [active, setActive] = useState("true");
  const q = new URLSearchParams({ search, categoryId, active }).toString();
  const { data, error, reload } = useFetch<Dress[]>(`/dresses?${q}`);
  const { data: categories } = useFetch<Category[]>("/categories");
  const [editing, setEditing] = useState<Partial<Dress> | null>(null);

  async function remove(d: Dress) {
    if (!confirm(`ลบชุด ${d.code} ${d.name}?`)) return;
    try {
      await api(`/dresses/${d.id}`, { method: "DELETE" });
      reload();
    } catch (e) {
      alert((e as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="ชุด">
        <Button onClick={() => setEditing({ active: true, deposit: 0 })}>+ เพิ่มชุด</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="input max-w-xs" placeholder="ค้นหารหัส / ชื่อชุด" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select className="input max-w-48" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">ทุกหมวดหมู่</option>
          {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className="input max-w-40" value={active} onChange={(e) => setActive(e.target.value)}>
          <option value="true">ใช้งานอยู่</option>
          <option value="false">ปิดใช้งาน</option>
          <option value="">ทั้งหมด</option>
        </select>
      </div>
      <ErrorBox error={error} />
      <div className="card overflow-x-auto p-0">
        <table className="w-full">
          <thead className="border-b border-zinc-200 bg-zinc-50">
            <tr>
              <th className="th">ชุด</th><th className="th">หมวดหมู่</th><th className="th">ไซซ์/สี</th>
              <th className="th text-right">1 วัน</th><th className="th text-right">2 วัน</th><th className="th text-right">3 วัน</th>
              <th className="th text-right">มัดจำ</th><th className="th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {data?.map((d) => (
              <tr key={d.id} className={d.active ? "" : "opacity-50"}>
                <td className="td">
                  <div className="flex items-center gap-3">
                    {d.imageUrl
                      ? (
                        <ImageViewer src={d.imageUrl} title={`${d.code} · ${d.name}`} className="shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={fileUrl(d.imageUrl)} alt="" className="h-12 w-12 rounded object-cover hover:opacity-80" />
                        </ImageViewer>
                      )
                      : <div className="flex h-12 w-12 items-center justify-center rounded bg-zinc-100">👗</div>}
                    <div>
                      <div className="font-medium">{d.name}</div>
                      <div className="text-xs text-zinc-500">{d.code}{!d.active && " · ปิดใช้งาน"}</div>
                    </div>
                  </div>
                </td>
                <td className="td">{d.category.name}</td>
                <td className="td">{[d.size, d.color].filter(Boolean).join(" / ") || "-"}</td>
                <td className="td text-right tabular-nums">{baht(d.price1Day)}</td>
                <td className="td text-right tabular-nums">{baht(d.price2Days)}</td>
                <td className="td text-right tabular-nums">{baht(d.price3Days)}</td>
                <td className="td text-right tabular-nums">{baht(d.deposit)}</td>
                <td className="td whitespace-nowrap text-right">
                  <Button variant="info-soft" onClick={() => setEditing(d)}>✎ แก้ไข</Button>
                  <Button variant="danger-soft" onClick={() => remove(d)}>ลบ</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data?.length === 0 && <Empty>ไม่พบชุด</Empty>}
      </div>
      {editing && categories && (
        <DressForm dress={editing} categories={categories} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />
      )}
    </>
  );
}

function DressForm({ dress, categories, onClose, onSaved }: { dress: Partial<Dress>; categories: Category[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    code: dress.code ?? "", name: dress.name ?? "", categoryId: dress.categoryId ?? categories[0]?.id ?? 0,
    size: dress.size ?? "", color: dress.color ?? "", description: dress.description ?? "", imageUrl: dress.imageUrl ?? null,
    price1Day: dress.price1Day ?? "", price2Days: dress.price2Days ?? "", price3Days: dress.price3Days ?? "",
    deposit: dress.deposit ?? 0, active: dress.active ?? true,
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const body = {
      ...f,
      categoryId: Number(f.categoryId),
      price1Day: Number(f.price1Day), price2Days: Number(f.price2Days), price3Days: Number(f.price3Days), deposit: Number(f.deposit),
      imageUrl: f.imageUrl ?? undefined,
      size: f.size || undefined, color: f.color || undefined, description: f.description || undefined,
    };
    try {
      if (dress.id) await api(`/dresses/${dress.id}`, { method: "PATCH", body: { ...body, imageUrl: f.imageUrl ?? null } });
      else await api("/dresses", { body });
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Modal title={dress.id ? `แก้ไขชุด ${dress.code}` : "เพิ่มชุด"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBox error={error} />
        <ImageUpload value={f.imageUrl} onChange={(url) => setF({ ...f, imageUrl: url })} label="รูปชุด" />
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className="label">รหัสชุด *</label><input className="input" required value={f.code} onChange={set("code")} /></div>
          <div className="sm:col-span-2"><label className="label">ชื่อชุด *</label><input className="input" required value={f.name} onChange={set("name")} /></div>
          <div>
            <label className="label">หมวดหมู่ *</label>
            <select className="input" value={f.categoryId} onChange={set("categoryId")}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div><label className="label">ไซซ์</label><input className="input" value={f.size} onChange={set("size")} /></div>
          <div><label className="label">สี</label><input className="input" value={f.color} onChange={set("color")} /></div>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <div><label className="label">ราคาเช่า 1 วัน *</label><input className="input" type="number" min={0} required value={f.price1Day} onChange={set("price1Day")} /></div>
          <div><label className="label">ราคาเช่า 2 วัน *</label><input className="input" type="number" min={0} required value={f.price2Days} onChange={set("price2Days")} /></div>
          <div><label className="label">ราคาเช่า 3 วัน *</label><input className="input" type="number" min={0} required value={f.price3Days} onChange={set("price3Days")} /></div>
          <div><label className="label">มัดจำ</label><input className="input" type="number" min={0} value={f.deposit} onChange={set("deposit")} /></div>
        </div>
        <p className="text-xs text-zinc-500">เช่าเกิน 3 วัน: คิดราคา 3 วัน + ราคา 1 วัน × จำนวนวันที่เกิน (แก้ราคาเองได้ตอนจอง)</p>
        <div><label className="label">รายละเอียด</label><textarea className="input" rows={2} value={f.description} onChange={set("description")} /></div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> เปิดให้จอง
        </label>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>ยกเลิก</Button>
          <Button variant="success" disabled={busy}>{busy ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </div>
      </form>
    </Modal>
  );
}
