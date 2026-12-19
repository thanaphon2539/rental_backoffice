/** browser เรียก API ผ่าน /api/... แล้ว Next.js ส่งต่อไปที่ NestJS (ดู rewrites ใน next.config.ts) */
export const API_URL = "/api";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data?.message;
    throw new ApiError(res.status, Array.isArray(msg) ? msg.join(", ") : msg ?? `เกิดข้อผิดพลาด (${res.status}) กรุณาลองใหม่`);
  }
  return data as T;
}

/** อัปโหลดสลิปโอนเงิน -> path เช่น /uploads/xxx.jpg */
export async function uploadSlip(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_URL}/public/uploads`, { method: "POST", body: form });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "อัปโหลดสลิปไม่สำเร็จ กรุณาลองใหม่");
  return data.url;
}

export const fileUrl = (path?: string | null) => (path ? `${API_URL}${path}` : undefined);
