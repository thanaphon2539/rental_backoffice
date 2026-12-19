"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BookingForm } from "@/components/BookingForm";
import { PageHeader } from "@/components/ui";

function NewBooking() {
  const sp = useSearchParams();
  const dressId = sp.get("dressId");
  return <BookingForm initial={{ dressId: dressId ? Number(dressId) : undefined, pickup: sp.get("pickup") ?? undefined }} />;
}

export default function NewBookingPage() {
  return (
    <>
      <PageHeader title="จองชุด" />
      <Suspense><NewBooking /></Suspense>
    </>
  );
}
