// src/lib/staffBooking/calendar.utils.ts

export function pad2(n: number) {
    return String(n).padStart(2, "0");
  }
  
  export function toISODate(d: Date) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  
  export function parseISODate(iso: string) {
    // iso: yyyy-mm-dd
    return new Date(iso + "T00:00:00");
  }
  
  export function addDaysISO(iso: string, days: number) {
    const d = parseISODate(iso);
    d.setDate(d.getDate() + days);
    return toISODate(d);
  }
  
  export function startOfMonthISO(iso: string) {
    const d = parseISODate(iso);
    d.setDate(1);
    return toISODate(d);
  }
  
  export function endOfMonthISO(iso: string) {
    const d = parseISODate(iso);
    d.setMonth(d.getMonth() + 1, 0);
    return toISODate(d);
  }
  
  export function startOfWeekISO(iso: string, weekStartsOn: 0 | 1 = 0) {
    const d = parseISODate(iso);
    const day = d.getDay(); // 0..6
    const diff = (day - weekStartsOn + 7) % 7;
    d.setDate(d.getDate() - diff);
    return toISODate(d);
  }
  
  export function endOfWeekISO(iso: string, weekStartsOn: 0 | 1 = 0) {
    return addDaysISO(startOfWeekISO(iso, weekStartsOn), 6);
  }
  
  export function eachDayInclusive(startISO: string, endISO: string) {
    const out: string[] = [];
    let cur = startISO;
    while (cur <= endISO) {
      out.push(cur);
      cur = addDaysISO(cur, 1);
    }
    return out;
  }
  
  export function monthGridRange(ymdISO: string, weekStartsOn: 0 | 1 = 0) {
    const start = startOfWeekISO(startOfMonthISO(ymdISO), weekStartsOn);
    const end = endOfWeekISO(endOfMonthISO(ymdISO), weekStartsOn);
    return { start, end };
  }
  
  export function formatMonthTitle(ymdISO: string) {
    const d = parseISODate(ymdISO);
    const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
    return `${monthNames[d.getMonth()]} ${d.getFullYear()}`;
  }
  