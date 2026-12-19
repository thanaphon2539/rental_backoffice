"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import type { Staff } from "@/lib/types";
import { useUser } from "@/components/auth";
import { Button, ErrorBox, Modal, PageHeader, useFetch } from "@/components/ui";

export default function StaffPage() {
  const me = useUser();
  const { data, error, reload } = useFetch<Staff[]>("/staff");
  const [adding, setAdding] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (me.role !== "ADMIN") return <ErrorBox error="เฉพาะผู้ดูแลระบบ" />;

  const patch = async (s: Staff, body: object) => {
    setMsg(null);
    try { await api(`/staff/${s.id}`, { method: "PATCH", body }); reload(); } catch (e) { setMsg((e as Error).message); }
  };

  return (
    <>
      <PageHeader title="พนักงาน"><Button onClick={() => setAdding(true)}>+ เพิ่มพนักงาน</Button></PageHeader>
      <ErrorBox error={error ?? msg} />
      <div className="card mt-3 overflow-x-auto p-0">
        <table className="w-full">
          <thead className="border-b border-zinc-200 bg-zinc-50">
            <tr><th className="th">ชื่อ</th><th className="th">ชื่อผู้ใช้</th><th className="th">สิทธิ์</th><th className="th">สถานะ</th><th className="th"></th></tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {data?.map((s) => (
              <tr key={s.id} className={s.active ? "" : "opacity-50"}>
                <td className="td font-medium">{s.name}</td>
                <td className="td">{s.username}</td>
                <td className="td">
                  <select className="input w-36 py-1" value={s.role} onChange={(e) => patch(s, { role: e.target.value })} disabled={s.id === me.id}>
                    <option value="STAFF">พนักงาน</option><option value="ADMIN">ผู้ดูแลระบบ</option>
                  </select>
                </td>
                <td className="td">{s.active ? "ใช้งาน" : "ปิดใช้งาน"}</td>
                <td className="td whitespace-nowrap text-right">
                  <Button variant="warning-soft" onClick={() => { const p = prompt(`ตั้งรหัสผ่านใหม่ให้ ${s.name} (อย่างน้อย 6 ตัว)`); if (p) patch(s, { password: p }); }}>เปลี่ยนรหัสผ่าน</Button>
                  {s.id !== me.id && (
                    <Button variant={s.active ? "danger-soft" : "success-soft"} onClick={() => patch(s, { active: !s.active })}>{s.active ? "ปิดใช้งาน" : "เปิดใช้งาน"}</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {adding && <AddStaff onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
    </>
  );
}

function AddStaff({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: "", username: "", password: "", role: "STAFF" });
  const [error, setError] = useState<string | null>(null);
  return (
    <Modal title="เพิ่มพนักงาน" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          try { await api("/staff", { body: f }); onSaved(); } catch (err) { setError((err as Error).message); }
        }}
      >
        <ErrorBox error={error} />
        <div><label className="label">ชื่อ</label><input className="input" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><label className="label">ชื่อผู้ใช้</label><input className="input" required value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></div>
        <div><label className="label">รหัสผ่าน (อย่างน้อย 6 ตัว)</label><input className="input" type="password" required minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <div>
          <label className="label">สิทธิ์</label>
          <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="STAFF">พนักงาน</option><option value="ADMIN">ผู้ดูแลระบบ</option>
          </select>
        </div>
        <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onClose}>ยกเลิก</Button><Button variant="success">บันทึก</Button></div>
      </form>
    </Modal>
  );
}
