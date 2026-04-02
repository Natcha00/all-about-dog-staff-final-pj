import type { BookingDetail } from "@/src/lib/StatusBookings/booking.types";
import { MOCK_BOOKING_DETAILS } from "@/src/lib/StatusBookings/booking.mock";
import type { PetProfile } from "./pet.mock";
import { PETS } from "./pet.mock";

function findPetByQr(qrValue: string): PetProfile | null {
  return PETS.find((p) => p.qrValue === qrValue) ?? null;
}

function findPetById(petId: number): PetProfile | null {
  return PETS.find((p) => p.id === petId) ?? null;
}

async function fetchBookingsByPetId(petId: number): Promise<BookingDetail[]> {
  const all = Object.values(MOCK_BOOKING_DETAILS);
  return all
    .filter((b) => (b.pets ?? []).some((p) => p.id === petId))
    // sort ใกล้ปัจจุบันก่อน (ถ้าต้องการ)
    .sort((a, b) => (a.id < b.id ? 1 : -1));
}

// ✅ scan QR -> ได้ profile + bookings (boarding+swimming ปนกัน)
export async function staffScanPetQr(qrValue: string): Promise<{ pet: PetProfile | null; bookings: BookingDetail[] }> {
  const pet = findPetByQr(qrValue);
  if (!pet) return { pet: null, bookings: [] };
  const bookings = await fetchBookingsByPetId(pet.id);
  return { pet, bookings };
}

// ✅ เข้า page ด้วย petId ตรง ๆ
export async function fetchPetProfile(petId: number): Promise<{ pet: PetProfile | null; bookings: BookingDetail[] } | null> {
  const pet = findPetById(petId);
  if (!pet) return null;
  const bookings = await fetchBookingsByPetId(petId);
  return { pet, bookings };
}

// src/lib/checkin/checkin.api.ts

export async function staffScanBookingQr(qr: string) {
  // mock: รองรับ "BOOKING:202320076" หรือ "202320076"
  const cleaned = (qr ?? "").trim();
  const id = cleaned.includes(":") ? cleaned.split(":").pop() : cleaned;

  // ทำ delay นิดนึงให้เหมือนเรียก API
  await new Promise((r) => setTimeout(r, 250));

  if (!id) return null;

  // ✅ shape ให้ยืดหยุ่น
  return {
    bookingId: id,
    booking: { id },
  };
}
