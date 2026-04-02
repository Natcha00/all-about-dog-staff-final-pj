// src/app/staff/bookings/[id]/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { BookingDetail } from "@/src/lib/StatusBookings/booking.types";
import PageLoading from "@/src/components/ui/PageLoading";
import { fetchReservationDetail } from "@/src/lib/StatusBookings/booking.api";
import BookingDetailCard from "@/src/components/ui/StatusBookings/BookingDetailCard";
import BookingActions from "@/src/components/ui/StatusBookings/BookingActions";
import BookingTimelineSheet from "@/src/components/ui/StatusBookings/BookingTimelineSheet";

export default function StaffBookingDetailPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams<{ id: string }>();
  const id = params?.id ? decodeURIComponent(params.id) : "";

  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = () => {
    if (!id) return;
    setLoading(true);
    const dogOwnerId = searchParams.get("dogOwnerId") ?? undefined;
    fetchReservationDetail(id, dogOwnerId || undefined)
      .then((res) => {
        if (!res) {
          setBooking(null);
          return;
        }
        if (dogOwnerId) {
          setBooking({
            ...res,
            customer: {
              ...(res.customer ?? { id: "", name: "" }),
              id: String(dogOwnerId),
            },
          });
        } else {
          setBooking(res);
        }
      })
      .finally(() => setLoading(false));
  };

  const dogOwnerIdParam = searchParams.get("dogOwnerId") ?? undefined;

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, dogOwnerIdParam]);
  const [openTimeline, setOpenTimeline] = useState(false);

  const STATUS_LABEL: Record<BookingDetail["status"], string> = {
    pending: "รออนุมัติ",
    waiting_slip: "รอแนบสลิป",
    slip_uploaded: "รอตรวจสลิป",
    slip_verified: "ชำระเงินแล้ว",
    pay_at_store: "รอชำระเงินหน้าร้าน",
    check_in: "กำลังใช้บริการ",
    finished: "เสร็จสิ้น",
    cancelled: "ยกเลิกแล้ว",
  };

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        <div className="relative flex items-center justify-end py-4">
          <p className="absolute left-1/2 -translate-x-1/2 text-sm font-extrabold text-gray-900">รายละเอียดการจอง</p>
        </div>

        {loading ? (
          <PageLoading fullScreen={false} message="กำลังโหลดรายละเอียด..." />
        ) : !booking ? (
          <div className="rounded-2xl bg-white border border-black/5 p-4 text-sm text-gray-600">
            ไม่พบรายการ (id: {id})
          </div>
        ) : (
          <>
            <BookingDetailCard booking={booking} onOpenTimeline={() => setOpenTimeline(true)}
            />

            <BookingActions
              booking={booking}
              staffName="Admin_1"
              onAfterAction={reload}
              onMutateBooking={(next) => setBooking(next)}
            />

            <BookingTimelineSheet
              booking={booking}
              open={openTimeline}
              onClose={() => setOpenTimeline(false)}
              rightAction={
                <span className="text-[12px] text-black/45 font-semibold">
                  ปัจจุบัน: {STATUS_LABEL[booking.status]}
                </span>
              }
            />
          </>
        )}
      </div>
    </main>
  );
}
