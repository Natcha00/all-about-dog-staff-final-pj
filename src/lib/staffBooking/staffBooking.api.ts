// src/lib/staffBooking/staffBooking.api.ts

import type {
  Owner,
  Pet,
  Booking,
  BoardingPackage,
  ServiceType,
  PaymentStatus,
  ServiceItem,
  BookingView,
  Availability,
  CreateBookingPayload,
} from "./staffBooking.types";

import {
  MOCK_OWNERS,
  MOCK_PETS,
  MOCK_BOOKINGS,
  BOARDING_PACKAGES,
  serviceLabelOf,
  uid,
} from "./staffBooking.mock";

import { addDaysISO, todayISO } from "./staffBooking.utils"; // ตรวจสอบว่าได้นำเข้า isWeekday แล้ว

export async function staffFetchAvailability(
  params:
    | { serviceType: "boarding"; startDateISO: string; endDateISO: string; petCount: number }
    | { serviceType: "swimming"; dateISO: string; petCount: number; isVip: boolean }
): Promise<Availability> {
  if (params.serviceType === "boarding") {
    const { startDateISO } = params;

    // ตรวจสอบการมีอยู่ของข้อมูลใน mockAvailability และคำนวณห้องว่างใหม่
    const bookedRooms = mockAvailability.boarding[startDateISO] || { booked: 0, roomsFree: 0 };

    // คำนวณจำนวนห้องที่ว่าง
    const roomsFreeCalculated = 10 - bookedRooms.booked;

    // ส่งคืนข้อมูลการจอง
    return {
      serviceType: "boarding",
      minNights: 1,
      roomsFree: roomsFreeCalculated,  // ส่งค่าห้องที่ว่างใหม่
    };
  }

  if (params.serviceType === "swimming") {
    const { dateISO, isVip } = params;
    const availableSlotsForDate = mockAvailability.swimming[dateISO] || {};  // กรองข้อมูลตามวันที่
    const vipAllowed = isWeekday(dateISO); // ตรวจสอบวันธรรมดาหรือวันหยุด

    if (isVip && !vipAllowed) {
      return {
        serviceType: "swimming",
        slots: Object.keys(availableSlotsForDate).map((slot) => ({
          ...availableSlotsForDate[slot],
          poolFree: 0, // ไม่มีที่ว่างสำหรับ VIP
        })),
        vipAllowed: false,
      };
    }

    return {
      serviceType: "swimming",
      slots: Object.keys(availableSlotsForDate).map((slot) => availableSlotsForDate[slot]),
      vipAllowed,
    };
  }

  return { serviceType: "swimming", slots: [], vipAllowed: false };
}

/* =========================
   in-memory mock db
========================= */

const DB = {
  owners: new Map<string, Owner>(),
  pets: new Map<number, Pet>(),
  bookings: new Map<string, Booking>(),
};

// seed
(function seed() {
  for (const o of MOCK_OWNERS) DB.owners.set(o.id, o);
  for (const p of MOCK_PETS) DB.pets.set(p.id, p);
  for (const b of MOCK_BOOKINGS) DB.bookings.set(b.id, b);
})();

function norm(s: string) {
  return (s ?? "").trim().toLowerCase();
}

function toBookingView(b: Booking): BookingView {
  const owner = DB.owners.get(b.ownerId);
  const petNames = b.petIds.map((id) => DB.pets.get(id)?.name).filter(Boolean) as string[];

  return {
    ...b,
    serviceLabel: serviceLabelOf(b.serviceType),
    ownerName: owner?.name ?? "-",
    ownerPhone: owner?.phone ?? "-",
    petNames,
  };
}

/* =========================
   packages
========================= */

export { BOARDING_PACKAGES };
export async function fetchBoardingPackages(): Promise<BoardingPackage[]> {
  return BOARDING_PACKAGES;
}

/* =========================
   owner / pet
========================= */

export async function staffSearchOwner(q: { name?: string; phone?: string }): Promise<Owner | null> {
  const name = norm(q.name ?? "");
  const phone = norm(q.phone ?? "");
  if (!name && !phone) return null;

  const arr = [...DB.owners.values()];
  const hit = arr.find((o) => {
    const okName = name ? norm(o.name).includes(name) : true;
    const okPhone = phone ? norm(o.phone).includes(phone) : true;
    return okName && okPhone;
  });

  return hit ?? null;
}

export async function staffRegisterOwner(payload: {
  name: string;
  phone: string;
  email?: string;
  address?: string;
}): Promise<Owner> {
  const name = payload.name.trim();
  const phone = payload.phone.trim();
  if (!name) throw new Error("กรุณากรอกชื่อเจ้าของ");
  if (!phone) throw new Error("กรุณากรอกเบอร์โทร");

  const dup = [...DB.owners.values()].some((o) => o.phone === phone);
  if (dup) throw new Error("เบอร์นี้มีในระบบแล้ว");

  const owner: Owner = {
    id: uid("o"),
    name,
    phone,
    email: payload.email?.trim() || undefined,
    address: payload.address?.trim() || undefined,
  };

  DB.owners.set(owner.id, owner);
  return owner;
}

export async function staffFetchPetsByOwner(ownerId: string): Promise<Pet[]> {
  return [...DB.pets.values()].filter((p) => p.ownerId === ownerId);
}

// ✅ export มีจริง (แก้ error staffRegisterPet missing)
export async function staffRegisterPet(payload: {
  ownerId: string;
  name: string;
  gender: "male" | "female";
  ageText: string;
  allergyText?: string;
  avatarUrl?: string;
}): Promise<Pet> {
  const name = payload.name.trim();
  const ageText = payload.ageText.trim();
  if (!payload.ownerId) throw new Error("ownerId หาย");
  if (!name) throw new Error("กรุณากรอกชื่อสุนัข");
  if (!ageText) throw new Error("กรุณากรอกอายุ (ข้อความ)");

  const id = Math.floor(100 + Math.random() * 900000);
  const pet: Pet = {
    id,
    ownerId: payload.ownerId,
    name,
    gender: payload.gender,
    ageText,
    allergyText: payload.allergyText?.trim(),
    avatarUrl: payload.avatarUrl,
    qrValue: `PET:${id}`,
  };
  DB.pets.set(pet.id, pet);
  return pet;
}

/* =========================
   scan QR -> pet + bookings ของ pet
========================= */

export async function staffScanPetQr(qrValue: string): Promise<{ pet: Pet | null; bookings: BookingView[] }> {
  const qr = (qrValue ?? "").trim();
  const pet = [...DB.pets.values()].find((p) => p.qrValue === qr || String(p.id) === qr) ?? null;
  if (!pet) return { pet: null, bookings: [] };

  const bookings = [...DB.bookings.values()]
    .filter((b) => b.petIds.includes(pet.id))
    .sort((a, b) => (b.createdAtISO ?? "").localeCompare(a.createdAtISO ?? ""))
    .map(toBookingView);

  return { pet, bookings };
}

export async function fetchPetProfile(petId: number): Promise<{ pet: Pet | null; bookings: BookingView[] }> {
  const pet = DB.pets.get(petId) ?? null;
  if (!pet) return { pet: null, bookings: [] };

  const bookings = [...DB.bookings.values()]
    .filter((b) => b.petIds.includes(petId))
    .sort((a, b) => (b.createdAtISO ?? "").localeCompare(a.createdAtISO ?? ""))
    .map(toBookingView);

  return { pet, bookings };
}

/* =========================
   availability (mock)
========================= */

// src/lib/staffBooking/staffBooking.api.ts

const mockAvailability: {
  boarding: Record<string, { roomsFree: number; booked: number }>;
  swimming: Record<string, Record<string, { time: string; poolFree: number; bookedLarge: number; bookedSmall: number; bookedVIP: number }>>;
} = {
  boarding: {
    "2026-02-25": { roomsFree: 3, booked: 7 },
    "2026-02-26": { roomsFree: 1, booked: 9 },
  },
  swimming: {
    "2026-02-25": {
      "10:00": { time: "10:00", poolFree: 3, bookedLarge: 2, bookedSmall: 1, bookedVIP: 0 },
      "11:00": { time: "11:00", poolFree: 4, bookedLarge: 1, bookedSmall: 3, bookedVIP: 0 },
      "12:00": { time: "12:00", poolFree: 3, bookedLarge: 2, bookedSmall: 1, bookedVIP: 0 },
      "13:00": { time: "13:00", poolFree: 4, bookedLarge: 1, bookedSmall: 3, bookedVIP: 0 },
      "14:00": { time: "14:00", poolFree: 3, bookedLarge: 2, bookedSmall: 1, bookedVIP: 0 },
      "15:00": { time: "15:00", poolFree: 4, bookedLarge: 1, bookedSmall: 3, bookedVIP: 0 },
      "16:00": { time: "16:00", poolFree: 4, bookedLarge: 1, bookedSmall: 3, bookedVIP: 0 },
      "17:00": { time: "17:00", poolFree: 4, bookedLarge: 1, bookedSmall: 3, bookedVIP: 0 },
    },
    "2026-02-26": {
      "10:00": { time: "10:00", poolFree: 2, bookedLarge: 1, bookedSmall: 1, bookedVIP: 0 },
      "11:00": { time: "11:00", poolFree: 4, bookedLarge: 2, bookedSmall: 2, bookedVIP: 1 },
    },
  },
};

export async function staffChangeBoardingDate(
  bookingId: string,
  newStartDateISO: string,
  newEndDateISO: string
): Promise<Booking> {
  // หาการจองที่ตรงกันจาก DB
  const booking = DB.bookings.get(bookingId);
  if (!booking) throw new Error("ไม่พบการจอง");

  // ตรวจสอบว่ามีการเปลี่ยนแปลงวันหรือไม่
  if (booking.startDateISO !== newStartDateISO || booking.endDateISO !== newEndDateISO) {
    // อัปเดตวันใหม่
    booking.startDateISO = newStartDateISO;
    booking.endDateISO = newEndDateISO;

    // อัปเดตข้อมูลใน mockAvailability
    const bookedRooms = mockAvailability.boarding[booking.startDateISO] || { booked: 0, roomsFree: 0 };

    // คำนวณจำนวนห้องว่าง (roomsFree) จากการจอง
    const roomsFreeCalculated = 10 - bookedRooms.booked;

    // อัปเดต mockAvailability
    mockAvailability.boarding[booking.startDateISO] = {
      roomsFree: roomsFreeCalculated,  // คำนวณห้องที่ว่าง
      booked: bookedRooms.booked,     // จำนวนห้องที่จองแล้ว
    };
  }

  return booking;
}
function isWeekday(dateISO: string): boolean {
  const date = new Date(dateISO);
  const day = date.getDay();
  return day >= 1 && day <= 5; // คืนค่าจริงถ้าเป็นวันจันทร์ถึงศุกร์
}


function ensureOwner(ownerId: string) {
  if (!DB.owners.get(ownerId)) throw new Error("ไม่พบเจ้าของในระบบ");
}

function ensurePets(ownerId: string, petIds: number[]) {
  for (const pid of petIds) {
    const p = DB.pets.get(pid);
    if (!p) throw new Error(`ไม่พบสุนัข id=${pid}`);
    if (p.ownerId !== ownerId) throw new Error(`สุนัข id=${pid} ไม่ได้เป็นของ ownerId=${ownerId}`);
  }
}

function mkServiceItems(petIds: number[]): ServiceItem[] {
  return petIds.map((pid) => ({ petId: pid, status: "waiting" }));
}

function resolvePaymentStatus(input?: PaymentStatus): PaymentStatus {
  return input ?? "verified"; // staff จองแทนลูกค้า -> verified ใน mock
}

export async function staffCreateBooking(payload: CreateBookingPayload): Promise<Booking> {
  if (!payload.ownerId) throw new Error("ownerId หาย");
  if (!payload.petIds || payload.petIds.length === 0) throw new Error("กรุณาเลือกสุนัขอย่างน้อย 1 ตัว");

  ensureOwner(payload.ownerId);
  ensurePets(payload.ownerId, payload.petIds);

  const id = String(Math.floor(202320000 + Math.random() * 9999));
  const createdAtISO = new Date().toISOString();

  const paymentStatus = resolvePaymentStatus(payload.paymentStatus);
  const serviceItems = mkServiceItems(payload.petIds);

  if (payload.serviceType === "boarding") {
    const booking: Booking = {
      id,
      ownerId: payload.ownerId,
      petIds: payload.petIds,
      serviceType: "boarding",
      paymentStatus,
      serviceItems,
      startDateISO: payload.startDateISO,
      endDateISO: payload.endDateISO,
      packageId: payload.packageId,
      note: payload.note?.trim() || undefined,
      createdAtISO,
    };

    DB.bookings.set(booking.id, booking);
    return booking;
  }

  // swimming
  if (payload.isVip && !isWeekday(payload.dateISO)) {
    throw new Error("VIP เหมาสระได้เฉพาะวันธรรมดา");
  }

  const hit = [...DB.bookings.values()].some(
    (b) => b.serviceType === "swimming" && b.dateISO === payload.dateISO && b.slotStart === payload.slotStart
  );
  if (hit) throw new Error("รอบนี้มีคนจองแล้ว (สระไม่ว่าง)");

  const booking: Booking = {
    id,
    ownerId: payload.ownerId,
    petIds: payload.petIds,
    serviceType: "swimming",
    paymentStatus,
    serviceItems,
    dateISO: payload.dateISO,
    slotStart: payload.slotStart,
    slotEnd: payload.slotEnd,
    poolId: payload.poolId,
    isVip: payload.isVip,
    note: payload.note?.trim() || undefined,
    createdAtISO,
  };

  DB.bookings.set(booking.id, booking);
  return booking;
}

/* =========================
   ✅ calendar feed for FullCalendar
========================= */

export type CalendarPetEvent = {
  key: string;
  bookingId: string;
  petId: number;
  petName: string;
  serviceType: ServiceType;
  title: string;
  allDay: boolean;
  start: string;
  end: string;
  tickCount: 0 | 1 | 2;
  extendedProps: {
    status: string;
    bookingId: string;
    petId: number;
    serviceType: ServiceType;
    tickCount: 0 | 1 | 2;
    paymentStatus: PaymentStatus;
  };
};
// เฉพาะ verified (ตรงเงื่อนไข “ก่อน check-in ต้อง verified ก่อน”)
function visible(b: Booking) {
  return b.paymentStatus === "verified";
}

function tickCountOf(b: Booking, petId: number): 0 | 1 | 2 {
  const it = (b.serviceItems ?? []).find((x) => x.petId === petId);
  if (!it) return 0;
  if (it.status === "finished") return 2;
  if (it.status === "active") return 1;
  return 0;
}

// src/lib/staffBooking/staffBooking.api.ts

// ฟังก์ชันที่ใช้แปลงการจองเป็น event สำหรับ Boarding
function toBoardingEvent(
  b: Booking,
  pid: number, // id ของสุนัข
  petName: string
): CalendarPetEvent | null {
  if (!b.startDateISO || !b.endDateISO) return null;

  const tc = tickCountOf(b, pid);
  const tickText = tc === 2 ? "✅✅" : tc === 1 ? "✅" : "";

  // กำหนดวันสิ้นสุดการบริการ
  const endEx = addDaysISO(b.endDateISO, 1);

  // ใช้หมายเลขการจองหรือชื่อรายการจองแทนชื่อสุนัข
  const title = `Booking ID: ${b.id} ${tickText}`;

  return {
    key: `${b.id}_${pid}`,
    bookingId: b.id,
    petId: pid,
    petName, // ชื่อสุนัขยังคงถูกเก็บไว้ในข้อมูล, แต่จะไม่แสดงใน title
    serviceType: "boarding",
    title: title, // ใช้หมายเลขการจองหรือชื่อรายการจอง
    allDay: true,
    start: b.startDateISO,
    end: endEx,
    tickCount: tc,
    extendedProps: {
      bookingId: b.id,
      petId: pid,
      serviceType: "boarding",
      tickCount: tc,
      paymentStatus: b.paymentStatus,
      status: "active", // สถานะการใช้งาน
    },
  };
}

// ฟังก์ชันที่ใช้แปลงการจองเป็น event สำหรับ Swimming
function toSwimmingEvent(
  b: Booking,
  pid: number, // id ของสุนัข
  petName: string
): CalendarPetEvent | null {
  if (!b.dateISO || !b.slotStart || !b.slotEnd) return null;

  const tc = tickCountOf(b, pid);
  const tickText = tc === 2 ? "✅✅" : tc === 1 ? "✅" : "";
  const vipText = b.isVip ? "VIP " : "";

  // ใช้หมายเลขการจองหรือชื่อรายการจองแทนชื่อสุนัข
  const title = `Booking ID: ${b.id} ${vipText}${tickText}`;

  return {
    key: `${b.id}_${pid}`,
    bookingId: b.id,
    petId: pid,
    petName, // ชื่อสุนัขยังคงถูกเก็บไว้ในข้อมูล, แต่จะไม่แสดงใน title
    serviceType: "swimming",
    title: title, // ใช้หมายเลขการจองหรือชื่อรายการจอง
    allDay: false,
    start: `${b.dateISO}T${b.slotStart}:00`,
    end: `${b.dateISO}T${b.slotEnd}:00`,
    tickCount: tc,
    extendedProps: {
      bookingId: b.id,
      petId: pid,
      serviceType: "swimming",
      tickCount: tc,
      paymentStatus: b.paymentStatus,
      status: "active", // สถานะการใช้งาน
    },
  };
}

// ฟังก์ชันดึงข้อมูลการจองจากช่วงเวลา
export async function fetchCalendarItems(
  rangeStartISO: string,
  rangeEndExISO: string
): Promise<CalendarPetEvent[]> {
  const out: CalendarPetEvent[] = [];

  for (const b of DB.bookings.values()) {
    if (!visible(b)) continue; // กรองเฉพาะการจองที่ผ่านการยืนยันการชำระเงินแล้ว

    // สร้าง event สำหรับ boarding และ swimming
    for (const pid of b.petIds) {
      const petName = DB.pets.get(pid)?.name ?? String(pid);

      const ev =
        b.serviceType === "boarding"
          ? toBoardingEvent(b, pid, petName)
          : toSwimmingEvent(b, pid, petName);

      if (ev) out.push(ev);
    }
  }

  // จัดเรียงการแสดงผล
  out.sort((a, b) => a.start.localeCompare(b.start));
  return out;
}
export async function fetchDayItems(dayISO: string): Promise<CalendarPetEvent[]> {
  return fetchCalendarItems(dayISO, addDaysISO(dayISO, 1));
}

export async function __debugDump() {
  return {
    owners: [...DB.owners.values()],
    pets: [...DB.pets.values()],
    bookings: [...DB.bookings.values()].map(toBookingView),
    today: todayISO(),
  };
}


// src/lib/staffBooking/staffBooking.mock.ts

export const MOCK_SWIMMING_SLOTS = [
  {
    time: "10:00",
    poolFree: 2, // จำนวนที่ว่างในสระ
    bookedLarge: 3, // จำนวนสุนัขพันธุ์ใหญ่ที่จองแล้ว
    bookedSmall: 0, // จำนวนสุนัขพันธุ์เล็กที่จองแล้ว
    bookedVIP: 1, // จำนวนสุนัข VIP ที่จองแล้ว
  },
  {
    time: "11:00",
    poolFree: 3,
    bookedLarge: 0,
    bookedSmall: 3,
    bookedVIP: 0,
  },
  {
    time: "12:00",
    poolFree: 3,
    bookedLarge: 2,
    bookedSmall: 2,
    bookedVIP: 1,
  },
  {
    time: "13:00",
    poolFree: 2,
    bookedLarge: 1,
    bookedSmall: 2,
    bookedVIP: 1,
  },
  {
    time: "14:00",
    poolFree: 2,
    bookedLarge: 3,
    bookedSmall: 1,
    bookedVIP: 0,
  },
  {
    time: "15:00",
    poolFree: 4,
    bookedLarge: 1,
    bookedSmall: 2,
    bookedVIP: 0,
  },
  {
    time: "16:00",
    poolFree: 2,
    bookedLarge: 2,
    bookedSmall: 0,
    bookedVIP: 2,
  },
  {
    time: "17:00",
    poolFree: 4,
    bookedLarge: 1,
    bookedSmall: 0,
    bookedVIP: 1,
  },
];