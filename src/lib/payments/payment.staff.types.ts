// src/lib/payments/payment.staff.ts

import type { PaymentItem } from "./paymentMock";

/**
 * ข้อมูลที่ UI ฝั่ง staff ต้องใช้
 * (มี audit / slip รวมมาให้เรียบร้อย)
 */
export type StaffPaymentItem = {
  code: string;
  displayCode: string;
  serviceTitle: string;
  dateText: string;
  amount: number;
  status: PaymentItem["status"];

  slip?: {
    url?: string;
    payerName?: string;
    ref?: string;
    transferAtText?: string;
  };

  audit?: {
    approvedBy?: string;
    approvedAt?: string;

    reviewedBy?: string;
    reviewedAt?: string;

    rejectReason?: string;
  };
};

/**
 * แปลง PaymentItem → StaffPaymentItem
 * ใช้ในหน้า detail ฝั่ง staff
 */
export function toStaffPayment(p: PaymentItem): StaffPaymentItem {
  return {
    code: p.code,
    displayCode: p.displayCode,
    serviceTitle: p.serviceTitle,
    dateText: p.dateText,
    amount: p.amount,
    status: p.status,

    slip: p.slipUrl
      ? {
          url: p.slipUrl,
          payerName: p.slipPayerName ?? undefined,
          ref: p.slipRef ?? undefined,
          transferAtText: p.slipUploadedAt ?? undefined,
        }
      : undefined,

    audit: {
      approvedBy: p.approvedBy,
      approvedAt: p.approvedAt,

      reviewedBy: p.reviewedBy,
      reviewedAt: p.reviewedAt,

      // รวมเหตุผลการปฏิเสธทุกกรณีไว้จุดเดียว
      rejectReason: p.reviewReason ?? p.cancelReason ?? undefined,
    },
  };
}
