// src/lib/date/date.utils.ts

/**
 * Parse ISO 8601 หรือ YYYY-MM-DD เป็น Date object
 * ถ้า value ไม่ถูกต้องคืน null
 */
export function parseIsoToDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

/**
 * แสดงวันที่แบบไทย (Bangkok) เช่น "18/03/2569"
 */
export function formatDateThai(value?: string | null): string {
  const d = parseIsoToDate(value);
  if (!d) return "-";
  try {
    return d.toLocaleDateString("th-TH", {
      timeZone: "Asia/Bangkok",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return d.toLocaleDateString("th-TH");
  }
}

/**
 * แสดงวัน+เวลาแบบไทย (Bangkok) เช่น "18/03/2569 13:00"
 */
export function formatDateTimeThai(value?: string | null): string {
  const d = parseIsoToDate(value);
  if (!d) return "-";
  try {
    return d.toLocaleString("th-TH", {
      timeZone: "Asia/Bangkok",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return d.toLocaleString("th-TH");
  }
}

/**
 * สำหรับ swimming: date + timeSlot
 * ตัวอย่าง: "18/03/2569\n13:00 - 14:00"
 */
export function formatSwimBookingThai(
  dateIso?: string | null,
  timeSlot?: { start?: string; end?: string } | null
): string {
  const dateText = formatDateThai(dateIso);
  if (!timeSlot?.start || !timeSlot?.end) return dateText;
  return `${dateText}\n${timeSlot.start} - ${timeSlot.end}`;
}

