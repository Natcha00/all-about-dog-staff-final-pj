"use client";

import React, { useState } from "react";

export default function PaymentRejectModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-6">
      <div className="w-full max-w-sm md:max-w-md rounded-2xl bg-white p-4 ring-1 ring-black/10 shadow-lg">
        <div className="text-[15px] font-extrabold">ปฏิเสธสลิป</div>
        <p className="mt-1 text-[12px] text-black/55">
          ระบุเหตุผล เช่น “ภาพไม่ชัด”, “ยอดเงินไม่ตรง”, “สลิปซ้ำ”
        </p>

        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          className="mt-3 w-full rounded-2xl bg-black/[0.03] px-3 py-2 text-sm ring-1 ring-black/10 outline-none focus:ring-2 focus:ring-black/15"
          placeholder="พิมพ์เหตุผล..."
        />

        <div className="mt-4 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 rounded-2xl border border-black/10 py-2 text-sm font-semibold text-black/70 hover:bg-black/[0.03]"
          >
            ย้อนกลับ
          </button>
          <button
            disabled={!reason.trim()}
            onClick={() => onConfirm(reason.trim())}
            className="flex-1 rounded-2xl bg-red-600 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            ยืนยันปฏิเสธ
          </button>
        </div>
      </div>
    </div>
  );
}
