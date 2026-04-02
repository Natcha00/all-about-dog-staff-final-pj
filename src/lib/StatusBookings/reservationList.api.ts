// Types and mapper for GET /reservation?tab=...
import type { BookingListItem, BookingStatus } from "./booking.types";

/* =========================
   API response types
========================= */

export type ReservationListApiItem = {
  id: string;
  status: string;
  serviceType: "swimming" | "boarding";
  statusLabel: string;
  dogs: Array<{ name: string }>;
  dogsLabel: string;
  totalPrice: number;
  date?: string;
  timeSlot?: { start: string; end: string };
  checkInDate?: string;
  checkOutDate?: string;
  dogOwnerId?: number;
};

export type ReservationListApiResponse = {
  counts: {
    pending?: number;
    waiting_slip?: number;
    slip_uploaded?: number;
    slip_verified?: number;
    pay_at_store?: number;
    check_in?: number;
    finished?: number;
    cancelled?: number;
  };
  items: ReservationListApiItem[];
};

const VALID_BOOKING_STATUSES: BookingStatus[] = [
  "pending",
  "waiting_slip",
  "slip_uploaded",
  "slip_verified",
  "pay_at_store",
  "check_in",
  "finished",
  "cancelled",
];

function toBookingStatus(s: string): BookingStatus {
  return VALID_BOOKING_STATUSES.includes(s as BookingStatus) ? (s as BookingStatus) : "pending";
}

/** Frontend tab (BookingStatus) -> backend query param (same values). */
export const FRONTEND_TAB_TO_BACKEND: Record<BookingStatus | "all", string> = {
  all: "",
  pending: "pending",
  waiting_slip: "waiting_slip",
  slip_uploaded: "slip_uploaded",
  slip_verified: "slip_verified",
  pay_at_store: "pay_at_store",
  check_in: "check_in",
  finished: "finished",
  cancelled: "cancelled",
};

/* =========================
   Map one API item -> BookingListItem
========================= */

export function mapReservationListItemToBookingListItem(item: ReservationListApiItem): BookingListItem {
  const status = toBookingStatus(item.status);
  const pets = item.dogs.map((d, idx) => ({ id: idx + 1, name: d.name }));

  const base = {
    id: item.id,
    status,
    serviceType: item.serviceType,
    serviceLabel: item.serviceType === "swimming" ? "จองสระว่ายน้ำ" : "จองห้องพัก",
    createdAtText: "",
    customer: { id: item.dogOwnerId ? String(item.dogOwnerId) : "", name: "" },
    pets,
    totalPrice: item.totalPrice,
  };

  if (item.serviceType === "swimming") {
    const dateText = item.date ?? "-";
    const timeText = item.timeSlot?.start ?? "-";
    return {
      ...base,
      serviceType: "swimming",
      useAtText: `วัน: ${dateText} • รอบ: ${timeText}`,
      swimming: {
        date: item.date ?? "",
        time: item.timeSlot?.start ?? "",
      },
    } as BookingListItem;
  }

  const start = item.checkInDate ?? "-";
  const end = item.checkOutDate ?? "-";
  return {
    ...base,
    serviceType: "boarding",
    useAtText: `ส่ง: ${start} • รับกลับ: ${end}`,
    boarding: {
      startDate: start,
      endDate: end,
      nights: start && end ? Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (24 * 60 * 60 * 1000))) : 0,
    },
  } as BookingListItem;
}
