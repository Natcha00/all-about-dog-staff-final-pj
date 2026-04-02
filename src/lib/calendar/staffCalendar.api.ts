// src/lib/staffBooking/staffCalendar.api.ts
import type { Booking, Pet } from "../staffBooking/staffBooking.types";
import { MOCK_BOOKINGS, MOCK_PETS } from "../staffBooking/staffBooking.mock";
import { eachDayInclusive } from "./date.utils";

export type CalendarItem = {
  bookingId: string;
  serviceType: "boarding" | "swimming";
  petId: number;
  petName: string;

  // range แบบ inclusive (boarding)
  startDateISO: string;
  endDateISO: string;

  // swimming info (optional)
  time?: string;
  isVip?: boolean;

  // ticks
  tick1: boolean; // check-in
  tick2: boolean; // check-out
};

function petNameOf(petId: number, pets: Pet[]) {
  return pets.find((p) => p.id === petId)?.name ?? `Pet#${petId}`;
}

// ✅ show เฉพาะชำระ/ยืนยันแล้ว (ใน mock types ใช้ `verified` แทน legacy `"paid"`)
function isVisible(b: Booking) {
  return b.paymentStatus === "verified";
}

function toCalendarItems(bookings: Booking[], pets: Pet[]): CalendarItem[] {
  const out: CalendarItem[] = [];

  for (const b of bookings) {
    if (!isVisible(b)) continue;

    for (const petId of b.petIds) {
      const si = b.serviceItems.find((x) => x.petId === petId);
      const tick1 = Boolean(si?.checkInAtText);
      const tick2 = Boolean(si?.checkOutAtText);

      if (b.serviceType === "boarding") {
        const start = b.startDateISO!;
        const end = b.endDateISO!;
        out.push({
          bookingId: b.id,
          serviceType: "boarding",
          petId,
          petName: petNameOf(petId, pets),
          startDateISO: start,
          endDateISO: end,
          tick1,
          tick2,
        });
      } else {
        // swimming = day event (start=end=dateISO)
        const d = b.dateISO!;
        out.push({
          bookingId: b.id,
          serviceType: "swimming",
          petId,
          petName: petNameOf(petId, pets),
          startDateISO: d,
          endDateISO: d,
          time: b.slotStart,
          isVip: b.isVip,
          tick1,
          tick2,
        });
      }
    }
  }

  return out;
}

export async function fetchCalendarItems(): Promise<CalendarItem[]> {
  return toCalendarItems(MOCK_BOOKINGS, MOCK_PETS);
}

export async function fetchDayItems(dateISO: string): Promise<CalendarItem[]> {
  const all = await fetchCalendarItems();
  return all.filter((it) => {
    // อยู่ในช่วงวัน (inclusive)
    const days = eachDayInclusive(it.startDateISO, it.endDateISO);
    return days.includes(dateISO);
  });
}
