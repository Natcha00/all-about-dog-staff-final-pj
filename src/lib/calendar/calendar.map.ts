import type { BookingDetail, ServiceItemStatus } from "@/src/lib/StatusBookings/booking.types";

export type CalendarEvent = {
  id: string;
  title: string;
  kind: "boarding" | "swimming";
  start: Date;
  end: Date;         // end-exclusive สำหรับ render
  allDay: boolean;
  statusBadge: "" | "✅" | "✅✅";
  petLabel: string;  // "ปลาป๋อง" หรือ "ปลาป๋อง, อัลมอนด์"
  isVip?: boolean;
  poolId?: string;
};

function toDate(d: string, t = "00:00") {
  return new Date(`${d}T${t}:00`);
}

function addDays(date: Date, days: number) {
  const x = new Date(date);
  x.setDate(x.getDate() + days);
  return x;
}

function statusToBadge(st?: ServiceItemStatus) {
  if (st === "active") return "✅";
  if (st === "finished") return "✅✅";
  return "";
}

export function mapBookingsToCalendarEvents(bookings: BookingDetail[]): CalendarEvent[] {
  return bookings.map((b) => {
    const pets = (b.pets ?? []).map((p) => p.name ?? `#${p.id}`).join(", ");
    const firstItemStatus = b.serviceItems?.[0]?.status; // ถ้าต้อง per-pet จริง ๆ ค่อยแตก event รายตัว
    const badge = statusToBadge(firstItemStatus);

    if (b.serviceType === "boarding" && b.boarding) {
      const start = toDate(b.boarding.startDate, "00:00");

      // boarding “โชว์เป็นแถบข้ามวัน” แบบ google calendar => ใช้ allDay + endExclusive (วัน pickup + 1)
      // เพราะคุณต้องการ: 1 คืน = 2 วัน, 2 คืน = 3 วัน
      const endExclusive = addDays(toDate(b.boarding.endDate, "00:00"), 1);

      return {
        id: b.id,
        title: `${badge}${badge ? " " : ""}${b.serviceLabel}`,
        kind: "boarding",
        start,
        end: endExclusive,
        allDay: true,
        statusBadge: badge,
        petLabel: pets,
      };
    }

    // swimming
    if (b.serviceType === "swimming" && b.swimming) {
      const startTimeRaw = b.period?.start ?? b.swimming.time ?? "10:00";
      const startTime = startTimeRaw.slice(0, 5);
      const start = toDate(b.swimming.date, startTime);
      let end: Date;
      if (b.period?.end) {
        end = toDate(b.swimming.date, b.period.end.slice(0, 5));
      } else {
        end = new Date(start.getTime() + 60 * 60 * 1000);
      }
      if (end.getTime() <= start.getTime()) {
        end = new Date(start.getTime() + 60 * 60 * 1000);
      }
      return {
        id: b.id,
        title: `${badge}${badge ? " " : ""}${b.serviceLabel}`,
        kind: "swimming",
        start,
        end,
        allDay: false,
        statusBadge: badge,
        petLabel: pets,
        isVip: b.swimming.vip,
        poolId: b.swimming.poolId,
      };
    }

    // fallback
    return {
      id: b.id,
      title: `${badge}${badge ? " " : ""}${b.serviceLabel}`,
      kind: b.serviceType,
      start: new Date(),
      end: new Date(),
      allDay: false,
      statusBadge: badge,
      petLabel: pets,
    };
  });
}
