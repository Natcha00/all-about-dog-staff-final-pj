// src/lib/staffBooking/date.utils.ts

export function pad2(n: number) {
    return String(n).padStart(2, "0");
  }
  
  export function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  
  export function parseISO(dateISO: string) {
    // local date
    const [y, m, d] = dateISO.split("-").map(Number);
    return new Date(y, (m ?? 1) - 1, d ?? 1);
  }
  
  export function formatISO(d: Date) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }
  
  export function addDaysISO(dateISO: string, days: number) {
    const d = parseISO(dateISO);
    d.setDate(d.getDate() + days);
    return formatISO(d);
  }
  
  export function startOfMonthISO(monthISO: string) {
    // monthISO: "YYYY-MM"
    const [y, m] = monthISO.split("-").map(Number);
    return formatISO(new Date(y, (m ?? 1) - 1, 1));
  }
  
  export function endOfMonthISO(monthISO: string) {
    const [y, m] = monthISO.split("-").map(Number);
    // day 0 of next month = last day of current month
    return formatISO(new Date(y, (m ?? 1), 0));
  }
  
  export function getMonthISO(d: Date) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
  }
  
  export function eachDayInclusive(startISO: string, endISO: string) {
    const out: string[] = [];
    let cur = startISO;
    out.push(cur);
    while (cur !== endISO) {
      cur = addDaysISO(cur, 1);
      out.push(cur);
      if (out.length > 370) break; // safety
    }
    return out;
  }
  
  export function isSameISO(a: string, b: string) {
    return a === b;
  }
  
  export function dayOfWeekISO(dateISO: string) {
    return parseISO(dateISO).getDay(); // 0 Sun ... 6 Sat
  }
  
  export function monthLabel(d: Date) {
    return d.toLocaleString("en-US", { month: "long" });
  }
  