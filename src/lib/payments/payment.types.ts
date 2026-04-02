// src/lib/payments/payment.types.ts

export type PaymentStatus =
  | "PENDING_APPROVAL"
  | "WAITING_SLIP"
  | "WAITING_REVIEW"
  | "VERIFIED"
  | "COMPLETED"
  | "CANCELLED";

export type PaymentItem = {
  id: string;

  // ✅ slug ที่คุณใช้แล้ว: /payments/[code]
  code: string; // "202310310"
  displayCode: string; // "[202310310]"

  serviceTitle: string;
  dateText: string;
  amount: number;
  status: PaymentStatus;

  // slip
  slipUrl?: string;
  slipPayerName?: string;
  slipRef?: string;
  slipUploadedAt?: string;
  bankHint?: string; // ✅ ถ้าจะโชว์ธนาคาร

  // staff actions
  approvedBy?: string;
  approvedAt?: string;

  reviewedBy?: string;
  reviewedAt?: string;
  reviewReason?: string;

  cancelledBy?: "STAFF" | "USER";
  cancelledAt?: string;
  cancelReason?: string;
};
