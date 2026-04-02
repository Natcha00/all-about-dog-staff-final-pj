export type DashboardGroupBy = "day" | "week" | "month";

export type ReservationStatusEnum =
  | "pending"
  | "waiting_slip"
  | "slip_uploaded"
  | "slip_verified"
  | "pay_at_store"
  | "check_in"
  | "finished"
  | "cancelled";

export type OfferingType = "boarding" | "swimming";

export type DashboardStatusCounts = {
  [K in ReservationStatusEnum]?: number;
};

export interface DashboardReservationGroupItem {
  key: string;
  label: string;
  total: number;
  byStatus: DashboardStatusCounts;
  byOfferingType: Partial<Record<OfferingType, DashboardStatusCounts>>;
}

export interface DashboardReservationsSummary {
  groupBy: DashboardGroupBy;
  items: DashboardReservationGroupItem[];
}

export interface DashboardBoardingOccupancyItem {
  date: string;
  used: { SMALL: number; LARGE: number; VIP: number };
  capacity: { SMALL: number; LARGE: number; VIP: number };
  occupancyRate: { SMALL: number; LARGE: number; VIP: number };
}

export interface DashboardBoardingSummary {
  nightsSold: number;
  occupancyByDate: DashboardBoardingOccupancyItem[];
}

export interface DashboardSwimmingSlotItem {
  date: string;
  time: string;
  total: number;
  large: number;
  small: number;
}

export interface DashboardSwimmingSummary {
  slots: DashboardSwimmingSlotItem[];
}

export interface DashboardCustomersTopItem {
  dogOwnerId: number;
  dogOwnerName: string;
  phoneNumber?: string;
  reservationCount: number;
  totalSpent: number;
}

export interface DashboardCustomersSummary {
  totalDogOwners: number;
  totalDogs: number;
  totalDogOwnersBooked: number;
  activeOwnerRate: number;
  topCustomers: DashboardCustomersTopItem[];
}

export interface GetDashboardSummaryResponse {
  range: {
    start: string;
    end: string;
  };
  reservations: DashboardReservationsSummary;
  services: {
    boarding: DashboardBoardingSummary;
    swimming: DashboardSwimmingSummary;
  };
  customers: DashboardCustomersSummary;
}

export interface DashboardFilters {
  startDate?: string;
  endDate?: string;
  groupBy?: DashboardGroupBy;
  topCustomerLimit?: number;
}

