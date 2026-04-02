// src/components/ui/staff/AuditTrailModal.tsx
"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import type { AuditEvent, BookingDetail, SlipEvidence } from "@/src/lib/StatusBookings/booking.types";
import PoikaiCard from "../PoikaiCard";
import { formatDateTimeThai } from "@/src/lib/date/date.utils";

function typeLabel(t: AuditEvent["type"]) {
  switch (t) {
    case "create_booking":
      return "สร้างรายการจอง";
    case "approve_booking":
      return "อนุมัติการจอง";
    case "cancel_booking":
      return "ยกเลิกการจอง";
    case "upload_slip":
      return "แนบสลิป";
    case "approve_slip":
      return "อนุมัติสลิป";
    case "reject_slip":
      return "ปฏิเสธสลิป";
    case "check_in":
      return "Check-in";
    case "check_out":
      return "Check-out";
    default:
      return t;
  }
}

function actorLabel(role: "DOG_OWNER" | "STAFF") {
  if (role === "STAFF") return "พนักงาน";
  if (role === "DOG_OWNER") return "ลูกค้า";
  return "ระบบ";
}

export default function AuditTrailModal({
  open,
  onClose,
  booking,
}: {
  open: boolean;
  onClose: () => void;
  booking: BookingDetail;
}) {
  const [activeSlip, setActiveSlip] = useState<SlipEvidence | null>(null);

  const trail = booking.auditTrail ?? [];
  const slips = booking.slipEvidence ?? [];

  const slipMap = useMemo(() => {
    const m = new Map<string, SlipEvidence>();
    slips.forEach((s) => m.set(s.id, s));
    return m;
  }, [slips]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[999]">
      {/* backdrop */}
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-black/40"
        aria-label="close"
      />

      {/* panel */}
      <div className="absolute inset-x-0 bottom-0 mx-auto page-shell p-4">
        <PoikaiCard title="สถานะบิล" subtitle="ประวัติการดำเนินการ (Audit Trail)">
          <div className="space-y-3">
            {trail.length === 0 ? (
              <p className="text-sm text-gray-600">ยังไม่มีประวัติ</p>
            ) : (
              trail.map((e) => {
                const linkedSlip = e.slipEvidenceId ? slipMap.get(e.slipEvidenceId) : null;

                return (
                  <div key={e.id} className="rounded-2xl border border-black/5 bg-white p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-extrabold text-gray-900">{typeLabel(e.type)}</p>
                        <p className="text-xs text-gray-600 mt-1">
                          {actorLabel(e.actorRole as "DOG_OWNER" | "STAFF")}:{" "}
                          <span className="font-semibold">{e.performedByName ?? "-"}</span>
                        </p>
                      </div>

                      <p className="text-xs text-gray-500">{formatDateTimeThai(e.atText)}</p>
                    </div>

                    {e.note ? <p className="mt-2 text-xs text-gray-700">หมายเหตุ: {e.note}</p> : null}

                    {linkedSlip ? (
                      <button
                        type="button"
                        onClick={() => setActiveSlip(linkedSlip)}
                        className="mt-2 inline-flex items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2 text-xs font-semibold hover:bg-black/5"
                      >
                        ดูหลักฐานสลิป
                        <span className="text-gray-500">
                          ({linkedSlip.uploadedByRole === "staff" ? "แนบโดย staff" : "แนบโดยลูกค้า"})
                        </span>
                      </button>
                    ) : null}
                  </div>
                );
              })
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-2xl bg-[#F0A23A] py-3 font-extrabold text-white"
            >
              ปิด
            </button>
          </div>
        </PoikaiCard>
      </div>

      {/* slip viewer */}
      {activeSlip ? (
        <div className="fixed inset-0 z-[1000]">
          <button
            type="button"
            onClick={() => setActiveSlip(null)}
            className="absolute inset-0 bg-black/60"
            aria-label="close slip"
          />
          <div className="absolute inset-x-0 top-10 mx-auto page-shell p-4">
            <PoikaiCard title="หลักฐานสลิป" subtitle={formatDateTimeThai(activeSlip.uploadedAtText)}>
              <div className="space-y-3">
                <div className="rounded-2xl border border-black/10 bg-white p-3">
                  <p className="text-xs text-gray-600">
                    แนบโดย:{" "}
                    <span className="font-semibold">
                      {activeSlip.uploadedByRole === "staff" ? "พนักงาน" : "ลูกค้า"} {activeSlip.uploadedByName ?? ""}
                    </span>
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    ไฟล์: {activeSlip.fileName ?? "-"} ({activeSlip.mimeType ?? "-"})
                  </p>
                  <p className="text-xs text-gray-600 mt-1">
                    ขนาด: {activeSlip.sizeBytes ? `${Math.round(activeSlip.sizeBytes / 1024)} KB` : "-"}
                  </p>
                </div>

                <div className="overflow-hidden rounded-2xl border border-black/10 bg-white relative w-full min-h-[200px]">
                  <Image
                    src={activeSlip.url}
                    alt="slip"
                    fill
                    className="object-contain"
                    sizes="(max-width: 448px) 100vw, 448px"
                    unoptimized
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setActiveSlip(null)}
                  className="w-full rounded-2xl bg-white border border-black/10 py-3 font-extrabold text-gray-900"
                >
                  ปิดสลิป
                </button>
              </div>
            </PoikaiCard>
          </div>
        </div>
      ) : null}
    </div>
  );
}
