"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { History as HistoryIcon, ReceiptText, Wallet, X } from "lucide-react";
import Image from "next/image";
import type { BookingDetail } from "@/src/lib/StatusBookings/booking.types";
import { STATUS_LABEL } from "@/src/lib/StatusBookings/booking.status";
import { formatDateThai } from "@/src/lib/date/date.utils";
import PoikaiCard from "../PoikaiCard";

import BottomSheet from "@/src/components/ui/payments/BottomSheet";
import { QRCodeSVG } from "qrcode.react";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-gray-600 text-sm">{label}</p>
      <div className="font-semibold text-gray-900 text-sm text-right">{value}</div>
    </div>
  );
}

/* =========================
   ✅ Fullscreen Image Preview Modal
========================= */
function ImagePreviewModal({
  open,
  src,
  title = "ดูรูปเต็ม",
  onClose,
}: {
  open: boolean;
  src: string | null;
  title?: string;
  onClose: () => void;
}) {
  if (!open || !src) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="close preview overlay"
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />

      <div className="absolute inset-0 flex items-center justify-center p-3">
        <div
          className="relative w-full max-w-3xl rounded-2xl bg-black/30 ring-1 ring-white/10 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-3 py-2 bg-black/40">
            <div className="text-xs font-extrabold text-white/90">{title}</div>
            <button
              type="button"
              onClick={onClose}
              className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/15 active:scale-95 transition"
              aria-label="ปิด"
            >
              <X className="h-5 w-5 text-white" />
            </button>
          </div>

          <div className="w-full h-[78vh] bg-black relative">
            <Image
              src={src}
              alt="preview"
              fill
              className="object-contain"
              sizes="100vw"
              unoptimized
            />
          </div>

          <div className="px-3 py-2 bg-black/40 text-[11px] text-white/70">แตะ/คลิกพื้นหลังเพื่อปิด</div>
        </div>
      </div>
    </div>
  );
}

/* =========================
   ✅ Room assignment types (ให้เหมือน SuccessSummaryCard)
========================= */

type RoomType = "SMALL" | "LARGE" | "VIP";

type RoomAssignment = {
  type: RoomType;
  roomNo: number;
  pets: Array<{ id: number; name: string; breed?: string | null; size?: "small" | "large" }>;
};

function roomTypeLabel(t: RoomType) {
  if (t === "VIP") return "ห้อง VIP";
  if (t === "SMALL") return "ตึกหมาเล็ก";
  return "ตึกหมาใหญ่";
}

function chunk<T>(arr: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

/**
 * ✅ Auto room assignment (คง logic เดิมของคุณ)
 * - small 3/room
 * - large 2/room
 * NOTE: หน้า BookingDetail นี้ยังไม่มี plan -> ทำเป็น auto grouping
 */
function buildRoomAssignmentsAuto(params: {
  pets: Array<{ id: number; name?: string; size?: "small" | "large"; breed?: string | null }>;
  smallPerRoom?: number;
  largePerRoom?: number;
}): RoomAssignment[] {
  const smallPerRoom = params.smallPerRoom ?? 3;
  const largePerRoom = params.largePerRoom ?? 2;

  const normalized = (params.pets ?? []).map((p) => ({
    id: Number(p.id),
    name: p.name?.trim() ? p.name : `ID:${p.id}`,
    breed: p.breed ?? null,
    size: (p.size === "large" ? "large" : "small") as "small" | "large", // fallback small
  }));

  const small = normalized.filter((p) => p.size === "small");
  const large = normalized.filter((p) => p.size === "large");

  const rooms: RoomAssignment[] = [];

  chunk(small, smallPerRoom).forEach((group, idx) => {
    rooms.push({
      type: "SMALL",
      roomNo: idx + 1,
      pets: group.map((p) => ({ id: p.id, name: p.name, breed: p.breed, size: p.size })),
    });
  });

  chunk(large, largePerRoom).forEach((group, idx) => {
    rooms.push({
      type: "LARGE",
      roomNo: idx + 1,
      pets: group.map((p) => ({ id: p.id, name: p.name, breed: p.breed, size: p.size })),
    });
  });

  return rooms;
}

/* =========================
   ✅ Room/Plan label helper (fallback-safe)
========================= */
function planLabelFromAny(plan: any) {
  if (plan === 1) return "แบบ 1 : มาตรฐาน";
  if (plan === 2) return "แบบ 2 : นอนด้วยกัน";
  if (plan === 3) return "แบบ 3 : VIP บ้านเดี่ยว";
  return "-";
}

export default function BookingDetailCard({ booking, onOpenTimeline, }: { booking: BookingDetail; onOpenTimeline?: () => void; }) {
  const router = useRouter();
  const [openSlip, setOpenSlip] = useState(false);

  const [openPreview, setOpenPreview] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);

  const latestEvidence = useMemo(() => {
    const arr = booking.slipEvidence ?? [];
    return arr.length > 0 ? arr[arr.length - 1] : null;
  }, [booking.slipEvidence]);

  const hasSlip = Boolean(booking.slip?.url) || Boolean(latestEvidence?.url);
  const showQr =
    booking.status === "slip_verified" || booking.status === "pay_at_store";
  const isCashOnsitePending = useMemo(() => {
    if (booking.status === "cancelled" || booking.status === "finished") return false;
    if (booking.status === "pay_at_store") return true;
    return (booking.auditTrail ?? []).some(
      (e) =>
        e.type === "approve_slip" &&
        (e.note?.includes("ชำระเงินสดหน้างาน") ||
          e.note?.toLowerCase().includes("cash") ||
          e.note?.includes("หน้าร้าน"))
    );
  }, [booking.auditTrail, booking.status]);

  const openImage = (src: string) => {
    setPreviewSrc(src);
    setOpenPreview(true);
  };
  const slipUrl = booking.slip?.url;

  const isBoarding = booking.serviceType === "boarding";

  /** API groups (offerLabel + dogIds). When present, use these instead of auto-built rooms. */
  const apiGroups = useMemo(
    () => (isBoarding && booking.groups?.length ? booking.groups : null),
    [isBoarding, booking.groups]
  );

  const roomAssignments = useMemo<RoomAssignment[]>(() => {
    if (!isBoarding) return [];
    if (apiGroups?.length) return []; // จะใช้ apiGroups แทน ไม่ใช้ roomAssignments
    return buildRoomAssignmentsAuto({
      pets: booking.pets as any,
      smallPerRoom: 3,
      largePerRoom: 2,
    });
  }, [isBoarding, apiGroups, booking.pets]);

  /* =========================
     ✅ Service fields (ตามรูป)
     - boarding: ประเภทห้อง, วันที่เข้า, วันที่ออก
     - swim: วันที่ใช้บริการ, รอบเวลา
  ========================= */
  const serviceFields = useMemo(() => {
    // รองรับทั้งชื่อ field หลายแบบ (เพราะแต่ละหน้า mock ไม่เหมือนกัน)
    const startAtRaw = (booking as any).startAt ?? (booking as any).start ?? "";
    const endAtRaw = (booking as any).endAt ?? (booking as any).end ?? "";
    const slotLabel = (booking as any).slotLabel ?? (booking as any).time ?? "-";
    console.log(booking);

    const startAt = startAtRaw ? formatDateThai(startAtRaw) : "-";
    const endAt = endAtRaw ? formatDateThai(endAtRaw) : "-";

    // room/plan label: ถ้ามีส่งมาเลยก็ใช้, ถ้าไม่มีก็ map จาก plan
    const roomLabel =
      (booking as any).planLabel ??
      (booking as any).roomLabel ??
      (booking as any).roomTypeLabel ??
      planLabelFromAny((booking as any).plan);

    if (isBoarding) {
      return [
        { label: "ประเภทห้อง", value: roomLabel || "-" },
        { label: "วันที่เข้า", value: startAt },
        { label: "วันที่ออก", value: endAt },
      ];
    }

    // swimming: ใช้ period.date เป็น "วันที่" และ period.start/end เป็น "เวลา"
    const period = (booking as any).period as { date?: string; start?: string; end?: string } | undefined;
    const swimDate = period?.date ? formatDateThai(period.date) : startAt;
    console.log(period);
    const swimTime =
      period?.start && period?.end
        ? `${period.start} - ${period.end}`
        : slotLabel || "-";
      console.log(swimDate, swimTime, period);

    return [
      { label: "วันที่ใช้บริการ", value: swimDate },
      { label: "รอบเวลา", value: swimTime },
    ];
  }, [booking, isBoarding]);

  const isSwim = booking.serviceType === "swimming";

  // ✅ pets สำหรับ swim (เอาไว้ใช้ตอนว่ายน้ำ)
  const swimPets = useMemo(() => {
    const arr = (booking.pets ?? []) as any[];
    return arr.map((p) => ({
      id: Number(p.id ?? p.petId),
      name: (p.name ?? p.petName ?? "").trim() || `ID:${p.id ?? p.petId}`,
      size: (p.size ?? p.petSize ?? "-") as any,
      breed: p.breed ?? null,
    }));
  }, [booking.pets]);

  // ✅ showRooms: ใช้ได้ทั้งจาก API groups และจาก roomAssignments (fallback)
  const showRooms = useMemo(
    () => (apiGroups?.length ?? 0) > 0 || (roomAssignments?.length ?? 0) > 0,
    [apiGroups, roomAssignments]
  );

  // ✅ label จำนวนตัว มุมขวาบน
  const petsCountLabel = useMemo(() => {
    if (apiGroups?.length) {
      const c = apiGroups.reduce((sum, g) => sum + (g.dogIds?.length ?? 0), 0);
      return `${c} ตัว`;
    }
    if (roomAssignments.length > 0) {
      const c = roomAssignments.reduce((sum, r) => sum + r.pets.length, 0);
      return `${c} ตัว`;
    }
    if (isSwim && swimPets.length > 0) return `${swimPets.length} ตัว`;
    return "";
  }, [apiGroups, roomAssignments, isSwim, swimPets.length]);

  return (
    <>
      <section className="relative rounded-3xl bg-white/80 ring-1 ring-black/5 shadow-sm overflow-hidden">
        {onOpenTimeline ? (
          <button
            type="button"
            onClick={onOpenTimeline}
            aria-label="ประวัติสถานะ"
            className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-black/[0.04] ring-1 ring-black/10 hover:bg-black/[0.06] active:scale-95 transition"
          >
            <HistoryIcon className="h-5 w-5 text-black/60" />
          </button>
        ) : null}

        <PoikaiCard title="สรุปรายการ" subtitle="รายละเอียดการจอง">
          <div className="space-y-3">
            {/* ✅ Base fields */}
            <Row label="สถานะ" value={STATUS_LABEL[booking.status]} />
            <Row label="รายการจอง" value={booking.id} />
            <Row label="ประเภทบริการ" value={booking.serviceLabel} />

            {/* ✅ Service-specific fields (ตามรูป) */}
            {serviceFields.map((f) => (
              <Row key={f.label} label={f.label} value={f.value} />
            ))}
            <Row
              label="ราคา"
              value={`${(booking.totalPrice ?? 0).toLocaleString()} บาท`}
            />

            {/* ลูกค้า + ปุ่มดูโปรไฟล์ */}
            <div className="pt-2 border-t border-black/5 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-gray-600">ผู้จอง</p>
                <p className="font-semibold text-gray-900">{booking.customer.name}</p>
              </div>
              <button
                type="button"
                onClick={() => router.push(`/customers/${encodeURIComponent(booking.customer.id)}`)}
              >
                ดูโปรไฟล์
              </button>
            </div>

            {/* ✅ QR (verified หรือรอชำระหน้าร้าน) */}
            {showQr ? (
              <div className="pt-2 border-t border-black/5">
                <p className="font-semibold text-gray-900 mb-2">QR การจอง</p>

                <div className="rounded-2xl border border-black/10 bg-white p-4 flex flex-col items-center gap-2">
                  <QRCodeSVG value={`${booking.id}`} size={180} marginSize={2} />
                  <p className="text-xs text-black/55 text-center">
                    {booking.status === "pay_at_store" ? (
                      <>
                        รอชำระเงินหน้าร้าน • รหัส:{" "}
                        <span className="font-semibold break-all">{booking.id}</span>
                      </>
                    ) : (
                      <>
                        แสดงหลังตรวจสลิปแล้ว (Verified) • รหัส:{" "}
                        <span className="font-semibold break-all">{booking.id}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>
            ) : null}

            {/* ✅ ปุ่มเปิด popup ดูสลิป */}
            <div className="pt-2 border-t border-black/5">
              <button
                type="button"
                disabled={!hasSlip}
                onClick={() => setOpenSlip(true)}
                className="w-full rounded-2xl bg-[#111] py-3 font-extrabold text-white flex items-center justify-center gap-2 disabled:opacity-40"
                title={!hasSlip ? "ยังไม่มีสลิปในระบบ" : ""}
              >
                <ReceiptText className="h-5 w-5" />
                ดูหลักฐานการชำระเงิน
              </button>
              {!hasSlip ? <p className="mt-2 text-xs text-gray-500">ยังไม่มีสลิปในระบบ</p> : null}
            </div>

            {/* ✅ Room assignment (เฉพาะ boarding) */}
            {/* ✅ Pets / Rooms section (เหมือน SuccessSummaryCard) */}
            {(showRooms || (isSwim && swimPets.length > 0)) ? (
              <div className="pt-2 border-t border-black/5">
                <section className="rounded-2xl bg-white ring-1 ring-black/5 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-gray-900 pb-4">
                        สัตว์เลี้ยงที่ใช้บริการ
                      </p>
                    </div>

                    <div className="text-xs font-extrabold text-black/70 text-right leading-snug">
                      {petsCountLabel}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {/* ✅ Boarding: จาก API groups (offerLabel + dogIds) */}
                    {apiGroups?.length
                      ? apiGroups.map((g) => (
                          <div
                            key={`group-${g.groupNumber}`}
                            className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-3 overflow-y-auto max-h-56"
                          >
                            <div className="flex justify-between">
                              <p className="text-xs font-extrabold text-black/70">
                                {g.offerLabel ?? `กลุ่ม ${g.groupNumber}`}
                              </p>
                              <p className="text-xs font-extrabold text-black/70">
                                {g.dogIds?.length ?? 0} ตัว
                              </p>
                            </div>

                            <div className="mt-1 text-sm text-black/70 space-y-1">
                              {(g.dogIds ?? []).map((d) => (
                                <div
                                  key={d.dogId}
                                  className="flex items-center justify-between text-black/45"
                                >
                                  <span className="font-semibold">{d.name}</span>
                                  <span className="text-xs">{d.sizeLabel ?? "-"}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))
                      : null}

                    {/* ✅ Boarding fallback: auto room assignments */}
                    {showRooms && !apiGroups?.length && roomAssignments.length > 0
                      ? roomAssignments.map((r) => (
                          <div
                            key={`${r.type}-${r.roomNo}`}
                            className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-3 overflow-y-auto max-h-56"
                          >
                            <div className="flex justify-between">
                              <p className="text-xs font-extrabold text-black/70">
                                {roomTypeLabel(r.type)} • ห้อง {r.roomNo}
                              </p>
                              <p className="text-xs font-extrabold text-black/70">
                                {r.pets.length} ตัว
                              </p>
                            </div>

                            <div className="mt-1 text-sm text-black/70 space-y-1">
                              {r.pets.map((p) => (
                                <div key={p.id} className="flex items-center justify-between text-black/45">
                                  <span className="font-semibold">{p.name}</span>
                                  <span className="text-xs">{p.size ?? "-"}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))
                      : null}

                    {/* ✅ Swim: list pets */}
                    {isSwim && !showRooms ? (
                      <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-3 overflow-y-auto max-h-56">
                        <div className="mt-1 text-sm text-black/70 space-y-1">
                          {swimPets.map((p) => (
                            <div key={p.id} className="flex items-center justify-between text-black/45">
                              <span className="font-semibold">{p.name}</span>
                              <span className="text-xs">{p.size ?? "-"}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </section>
              </div>
            ) : null}

            {/* ✅ ราคา (ให้ตรงรูป = อยู่ใน list ฟิลด์) */}


            {booking.note ? (
              <div className="pt-2 border-t border-black/5">
                <p className="font-semibold text-gray-900 mb-1">หมายเหตุ</p>
                <p className="text-sm text-gray-700">{booking.note}</p>
              </div>
            ) : null}
          </div>

          {/* ✅ POPUP: slip info */}
          <BottomSheet open={openSlip} title="หลักฐานการชำระเงิน" onClose={() => setOpenSlip(false)}>
            {!hasSlip ? (
              <div className="rounded-2xl border border-black/10 bg-white p-4 text-sm text-gray-600">
                ยังไม่มีสลิปในระบบ
              </div>
            ) : (
              <div className="space-y-3">
                {booking.slip?.url ? (
                  <div className="rounded-2xl border border-black/10 bg-white p-4 space-y-2">
                    <p className="font-extrabold text-gray-900">รายละเอียดสลิป</p>

                  

                    <div className="pt-2">
                      {slipUrl ? (
                        <div>
                          <div className="pt-2">
                            <div className="rounded-2xl overflow-hidden ring-1 ring-black/10 bg-white">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={slipUrl}
                                alt="slip"
                                className="w-full h-full object-contain cursor-zoom-in"
                                onClick={() => openImage(slipUrl)}
                              />
                            </div>
                          </div>

                          <p className="mt-2 text-[11px] text-black/45 text-center">แตะรูปเพื่อดูเต็มจอ</p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {!booking.slip?.url && latestEvidence?.url ? (
                  <div className="rounded-2xl border border-black/10 bg-white p-4 space-y-2">
                    <p className="font-extrabold text-gray-900">หลักฐานล่าสุด</p>
                    {latestEvidence.mimeType?.includes("pdf") ? (
                      <a
                        href={latestEvidence.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-center text-sm font-semibold"
                      >
                        เปิดไฟล์ PDF
                      </a>
                    ) : (
                      <div className="pt-2">
                        <div className="rounded-2xl overflow-hidden ring-1 ring-black/10 bg-white">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={latestEvidence.url}
                            alt="slip-evidence"
                            className="w-full h-full object-contain cursor-zoom-in"
                            onClick={() => openImage(latestEvidence.url)}
                          />
                        </div>

                        <p className="mt-2 text-[11px] text-black/45 text-center">แตะรูปเพื่อดูเต็มจอ</p>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            )}
          </BottomSheet>
        </PoikaiCard>

        <ImagePreviewModal
          open={openPreview}
          src={previewSrc}
          title="หลักฐานการชำระเงิน"
          onClose={() => setOpenPreview(false)}
        />
      </section>
    </>
  );
}