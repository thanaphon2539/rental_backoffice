import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // "/" -> หน้าแดชบอร์ด (ใช้ redirects แทน redirect() ในหน้า page เพื่อให้ Next ตรวจ instant navigation ได้)
  // ให้เครื่องอื่นในวงแลน (มือถือ/แท็บเล็ต) เปิด dev server ผ่าน IP ได้
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*", "*.local"],
  // ส่งต่อ /api/* และรูปที่อัปโหลด ไปที่ NestJS
  async rewrites() {
    const api = process.env.API_INTERNAL_URL ?? "http://localhost:4000";
    return [{ source: "/api/:path*", destination: `${api}/:path*` }];
  },
  async redirects() {
    return [{ source: "/", destination: "/dashboard", permanent: false }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // หน้า backoffice ทั้งหมดอยู่หลัง login ฝั่ง browser (ดู AuthGate) จึงไม่มีเนื้อหาให้ prerender
    // ตรวจ instant navigation เฉพาะหน้าที่ประกาศ `export const instant` เอง
    instantInsights: { validationLevel: "manual-warning" },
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
