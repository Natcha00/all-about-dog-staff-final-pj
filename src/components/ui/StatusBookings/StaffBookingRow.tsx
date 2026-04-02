"use client";

import React from "react";
import type { BookingStatus } from "@/src/lib/StatusBookings/booking.types";
import { useRouter } from "next/navigation";

/** Row shape for legacy staff booking lists (not the same as staffBooking.types `Booking`). */
export type StaffBookingRowStatus =
  | BookingStatus
  | "pending_approval"
  | "waiting_review"
  | "verified"
  | "active"
  | "completed";

export type StaffBookingItem = {
  id: string;
  code: string;
  status: StaffBookingRowStatus;
  serviceLabel: string;
  useAtText: string;
  createdAtText: string;
};

function StatusPill({ status }: { status: StaffBookingItem["status"] }) {
  const map: Record<string, string> = {
    pending: "bg-amber-50 text-amber-800 ring-amber-200",
    waiting_slip: "bg-slate-50 text-slate-700 ring-slate-200",
    slip_uploaded: "bg-orange-50 text-orange-800 ring-orange-200",
    slip_verified: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    pay_at_store: "bg-teal-50 text-teal-800 ring-teal-200",
    check_in: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    finished: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    cancelled: "bg-rose-50 text-rose-800 ring-rose-200",
    // legacy/other module
    pending_approval: "bg-amber-50 text-amber-800 ring-amber-200",
    waiting_review: "bg-orange-50 text-orange-800 ring-orange-200",
    verified: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    active: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    completed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  };
  return (
    <span
      className={[
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1",
        map[status] ?? "bg-gray-50 text-gray-700 ring-gray-200",
      ].join(" ")}
    >
      {status}
    </span>
  );
}

export default function StaffBookingRow({
  item,
  onApprove,
  onReject,
  onOpen,
}: {
  item: StaffBookingItem;
  onOpen: (id: string) => void;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const showActions =
    item.status === "pending" || item.status === "slip_uploaded";

  const approveLabel = item.status === "slip_uploaded" ? "อนุมัติสลิป" : "อนุมัติ";
  const rejectLabel = item.status === "slip_uploaded" ? "ปฏิเสธสลิป" : "ปฏิเสธ";
  const router = useRouter();


  return (
    <div className="border-b border-black/10 px-2 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-semibold text-gray-900">{item.code}</p>
            <StatusPill status={item.status} />
          </div>

          <p className="text-sm font-semibold text-gray-800">{item.serviceLabel}</p>
          <p className="text-xs text-gray-500">{item.useAtText}</p>

          <button
            type="button"
            onClick={() => router.push(`/payments/${encodeURIComponent(item.code)}`)}
            className="mt-1 text-xs text-gray-500 underline underline-offset-2"
          >
            รายละเอียดเพิ่มเติม
          </button>
        </div>

        <div className="shrink-0 text-xs text-gray-500">{item.createdAtText}</div>
      </div>

      {showActions ? (
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => onApprove(item.id)}
            className="rounded-full bg-emerald-100 px-4 py-1.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200"
          >
            {approveLabel}
          </button>
          <button
            type="button"
            onClick={() => onReject(item.id)}
            className="rounded-full bg-rose-100 px-4 py-1.5 text-xs font-semibold text-rose-800 ring-1 ring-rose-200"
          >
            {rejectLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}
