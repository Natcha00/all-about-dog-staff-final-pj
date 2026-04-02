"use client";

import React, { useMemo } from "react";
import type { BookingDetail, AuditEvent } from "@/src/lib/StatusBookings/booking.types";
import BottomSheet from "@/src/components/ui/payments/BottomSheet";
import { History } from "lucide-react";
import { formatDateTimeThai } from "@/src/lib/date/date.utils";

type Tone = "success" | "info" | "danger";

type HistoryItem = {
  key: string;
  label: string;
  at?: string;
  tone?: Tone;
  note?: string;
};

function mapAuditLabel(type: AuditEvent["type"]) {
  switch (type) {
    case "create_booking":
      return { label: "สร้างรายการจอง", tone: "info" as Tone };
    case "approve_booking":
      return { label: "อนุมัติการจอง", tone: "success" as Tone };
    case "cancel_booking":
      return { label: "ยกเลิกการจอง", tone: "danger" as Tone };
    case "upload_slip":
      return { label: "อัพโหลดสลิปแล้ว", tone: "info" as Tone };
    case "approve_slip":
      return { label: "ยืนยันการชำระเงิน", tone: "success" as Tone };
    case "reject_slip":
      return { label: "ปฏิเสธสลิปการชำระเงิน", tone: "danger" as Tone };
    case "check_in":
      return { label: "Check-in", tone: "info" as Tone };
    case "check_out":
      return { label: "จบการใช้บริการ", tone: "info" as Tone };
    default:
      return { label: type, tone: "info" as Tone };
  }
}

function Dot({ tone, isLatest }: { tone?: Tone; isLatest: boolean }) {
  const baseCls =
    tone === "danger"
      ? "bg-red-500"
      : tone === "success"
      ? "bg-emerald-500"
      : "bg-emerald-500";
  const cls = isLatest ? baseCls : "bg-gray-400 opacity-40";

  return (
    <span className={`mt-1 inline-flex h-3.5 w-3.5 shrink-0 rounded-full ${cls}`} />
  );
}

function TimelineList({ items }: { items: HistoryItem[] }) {
  return (
    <div className="rounded-2xl bg-black/[0.02] ring-1 ring-black/5 overflow-hidden">
      <div className="space-y-0">
        {items.map((it, idx) => {
          const isLast = idx === items.length - 1;
          const isLatest = idx === 0;

          return (
            <div key={it.key} className="flex gap-3 px-4 py-3">
              <div className="flex flex-col items-center">
                <Dot tone={it.tone} isLatest={isLatest} />
                {!isLast ? (
                  <div className="mt-1 w-px flex-1 min-h-[12px] bg-black/10" />
                ) : null}
              </div>

              <div className="min-w-0 flex-1 pb-1">
                <div className="text-sm font-semibold text-black">{it.label}</div>
                {it.at ? (
                  <div className="mt-1 text-xs text-black/50">
                    {formatDateTimeThai(it.at)}
                  </div>
                ) : null}
                {it.note ? (
                  <div className="mt-1 text-xs text-black/60">{it.note}</div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function BookingTimelineSheet({
  booking,
  open,
  onClose,
  rightAction,
}: {
  booking: BookingDetail;
  open: boolean;
  onClose: () => void;
  rightAction?: React.ReactNode;
}) {
  const items = useMemo<HistoryItem[]>(() => {
    const base: HistoryItem[] = [];

    const audits: HistoryItem[] = (booking.auditTrail ?? []).map((a) => {
      const mapped = mapAuditLabel(a.type);

      const who = a.performedByName ? `ผู้ทำ: ${a.performedByName}` : null;
      const note = [who, a.note].filter(Boolean).join(" • ") || undefined;

      return {
        key: a.id,
        label: mapped.label,
        at: a.atText,
        tone: mapped.tone,
        note,
      };
    });

    const all = [...base, ...audits];

    // เรียงตามเวลาล่าสุดอยู่บนสุด (ใช้ field at ซึ่งคาดว่าเป็น ISO หรือ datetime ที่ parse ได้)
    all.sort((a, b) => {
      const ta = a.at ? new Date(a.at).getTime() : NaN;
      const tb = b.at ? new Date(b.at).getTime() : NaN;

      const va = Number.isNaN(ta) ? -Infinity : ta;
      const vb = Number.isNaN(tb) ? -Infinity : tb;

      // ใหม่กว่าขึ้นก่อน
      if (vb !== va) return vb - va;
      return 0;
    });

    return all;
  }, [booking]);

  return (
    <BottomSheet open={open} title="สถานะบิล" onClose={onClose} rightAction={rightAction}>
      <TimelineList items={items} />
    </BottomSheet>
  );
}

export function TimelineButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-2xl bg-white ring-1 ring-black/10 py-4 font-extrabold text-black/90 active:scale-[0.99] transition flex items-center justify-center gap-2"
    >
      <History className="h-5 w-5 text-black/60" />
      ประวัติสถานะ
    </button>
  );
}