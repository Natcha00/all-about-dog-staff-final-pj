"use client";

import React, { useState } from "react";
import type { PaymentItem } from "@/src/lib/payments/paymentMock";

export default function PaymentActionPanel({
  item,
  onApproveBooking,
  onRejectBooking,
  onApproveSlip,
  onRejectSlip,
}: {
  item: PaymentItem;

  // pending approval
  onApproveBooking: () => void;
  onRejectBooking: (reason: string) => void;

  // waiting review
  onApproveSlip: () => void;
  onRejectSlip: (reason: string) => void;
}) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");

  const isPending = item.status === "PENDING_APPROVAL";
  const isWaitingReview = item.status === "WAITING_REVIEW";

  if (!isPending && !isWaitingReview) return null;

  const title = isPending ? "อนุมัติการจอง" : "ตรวจสอบสลิปเงินโอน";
  const hint = isPending
    ? "เลือกดำเนินการ: อนุมัติ หรือ ปฏิเสธรายการจอง"
    : "ตรวจยอด / วันเวลา / เลขอ้างอิง / ชื่อผู้โอน (เท่าที่ปรากฏ) แล้วตัดสินใจ";

  const submitReject = () => {
    const r = reason.trim() || "ไม่ผ่านการตรวจสอบ";
    if (isPending) onRejectBooking(r);
    else onRejectSlip(r);
  };

  return (
    <section className="rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-4 space-y-3">
      <div>
        <div className="text-[14px] font-extrabold text-black">{title}</div>
        <p className="mt-1 text-[12px] text-black/55">{hint}</p>
      </div>

      {rejectOpen && (
        <div className="rounded-2xl bg-white ring-1 ring-black/10 p-3">
          <div className="text-[12px] font-semibold text-black/70">
            เหตุผลที่ปฏิเสธ
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              isPending
                ? "เช่น ไม่พร้อมให้บริการ / ข้อมูลไม่ครบ / ต้องให้ลูกค้าแก้ไข"
                : "เช่น ยอดไม่ตรง / ภาพไม่ชัด / เลขอ้างอิงไม่ตรง"
            }
            className="mt-2 w-full rounded-2xl bg-white p-3 text-[13px] ring-1 ring-black/10 outline-none min-h-[96px]"
          />
        </div>
      )}

      {/* buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            if (isPending) onApproveBooking();
            else onApproveSlip();
          }}
          className="rounded-2xl py-3 font-extrabold bg-emerald-600 text-white hover:opacity-95 active:scale-[0.99] transition"
        >
          อนุมัติ
        </button>

        {!rejectOpen ? (
          <button
            type="button"
            onClick={() => setRejectOpen(true)}
            className="rounded-2xl py-3 font-extrabold bg-red-600 text-white hover:opacity-95 active:scale-[0.99] transition"
          >
            ปฏิเสธ
          </button>
        ) : (
          <button
            type="button"
            onClick={submitReject}
            className="rounded-2xl py-3 font-extrabold bg-red-600 text-white hover:opacity-95 active:scale-[0.99] transition"
          >
            ยืนยันปฏิเสธ
          </button>
        )}
      </div>

      {rejectOpen ? (
        <button
          type="button"
          onClick={() => {
            setRejectOpen(false);
            setReason("");
          }}
          className="w-full rounded-2xl py-3 font-semibold bg-white/70 ring-1 ring-black/10 text-black/70 hover:bg-white/85 active:scale-[0.99] transition"
        >
          ยกเลิกการปฏิเสธ
        </button>
      ) : null}
    </section>
  );
}
