/**
 * browser เรียก API ผ่าน path เดียวกับหน้าเว็บ (/api/...) แล้ว Next.js ส่งต่อไปที่ NestJS (ดู rewrites ใน next.config.ts)
 * จึงเปิดเว็บจากเครื่องอื่นด้วย IP ได้เลย โดยไม่ต้องตั้งค่า URL ของ API
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function getToken() {
  return typeof window === "undefined" ? null : localStorage.getItem("token");
}

export function logout() {
  localStorage.removeItem("token");
  // โหลดหน้าใหม่ทั้งหมด เพื่อล้าง state ของผู้ใช้เดิมออกให้หมด
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/login";
}

/** เรียก API พร้อมแนบ token; ถ้า 401 จะเด้งไปหน้า login */
export async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown; form?: FormData } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_URL}${path}`, {
    method: opts.method ?? (opts.body !== undefined || opts.form ? "POST" : "GET"),
    headers,
    body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
  });
  if (res.status === 401 && !path.startsWith("/auth/login")) {
    logout();
    throw new ApiError(401, "กรุณาเข้าสู่ระบบ");
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data?.message;
    throw new ApiError(res.status, Array.isArray(msg) ? msg.join(", ") : msg ?? `เกิดข้อผิดพลาด (${res.status})`);
  }
  return data as T;
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const { url } = await api<{ url: string }>("/uploads", { form });
  return url;
}

export const fileUrl = (path?: string | null) => (path ? `${API_URL}${path}` : undefined);
