import { Suspense } from "react";
import { AuthGate } from "@/components/auth";
import { Shell } from "@/components/Shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-zinc-500">กำลังโหลด…</div>}>
      <AuthGate>
        <Shell>{children}</Shell>
      </AuthGate>
    </Suspense>
  );
}
