// src/lib/StatusBookings/booking.status.ts
import type { BookingStatus } from "./booking.types";

export const BOOKING_STATUS: Array<{ key: BookingStatus; label: string }> = [
  { key: "pending", label: "รออนุมัติ" },
  { key: "waiting_slip", label: "รอแนบสลิป" },
  { key: "pay_at_store", label: "รอชำระเงินหน้าร้าน" },
  { key: "slip_uploaded", label: "รอตรวจสลิป" },
  { key: "slip_verified", label: "ชำระเงินสำเร็จ" },
  { key: "check_in", label: "กำลังใช้บริการ" },
  { key: "finished", label: "เสร็จสิ้น" },
  { key: "cancelled", label: "ยกเลิก" },
];

export const STATUS_LABEL: Record<BookingStatus, string> = BOOKING_STATUS.reduce(
  (acc, s) => {
    acc[s.key] = s.label;
    return acc;
  },
  {} as Record<BookingStatus, string>
);
