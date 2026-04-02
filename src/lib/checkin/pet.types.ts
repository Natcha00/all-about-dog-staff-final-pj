// src/lib/checkin/checkin.types.ts

import type { BookingDetail } from "@/src/lib/StatusBookings/booking.types";

export type PetProfile = {
  id: number;
  name: string;
  gender: "male" | "female";
  ageText: string;
  allergyText?: string;
  avatarUrl?: string;

  owner: {
    id: string;
    name: string;
    phone?: string;
  };

  /** ค่าที่อยู่ใน QR (mock) */
  qrValue: string;
};

export type PetWithBookings = {
  pet: PetProfile;
  bookings: BookingDetail[];
};

export type CheckinMode = "scan_qr" | "search";

export type CheckinSearchQuery = {
  bookingId?: string; // เลขจอง
  petName?: string;
  ownerName?: string;
  phone?: string;
};

export type SearchResultRow =
  | {
      kind: "by_booking";
      bookingId: string;
      booking: BookingDetail;
    }
  | {
      kind: "by_pet";
      pet: PetProfile;
      bookings: BookingDetail[];
    }
  | {
      kind: "by_owner";
      owner: { name: string; phone?: string };
      pets: Array<{ pet: PetProfile; bookings: BookingDetail[] }>;
    };
