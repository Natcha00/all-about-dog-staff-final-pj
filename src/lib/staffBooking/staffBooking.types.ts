// src/lib/staffBooking/staffBooking.types.ts

export type ServiceType = "boarding" | "swimming";

export type PaymentStatus =
  | "pending"        // ยังไม่จ่าย
  | "waiting_review" // แนบสลิปแล้ว รอตรวจ
  | "verified"       // ผ่านสลิปแล้ว พร้อมให้บริการ
  | "rejected";      // สลิปไม่ผ่าน

export type Owner = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
};

export type Pet = {
  id: number;
  ownerId: string;
  name: string;
  gender: "male" | "female";
  ageText: string;
  allergyText?: string;
  avatarUrl?: string;
  qrValue: string;
};

export type ServiceItemStatus = "waiting" | "active" | "finished" | "no_show";

export type ServiceItem = {
  petId: number;
  status: ServiceItemStatus;
  checkInAtText?: string;
  checkOutAtText?: string;
  noShowAtText?: string;
  noShowReason?: string;
};

export type BoardingPackage = {
  id: string;
  title: string;
  subtitle: string;
  pricePerNight: number;
};

export type ServiceCatalogItem = {
  type: ServiceType;
  label: string;
  iconText: string;
};

export type Booking = {
  id: string;
  ownerId: string;
  petIds: number[];
  serviceType: ServiceType;
  paymentStatus: PaymentStatus;
  serviceItems: ServiceItem[];

  // boarding
  startDateISO?: string; // YYYY-MM-DD
  endDateISO?: string;   // YYYY-MM-DD (pickup day)
  packageId?: string;

  // swimming
  dateISO?: string;      // YYYY-MM-DD
  slotStart?: string;    // HH:mm
  slotEnd?: string;      // HH:mm
  poolId?: string;
  isVip?: boolean;

  note?: string;
  createdAtISO?: string;
};

export type BookingView = Booking & {
  serviceLabel: string;
  ownerName: string;
  ownerPhone: string;
  petNames: string[];
};

export type Availability =
  | { serviceType: "boarding"; minNights: number; roomsFree: number }
  | { serviceType: "swimming"; slots: Array<{ time: string; poolFree: number }>; vipAllowed: boolean };

export type CreateBookingPayload =
  & {
      ownerId: string;
      petIds: number[];
      serviceType: ServiceType;
      paymentStatus?: PaymentStatus;
      note?: string;
    }
  & (
      | {
          serviceType: "boarding";
          startDateISO: string;
          endDateISO: string;
          packageId: string;
        }
      | {
          serviceType: "swimming";
          dateISO: string;
          slotStart: string;
          slotEnd: string;
          poolId: string;
          isVip: boolean;
        }
    );
