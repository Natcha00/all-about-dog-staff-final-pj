"use client";

import React from "react";
import PoikaiCard from "../PoikaiCard";
import type { PaymentStatus } from "@/src/lib/payments/payment.types";
import type { StaffPaymentItem } from "@/src/lib/payments/payment.staff";

export type SummaryRow = {
  label: string;
  value: React.ReactNode;
};

const STATUS_LABEL: Record<PaymentStatus, string> = {
  PENDING_APPROVAL: "รออนุมัติ",
  WAITING_SLIP: "รอแนบสลิป",
  WAITING_REVIEW: "รอตรวจสลิป",
  VERIFIED: "ตรวจสลิปแล้ว",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิก",
};

function StatusPill({ status }: { status: PaymentStatus }) {
  return (
    <span className="shrink-0 rounded-full bg-black/5 px-3 py-1 text-[12px] font-semibold text-black/70">
      {STATUS_LABEL[status]}
    </span>
  );
}

export default function StaffPaymentSummaryCard({
  p,
  rows,
  totalLabel = "ยอดชำระ",
  totalValue,
  slipTitle = "หลักฐานสลิป",
  showSlipSection = true,
  showAuditSection = true,
}: {
  p: StaffPaymentItem;
  rows: SummaryRow[];

  totalLabel?: string;
  totalValue?: React.ReactNode;

  slipTitle?: string;
  showSlipSection?: boolean;
  showAuditSection?: boolean;
}) {
  return (
    <PoikaiCard title="รายละเอียดรายการ" subtitle="สำหรับพนักงานตรวจสอบ">
      {/* ✅ header card */}
      <div className="rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[18px] font-extrabold text-black truncate">
              {p.displayCode} {p.serviceTitle}
            </div>
            <div className="mt-1 text-[12px] text-black/55">{p.dateText}</div>
          </div>
          <StatusPill status={p.status} />
        </div>

        <div className="mt-3 flex items-center justify-between text-[13px]">
          <span className="text-black/55">ยอดชำระ</span>
          <span className="font-extrabold text-black">
            {p.amount.toLocaleString()} บาท
          </span>
        </div>
      </div>

      {/* rows */}
      <div className="mt-4 space-y-3 text-sm">
        {rows.map((r, idx) => (
          <div key={idx} className="flex items-start justify-between gap-4">
            <p className="text-black/55">{r.label}</p>
            <div className="font-semibold text-black text-right">{r.value}</div>
          </div>
        ))}

        <div className="pt-2 border-t border-black/5 flex items-center justify-between">
          <p className="font-semibold text-black/70">{totalLabel}</p>
          <p className="font-extrabold text-black">
            {totalValue ?? `${p.amount.toLocaleString()} บาท`}
          </p>
        </div>
      </div>


      {/* audit */}
      {showAuditSection && (
        <div className="mt-4 rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-4">
          <div className="text-[14px] font-extrabold text-black">บันทึกการดำเนินการ</div>

          <div className="mt-3 space-y-2 text-[13px]">
            <div className="flex justify-between gap-4">
              <span className="text-black/55">อนุมัติการจอง</span>
              <span className="font-semibold text-black text-right">
                {p.audit?.approvedBy
                  ? `${p.audit.approvedBy} • ${p.audit.approvedAt ?? "-"}`
                  : "-"}
              </span>
            </div>

            <div className="flex justify-between gap-4">
              <span className="text-black/55">ตรวจสลิป</span>
              <span className="font-semibold text-black text-right">
                {p.audit?.reviewedBy
                  ? `${p.audit.reviewedBy} • ${p.audit.reviewedAt ?? "-"}`
                  : "-"}
              </span>
            </div>

            {p.audit?.rejectReason ? (
              <div className="pt-2 border-t border-black/5">
                <div className="text-[12px] font-semibold text-red-600">เหตุผลการปฏิเสธ</div>
                <div className="mt-1 text-[13px] text-black/70">{p.audit.rejectReason}</div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </PoikaiCard>
  );
}
