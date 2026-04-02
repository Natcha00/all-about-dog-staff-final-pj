// src/lib/staffBooking/staffBooking.mock.ts

import type {
  Owner,
  Pet,
  BoardingPackage,
  ServiceCatalogItem,
  ServiceType,
  PaymentStatus,
  ServiceItem,
  Booking,
} from "./staffBooking.types";

import { PLACEHOLDER_DOG_IMAGE } from "@/src/lib/placeholders";
import { todayISO, addDaysISO } from "./staffBooking.utils";

export function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

export function serviceLabelOf(t: ServiceType) {
  return t === "boarding" ? "รับฝากเลี้ยง" : "สระว่ายน้ำ";
}

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  { type: "boarding", label: "รับฝากเลี้ยง", iconText: "🏠" },
  { type: "swimming", label: "สระว่ายน้ำ", iconText: "🏊" },
];

export const BOARDING_PACKAGES: BoardingPackage[] = [
  { id: "pk_basic", title: "Basic", subtitle: "พัก + ดูแลทั่วไป", pricePerNight: 490 },
  { id: "pk_plus", title: "Plus", subtitle: "เพิ่มอาบน้ำ 1 ครั้ง", pricePerNight: 690 },
  { id: "pk_premium", title: "Premium", subtitle: "กล้อง + รายงานรายวัน", pricePerNight: 890 },
];

export const MOCK_OWNERS: Owner[] = [
  { id: "o_1", name: "คุณจิราภา เลา", phone: "0991112222", email: "jira@example.com", address: "Bangkok" },
  { id: "o_2", name: "คุณทรงง ชัย", phone: "0812345678", email: "song@example.com", address: "Chonburi" },
];

export const MOCK_PETS: Pet[] = [
  {
    id: 201,
    ownerId: "o_2",
    name: "ปลาป้อง",
    gender: "male",
    ageText: "2 ปี 4 เดือน",
    allergyText: "สิ่งที่แพ้: -",
    avatarUrl: PLACEHOLDER_DOG_IMAGE,
    qrValue: "PET:201",
  },
  {
    id: 202,
    ownerId: "o_2",
    name: "โลมา",
    gender: "female",
    ageText: "3 ปี 0 เดือน",
    allergyText: "สิ่งที่แพ้: แลคโตส",
    avatarUrl: PLACEHOLDER_DOG_IMAGE,
    qrValue: "PET:202",
  },
];

function mkServiceItems(petIds: number[], preset?: Partial<Record<number, ServiceItem["status"]>>) {
  return petIds.map((pid) => {
    const status = preset?.[pid] ?? "waiting";
    return { petId: pid, status } as ServiceItem;
  });
}

const VERIFIED: PaymentStatus = "verified";

// NOTE: สร้าง mock ให้ “สัตว์ตัวเดียวมีทั้ง boarding และ swimming” ได้
const D0 = todayISO();
const D1 = addDaysISO(D0, 1);
const D2 = addDaysISO(D0, 2);

export const MOCK_BOOKINGS: Booking[] = [
  // ✅ swimming — รายชั่วโมง (timeGrid)

  // ✅ boarding — ข้ามคืน (ลากยาว all-day)
  // 2 คืน: start D0 -> pickup D2 (จะโชว์ 3 วัน)
  {
    id: "202320120",
    ownerId: "o_2",
    petIds: [201],
    serviceType: "boarding",
    paymentStatus: VERIFIED,
    serviceItems: mkServiceItems([201], { 201: "waiting" }),
    startDateISO: D0,
    endDateISO: D2,
    packageId: "pk_plus",
    createdAtISO: new Date().toISOString(),
    note: "ฝากเลี้ยง 2 คืน",
  },

  // ✅ swimming VIP (weekday only + pool free)
  {
    id: "202320130",
    ownerId: "o_2",
    petIds: [201],
    serviceType: "swimming",
    paymentStatus: VERIFIED,
    serviceItems: mkServiceItems([201], { 201: "waiting" }),
    dateISO: D1,
    slotStart: "10:00",
    slotEnd: "11:00",
    poolId: "pool_b",
    isVip: true,
    createdAtISO: new Date().toISOString(),
    note: "VIP เหมาสระ",
  },
];
