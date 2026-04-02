// calendar.types.ts
export type CalendarEventStatus = "not_started" | "in_progress" | "done";

export type CalendarEvent = {
  id: string;                 // bookingId หรือ `${bookingId}:${petId}` แล้วแต่จะรวม/แยก
  bookingId: string;

  ownerName: string;
  petNames: string[];
  serviceType: "boarding" | "swimming";
  serviceLabel: string;

  // สำหรับ month view (ช่วงวัน)
  startDateISO: string;       // yyyy-mm-dd (Boarding: start day / Swimming: date)
  endDateISO: string;         // yyyy-mm-dd (Boarding: pickup day / Swimming: same day)

  // สำหรับ day view (เวลา)
  startTime?: string;         // "10:00" (swimming)
  endTime?: string;           // "11:00" (swimming) หรือคำนวณ duration เอง

  // ✅ ติ๊ก
  checkedInAtISO?: string;    // มีค่า => ติ๊ก 1
  checkedOutAtISO?: string;   // มีค่า => ติ๊ก 2

  status: CalendarEventStatus;

  // แสดงผลพิเศษ
  isVip?: boolean;            // swimming
  nights?: number;            // boarding
};
