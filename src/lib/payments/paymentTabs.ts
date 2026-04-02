import type { PaymentStatus } from "./payment.types";

export const paymentTabs = [
  { key: "pending", label: "รออนุมัติ" },
  { key: "waiting_slip", label: "รอแนบสลิป" },
  { key: "slip_uploaded", label: "รอตรวจสลิป" },
  { key: "slip_verified", label: "ตรวจสลิปแล้ว" },
  { key: "finished", label: "เสร็จสิ้น" },
  { key: "cancelled", label: "ยกเลิก" },
] as const;

export type PaymentTabKey = (typeof paymentTabs)[number]["key"];

export type { PaymentStatus };

export type ReviewResult = "APPROVED" | "REJECTED";

export const tabStatusMap: Record<PaymentTabKey, PaymentStatus[]> = {
  pending: ["PENDING_APPROVAL"],
  waiting_slip: ["WAITING_SLIP"],
  slip_uploaded: ["WAITING_REVIEW"],
  slip_verified: ["VERIFIED"],
  finished: ["COMPLETED"],
  cancelled: ["CANCELLED"],
};
