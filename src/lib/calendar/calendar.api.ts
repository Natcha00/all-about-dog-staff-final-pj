// src/lib/calendar/calendar.api.ts
import type { BookingDetail, BookingListItem } from "@/src/lib/StatusBookings/booking.types";
import { fetchReservationDetail, fetchReservationList } from "@/src/lib/StatusBookings/booking.api";

export type CalendarViewMode = "month" | "day";

export type CalendarEvent = {
  id: string;
  title: string;
  start: string; // ISO
  end: string;   // ISO
  bookingId: string;
  serviceType: "boarding" | "swimming";
  status: BookingListItem["status"];
  colorKey: "orange" | "green" | "purple" | "gray";
  meta?: {
    petNames: string[];
    ownerName: string;
    note?: string;
    // สำหรับ day view
    startTimeText?: string;
    endTimeText?: string;
  };
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/**
 * รับรูปแบบ useAtText ของคุณที่เป็น "DD/MM/YYYY HH:mm"
 * คืน Date
 */
export function parseDT_TH(dtText: string): Date | null {
  const s = (dtText ?? "").trim();
  if (!s) return null;
  // DD/MM/YYYY HH:mm
  const [dPart, tPart] = s.split(" ");
  if (!dPart) return null;
  const [dd, mm, yyyy] = dPart.split("/").map((x) => Number(x));
  const [hh = 0, mi = 0] = (tPart ?? "00:00").split(":").map((x) => Number(x));
  if (!dd || !mm || !yyyy) return null;
  return new Date(yyyy, mm - 1, dd, hh, mi, 0, 0);
}

export function toISO(d: Date) {
  // local time -> ISO string (keep as ISO for transport)
  // For UI we will format by Date object later
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
}

/**
 * boarding: สมมติว่าใน booking.note/fields คุณมี start/end อยู่แล้ว
 * แต่ mock ตอนนี้คุณมี useAtText แค่อันเดียว → ผมทำ fallback:
 * - boarding = event แบบทั้งวัน 1 วัน (00:00-23:59)
 * - swimming = event แบบ 1 ชั่วโมง starting at useAtText
 *
 * ถ้าคุณมี start/end จริง (เช่น query start,end,startTime,endTime) ค่อย map ให้ตรงได้
 */
function bookingToEvent(b: BookingListItem): CalendarEvent | null {
  const useAt = parseDT_TH(b.useAtText);
  if (!useAt) return null;

  const petNames = (b.pets ?? []).map((p) => p.name ?? `#${p.id}`);
  const ownerName = b.customer?.name ?? "-";

  // สีแบบ google calendar-ish
  const colorKey: CalendarEvent["colorKey"] =
    b.serviceType === "boarding" ? "orange" : "green";

  if (b.serviceType === "boarding") {
    // all-day 1 day fallback
    const start = new Date(useAt);
    start.setHours(0, 0, 0, 0);
    const end = new Date(useAt);
    end.setHours(23, 59, 0, 0);

    return {
      id: `evt_${b.id}_boarding`,
      title: `${petNames.join(", ")} • ฝากเลี้ยง`,
      start: toISO(start),
      end: toISO(end),
      bookingId: b.id,
      serviceType: "boarding",
      status: b.status,
      colorKey,
      meta: { petNames, ownerName, note: (b as any).note },
    };
  }

  // swimming (1-hour slot fallback)
  const start = new Date(useAt);
  const end = new Date(useAt);
  end.setHours(end.getHours() + 1);

  return {
    id: `evt_${b.id}_swim`,
    title: `${petNames.join(", ")} • ว่ายน้ำ`,
    start: toISO(start),
    end: toISO(end),
    bookingId: b.id,
    serviceType: "swimming",
    status: b.status,
    colorKey,
    meta: {
      petNames,
      ownerName,
      startTimeText: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      endTimeText: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
      note: (b as any).note,
    },
  };
}

/** ดึงรายการจองทั้งหมด -> map เป็น events */
export async function fetchCalendarEvents(): Promise<CalendarEvent[]> {
  const { items: list } = await fetchReservationList("all");
  return list
    .map(bookingToEvent)
    .filter(Boolean) as CalendarEvent[];
}

/** สำหรับกด event แล้วอยากไปหน้า detail เดิม */
export async function fetchBookingDetailById(id: string): Promise<BookingDetail | null> {
  return fetchReservationDetail(id);
}
