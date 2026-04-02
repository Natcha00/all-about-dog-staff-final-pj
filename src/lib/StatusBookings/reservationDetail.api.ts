// Types and mapper for GET /reservation/detail?code=...
import type {
  BookingDetail,
  BookingStatus,
  AuditEvent,
  AuditEventType,
  SlipEvidence,
  ServiceItem,
} from "./booking.types";

/* =========================
   API response types
========================= */

export type ReservationDetailApiResult = {
  bookingCode: string;
  status: string;
  statusLabel: string;
  statusHint?: string;
  statusTone?: string;
  serviceType: "swimming" | "boarding";
  serviceLabel: string;
  package?: { code: string; label: string };
  period?: { date?: string; start?: string; end?: string };
  totalPrice: number;
  groups?: Array<{
    groupNumber: number;
    offerCode?: string;
    offerLabel?: string;
    capacity?: number;
    // Backend uses dogIds with dogId + name + sizeLabel
    dogIds?: Array<{ dogId: number; name: string; sizeLabel?: string }>;
  }>;
  note?: string;
  actions?: {
    canViewTimeline?: boolean;
    canSelectPaymentMethod?: boolean;
    canUploadSlip?: boolean;
    canCancel?: boolean;
    cancelHint?: string;
    canCheckInAfterSlipVerified?: boolean;
    canConfirmPayAtStoreAndCheckIn?: boolean;
  };
  /** slip = โอน/สลิป, cash = หน้าร้าน / ว่ายน้ำหลังอนุมัติ ฯลฯ */
  paymentMethod?: "slip" | "cash";
  slip?: {
    required?: boolean;
    status?: string;
    imageUrl?: string;
  };
  timeline?: Array<{
    key: string;
    label: string;
    at: string | null;
    by: string | null;
    performedByName?: string | null;
    detail?: string | null;
    actorRole?: string | null; // 'DOG_OWNER' | 'STAFF' | ...
    ownerId?: number | null;
    ownerName?: string | null;
  }>;
  // boarding may have checkInDate / checkOutDate at top level or inside another field
  checkInDate?: string;
  checkOutDate?: string;
  date?: string;
};

export type ReservationDetailApiResponse = {
  statusCode: number;
  result: ReservationDetailApiResult;
};

const VALID_BOOKING_STATUSES: BookingStatus[] = [
  "pending",
  "waiting_slip",
  "slip_uploaded",
  "slip_verified",
  "pay_at_store",
  "check_in",
  "finished",
  "cancelled",
];

function toBookingStatus(s: string): BookingStatus {
  return VALID_BOOKING_STATUSES.includes(s as BookingStatus) ? (s as BookingStatus) : "pending";
}

/* =========================
   Timeline helpers
========================= */

const TIMELINE_KEY_TO_AUDIT_TYPE: Record<string, AuditEventType> = {
  pending: "create_booking",
  approve_booking: "approve_booking",
  waiting_slip: "approve_booking",
  slip_uploaded: "upload_slip",
  slip_verified: "approve_slip",
  pay_at_store: "approve_slip",
  check_in: "check_in",
  finished: "check_out",
  cancelled: "cancel_booking",
};

const TIMELINE_KEY_TO_ROLE: Record<string, AuditEvent["actorRole"]> = {
  pending: "DOG_OWNER",
  approve_booking: "STAFF",
  waiting_slip: "STAFF",
  slip_uploaded: "DOG_OWNER",
  slip_verified: "STAFF",
  pay_at_store: "STAFF",
  check_in: "STAFF",
  finished: "STAFF",
  cancelled: "STAFF",
};



function buildPetsFromGroups(result: ReservationDetailApiResult): Array<{ id: number; name?: string }> {
  const pets: Array<{ id: number; name?: string }> = [];
  for (const g of result.groups ?? []) {
    for (const p of g.dogIds ?? []) {
      pets.push({ id: p.dogId, name: p.name });
    }
  }
  if (pets.length > 0) return pets;
  return [{ id: 0, name: "-" }];
}

function buildServiceItemsFromGroups(
  result: ReservationDetailApiResult,
  serviceType: "swimming" | "boarding"
): ServiceItem[] {
  const items: ServiceItem[] = [];
  let idx = 0;
  for (const g of result.groups ?? []) {
    for (const p of g.dogIds ?? []) {
      items.push({
        id: `svc_${result.bookingCode}_${idx}`,
        petId: p.dogId,
        petName: p.name,
        serviceType,
        status: "waiting",
      });
      idx += 1;
    }
  }
  return items;
}

function buildAuditTrailFromTimeline(
  bookingCode: string,
  timeline: ReservationDetailApiResult["timeline"]
): AuditEvent[] {
  if (!timeline?.length) return [];
  const events: AuditEvent[] = [];
  let seq = 0;
  for (const t of timeline) {
    if (t.at == null && t.by == null) continue;
    const type = TIMELINE_KEY_TO_AUDIT_TYPE[t.key] ?? "create_booking";
    const defaultRole = TIMELINE_KEY_TO_ROLE[t.key] ?? "STAFF";

    // เริ่มจาก role ที่ backend ส่งมา (actorRole) ก่อน:
    // - DOG_OWNER -> user (ลูกค้า)
    // - STAFF    -> staff (พนักงาน)
    const apiRole = (t.actorRole ?? "").toUpperCase();
    let actorRole: AuditEvent["actorRole"];

    // Safety guard: มีบาง event ที่ "ลูกค้า" ไม่มีสิทธิ์ทำ เช่น approve_booking / waiting_slip
    // ถ้า backend ส่ง actorRole = DOG_OWNER มาให้ event เหล่านี้ ให้บังคับมองเป็น staff
    const effectiveApiRole =
      apiRole === "DOG_OWNER" &&
      (t.key === "approve_booking" ||
        t.key === "waiting_slip" ||
        t.key === "slip_verified" ||
        t.key === "pay_at_store")
        ? "STAFF"
        : apiRole;

    if (effectiveApiRole === "DOG_OWNER") {
      actorRole = "DOG_OWNER";
    } else if (effectiveApiRole === "STAFF") {
      actorRole = "STAFF";
    } else {
      // fallback เดิม ตามประเภท event
      actorRole = defaultRole;
    }

    let note: string | undefined;

    if (t.detail && t.detail.trim()) {
      let detailText = t.detail.trim();

      // ถ้า backend ส่งข้อความรูปแบบ "ผู้ทำ: X • <ข้อความ>"
      // ให้ตัดส่วน "ผู้ทำ: X •" ทิ้ง เพื่อไม่ให้ซ้ำกับ label ผู้ทำ ด้านหน้า
      const mPrefix = /^ผู้ทำ:\s*[^•]+•\s*(.+)$/.exec(detailText);
      if (mPrefix) {
        detailText = mPrefix[1].trim();
      }

      note = detailText;
      if (detailText.includes("โดยพนักงาน")) {
        actorRole = "STAFF";
      } else if (detailText.includes("โดยลูกค้า")) {
        actorRole = "DOG_OWNER";
      }
    }

    events.push({
      id: `audit_${bookingCode}_${seq}`,
      type,
      atText: t.at ?? "",
      actorRole,
      performedByName: t.performedByName ?? "",
      note,
    });
    seq += 1;
  }
  return events;
}

function buildSlipEvidence(result: ReservationDetailApiResult): SlipEvidence[] {
  const url = result.slip?.imageUrl?.trim();
  if (!url) return [];
  return [
    {
      id: `slip_${result.bookingCode}`,
      url,
      uploadedAtText: "-",
      uploadedByRole: "user",
      uploadedByName: "-",
      decision: result.slip?.status === "verified" ? { status: "approved" } : { status: "pending" },
    },
  ];
}

export function mapReservationDetailToBookingDetail(result: ReservationDetailApiResult): BookingDetail {
  const status = toBookingStatus(result.status);
  const pets = buildPetsFromGroups(result);
  const serviceItems = buildServiceItemsFromGroups(result, result.serviceType);
  const auditTrail = buildAuditTrailFromTimeline(result.bookingCode, result.timeline);
  const slipEvidence = buildSlipEvidence(result);

  // =========================
  // Normalized date / time fields (reuse logic similar to customer detail)
  // - boarding: startAt/endAt from checkInDate/checkOutDate (fallback period.start/end)
  // - swimming: startAt from date (fallback from bookingCode), slotLabel from period.start/end
  // =========================

  let startAt = "";
  let endAt: string | undefined;
  let slotLabel: string | undefined;
  let createdAtText = "";
  let customerId = "";
  let customerName = "";

  if (result.serviceType === "boarding") {
    startAt = result.checkInDate ?? result.period?.start ?? "";
    endAt = result.checkOutDate ?? result.period?.end;
  } else {
    const dateFromApi = result.period?.date ?? result.date;

    let dateFromCode: string | undefined;
    const m = /^RSV-(\d{4})(\d{2})(\d{2})-/.exec(result.bookingCode);
    if (m) {
      const [, y, mm, dd] = m;
      dateFromCode = `${y}-${mm}-${dd}`;
    }

    const date = dateFromApi ?? dateFromCode ?? result.period?.start ?? "";
    const slotStart = result.period?.start ?? "";
    const slotEnd = result.period?.end ?? "";

    startAt = date;
    if (slotStart && slotEnd) {
      slotLabel = `${slotStart} - ${slotEnd}`;
    }
  }

  // Derive createdAt / customer information from timeline if available
  if (Array.isArray(result.timeline) && result.timeline.length > 0) {
    // createdAtText: ใช้เวลาที่เก่าสุดใน timeline (หรือ entry แรกที่มี at)
    let minTs = Infinity;
    let minAt: string | undefined;
    for (const t of result.timeline) {
      if (!t.at) continue;
      const ts = new Date(t.at).getTime();
      if (Number.isNaN(ts)) continue;
      if (ts < minTs) {
        minTs = ts;
        minAt = t.at;
      }
    }
    if (minAt) {
      createdAtText = minAt;
    }

    // customer: ใช้ owner คนแรกที่มี ownerId/ownerName
    for (const t of result.timeline) {
      if (t.ownerId != null || t.ownerName) {
        if (t.ownerId != null) customerId = String(t.ownerId);
        if (t.ownerName) customerName = t.ownerName;
        break;
      }
    }
  }

  const base = {
    id: result.bookingCode,
    status,
    serviceType: result.serviceType,
    serviceLabel: result.serviceLabel,
    period: result.period,
    groups: result.groups,
    useAtText: result.period
      ? `รอบ ${result.period.start}–${result.period.end}`
      : result.checkInDate && result.checkOutDate
        ? `ส่ง: ${result.checkInDate} • รับกลับ: ${result.checkOutDate}`
        : "-",
    createdAtText,
    customer: { id: customerId, name: customerName },
    // extra helper fields (used by staff UI cards)
    startAt,
    endAt,
    slotLabel,
    pets,
    totalPrice: result.totalPrice,
    slip: result.slip?.imageUrl
      ? { url: result.slip.imageUrl, amount: result.totalPrice }
      : undefined,
    slipEvidence: slipEvidence.length ? slipEvidence : undefined,
    auditTrail: auditTrail.length ? auditTrail : undefined,
    serviceItems: serviceItems.length ? serviceItems : undefined,
    note: result.note,
    ...(() => {
      if (!result.actions) {
        return { paymentMethod: result.paymentMethod };
      }
      const reservationActions = {
        canViewTimeline: result.actions.canViewTimeline,
        canSelectPaymentMethod: result.actions.canSelectPaymentMethod,
        canUploadSlip: result.actions.canUploadSlip,
        canCancel: result.actions.canCancel,
        cancelHint: result.actions.cancelHint,
        canCheckInAfterSlipVerified: result.actions.canCheckInAfterSlipVerified,
        canConfirmPayAtStoreAndCheckIn: result.actions.canConfirmPayAtStoreAndCheckIn,
      };
      const hasAnyHint = Object.values(reservationActions).some((v) => v !== undefined);
      return {
        reservationActions: hasAnyHint ? reservationActions : undefined,
        paymentMethod: result.paymentMethod,
      };
    })(),
  };

  // Room plan (1/2/3) for boarding, derived from package.code if available.
  // This is used only by UI via (booking as any).plan / planLabel.
  if (result.serviceType === "boarding") {
    let plan: 1 | 2 | 3 | undefined;
    const code = result.package?.code?.toLowerCase() ?? "";

    if (code.includes("vip") || code.includes("3")) {
      plan = 3;
    } else if (code.includes("2") || code.includes("together") || code.includes("group")) {
      plan = 2;
    } else if (code) {
      plan = 1;
    }

    if (plan) {
      (base as any).plan = plan;
      // ใช้ label จาก backend ถ้ามี เช่น "แบบมาตรฐาน" / "แบบ 2 : นอนด้วยกัน"
      if (result.package?.label) {
        (base as any).planLabel = result.package.label;
      }
    }
  }

  if (result.serviceType === "swimming") {
    return {
      ...base,
      serviceType: "swimming",
      swimming: {
        date: result.date ?? "",
        time: result.period?.start ?? "",
      },
    } as BookingDetail;
  }

  const start = result.checkInDate ?? "";
  const end = result.checkOutDate ?? "";
  const nights = start && end ? Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (24 * 60 * 60 * 1000))) : 0;
  return {
    ...base,
    serviceType: "boarding",
    boarding: {
      startDate: start,
      endDate: end,
      nights,
    },
  } as BookingDetail;
}
