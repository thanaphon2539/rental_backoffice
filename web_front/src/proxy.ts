import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * แนบ header ให้ทุก request ที่ส่งต่อไป API (rewrites ใน next.config.ts)
 * ngrok แบบฟรีจะตอบหน้าเตือน (HTML) แทน API ถ้า request มาจากเบราว์เซอร์ ยกเว้นมี header นี้
 * ถ้าไม่ได้ใช้ ngrok header นี้ไม่มีผลอะไร
 */
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set("ngrok-skip-browser-warning", "true");
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: "/api/:path*",
};
