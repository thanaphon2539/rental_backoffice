"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";
import { Button, ErrorBox, PageHeader, useFetch } from "@/components/ui";

export default function CategoriesPage() {
  const { data, error, reload } = useFetch<Category[]>("/categories");
  const [name, setName] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setMsg(null);
    try { await fn(); reload(); } catch (e) { setMsg((e as Error).message); }
  };

  return (
    <>
      <PageHeader title="หมวดหมู่ชุด" />
      <div className="max-w-xl space-y-4">
        <ErrorBox error={error ?? msg} />
        <form
          className="flex gap-2"
          onSubmit={(e) => { e.preventDefault(); run(async () => { await api("/categories", { body: { name, sortOrder: data?.length ?? 0 } }); setName(""); }); }}
        >
          <input className="input" placeholder="ชื่อหมวดหมู่ใหม่ เช่น ชุดราตรี" value={name} onChange={(e) => setName(e.target.value)} required />
          <Button>+ เพิ่ม</Button>
        </form>
        <div className="card divide-y divide-zinc-100 p-0">
          {data?.map((c) => (
            <div key={c.id} className="flex items-center gap-3 px-4 py-3">
              {editId === c.id ? (
                <>
                  <input className="input" value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
                  <Button onClick={() => run(async () => { await api(`/categories/${c.id}`, { method: "PATCH", body: { name: editName } }); setEditId(null); })} variant="success">บันทึก</Button>
                  <Button variant="secondary" onClick={() => setEditId(null)}>ยกเลิก</Button>
                </>
              ) : (
                <>
                  <div className="flex-1">
                    <span className="font-medium">{c.name}</span>
                    <span className="ml-2 text-xs text-zinc-500">{c._count?.dresses ?? 0} ชุด</span>
                  </div>
                  <Button variant="info-soft" onClick={() => { setEditId(c.id); setEditName(c.name); }}>✎ แก้ไข</Button>
                  <Button variant="danger-soft" onClick={() => confirm(`ลบหมวด ${c.name}?`) && run(() => api(`/categories/${c.id}`, { method: "DELETE" }))}>ลบ</Button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
