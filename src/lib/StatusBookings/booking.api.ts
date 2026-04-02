// src/lib/StatusBookings/booking.api.ts
import type {
  BookingDetail,
  BookingListItem,
  BookingStatus,
  SlipEvidence,
  AuditEvent,
  ServiceItem,
  ServiceItemStatus,
  SlipDecisionStatus,
} from "./booking.types";

import { mapReservationDetailToBookingDetail } from "./reservationDetail.api";
import type { ReservationDetailApiResponse } from "./reservationDetail.api";
import {
  mapReservationListItemToBookingListItem,
  FRONTEND_TAB_TO_BACKEND,
} from "./reservationList.api";
import type { ReservationListApiResponse } from "./reservationList.api";

// import { MOCK_BOOKINGS, MOCK_BOOKING_DETAILS } from "./booking.mock";

/* =========================
   helpers
========================= */

function nowText() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function sleep(ms = 150) {
  return new Promise((r) => setTimeout(r, ms));
}

function pushAudit(
  b: BookingDetail,
  e: Omit<AuditEvent, "id">
): AuditEvent {
  const ev: AuditEvent = { id: uid("audit"), ...e };
  b.auditTrail = [...(b.auditTrail ?? []), ev];
  return ev;
}

function ensureServiceItems(b: BookingDetail): ServiceItem[] {
  if (b.serviceItems?.length) return b.serviceItems;

  const items: ServiceItem[] = b.pets.map((p) => ({
    id: uid("svc_item"),
    petId: p.id,
    petName: p.name,
    serviceType: b.serviceType,
    status: "waiting",
  }));

  b.serviceItems = items;
  return items;
}

function latestSlipEvidence(b: BookingDetail): SlipEvidence | null {
  const arr = b.slipEvidence ?? [];
  return arr.length ? arr[arr.length - 1] : null;
}

async function parseApiErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string; error?: string };
    return data.message ?? data.error ?? `Request failed (${res.status})`;
  } catch {
    const text = await res.text().catch(() => "");
    return text || `Request failed (${res.status})`;
  }
}

// function updateListItem(bookingId: string, patch: Partial<BookingListItem>) {
//   const idx = MOCK_BOOKINGS.findIndex((x) => x.id === bookingId);
//   if (idx === -1) return;

//   MOCK_BOOKINGS[idx] = { ...MOCK_BOOKINGS[idx], ...patch } as BookingListItem;
// }
/* =========================
   LIST / DETAIL (mock)
========================= */

/** Fetches reservation detail via Next.js API Route (proxy to backend). */
export async function fetchReservationDetail(code: string, dogOwnerId?: string): Promise<BookingDetail | null> {
  const params = new URLSearchParams({ code });
  if (dogOwnerId) {
    params.set("dogOwnerId", dogOwnerId);
  }
  const url = `/api/reservation/detail?${params.toString()}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data: ReservationDetailApiResponse = await res.json();
    if (data.statusCode !== 200 || !data.result) return null;
    return mapReservationDetailToBookingDetail(data.result);
  } catch (e) {
    console.error("fetchReservationDetail", e);
    return null;
  }
}

export type ReservationListCounts = ReservationListApiResponse["counts"];

/** Fetches reservation list via Next.js API Route (proxy to backend). Returns items and counts by status. */
export async function fetchReservationList(
  tab: BookingStatus | "all"
): Promise<{ items: BookingListItem[]; counts: ReservationListCounts }> {
  const backendTab = FRONTEND_TAB_TO_BACKEND[tab];
  const query = backendTab ? `?tab=${encodeURIComponent(backendTab)}` : "";
  const url = `/api/reservation${query}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return { items: [], counts: {} };
    const data: ReservationListApiResponse = await res.json();
    const items = Array.isArray(data.items) ? data.items : [];
    const counts = data.counts ?? {};
    return {
      items: items.map(mapReservationListItemToBookingListItem),
      counts,
    };
  } catch (e) {
    console.error("fetchReservationList", e);
    return { items: [], counts: {} };
  }
}

// export async function fetchStaffBookings(params: {
//   status: BookingStatus | "all";
//   q: string;
// }): Promise<BookingListItem[]> {
//   const { status, q } = params;

//   let list = [...MOCK_BOOKINGS];

//   if (status !== "all") list = list.filter((x) => x.status === status);

//   const keyword = q.trim().toLowerCase();
//   if (keyword) {
//     list = list.filter((b) => {
//       const petText = b.pets.map((p) => p.name ?? "").join(" ").toLowerCase();
//       return (
//         b.id.toLowerCase().includes(keyword) ||
//         b.customer.name.toLowerCase().includes(keyword) ||
//         b.serviceLabel.toLowerCase().includes(keyword) ||
//         petText.includes(keyword)
//       );
//     });
//   }

//   await sleep(120);
//   return list;
// }

// export async function fetchStaffBookingDetail(id: string): Promise<BookingDetail | null> {
//   await sleep(120);
//   return MOCK_BOOKING_DETAILS[id] ?? null;
// }

/* =========================
   ACTIONS (match BookingActions.tsx signatures)
========================= */

// ✅ staffApproveBooking(bookingId, staffName, dogOwnerId?) – call real backend via Next API
export async function staffApproveBooking(
  bookingId: string,
  _staffName: string,
  dogOwnerId?: number
): Promise<BookingDetail | null> {
  try {
    const res = await fetch("/api/reservation/approve", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        dogOwnerId
          ? { code: bookingId, dogOwnerId }
          : { code: bookingId }
      ),
    });
    if (!res.ok) {
      const message = await parseApiErrorMessage(res);
      console.error("staffApproveBooking failed", message);
      throw new Error(message || "Approve booking failed");
    }
    // Backend returns { statusCode, result } same as detail endpoint
    const data: ReservationDetailApiResponse = await res.json();
    if (data.statusCode !== 200 || !data.result) return null;
    return mapReservationDetailToBookingDetail(data.result);
  } catch (e) {
    console.error("staffApproveBooking error", e);
    throw e;
  }
}

// ✅ staffCancelBooking(bookingId, dogOwnerId, cancelReason)
export async function staffCancelBooking(
  bookingId: string,
  dogOwnerId: number,
  cancelReason: string
): Promise<BookingDetail | null> {
  try {
    const res = await fetch("/api/reservation/cancel", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        code: bookingId,
        dogOwnerId,
        cancelReason,
      }),
    });
    if (!res.ok) {
      console.error("staffCancelBooking failed", await res.text());
      return null;
    }

    // backend cancel endpoint returns { success: boolean }
    const data: { success?: boolean } = await res.json().catch(() => ({}));
    if (data.success !== true) {
      console.warn("staffCancelBooking: backend did not return success=true", data);
    }

    // refetch latest detail from backend so UI stays in sync
    const detail = await fetchReservationDetail(bookingId, String(dogOwnerId));
    return detail;
  } catch (e) {
    console.error("staffCancelBooking error", e);
    return null;
  }
}

// ✅ staffUploadSlipByStaff(bookingId, file, staffName, dogOwnerId?) – call real backend via Next API
export async function staffUploadSlipByStaff(
  bookingId: string,
  file: File,
  _staffName: string,
  dogOwnerId?: number
): Promise<BookingDetail | null> {
  try {
    const formData = new FormData();
    formData.append("code", bookingId);
    if (typeof dogOwnerId === "number") {
      formData.append("dogOwnerId", String(dogOwnerId));
    }
    formData.append("file", file);

    const res = await fetch("/api/reservation/slip/upload", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      console.error("staffUploadSlipByStaff failed", await res.text());
      return null;
    }

    const data: ReservationDetailApiResponse = await res.json();
    if (data.statusCode !== 200 || !data.result) return null;

    return mapReservationDetailToBookingDetail(data.result);
  } catch (e) {
    console.error("staffUploadSlipByStaff error", e);
    return null;
  }
}

// ✅ staffApproveSlip(bookingId, staffName, dogOwnerId?) – call real backend via Next API
export async function staffApproveSlip(
  bookingId: string,
  _staffName: string,
  dogOwnerId?: number
): Promise<BookingDetail | null> {
  try {
    const res = await fetch("/api/reservation/slip/verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        typeof dogOwnerId === "number"
          ? { code: bookingId, dogOwnerId }
          : { code: bookingId }
      ),
    });

    if (!res.ok) {
      const message = await parseApiErrorMessage(res);
      console.warn("staffApproveSlip failed", message);
      throw new Error(message || "Approve slip failed");
    }

    const data: ReservationDetailApiResponse = await res.json();
    if (data.statusCode !== 200 || !data.result) return null;

    return mapReservationDetailToBookingDetail(data.result);
  } catch (e) {
    console.warn("staffApproveSlip error", e);
    throw e;
  }
}

// ✅ staffRejectSlip(bookingId, reason, staffName, dogOwnerId?) – call real backend via Next API
export async function staffRejectSlip(
  bookingId: string,
  reason: string,
  _staffName: string,
  dogOwnerId?: number
): Promise<BookingDetail | null> {
  try {
    const res = await fetch("/api/reservation/slip/reject", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(
        typeof dogOwnerId === "number"
          ? { code: bookingId, dogOwnerId, reason }
          : { code: bookingId, reason }
      ),
    });

    if (!res.ok) {
      const message = await parseApiErrorMessage(res);
      console.error("staffRejectSlip failed", message);
      throw new Error(message || "Reject slip failed");
    }

    const data: ReservationDetailApiResponse = await res.json();
    if (data.statusCode !== 200 || !data.result) return null;

    return mapReservationDetailToBookingDetail(data.result);
  } catch (e) {
    console.error("staffRejectSlip error", e);
    throw e;
  }
}

/** POST /reservation/payment/select – choose slip/cash while waiting_slip. */
export async function selectPaymentMethod(
  code: string,
  method: "slip" | "cash",
  dogOwnerId?: number
): Promise<BookingDetail | null> {
  const res = await fetch("/api/reservation/payment/select", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      code,
      method,
      ...(typeof dogOwnerId === "number" ? { dogOwnerId } : {}),
    }),
  });

  if (!res.ok) {
    throw new Error(await parseApiErrorMessage(res));
  }

  const data: ReservationDetailApiResponse = await res.json();
  if (data.statusCode === 200 && data.result) {
    return mapReservationDetailToBookingDetail(data.result);
  }
  return null;
}

/** POST /reservation/checkin – check-in reservation (code + dogOwnerId). */
export async function staffCheckInReservation(
  code: string,
  dogOwnerId: number
): Promise<BookingDetail | null> {
  const res = await fetch("/api/reservation/checkin", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code, dogOwnerId }),
  });
  if (!res.ok) {
    const message = await parseApiErrorMessage(res);
    console.error("staffCheckInReservation failed", message);
    throw new Error(message || "Check-in failed");
  }
  const data = await res.json();
  if (data.statusCode === 200 && data.result) {
    return mapReservationDetailToBookingDetail(data.result);
  }
  return null;
}

/** POST /reservation/confirm-pay-at-store – pay_at_store only (staff). */
export async function staffConfirmPayAtStore(
  code: string,
  dogOwnerId: number
): Promise<BookingDetail | null> {
  const res = await fetch("/api/reservation/confirm-pay-at-store", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code, dogOwnerId }),
  });
  if (!res.ok) {
    const message = await parseApiErrorMessage(res);
    console.error("staffConfirmPayAtStore failed", message);
    throw new Error(message || "Confirm pay at store failed");
  }
  const data = await res.json();
  if (data.statusCode === 200 && data.result) {
    return mapReservationDetailToBookingDetail(data.result);
  }
  return null;
}

/** POST /reservation/checkout – check-out reservation (code + dogOwnerId). */
export async function staffCheckOutReservation(
  code: string,
  dogOwnerId: number
): Promise<BookingDetail | null> {
  const res = await fetch("/api/reservation/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ code, dogOwnerId }),
  });
  if (!res.ok) {
    const message = await parseApiErrorMessage(res);
    console.error("staffCheckOutReservation failed", message);
    throw new Error(message || "Check-out failed");
  }
  const data = await res.json();
  if (data.statusCode === 200 && data.result) {
    return mapReservationDetailToBookingDetail(data.result);
  }
  return null;
}

/* =========================
   Check-in / Check-out (match BookingActions.tsx)
========================= */

// ✅ staffCheckInItem(bookingId, serviceItemId, staffName)
// export async function staffCheckInItem(
//   bookingId: string,
//   serviceItemId: string,
//   staffName: string
// ): Promise<BookingDetail | null> {
//   const b = MOCK_BOOKING_DETAILS[bookingId];
//   if (!b) return null;

//   const t = nowText();
//   const items = ensureServiceItems(b);

//   b.serviceItems = items.map((it) =>
//     it.id === serviceItemId
//       ? ({ ...it, status: "active" as ServiceItemStatus, checkInAtText: t })
//       : it
//   );

//   b.status = "active";

//   pushAudit(b, {
//     type: "check_in",
//     atText: t,
//     actorRole: "staff",
//     actorName: staffName,
//     serviceItemId,
//   });

//   updateListItem(bookingId, { status: b.status, serviceItems: b.serviceItems });

//   await sleep();
//   return b;
// }

// // ✅ staffCheckOutItem(bookingId, serviceItemId, staffName)
// export async function staffCheckOutItem(
//   bookingId: string,
//   serviceItemId: string,
//   staffName: string
// ): Promise<BookingDetail | null> {
//   const b = MOCK_BOOKING_DETAILS[bookingId];
//   if (!b) return null;

//   const t = nowText();
//   const items = ensureServiceItems(b);

//   b.serviceItems = items.map((it) =>
//     it.id === serviceItemId
//       ? ({ ...it, status: "finished" as ServiceItemStatus, checkOutAtText: t })
//       : it
//   );

//   const allDone = (b.serviceItems ?? []).every(
//     (x) => x.status === "finished" || x.status === "no_show"
//   );

//   b.status = allDone ? "completed" : "active";

//   pushAudit(b, {
//     type: "check_out",
//     atText: t,
//     actorRole: "staff",
//     actorName: staffName,
//     serviceItemId,
//   });

//   updateListItem(bookingId, { status: b.status, serviceItems: b.serviceItems });

//   await sleep();
//   return b;
// }