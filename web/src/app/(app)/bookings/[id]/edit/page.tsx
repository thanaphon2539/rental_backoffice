"use client";

import { useParams } from "next/navigation";
import type { Booking } from "@/lib/types";
import { BookingForm } from "@/components/BookingForm";
import { ErrorBox, PageHeader, useFetch } from "@/components/ui";

export default function EditBookingPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useFetch<Booking>(`/bookings/${id}`);
  return (
    <>
      <PageHeader title={`แก้ไขการจอง ${data?.bookingNo ?? ""}`} />
      <ErrorBox error={error} />
      {data && <BookingForm booking={data} />}
    </>
  );
}
