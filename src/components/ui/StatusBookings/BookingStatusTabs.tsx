// src/components/ui/staff/BookingStatusTabs.tsx
"use client";

import { BOOKING_STATUS } from "@/src/lib/StatusBookings/booking.status";
import type { BookingStatus } from "@/src/lib/StatusBookings/booking.types";
import type { ReservationListCounts } from "@/src/lib/StatusBookings/booking.api";
import React from "react";

function totalCount(counts: ReservationListCounts): number {
  const keys: (keyof ReservationListCounts)[] = [
    "pending",
    "waiting_slip",
    "pay_at_store",
    "slip_uploaded",
    "slip_verified",
    "check_in",
    "finished",
    "cancelled",
  ];
  return keys.reduce((sum, k) => sum + (counts[k] ?? 0), 0);
}

export default function BookingStatusTabs({
  value,
  onChange,
  counts: countsProp,
}: {
  value: BookingStatus | "all";
  onChange: (v: BookingStatus | "all") => void;
  counts?: ReservationListCounts;
}) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [isReady, setIsReady] = React.useState(false);
  const counts = countsProp ?? {};

  const tabs: Array<{ key: BookingStatus | "all"; label: string; count: number }> = [
    { key: "all", label: "ทั้งหมด", count: totalCount(counts) },
    ...BOOKING_STATUS.map((s) => ({
      key: s.key,
      label: s.label,
      count: counts[s.key] ?? 0,
    })),
  ];

  React.useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const activeButton = container.querySelector<HTMLButtonElement>(
      `button[data-tab="${value}"]`,
    );

    if (!activeButton) {
      setIsReady(true);
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();

    if (
      buttonRect.left < containerRect.left ||
      buttonRect.right > containerRect.right
    ) {
      activeButton.scrollIntoView({
        behavior: "auto",
        inline: "center",
        block: "nearest",
      });
    }

    setIsReady(true);
  }, [value]);

  return (
    <div
      ref={containerRef}
      className={[
        "flex gap-2 overflow-x-auto pb-2 transition-opacity duration-150",
        isReady ? "opacity-100" : "opacity-0",
      ].join(" ")}
    >
      {tabs.map((t) => {
        const active = value === t.key;
        return (
          <button
            key={t.key}
            type="button"
            data-tab={t.key}
            onClick={() => onChange(t.key)}
            className={[
              "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold border transition",
              active
                ? "bg-[#F0A23A]/15 border-[#F0A23A] text-[#B86B12]"
                : "bg-white border-black/10 text-gray-700 hover:bg-black/5",
            ].join(" ")}
          >
            {t.label}
            {t.count > 0 ? (
              <span className={active ? "text-[#B86B12]" : "text-gray-500"}> ({t.count})</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
