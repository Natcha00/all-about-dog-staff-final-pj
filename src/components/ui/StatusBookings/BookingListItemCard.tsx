// src/components/ui/staff/BookingListItemCard.tsx
"use client";

import React, { useMemo } from "react";
import { useRouter } from "next/navigation";
import type { BookingListItem } from "@/src/lib/StatusBookings/booking.types";
import { formatDateThai } from "@/src/lib/date/date.utils";
import PoikaiCard from "../PoikaiCard";
import { STATUS_LABEL } from "@/src/lib/StatusBookings/booking.status";

function badgeTone(status: BookingListItem["status"]) {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "waiting_slip":
      return "bg-slate-100 text-slate-800 border-slate-200";
    case "slip_uploaded":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "slip_verified":
    case "pay_at_store":
    case "check_in":
      return "bg-emerald-100 text-emerald-800 border-emerald-200";
    case "finished":
      return "bg-green-100 text-green-800 border-green-200";
    case "cancelled":
      return "bg-rose-100 text-rose-800 border-rose-200";
  }
}

function getUseAtRows(item: BookingListItem) {
  if (item.serviceType === "boarding") {
    const b = item.boarding;
    const start = b?.startDate ? formatDateThai(b.startDate) : "-";
    const end = b?.endDate ? formatDateThai(b.endDate) : "-";
    return [
      { label: "วันส่ง", value: start },
      { label: "วันรับกลับ", value: end },
    ];
  }

  // swimming
  const s = item.swimming;
  return [
    { label: "วัน", value: s?.date ? formatDateThai(s.date) : "-" },
    { label: "รอบ", value: s?.time ?? "-" },
  ];
}

function serviceTypeBadgeClass(item: BookingListItem) {
  if (item.serviceType === "boarding") {
    return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
  }
  if (item.serviceType === "swimming") {
    return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
  }
  return "bg-slate-50 text-slate-800 ring-1 ring-slate-200";
}

function serviceTypeLabel(item: BookingListItem) {
  if (item.serviceType === "swimming") return "ว่ายน้ำ";
  if (item.serviceType === "boarding") return "ฝากเลี้ยง";
  return "บริการ";
}

export default function BookingListItemCard({ item }: { item: BookingListItem }) {
  const router = useRouter();

  const petsText =
    item.pets.length > 0
      ? item.pets.map((p) => (p.name?.trim() ? p.name : `ID:${p.id}`)).join(", ")
      : "-";

  const useAtRows = useMemo(() => getUseAtRows(item), [item]);

  const detailHref = useMemo(() => {
    const base = `/bookings/${encodeURIComponent(item.id)}`;
    const dogOwnerId = item.customer?.id;
    if (!dogOwnerId) return base;
    const params = new URLSearchParams({ dogOwnerId });
    return `${base}?${params.toString()}`;
  }, [item]);

  return (
    <div
      onClick={() => router.push(detailHref)}
      className="cursor-pointer"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          router.push(detailHref);
        }
      }}
    >
      <PoikaiCard
        title={
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-extrabold shrink-0">[{item.id}]</span>
            <span className="font-semibold truncate">{item.serviceLabel}</span>
          </div>
        }
        right={
          <span
            className={[
              "rounded-full border px-2 py-1 text-[11px] font-semibold",
              badgeTone(item.status),
            ].join(" ")}
          >
            {STATUS_LABEL[item.status]}
          </span>
        }
      >
        <div className="text-sm text-gray-700 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-500">สัตว์เลี้ยง</span>
            <span className="font-semibold text-right truncate max-w-[60%]">
              {petsText}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-gray-500">ประเภทบริการ</span>
            <span
              className={[
                "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
                serviceTypeBadgeClass(item),
              ].join(" ")}
            >
              {serviceTypeLabel(item)}
            </span>
          </div>

          {/* ✅ แยก 2 row (เหมือน logic แบบ BookingCardItem) */}
          {useAtRows.map((r) => (
            <div key={r.label} className="flex items-center justify-between gap-4">
              <span className="text-gray-500">{r.label}</span>
              <span className="font-semibold text-right">{r.value}</span>
            </div>
          ))}

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-black/5">
            <span className="font-semibold">ราคารวม</span>
            <span className="font-extrabold">
              {(item.totalPrice ?? 0).toLocaleString()} บาท
            </span>
          </div>
        </div>
      </PoikaiCard>
    </div>
  );
}