"use client";

import React from "react";
import { ClipboardCheck, ReceiptText, BadgeCheck, XCircle, Flag } from "lucide-react";
import type { PaymentItem } from "@/src/lib/payments/paymentMock";
import AccountMenuItem from "@/src/components/ui/ServiceMenu";

function leftIcon(it: PaymentItem) {
  switch (it.status) {
    case "PENDING_APPROVAL":
      return <ClipboardCheck className="h-6 w-6" />;
    case "WAITING_SLIP":
    case "WAITING_REVIEW":
      return <ReceiptText className="h-6 w-6" />;
    case "VERIFIED":
      return <BadgeCheck className="h-6 w-6" />;
    case "COMPLETED":
      return <Flag className="h-6 w-6" />;
    case "CANCELLED":
      return <XCircle className="h-6 w-6" />;
  }
}

function subtitle(it: PaymentItem) {
  const base = `${it.dateText} • ${it.amount.toLocaleString()} บาท`;
  if (it.status === "WAITING_REVIEW") return `${base} • แนบสลิปแล้ว รอตรวจสอบ`;
  if (it.status === "WAITING_SLIP") return `${base} • รอแนบสลิป`;
  if (it.status === "PENDING_APPROVAL") return `${base} • รออนุมัติ`;
  if (it.status === "VERIFIED") return `${base} • ตรวจสลิปแล้ว`;
  if (it.status === "COMPLETED") return `${base} • เสร็จสิ้น`;
  return `${base} • ยกเลิก`;
}

export default function PaymentList({
  items,
  onOpen,
}: {
  items: PaymentItem[];
  onOpen: (code: string) => void; // ✅ code
}) {
  if (!items.length) {
    return (
      <div className="rounded-2xl bg-white/70 p-6 text-center text-sm text-black/60 ring-1 ring-black/5">
        ไม่มีรายการในหมวดนี้
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((it) => (
        <AccountMenuItem
          key={it.code}
          title={`${it.displayCode} ${it.serviceTitle}`}
          subtitle={subtitle(it)}
          icon={leftIcon(it)}
          onClick={() => onOpen(it.code)} // ✅ ส่ง code
        />
      ))}
    </div>
  );
}
