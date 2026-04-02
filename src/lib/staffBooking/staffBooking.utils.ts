// src/lib/staffBooking/staffBooking.utils.ts

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function addDaysISO(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isWeekday(dateISO: string) {
  const d = new Date(`${dateISO}T00:00:00`);
  const day = d.getDay(); // 0 sun
  return day >= 1 && day <= 5;
}

// [aStart, aEnd) intersects [bStart, bEnd)
export function intersects(aStart: string, aEndEx: string, bStart: string, bEndEx: string) {
  return aStart < bEndEx && bStart < aEndEx;
}
