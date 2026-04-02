// src/lib/StatusBookings/booking.types.ts

export type ServiceType = "boarding" | "swimming";

export type BookingStatus =
  | "pending"
  | "waiting_slip"
  | "pay_at_store"
  | "slip_uploaded"
  | "slip_verified"
  | "check_in"
  | "finished"
  | "cancelled";

/** From GET /reservation/detail `result.actions` — drives staff UI when present. */
export type ReservationDetailActions = {
  canViewTimeline?: boolean;
  canSelectPaymentMethod?: boolean;
  canUploadSlip?: boolean;
  canCancel?: boolean;
  cancelHint?: string;
  canCheckInAfterSlipVerified?: boolean;
  canConfirmPayAtStoreAndCheckIn?: boolean;
};

export type AuditActorRole = "DOG_OWNER" | "STAFF";

export type AuditEventType =
  | "create_booking"
  | "approve_booking"
  | "cancel_booking"
  | "upload_slip"
  | "approve_slip"
  | "reject_slip"
  | "revoke_slip_approval"
  // ✅ NEW (item-level)
  | "check_in"
  | "check_out"
  | "no_show_item";

export type AuditEvent = {
  id: string;
  type: AuditEventType;
  atText: string;

  actorRole: AuditActorRole;
  performedByName: string; // ✅ บังคับมีชื่อคนทำ

  note?: string;
  label?: string;
  // ✅ ผูก event กับหลักฐานสลิป (ถ้ามี)
  slipEvidenceId?: string;

  // ✅ ผูก event กับ service item (สำคัญสำหรับ per-pet)
  serviceItemId?: string;
  petId?: number;
};

export type SlipDecisionStatus = "pending" | "approved" | "rejected" | "revoked";

export type SlipEvidence = {
  id: string;
  url: string;
  uploadedAtText: string;

  uploadedByRole: "user" | "staff";
  uploadedByName: string;

  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;

  checksum?: string;

  decision?: {
    status: SlipDecisionStatus;
    decidedAtText?: string;
    decidedByRole?: "staff";
    decidedByName?: string;
    reason?: string;
  };
};

export type BookingSlip = {
  url?: string;

  payerName?: string;
  ref?: string;
  transferAtText?: string;
  amount?: number;

  uploadedByRole?: "user" | "staff";
  uploadedByName?: string;
  uploadedAtText?: string;
};

export type BookingAuditSummary = {
  approvedBy?: string;
  approvedAt?: string;

  reviewedBy?: string;
  reviewedAt?: string;

  rejectReason?: string;
};

/* =========================
   ✅ NEW: serviceItems
========================= */

export type ServiceItemStatus = "waiting" | "active" | "finished" | "no_show";

export type ServiceItem = {
  id: string;
  petId: number;
  petName?: string;

  serviceType: ServiceType;
  status: ServiceItemStatus;

  // เวลาเข้า/ออก (บันทึกโดย staff)
  checkInAtText?: string;
  checkOutAtText?: string;

  // กรณีไม่มา
  noShowAtText?: string;
  noShowReason?: string;
};


export type BookingBase = {
  id: string;
  status: BookingStatus;

  serviceType: ServiceType;
  serviceLabel: string;

  // เดิมคุณมี useAtText (เหมาะกับ swimming)
  useAtText: string;
  createdAtText: string;

  customer: { id: string; name: string; phone?: string };
  pets: Array<{ id: number; name?: string }>;
  totalPrice?: number;

  slip?: BookingSlip;
  audit?: BookingAuditSummary;
  slipEvidence?: SlipEvidence[];
  auditTrail?: AuditEvent[];
  serviceItems?: ServiceItem[];
  note?: string;

  /** Set when API returns `result.actions` (staff detail). */
  reservationActions?: ReservationDetailActions;
  /** `slip` | `cash` from reservation detail when backend sends `paymentMethod`. */
  paymentMethod?: "slip" | "cash";

  /** Period info from API (boarding/swimming). For swimming: date + time range; for boarding: date range. */
  period?: {
    date?: string;
    start?: string;
    end?: string;
  };

  /** From API: room/group assignments (e.g. boarding). Prefer over auto-built rooms when present. */
  groups?: Array<{
    groupNumber: number;
    offerCode?: string;
    offerLabel?: string;
    capacity?: number;
    dogIds?: Array<{ dogId: number; name: string; sizeLabel?: string }>;
  }>;
}

export type BoardingInfo = {
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  nights: number;
};

export type SwimmingInfo = {
  date: string;      // YYYY-MM-DD
  time: string;      // HH:mm (รอบ)
  vip?: boolean;     // เหมาสระ
  poolId?: string;   // ถ้ามีหลายสระ
};

export type BoardingBookingDetail = BookingBase & {
  serviceType: "boarding";
  boarding: BoardingInfo;
};

export type SwimmingBookingDetail = BookingBase & {
  serviceType: "swimming";
  swimming: SwimmingInfo;
};

export type BookingDetail = BoardingBookingDetail | SwimmingBookingDetail;
export type BookingListItem = BookingDetail;

