"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { History, ReceiptText } from "lucide-react";

import BottomSheet from "@/src/components/ui/payments/BottomSheet";
import SlipReviewPanel from "@/src/components/ui/payments/SlipReviewPanel";
import PaymentActionPanel from "@/src/components/ui/payments/PaymentActionPanel";
import StaffPaymentSummaryCard from "@/src/components/ui/payments/StaffPaymentSummaryCard";
import Toast from "@/src/components/ui/payments/toast";

import { findPaymentByCode, type PaymentItem } from "@/src/lib/payments/paymentMock";
import { StaffPaymentItem, toStaffPayment } from "@/src/lib/payments/payment.staff.types";

const STATUS_LABEL: Record<PaymentItem["status"], string> = {
  PENDING_APPROVAL: "รออนุมัติ",
  WAITING_SLIP: "รอแนบสลิป",
  WAITING_REVIEW: "รอตรวจสลิป",
  VERIFIED: "ตรวจสลิปแล้ว",
  COMPLETED: "เสร็จสิ้น",
  CANCELLED: "ยกเลิก",
};

export default function PaymentDetailPage() {
  const router = useRouter();
  const { code } = useParams<{ code: string }>();
  const decoded = decodeURIComponent(code ?? "");

  const payment = useMemo(() => findPaymentByCode(decoded), [decoded]);
  const [local, setLocal] = useState<PaymentItem | null>(payment ?? null);

  const [openHistory, setOpenHistory] = useState(false);
  const [openSlip, setOpenSlip] = useState(false);

  const [toastOpen, setToastOpen] = useState(false);
  const [toastText, setToastText] = useState("");

  if (!local) {
    return (
      <main className="min-h-screen px-6 py-10 page-shell">
        <div className="w-full space-y-4 text-center">
          <div className="text-black/70">ไม่พบรายการ</div>
          <button
            className="w-full rounded-2xl bg-[#F0A23A] py-4 font-bold text-white"
            onClick={() => router.push("/payments")}
          >
            กลับไปหน้ารายการ
          </button>
        </div>
      </main>
    );
  }

  const p = local;

  const staffP: StaffPaymentItem = useMemo(() => toStaffPayment(p), [p]);

  const rows = [
    { label: "รหัสรายการ", value: staffP.displayCode },
    { label: "บริการ", value: staffP.serviceTitle },
    { label: "วัน/เวลา", value: staffP.dateText },
    { label: "สถานะ", value: STATUS_LABEL[staffP.status] },
    { label: "หมายเหตุ", value: staffP.audit?.rejectReason ?? "-" },
  ];

  const showToastAndBack = (msg: string) => {
    setToastText(msg);
    setToastOpen(true);
    setTimeout(() => {
      setToastOpen(false);
      router.push("/payments");
      router.refresh();
    }, 700);
  };

  const canReviewSlip = p.status === "WAITING_REVIEW";

  return (
    <main className="min-h-screen px-6 py-10 pb-32 space-y-4 page-shell">
      {/* ✅ Summary Card (staff) */}
      <StaffPaymentSummaryCard p={staffP} rows={rows} />

      <Toast open={toastOpen} text={toastText} />

      {/* main actions */}
      <div className="grid grid-cols-2 gap-3 w-full max-w-lg mx-auto">
        <button
          onClick={() => setOpenHistory(true)}
          className="rounded-2xl bg-white/70 ring-1 ring-black/5 shadow-sm py-4 font-extrabold flex items-center justify-center gap-2"
        >
          <History className="h-5 w-5" />
          ประวัติสถานะ
        </button>

        <button
          onClick={() => setOpenSlip(true)}
          className="rounded-2xl bg-[#111] text-white py-4 font-extrabold flex items-center justify-center gap-2"
        >
          <ReceiptText className="h-5 w-5" />
          ตรวจสลิป
        </button>
      </div>

      {/* BottomSheet: ตรวจสลิป */}
      <BottomSheet
        open={openSlip}
        title="ตรวจสอบหลักฐานการชำระเงิน"
        onClose={() => setOpenSlip(false)}
      >
        <SlipReviewPanel
          slipUrl={p.slipUrl ?? null}
          amount={p.amount}
          slipRef={p.slipRef ?? null}
          slipPayerName={p.slipPayerName ?? null}
          canDecide={canReviewSlip}
          onApprove={() => {
            setLocal((prev) =>
              prev
                ? {
                    ...prev,
                    status: "VERIFIED",
                    reviewedBy: "staff01",
                    reviewedAt: "วันนี้ 16:34",
                  }
                : prev
            );
            setOpenSlip(false);
            showToastAndBack("อนุมัติสลิปแล้ว → ย้ายไป “ตรวจสลิปแล้ว”");
          }}
          onReject={(reason) => {
            setLocal((prev) =>
              prev
                ? {
                    ...prev,
                    status: "WAITING_SLIP",
                    reviewReason: reason,
                  }
                : prev
            );
            setOpenSlip(false);
            showToastAndBack("ปฏิเสธสลิปแล้ว → กลับไป “รอแนบสลิป”");
          }}
        />
      </BottomSheet>

      {/* Action Panel (รออนุมัติ / ตรวจสลิป) */}
      <PaymentActionPanel
        item={p}
        onApproveBooking={() => {
          setLocal((prev) =>
            prev ? { ...prev, status: "WAITING_SLIP", approvedBy: "staff01" } : prev
          );
          showToastAndBack("อนุมัติการจองแล้ว → รอแนบสลิป");
        }}
        onRejectBooking={(reason) => {
          setLocal((prev) =>
          prev
            ? {
                ...prev,
                status: "CANCELLED",
                cancelReason: reason,
                cancelledBy: "STAFF",      // ✅ ให้ตรง type
                cancelledAt: "วันนี้ 16:40",
                // cancelledByName: "staff01", // ✅ ถ้ามี field นี้ใน type
              }
            : prev
        );
        
          showToastAndBack("ปฏิเสธการจองแล้ว → ยกเลิก");
        }}
        onApproveSlip={() => {}}
        onRejectSlip={() => {}}
      />
    </main>
  );
}
