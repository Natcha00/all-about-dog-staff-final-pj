// src/components/ui/StatusBookings/BookingStatusStepper.tsx
"use client";

import React, { useMemo } from "react";
import type { BookingStatus } from "@/src/lib/StatusBookings/booking.types";
import { STATUS_LABEL } from "@/src/lib/StatusBookings/booking.status";

type StepKey =
  | "pending"
  | "waiting_slip"
  | "slip_uploaded"
  | "slip_verified"
  | "check_in"
  | "finished";

const STEPS: Array<{ key: StepKey; title: string; subtitle?: string }> = [
  { key: "pending", title: "รออนุมัติ", subtitle: "พนักงานตรวจสอบรายการจอง" },
  { key: "waiting_slip", title: "รอแนบสลิป", subtitle: "ลูกค้า/พนักงานแนบหลักฐาน" },
  { key: "slip_uploaded", title: "รอตรวจสลิป", subtitle: "พนักงานตรวจสอบสลิป" },
  { key: "slip_verified", title: "ผ่านการชำระเงิน", subtitle: "พร้อมให้บริการ" },
  { key: "check_in", title: "Checked-in", subtitle: "เริ่มให้บริการแล้ว" },
  { key: "finished", title: "เสร็จสิ้น", subtitle: "ปิดงานเรียบร้อย" },
];

function statusToProgressIndex(status: BookingStatus): number {
  const order: StepKey[] = [
    "pending",
    "waiting_slip",
    "slip_uploaded",
    "slip_verified",
    "check_in",
    "finished",
  ];

  if (status === "cancelled") return -1;

  if (status === "pay_at_store") {
    return order.indexOf("slip_verified");
  }

  const idx = order.indexOf(status as StepKey);
  return idx >= 0 ? idx : 0;
}

function Dot({ state }: { state: "done" | "active" | "todo" }) {
  const cls =
    state === "done"
      ? "bg-emerald-500 ring-emerald-500"
      : state === "active"
      ? "bg-black ring-black"
      : "bg-white ring-black/15";

  return <span className={`mt-1 h-3 w-3 rounded-full ring-2 ${cls}`} />;
}

function Line({ state }: { state: "done" | "todo" }) {
  return (
    <div
      className={[
        "mx-auto h-full w-[2px] rounded-full",
        state === "done" ? "bg-emerald-500" : "bg-black/10",
      ].join(" ")}
    />
  );
}

export default function BookingStatusStepper({ status }: { status: BookingStatus }) {
  const progress = useMemo(() => statusToProgressIndex(status), [status]);

  if (status === "cancelled") {
    return (
      <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4">
        <div className="text-sm font-extrabold text-rose-700">ยกเลิกแล้ว</div>
        <div className="mt-1 text-xs text-black/50">
          สถานะปัจจุบัน: <span className="font-semibold">{STATUS_LABEL[status]}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4">
      <div className="flex items-center justify-between">
        <div className="text-sm font-extrabold text-gray-900">สถานะปัจจุบัน</div>
        <div className="text-xs font-semibold text-black/60">{STATUS_LABEL[status]}</div>
      </div>

      <div className="mt-4">
        <div className="space-y-0">
          {STEPS.map((s, idx) => {
            const state: "done" | "active" | "todo" =
              idx < progress ? "done" : idx === progress ? "active" : "todo";

            const titleCls =
              state === "active"
                ? "text-black"
                : state === "done"
                ? "text-black/80"
                : "text-black/40";

            const subCls =
              state === "active" ? "text-black/60" : state === "done" ? "text-black/50" : "text-black/30";

            return (
              <div key={s.key} className="grid grid-cols-[18px_1fr] gap-3">
                <div className="flex flex-col items-center">
                  <Dot state={state} />
                  {idx !== STEPS.length - 1 ? (
                    <div className="mt-2 h-10">
                      <Line state={idx < progress ? "done" : "todo"} />
                    </div>
                  ) : null}
                </div>

                <div className="pb-3">
                  <div className={`text-sm font-extrabold ${titleCls}`}>{s.title}</div>
                  {s.subtitle ? <div className={`mt-1 text-xs ${subCls}`}>{s.subtitle}</div> : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* hint บางสถานะ */}
        {status === "slip_verified" ? (
          <div className="mt-3 rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-3 text-xs text-black/60">
            ขั้นถัดไป: เมื่อสุนัขมาถึงร้าน ให้พนักงานกด <span className="font-semibold">Check-in</span>
          </div>
        ) : null}

        {status === "pay_at_store" ? (
          <div className="mt-3 rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-3 text-xs text-black/60">
            ขั้นถัดไป: รับเงินหน้าร้านแล้วกด{" "}
            <span className="font-semibold">ยืนยันรอชำระเงินหน้าร้าน + Check-in</span> (ไม่ใช่ Check-in หลังสลิป)
          </div>
        ) : null}

        {status === "check_in" ? (
          <div className="mt-3 rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-3 text-xs text-black/60">
            ขั้นถัดไป: เมื่อบริการเสร็จ ให้พนักงานกด <span className="font-semibold">Check-out</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
