// src/lib/StatusBookings/customer.mock.ts
import type { CustomerProfile } from "./customer.types";

export const MOCK_CUSTOMERS: Record<string, CustomerProfile> = {
  c001: { id: "c001", name: "คุณพั้น", phone: "09x-xxx-xxxx", note: "ลูกค้าประจำ" },
  c002: { id: "c002", name: "คุณนิด", phone: "08x-xxx-xxxx" },
  c003: { id: "c003", name: "คุณบีม", phone: "06x-xxx-xxxx" },
};
