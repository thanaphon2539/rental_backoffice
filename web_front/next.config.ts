import type { NextConfig } from "next";

/** หน้าร้านสำหรับลูกค้า (พอร์ต 3001): ดูชุด ดูวันว่าง และจองเอง (การจองเข้าสถานะ "รอยืนยัน" ให้หลังร้านตรวจ) */
const nextConfig: NextConfig = {
  // ให้มือถือ/เครื่องอื่นในวงแลนเปิด dev server ผ่าน IP ได้
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  // ส่งต่อไปที่ NestJS เฉพาะ API หน้าร้าน (/public/*) และรูปชุด (/uploads/*)
  // API หลังร้านส่วนอื่นเรียกผ่านเว็บนี้ไม่ได้
  async rewrites() {
    const api = process.env.API_INTERNAL_URL ?? "http://localhost:4000";
    return [
      { source: "/api/public/:path*", destination: `${api}/public/:path*` },
      { source: "/api/uploads/:path*", destination: `${api}/uploads/:path*` },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
