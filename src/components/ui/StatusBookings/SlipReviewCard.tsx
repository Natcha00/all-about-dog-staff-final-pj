"use client";

import React from "react";
import PoikaiCard from "../PoikaiCard";

export default function SlipReviewCard({
  slipUrl,
  payer,
  ref,
  amount,
  onApprove,
  onReject,
}: {
  slipUrl: string;
  payer: string;
  ref: string;
  amount: number;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <PoikaiCard title="ตรวจสอบสลิปการชำระเงิน">
      <div className="space-y-4 text-sm">
        {/* slip image */}
        <img
          src={slipUrl}
          alt="slip"
          className="w-full rounded-xl border"
        />

        {/* slip info */}
        <div className="space-y-1">
          <p><b>ชื่อผู้โอน:</b> {payer}</p>
          <p><b>Ref:</b> {ref}</p>
          <p><b>ยอดเงิน:</b> {amount.toLocaleString()} บาท</p>
        </div>

        {/* actions */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={onApprove}
            className="rounded-xl bg-blue-500 py-3 font-semibold text-white"
          >
            อนุมัติสลิป
          </button>
          <button
            onClick={onReject}
            className="rounded-xl bg-red-500 py-3 font-semibold text-white"
          >
            ปฏิเสธ
          </button>
        </div>
      </div>
    </PoikaiCard>
  );
}
