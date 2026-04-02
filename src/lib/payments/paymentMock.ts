// src/lib/payments/paymentMock.ts

import type { PaymentItem } from "./payment.types";

export const mockPayments: PaymentItem[] = [
  // 1) รออนุมัติ (มีแค่อนุมัติ/ปฏิเสธ)
  {
    id: "p1",
    code: "202320080",
    displayCode: "[202320080]",
    serviceTitle: "จองสระว่ายน้ำ",
    dateText: "วันที่ 14/11/2023 รอบ 12:00",
    amount: 350,
    status: "PENDING_APPROVAL",
  },

  // 2) รอแนบสลิป (อนุมัติแล้ว)
  {
    id: "p2",
    code: "202310310",
    displayCode: "[202310310]",
    serviceTitle: "จองห้องพัก",
    dateText: "17–19/11/2023",
    amount: 1800,
    status: "WAITING_SLIP",
    approvedBy: "staff01",
    approvedAt: "31/01/2026 00:20",
  },

  // 3) รอตรวจสลิป (มีสลิปแล้ว)
  {
    id: "p3",
    code: "202320079",
    displayCode: "[202320079]",
    serviceTitle: "จองสระว่ายน้ำ",
    dateText: "16/11/2023 รอบ 11:00",
    amount: 350,
    status: "WAITING_REVIEW",
    approvedBy: "staff01",
    approvedAt: "31/01/2026 00:12",
    slipUrl: "/mock/slip-ktb.png",
    slipPayerName: "น.ส. ณัชชา T***",
    slipRef: "EDC17612120600578270",
    slipUploadedAt: "23/10/2568 16:34",
    bankHint: "Krungthai",
  },

  // 4) ตรวจสลิปแล้ว (ผ่าน)
  {
    id: "p4",
    code: "202310309",
    displayCode: "[202310309]",
    serviceTitle: "จองห้องพัก",
    dateText: "02–03/12/2023",
    amount: 1430,
    status: "VERIFIED",
    approvedBy: "staff02",
    approvedAt: "30/01/2026 13:10",
    slipUrl: "/mock/slip-ktb.png",
    slipPayerName: "น.ส. ณัชชา T***",
    slipRef: "C20251023529616548270",
    slipUploadedAt: "23/10/2568 16:34",
    reviewedBy: "staff02",
    reviewedAt: "30/01/2026 13:15",
    reviewReason: "",
  },

  // 5) เสร็จสิ้น
  {
    id: "p5",
    code: "202310308",
    displayCode: "[202310308]",
    serviceTitle: "จองห้องพัก",
    dateText: "01–03/12/2023",
    amount: 1800,
    status: "COMPLETED",
    approvedBy: "staff01",
    approvedAt: "29/01/2026 10:00",
    slipUrl: "/mock/slip-ktb.png",
    slipUploadedAt: "29/01/2026 10:10",
    reviewedBy: "staff01",
    reviewedAt: "29/01/2026 10:12",
  },

  // 6) ยกเลิก (ปฏิเสธการจอง)
  {
    id: "p6",
    code: "202320078",
    displayCode: "[202320078]",
    serviceTitle: "จองสระว่ายน้ำ",
    dateText: "09/12/2023 รอบ 16:00",
    amount: 350,
    status: "CANCELLED",
    cancelledBy: "STAFF",
    cancelledAt: "31/01/2026 00:30",
    cancelReason: "ลูกค้าข้อมูลไม่ครบ/ไม่สามารถรับได้ในรอบนี้",
  },
];

export function findPaymentByCode(code: string) {
  const normalized = code.replace(/\[|\]/g, ""); // กันเผลอส่ง [2023...]
  return mockPayments.find((x) => x.code === normalized);
}

export type { PaymentItem } from "./payment.types";
