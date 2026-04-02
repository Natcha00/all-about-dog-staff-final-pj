"use client";

import React, { useMemo, useState, useId, useRef, useCallback } from "react";
import type { BookingDetail, AuditEvent, SlipEvidence, ServiceItem } from "@/src/lib/StatusBookings/booking.types";

import {
  staffApproveBooking,
  staffCancelBooking,
  staffUploadSlipByStaff,
  staffApproveSlip,
  staffRejectSlip,
  staffCheckInReservation,
  staffCheckOutReservation,
  staffConfirmPayAtStore,
  selectPaymentMethod,
} from "@/src/lib/StatusBookings/booking.api";

import PoikaiCard from "@/src/components/ui/PoikaiCard";
import BottomSheet from "@/src/components/ui/payments/BottomSheet";
import ConfirmDialog from "@/src/components/ui/ConfirmDialog";
import { useConfirm } from "@/src/lib/hooks/useConfirm";

import { Upload, ReceiptText, FileText, LogIn, LogOut, Banknote } from "lucide-react";
import Image from "next/image";

/* ========================================================= */
/* ======================= Helpers ========================== */
/* ========================================================= */

function nowText() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function appendAudit(next: BookingDetail, e: AuditEvent) {
  return { ...next, auditTrail: [...(next.auditTrail ?? []), e] };
}

/* ===================== validateSlip ====================== */
/* รองรับมือถือที่ file.type เป็น "" */
function validateSlip(file: File) {
  const maxMB = 5;

  const name = file.name.toLowerCase();
  const extOk = name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png") || name.endsWith(".pdf");

  const typeOk = file.type === "image/jpeg" || file.type === "image/png" || file.type === "application/pdf";

  if (!typeOk && !extOk) return "ไฟล์ต้องเป็น JPG/PNG/PDF เท่านั้น";
  if (file.size > maxMB * 1024 * 1024) return `ไฟล์ต้องไม่เกิน ${maxMB}MB`;

  return null;
}

function getLatestEvidence(booking: BookingDetail) {
  const arr = booking.slipEvidence ?? [];
  return arr.length ? arr[arr.length - 1] : null;
}

function hasAnySlip(booking: BookingDetail) {
  const latest = getLatestEvidence(booking);
  return Boolean(booking.slip?.url) || Boolean(latest?.url);
}

function slipUrlOf(booking: BookingDetail) {
  const latest = getLatestEvidence(booking);
  return booking.slip?.url ?? latest?.url ?? null;
}

function slipIsPdf(booking: BookingDetail) {
  const latest = getLatestEvidence(booking);
  const url = slipUrlOf(booking) ?? "";
  return Boolean(url.toLowerCase().includes(".pdf")) || Boolean(latest?.mimeType?.includes("pdf"));
}

function isBoardingRoomNotEnoughError(message?: string | null) {
  if (!message) return false;
  return message.includes("ห้องฝากเลี้ยงไม่พอ");
}

function isSwimmingSlotFullError(message?: string | null) {
  if (!message) return false;
  const text = message.toLowerCase();
  return (
    message.includes("รอบเต็ม") ||
    message.includes("รอบที่เลือกเต็ม") ||
    message.includes("slot เต็ม") ||
    text.includes("slot full")
  );
}

function getSwimmingSlotLabel(booking: BookingDetail) {
  if (booking.serviceType !== "swimming") return "";
  const date = booking.swimming?.date ?? booking.period?.date ?? "";
  const start = booking.swimming?.time ?? booking.period?.start ?? "";
  const end = booking.period?.end ?? "";

  const dateText = date ? `วันที่ ${date}` : "";
  const slotText = start && end ? `รอบ ${start} - ${end}` : start ? `รอบ ${start}` : "";
  return [dateText, slotText].filter(Boolean).join(" • ");
}

/* ========================================================= */
/* ================= Mobile Slip Picker ===================== */
/* ========================================================= */

function MobileSlipUploader({
  file,
  error,
  disabled,
  onPick,
  onClear,
  inputRef,
}: {
  file: File | null;
  error?: string | null;
  disabled?: boolean;
  onPick: (f: File | null) => void;
  onClear: () => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const inputId = useId();

  return (
    <div className="space-y-4">
      <label htmlFor={inputId} className="block cursor-pointer">
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/png,image/jpeg,application/pdf"
          className="hidden"
          disabled={disabled}
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
        />

        <div className="w-full rounded-3xl bg-black py-4 text-center text-white font-extrabold active:scale-[0.98] transition">
          {file ? "เปลี่ยนไฟล์" : "เลือกไฟล์สลิป"}
        </div>
      </label>

      <p className="text-xs text-black/50 text-center">รองรับ PNG / JPG • ไม่เกิน 5MB</p>

      {file && (
        <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4 space-y-2">
          <div className="text-sm font-extrabold text-gray-900">✓ เลือกไฟล์แล้ว</div>
          <div className="text-xs text-black/60 break-all">{file.name}</div>
          <div className="text-xs text-black/40">ขนาด {(file.size / (1024 * 1024)).toFixed(2)} MB</div>

          <button
            type="button"
            onClick={onClear}
            className="w-full rounded-2xl bg-white ring-1 ring-black/10 py-2 text-xs font-extrabold text-rose-600"
          >
            ล้างไฟล์
          </button>
        </div>
      )}

      {error ? <p className="text-xs text-rose-600 text-center">{error}</p> : null}
    </div>
  );
}

/* ========================================================= */
/* ====================== Component ========================= */
/* ========================================================= */

export default function BookingActions({
  booking,
  staffName = "",
  onMutateBooking,
  onAfterAction,
}: {
  booking: BookingDetail;
  staffName?: string;
  onMutateBooking?: (next: BookingDetail) => void;
  onAfterAction?: () => void;
}) {
  const confirm = useConfirm();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [slipPreviewUrl, setSlipPreviewUrl] = useState<string | null>(null);
  const [fileErr, setFileErr] = useState<string | null>(null);

  // ตรวจสลิป
  const [openSlipReview, setOpenSlipReview] = useState(false);
  const [openSlipFull, setOpenSlipFull] = useState(false);
  const [fullScreenSlipUrl, setFullScreenSlipUrl] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // ยกเลิกการจอง (staff ต้องใส่เหตุผลเสมอ)
  const [openCancelSheet, setOpenCancelSheet] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  // กันกดซ้ำ
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [openErrorPopup, setOpenErrorPopup] = useState(false);

  const hasApiActions = booking.reservationActions !== undefined;

  const canApproveBooking = booking.status === "pending";
  /** ซ่อนปุ่มยกเลิกเมื่อกำลังใช้บริการ/เสร็จสิ้น/ยกเลิกแล้ว; สิทธิ์สุดท้ายอยู่ที่ API */
  const canCancelBooking =
    booking.status !== "check_in" &&
    booking.status !== "finished" &&
    booking.status !== "cancelled";

  const canSelectPaymentMethod =
    booking.status === "waiting_slip" &&
    (hasApiActions
      ? Boolean(booking.reservationActions?.canSelectPaymentMethod)
      : true);
  const canUploadSlip =
    booking.status === "waiting_slip" &&
    (hasApiActions ? Boolean(booking.reservationActions?.canUploadSlip) : true);

  /** ขั้น 1: เลือกวิธีชำระ — ซ่อนเมื่อเลือกสลิปแล้ว (paymentMethod จาก API หลัง select) */
  const showPickPayment =
    canSelectPaymentMethod && booking.paymentMethod !== "slip";

  /** ขั้น 2: อัปโหลดสลิป — หลังเลือกสลิป หรือ API ไม่ให้เลือกซ้ำแล้ว */
  const showUploadSlip =
    canUploadSlip &&
    (booking.paymentMethod === "slip" || !canSelectPaymentMethod);

  const canOpenSlipReview = booking.status === "slip_uploaded" && hasAnySlip(booking);
  const canApproveSlip = booking.status === "slip_uploaded" && hasAnySlip(booking);
  const canRejectSlip = booking.status === "slip_uploaded" && hasAnySlip(booking);
  const swimmingSlotLabel = useMemo(() => getSwimmingSlotLabel(booking), [booking]);

  const slipUrl = useMemo(() => slipUrlOf(booking), [booking]);
  const isPdf = useMemo(() => slipIsPdf(booking), [booking]);

  const clearSlipPreview = useCallback(() => {
    if (slipPreviewUrl) {
      URL.revokeObjectURL(slipPreviewUrl);
      setSlipPreviewUrl(null);
    }
    setSlipFile(null);
    setFileErr(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [slipPreviewUrl]);

  const handleSlipPick = useCallback(
    (f: File | null) => {
      if (slipPreviewUrl) {
        URL.revokeObjectURL(slipPreviewUrl);
        setSlipPreviewUrl(null);
      }
      if (!f) {
        setSlipFile(null);
        setFileErr(null);
        return;
      }
      setSlipFile(f);
      setFileErr(validateSlip(f));
      if (f.type.startsWith("image/")) {
        setSlipPreviewUrl(URL.createObjectURL(f));
      }
    },
    [slipPreviewUrl]
  );

  const handleUploadSheetClose = useCallback(() => {
    if (slipPreviewUrl) {
      URL.revokeObjectURL(slipPreviewUrl);
      setSlipPreviewUrl(null);
    }
    setSlipFile(null);
    setFileErr(null);
    setUploadOpen(false);
  }, [slipPreviewUrl]);

  const canConfirmPayAtStore =
    booking.status === "pay_at_store" &&
    (hasApiActions
      ? Boolean(booking.reservationActions?.canConfirmPayAtStoreAndCheckIn)
      : true);

  const canCheckInAfterSlip =
    booking.status === "slip_verified" &&
    (hasApiActions
      ? Boolean(booking.reservationActions?.canCheckInAfterSlipVerified)
      : true);

  const showServiceActionsBlock =
    canConfirmPayAtStore || canCheckInAfterSlip || booking.status === "check_in";

  const allItems = booking.serviceItems ?? [];
  const waitingIds = useMemo(() => allItems.filter((x) => x.status === "waiting").map((x) => x.id), [allItems]);
  const checkedInIds = useMemo(() => allItems.filter((x) => x.status === "active").map((x) => x.id), [allItems]);


  /* ===================== Approve booking ===================== */

  async function approveBooking() {
    setActionError(null);
    setOpenErrorPopup(false);
    try {
      confirm.setLoading(true);
      const dogOwnerIdRaw = (booking as any).customer?.id;
      const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;

      const nextFromApi = await staffApproveBooking(booking.id, staffName, dogOwnerId);
      const base =
        nextFromApi ??
        {
          ...booking,
          status: booking.serviceType === "swimming" ? "pay_at_store" : "waiting_slip",
        };

      // ใช้ timeline จาก BE ถ้ามี approve_booking อยู่แล้ว ไม่ต้อง append ซ้ำ
      const hasApproveInTrail = (base.auditTrail ?? []).some(
        (e) => e.type === "approve_booking"
      );
      const next = hasApproveInTrail
        ? base
        : appendAudit(base, {
            id: uid("audit"),
            type: "approve_booking",
            atText: nowText(),
            actorRole: "STAFF",
            performedByName: staffName,
          });

      onMutateBooking?.(next);
      onAfterAction?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : "อนุมัติการจองไม่สำเร็จ";
      setActionError(message);
      setOpenErrorPopup(true);
    } finally {
      confirm.setLoading(false);
      confirm.close();
    }
  }

  /* ===================== Cancel booking ===================== */

  async function cancelBooking() {
    const reason = (cancelReason ?? "").trim();
    if (reason.length < 3) {
      alert("กรุณาระบุเหตุผลอย่างน้อย 3 ตัวอักษร");
      return;
    }

    setLoadingKey("cancel");
    try {
      const dogOwnerIdRaw = (booking as any).customer?.id;
      const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;

      if (!dogOwnerId || Number.isNaN(dogOwnerId)) {
        throw new Error("ไม่พบ dogOwnerId ของลูกค้าในรายการจองนี้");
      }

      const nextFromApi = await staffCancelBooking(booking.id, dogOwnerId, reason);
      const base = nextFromApi ?? { ...booking, status: "cancelled" };

      const next = appendAudit(
        { ...base, status: "cancelled" },
        {
          id: uid("audit"),
          type: "cancel_booking",
          atText: nowText(),
          actorRole: "STAFF",
          performedByName: staffName,
          note: reason,
        }
      );

      onMutateBooking?.(next);
      onAfterAction?.();
      setOpenCancelSheet(false);
      setCancelReason("");
    } finally {
      setLoadingKey(null);
    }
  }

  /* ===================== Upload slip ===================== */

  async function selectSlipPaymentOnly() {
    const dogOwnerIdRaw = (booking as any).customer?.id;
    const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;

    setLoadingKey("selectSlip");
    try {
      const nextFromApi = await selectPaymentMethod(booking.id, "slip", dogOwnerId);
      const next =
        nextFromApi != null
          ? { ...nextFromApi, paymentMethod: nextFromApi.paymentMethod ?? ("slip" as const) }
          : { ...booking, paymentMethod: "slip" as const };
      onMutateBooking?.(next);
      onAfterAction?.();
    } catch (e) {
      alert(e instanceof Error ? e.message : "เลือกชำระด้วยสลิปไม่สำเร็จ");
    } finally {
      setLoadingKey(null);
    }
  }

  async function uploadSlipConfirmed() {
    if (!slipFile) return;

    const dogOwnerIdRaw = (booking as any).customer?.id;
    const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;

    if (booking.paymentMethod !== "slip") {
      await selectPaymentMethod(booking.id, "slip", dogOwnerId);
    }

    const nextFromApi = await staffUploadSlipByStaff(booking.id, slipFile, staffName, dogOwnerId);

    const base: BookingDetail =
      nextFromApi ??
      {
        ...booking,
        status: "slip_uploaded",
      };

    const next = appendAudit(base, {
      id: uid("audit"),
      type: "upload_slip",
      atText: nowText(),
      actorRole: "STAFF",
      performedByName: staffName,
    });

    onMutateBooking?.(next);

    if (slipPreviewUrl) {
      URL.revokeObjectURL(slipPreviewUrl);
      setSlipPreviewUrl(null);
    }
    setUploadOpen(false);
    setSlipFile(null);
    setFileErr(null);
    onAfterAction?.();
  }

  async function markCashPaymentConfirmed() {
    const dogOwnerIdRaw = (booking as any).customer?.id;
    const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;

    const nextFromApi = await selectPaymentMethod(booking.id, "cash", dogOwnerId);
    const base: BookingDetail = nextFromApi ?? { ...booking };
    const hasCashAudit = (base.auditTrail ?? []).some(
      (e) =>
        e.type === "approve_slip" &&
        (e.note?.includes("ชำระเงินหน้าร้าน") || e.note?.includes("ชำระเงินสด"))
    );
    const next = hasCashAudit
      ? base
      : appendAudit(base, {
          id: uid("audit"),
          type: "approve_slip",
          atText: nowText(),
          actorRole: "STAFF",
          performedByName: staffName,
          note: "ชำระเงินหน้าร้าน",
        });

    onMutateBooking?.(next);
    handleUploadSheetClose();
    onAfterAction?.();
  }

  /* ===================== Slip review: approve/reject ===================== */

  async function approveSlipConfirmed() {
    setActionError(null);
    setOpenErrorPopup(false);
    try {
      confirm.setLoading(true);
      const dogOwnerIdRaw = (booking as any).customer?.id;
      const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;

      const nextFromApi = await staffApproveSlip(booking.id, staffName, dogOwnerId);

      const base = nextFromApi ?? { ...booking, status: "slip_verified" };

      const next = appendAudit(
        base,
        {
          id: uid("audit"),
          type: "approve_slip",
          atText: nowText(),
          actorRole: "STAFF",
          performedByName: staffName,
        }
      );

      onMutateBooking?.(next);
      setOpenSlipReview(false);
      onAfterAction?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : "อนุมัติสลิปไม่สำเร็จ";
      setActionError(message);
      setOpenErrorPopup(true);
    } finally {
      confirm.setLoading(false);
      confirm.close();
    }
  }

  async function rejectSlipConfirmed() {
    const reason = (rejectReason ?? "").trim();
    if (reason.length < 3) {
      alert("กรุณาระบุเหตุผลอย่างน้อย 3 ตัวอักษร");
      return;
    }

    try {
      confirm.setLoading(true);
      const dogOwnerIdRaw = (booking as any).customer?.id;
      const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;

      const nextFromApi = await staffRejectSlip(booking.id, reason, staffName, dogOwnerId);

      const base = nextFromApi ?? { ...booking, status: "waiting_slip" };

      const next = appendAudit(
        base,
        {
          id: uid("audit"),
          type: "reject_slip",
          atText: nowText(),
          actorRole: "STAFF",
          performedByName: staffName,
          note: reason,
        }
      );

      onMutateBooking?.(next);
      setRejectReason("");
      setOpenSlipReview(false);
      onAfterAction?.();
    } finally {
      confirm.setLoading(false);
      confirm.close();
    }
  }

  /* ===================== ✅ Bulk Check-in/out (simple) ===================== */

  async function bulkConfirmPayAtStoreConfirmed() {
    if (!canConfirmPayAtStore) return;

    const dogOwnerIdRaw = (booking as any).customer?.id;
    const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;
    if (dogOwnerId == null || Number.isNaN(dogOwnerId)) {
      alert("ไม่พบ dogOwnerId ของลูกค้าในรายการจองนี้");
      return;
    }

    setLoadingKey("confirmPayAtStore");
    setActionError(null);
    setOpenErrorPopup(false);
    try {
      const nextFromApi = await staffConfirmPayAtStore(booking.id, dogOwnerId);

      if (nextFromApi) {
        const hasCheckInInTrail = (nextFromApi.auditTrail ?? []).some((e) => e.type === "check_in");
        const next = hasCheckInInTrail
          ? nextFromApi
          : appendAudit(nextFromApi, {
              id: uid("audit"),
              type: "check_in",
              atText: nowText(),
              actorRole: "STAFF",
              performedByName: staffName,
              note: "รับเงินหน้าร้าน + check-in",
            });
        onMutateBooking?.(next);
      }
      onAfterAction?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : "ยืนยันชำระหน้าร้านไม่สำเร็จ";
      setActionError(message);
      setOpenErrorPopup(true);
    } finally {
      setLoadingKey(null);
    }
  }

  async function bulkCheckInAllConfirmed() {
    if (!canCheckInAfterSlip) return;

    const dogOwnerIdRaw = (booking as any).customer?.id;
    const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;
    if (dogOwnerId == null || Number.isNaN(dogOwnerId)) {
      alert("ไม่พบ dogOwnerId ของลูกค้าในรายการจองนี้");
      return;
    }

    setLoadingKey("bulkCheckIn");
    setActionError(null);
    setOpenErrorPopup(false);
    try {
      const code = booking.id;
      const nextFromApi = await staffCheckInReservation(code, dogOwnerId);

      if (nextFromApi) {
        const hasCheckInInTrail = (nextFromApi.auditTrail ?? []).some((e) => e.type === "check_in");
        const next = hasCheckInInTrail
          ? nextFromApi
          : appendAudit(nextFromApi, {
              id: uid("audit"),
              type: "check_in",
              atText: nowText(),
              actorRole: "STAFF",
              performedByName: staffName,
              note: `bulk check-in (${waitingIds.length})`,
            });
        onMutateBooking?.(next);
      } else {
        const nextItems: ServiceItem[] = (booking.serviceItems ?? []).map((x) =>
          waitingIds.includes(x.id) ? { ...x, status: "active", checkInAtText: nowText() } : x
        );
        const next: BookingDetail = appendAudit(
          { ...booking, serviceItems: nextItems, status: "check_in" },
          {
            id: uid("audit"),
            type: "check_in",
            atText: nowText(),
            actorRole: "STAFF",
            performedByName: staffName,
            note: `bulk check-in (${waitingIds.length})`,
          }
        );
        onMutateBooking?.(next);
      }
      onAfterAction?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : "เกิดข้อผิดพลาดในการ Check-in";
      setActionError(message);
      setOpenErrorPopup(true);
    } finally {
      setLoadingKey(null);
    }
  }

  async function bulkCheckOutAllConfirmed() {
    if (booking.status !== "check_in") return;

    const dogOwnerIdRaw = (booking as any).customer?.id;
    const dogOwnerId = dogOwnerIdRaw ? Number(dogOwnerIdRaw) : undefined;
    if (dogOwnerId == null || Number.isNaN(dogOwnerId)) {
      alert("ไม่พบ dogOwnerId ของลูกค้าในรายการจองนี้");
      return;
    }

    setLoadingKey("bulkCheckOut");
    setActionError(null);
    setOpenErrorPopup(false);
    try {
      const code = booking.id;
      const nextFromApi = await staffCheckOutReservation(code, dogOwnerId);

      if (nextFromApi) {
        const hasCheckOutInTrail = (nextFromApi.auditTrail ?? []).some((e) => e.type === "check_out");
        const next = hasCheckOutInTrail
          ? nextFromApi
          : appendAudit(nextFromApi, {
              id: uid("audit"),
              type: "check_out",
              atText: nowText(),
              actorRole: "STAFF",
              performedByName: staffName,
              note: `bulk check-out (${checkedInIds.length})`,
            });
        onMutateBooking?.(next);
      } else {
        const nextItems: ServiceItem[] = (booking.serviceItems ?? []).map((x) =>
          checkedInIds.includes(x.id) ? { ...x, status: "finished", checkOutAtText: nowText() } : x
        );
        const allDone = nextItems.every((x) => x.status === "finished" || x.status === "no_show");
        const nextStatus = allDone ? "finished" : "check_in";
        const next: BookingDetail = appendAudit(
          { ...booking, serviceItems: nextItems, status: nextStatus },
          {
            id: uid("audit"),
            type: "check_out",
            atText: nowText(),
            actorRole: "STAFF",
            performedByName: staffName,
            note: `bulk check-out (${checkedInIds.length})`,
          }
        );
        onMutateBooking?.(next);
      }
      onAfterAction?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : "เกิดข้อผิดพลาดในการ Check-out";
      setActionError(message);
      setOpenErrorPopup(true);
    } finally {
      setLoadingKey(null);
    }
  }

  return (
    <>
      <PoikaiCard title="การดำเนินการ" subtitle="Staff Actions">
        <div className="space-y-3">
          {actionError ? (
            <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-3" role="alert">
              {isBoardingRoomNotEnoughError(actionError) ? (
                <>
                  <p className="text-sm font-extrabold text-rose-900">ห้องฝากเลี้ยงไม่เพียงพอในช่วงวันที่ที่เลือก</p>
                  <p className="text-xs font-semibold text-rose-800 mt-1">{actionError}</p>
                </>
              ) : booking.serviceType === "swimming" && isSwimmingSlotFullError(actionError) ? (
                <>
                  <p className="text-sm font-extrabold text-rose-900">วันและรอบที่เลือกเต็ม</p>
                  {swimmingSlotLabel ? (
                    <p className="text-xs font-semibold text-rose-800 mt-1">{swimmingSlotLabel}</p>
                  ) : null}
                  <p className="text-xs font-semibold text-rose-800 mt-1">{actionError}</p>
                </>
              ) : (
                <p className="text-sm font-extrabold text-rose-900">{actionError}</p>
              )}
            </div>
          ) : null}

          {/* Approve booking */}
          {canApproveBooking ? (
            <button
              className="w-full rounded-2xl bg-[#f0a23a] py-3 font-extrabold text-white"
              onClick={() =>
                confirm.confirm({
                  title: "ยืนยันอนุมัติการจอง",
                  description: "",
                  confirmText: "อนุมัติ",
                  onConfirm: approveBooking,
                })
              }
            >
              อนุมัติการจอง
            </button>
          ) : null}

          {/* waiting_slip: ขั้น 1 เลือกวิธีชำระ → ขั้น 2 อัปโหลดสลิป (เมื่อเลือกสลิปแล้ว) */}
          {showPickPayment || showUploadSlip ? (
            <>
              {showPickPayment ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-black/50">ขั้นที่ 1 — เลือกวิธีชำระเงิน</p>
                  {booking.serviceType === "boarding" ? (
                    <div className="rounded-2xl bg-slate-50 ring-1 ring-slate-200 p-3 text-[11px] text-slate-700 space-y-2 leading-relaxed">
                      <p>
  <span className="font-bold text-slate-900">ชำระเงินหน้าร้าน:</span> ห้องจะถูกสำรองให้
  <span className="font-semibold"> เมื่อชำระเงินเรียบร้อยแล้วเท่านั้น</span>
</p>
                      <div className="border-t border-slate-200 pt-2">
                        <p className="font-bold text-slate-900 mb-1">ชำระเงินล่วงหน้า:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          <li>
                          ห้องถูกสำรองไว้ให้แน่นอน
                                 </li>
                          <li>
                            แจ้งล่วงหน้า <span className="font-semibold">ก่อนวันฝาก 7 วันขึ้นไป</span> — คืนยอดเต็มจำนวน
                          </li>
                          <li>
                            แจ้งล่วงหน้า <span className="font-semibold">ภายใน 7 วัน</span>ก่อนวันฝาก — คืนยอด 50%
                          </li>
                          <li>
                            แจ้งกะทันหัน <span className="font-semibold">ในวันวันฝาก</span> — ไม่คืนยอดทุกกรณี
                          </li>
                        </ul>
                      </div>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    disabled={loadingKey === "selectSlip"}
                    className="w-full rounded-2xl bg-black py-3 font-extrabold text-white flex items-center justify-center gap-2 disabled:opacity-50"
                    onClick={() =>
                      confirm.confirm({
                        title: "ยืนยันเลือกชำระด้วยสลิป",
                        description:
                          booking.serviceType === "boarding"
                            ? "กดยืนยันเพื่อไปขั้นถัดไปเพื่ออัปโหลดสลิป"
                            : "หลังยืนยันแล้วระบบจะบันทึกวิธีชำระแบบโอนเงิน และไปขั้นถัดไปให้อัปโหลดสลิป ต้องการดำเนินการต่อหรือไม่?",
                        confirmText: "ยืนยัน",
                        onConfirm: async () => {
                          try {
                            confirm.setLoading(true);
                            await selectSlipPaymentOnly();
                          } finally {
                            confirm.setLoading(false);
                            confirm.close();
                          }
                        },
                      })
                    }
                  >
                    <Upload className="h-4 w-4 shrink-0" />
                    {booking.serviceType === "swimming"
                      ? "ชำระด้วยสลิปโอน"
                      : "ต้องการชำระเงินล่วงหน้า"}
                  </button>
                  <button
                    type="button"
                    className="w-full rounded-2xl bg-emerald-600 py-3 font-extrabold text-white flex items-center justify-center gap-2 ring-1 ring-emerald-700/30"
                    onClick={() =>
                      confirm.confirm({
                        title: "ยืนยันรอชำระเงินหน้าร้าน",
                        description:
                          booking.serviceType === "boarding"
                            ? "ระบบจะไม่มีการสำรองห้องให้"
                            : "",
                        confirmText: "ยืนยันรอชำระเงินหน้าร้าน",
                        onConfirm: async () => {
                          try {
                            confirm.setLoading(true);
                            await markCashPaymentConfirmed();
                          } finally {
                            confirm.setLoading(false);
                            confirm.close();
                          }
                        },
                      })
                    }
                  >
                    <Banknote className="h-4 w-4 shrink-0" />
                    รอชำระเงินหน้าร้าน
                  </button>
                </div>
              ) : null}

              {showUploadSlip ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-black/50">ขั้นที่ 2 — แนบหลักฐานการโอน</p>
                  {booking.serviceType === "boarding" ? (
                    <p className="text-[10px] text-slate-600 leading-relaxed rounded-xl bg-slate-50 ring-1 ring-slate-100 px-2.5 py-2">
                      <span className="font-semibold text-slate-800">นโยบายคืนเงิน:</span> แจ้งก่อนวันฝาก 7 วันขึ้นไป
                      คืนเต็มจำนวน • ภายใน 7 วันก่อนวันฝาก คืน 50% • แจ้งวันวันฝาก ไม่คืนทุกกรณี
                    </p>
                  ) : null}
                  <button
                    type="button"
                    className="w-full rounded-2xl bg-black py-3 font-extrabold text-white flex items-center justify-center gap-2"
                    onClick={() => setUploadOpen(true)}
                  >
                    <Upload className="h-4 w-4 shrink-0" />
                    อัปโหลดสลิป
                  </button>
                </div>
              ) : null}

              <BottomSheet
                open={uploadOpen && showUploadSlip}
                title={booking.serviceType === "swimming" ? "แนบสลิปการโอน" : "แนบสลิป (จ่ายเลย)"}
                onClose={handleUploadSheetClose}
              >
                <div className="space-y-4">
                  {booking.serviceType === "swimming" ? (
                    <div className="rounded-2xl bg-amber-50 ring-1 ring-amber-200 p-3 text-xs text-amber-800">
                      ราคาว่ายน้ำเป็นราคาประมาณในระบบ และชำระเงินจริงหน้าร้านได้
                    </div>
                  ) : null}

                  <MobileSlipUploader
                    file={slipFile}
                    error={fileErr}
                    inputRef={fileInputRef}
                    onPick={handleSlipPick}
                    onClear={clearSlipPreview}
                  />

                  {slipFile && slipPreviewUrl ? (
                    <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4 space-y-2">
                      <div className="text-sm font-extrabold text-gray-900">ตัวอย่างสลิป</div>
                      <button
                        type="button"
                        onClick={() => {
                          setFullScreenSlipUrl(slipPreviewUrl);
                          setOpenSlipFull(true);
                        }}
                        className="relative w-full min-h-[160px] rounded-2xl ring-1 ring-black/10 overflow-hidden bg-black/5 active:scale-[0.99] transition"
                      >
                        <Image
                          src={slipPreviewUrl}
                          alt="preview"
                          fill
                          className="object-contain"
                          sizes="(max-width: 448px) 100vw, 448px"
                          unoptimized
                        />
                      </button>
                      <p className="text-xs text-black/50">กดดูรูปเต็ม</p>
                    </div>
                  ) : slipFile && !slipPreviewUrl ? (
                    <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4">
                      <div className="text-sm font-extrabold text-gray-900">✓ เลือกไฟล์ PDF แล้ว</div>
                      <p className="text-xs text-black/50 mt-1">กดยืนยันแนบสลิปเพื่ออัปโหลด</p>
                    </div>
                  ) : null}

                  <button
                    disabled={!slipFile || !!fileErr}
                    onClick={() =>
                      confirm.confirm({
                        title: "ยืนยันการแนบสลิป",
                        description: "",
                        confirmText: "ยืนยันแนบ",
                        onConfirm: async () => {
                          try {
                            confirm.setLoading(true);
                            await uploadSlipConfirmed();
                          } finally {
                            confirm.setLoading(false);
                            confirm.close();
                          }
                        },
                      })
                    }
                    className="w-full rounded-2xl bg-[#f0a23a] py-3 font-extrabold text-white disabled:opacity-50"
                  >
                    ยืนยันแนบสลิป
                  </button>
                </div>
              </BottomSheet>
            </>
          ) : null}

          {/* ✅ Slip Review (waiting_review) */}
          {canOpenSlipReview ? (
            <button
              type="button"
              className="w-full rounded-2xl bg-[#111] py-3 font-extrabold text-white flex items-center justify-center gap-2"
              onClick={() => setOpenSlipReview(true)}
            >
              <ReceiptText className="h-5 w-5" />
              ตรวจสลิป
            </button>
          ) : null}

          {showServiceActionsBlock ? (
            <>
              {canConfirmPayAtStore ? (
                <button
                  type="button"
                  disabled={loadingKey === "confirmPayAtStore"}
                  className="w-full rounded-2xl bg-[#399199] py-3 font-extrabold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => {
                    if (loadingKey === "confirmPayAtStore") return;
                    confirm.confirm({
                      title: "ยืนยันรอชำระเงินหน้าร้านและCheck-in",
                      description: "ใช้เมื่อลูกค้าชำระเงินที่ร้านแล้ว พร้อม check-in เข้าใช้บริการ",
                      confirmText: "ยืนยัน",
                      onConfirm: bulkConfirmPayAtStoreConfirmed,
                    });
                  }}
                >
                  {loadingKey === "confirmPayAtStore"
                    ? "กำลังยืนยัน..."
                    : "ยืนยันรอชำระเงินหน้าร้าน + Check-in"}
                </button>
              ) : null}

              {canCheckInAfterSlip ? (
                <button
                  type="button"
                  disabled={loadingKey === "bulkCheckIn"}
                  className="w-full rounded-2xl bg-[#399199] py-3 font-extrabold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => {
                    if (loadingKey === "bulkCheckIn") return;
                    confirm.confirm({
                      title: "ยืนยันเข้าใช้บริการ (Check-in)",
                      description: ``,
                      confirmText: "ยืนยัน Check-in",
                      onConfirm: bulkCheckInAllConfirmed,
                    });
                  }}
                >
                  {loadingKey === "bulkCheckIn" ? "กำลังเข้าใช้บริการ..." : "เข้าใช้บริการ (Check-in)"}
                </button>
              ) : null}

              {booking.status === "check_in" ? (
                <button
                  type="button"
                  disabled={loadingKey === "bulkCheckOut"}
                  className="w-full rounded-2xl bg-black py-3 font-extrabold text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={() => {
                    if (loadingKey === "bulkCheckOut") return;
                    confirm.confirm({
                      title: "ยืนยันออกจากบริการ (Check-out)",
                      description: ``,
                      confirmText: "ยืนยัน Check-out",
                      danger: true,
                      onConfirm: bulkCheckOutAllConfirmed,
                    });
                  }}
                >
                  {loadingKey === "bulkCheckOut" ? "กำลังออกจากบริการ..." : "ออกจากบริการ (Check-out)"}
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </PoikaiCard>

      {/* ================= Slip Review Sheet ================= */}
      <BottomSheet open={openSlipReview} title="ตรวจสอบหลักฐานการชำระเงิน" onClose={() => setOpenSlipReview(false)}>
        {!slipUrl ? (
          <div className="rounded-2xl bg-white ring-1 ring-black/10 p-4 text-sm text-black/60">ไม่พบหลักฐานสลิป</div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-extrabold text-gray-900">หลักฐานล่าสุด</div>
                <div className="text-xs font-semibold text-black/50">ผู้ตรวจ: {staffName}</div>
              </div>

              {isPdf ? (
                <a
                  href={slipUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full rounded-2xl bg-white py-3 text-center font-extrabold text-gray-900 ring-1 ring-black/10 hover:bg-black/5 inline-flex items-center justify-center gap-2"
                >
                  <FileText className="h-4 w-4 text-black/60" />
                  เปิดไฟล์ PDF
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setFullScreenSlipUrl(slipUrl);
                    setOpenSlipFull(true);
                  }}
                  className="relative w-full min-h-[120px] rounded-2xl ring-1 ring-black/10 overflow-hidden bg-black/5 active:scale-[0.99] transition"
                >
                  <Image
                    src={slipUrl}
                    alt="slip"
                    fill
                    className="object-contain"
                    sizes="(max-width: 448px) 100vw, 448px"
                    unoptimized
                  />
                </button>
              )}
            </div>

            {/* Approve */}
            {canApproveSlip ? (
              <button
                type="button"
                className="w-full rounded-2xl bg-emerald-600 py-3 font-extrabold text-white"
                onClick={() =>
                  confirm.confirm({
                    title: "ยืนยันอนุมัติสลิป",
                    description: "",
                    confirmText: "อนุมัติสลิป",
                    onConfirm: approveSlipConfirmed,
                  })
                }
              >
                อนุมัติสลิป
              </button>
            ) : null}

            {/* Reject */}
            {canRejectSlip ? (
              <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4 space-y-3">
                <div className="text-sm font-extrabold text-gray-900">ปฏิเสธสลิป</div>
                <p className="text-xs text-black/55">ต้องระบุเหตุผลเพื่อให้ลูกค้าแนบใหม่</p>

                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="เช่น ยอดไม่ตรง / วันเวลาไม่ตรง / ข้อมูลไม่ชัด"
                  className="w-full rounded-2xl border border-black/10 bg-white p-3 text-sm outline-none"
                  rows={3}
                />

                <button
                  type="button"
                  disabled={rejectReason.trim().length < 3}
                  className="w-full rounded-2xl bg-rose-600 py-3 font-extrabold text-white disabled:opacity-50"
                  onClick={() =>
                    confirm.confirm({
                      title: "ยืนยันปฏิเสธสลิป",
                      description: "ระบบจะส่งกลับไปให้แนบสลิปใหม่",
                      danger: true,
                      confirmText: "ยืนยันปฏิเสธ",
                      onConfirm: rejectSlipConfirmed,
                    })
                  }
                >
                  ปฏิเสธสลิป
                </button>
              </div>
            ) : null}
          </div>
        )}
      </BottomSheet>

      {/* ================= Full-screen slip preview (overlay เหมือน BookingDetailCard) ================= */}
      {openSlipFull && fullScreenSlipUrl ? (
        <div className="fixed inset-0 z-[60]">
          {/* backdrop */}
          <button
            type="button"
            aria-label="close slip preview"
            className="absolute inset-0 bg-black/70"
            onClick={() => {
              setOpenSlipFull(false);
              setFullScreenSlipUrl(null);
            }}
          />

          {/* centered panel */}
          <div className="absolute inset-0 flex items-center justify-center p-3">
            <div
              className="relative w-full max-w-3xl rounded-2xl bg-black/30 ring-1 ring-white/10 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-3 py-2 bg-black/40">
                <div className="text-xs font-extrabold text-white/90">สลิปชำระเงิน</div>
                <button
                  type="button"
                  onClick={() => {
                    setOpenSlipFull(false);
                    setFullScreenSlipUrl(null);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/15 active:scale-95 transition"
                  aria-label="ปิด"
                >
                  <span className="text-base font-bold text-white">✕</span>
                </button>
              </div>

              <div className="w-full h-[78vh] bg-black relative">
                <Image
                  src={fullScreenSlipUrl}
                  alt="slip-full"
                  fill
                  className="object-contain"
                  sizes="100vw"
                  unoptimized
                />
              </div>

              <div className="px-3 py-2 bg-black/40 text-[11px] text-white/70 text-center">
                แตะ/คลิกพื้นหลังเพื่อปิด
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ================= Cancel booking sheet (reason required) ================= */}
      <BottomSheet
        open={openCancelSheet}
        title="ยกเลิกการจอง"
        onClose={() => {
          if (loadingKey === "cancel") return;
          setOpenCancelSheet(false);
        }}
      >
        <div className="space-y-3">
          <p className="text-xs text-black/60">
            การยกเลิกจะไม่สามารถย้อนกลับได้ และต้องระบุเหตุผลให้ชัดเจนเพื่อเก็บในประวัติการจอง
          </p>

          <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-100 p-3 text-xs text-rose-700">
            ยืนยันว่าจะยกเลิกรายการจองนี้ใช่หรือไม่? กรุณาระบุเหตุผลด้านล่าง
          </div>

          <textarea
            rows={3}
            className="w-full rounded-2xl border border-black/10 bg-white p-3 text-sm outline-none"
            placeholder="เช่น ห้องซ่อมบำรุง / ลูกค้าขอเลื่อนวัน / ข้อมูลการจองไม่ถูกต้อง"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            disabled={loadingKey === "cancel"}
          />

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              className="flex-1 rounded-2xl bg-black/[0.04] py-3 text-sm font-extrabold text-black/70 active:scale-[0.99] transition"
              onClick={() => {
                if (loadingKey === "cancel") return;
                setOpenCancelSheet(false);
              }}
              disabled={loadingKey === "cancel"}
            >
              กลับ
            </button>
            <button
              type="button"
              className="flex-1 rounded-2xl bg-rose-600 py-3 text-sm font-extrabold text-white active:scale-[0.99] transition disabled:opacity-50"
              onClick={() => {
                if (loadingKey === "cancel") return;
                void cancelBooking();
              }}
              disabled={cancelReason.trim().length < 3 || loadingKey === "cancel"}
            >
              {loadingKey === "cancel" ? "กำลังยกเลิก..." : "ยืนยันยกเลิก"}
            </button>
          </div>
        </div>
      </BottomSheet>

      {canCancelBooking ? (
        <div className="mt-3 space-y-3">
          <button
            type="button"
            className="w-full rounded-2xl bg-white py-3 font-extrabold text-rose-600 ring-1 ring-rose-200"
            onClick={() => setOpenCancelSheet(true)}
          >
            ยกเลิกการจอง
          </button>
        </div>
      ) : null}

      {openErrorPopup && actionError ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="close error popup"
            className="absolute inset-0 bg-black/55"
            onClick={() => setOpenErrorPopup(false)}
          />
          <div className="relative w-full max-w-sm md:max-w-md rounded-3xl bg-white ring-1 ring-black/10 shadow-2xl p-4">
            <p className="text-base font-extrabold text-rose-900">
              {isBoardingRoomNotEnoughError(actionError)
                ? "ห้องฝากเลี้ยงไม่เพียงพอในช่วงวันที่ที่เลือก"
                : booking.serviceType === "swimming" && isSwimmingSlotFullError(actionError)
                  ? "วันและรอบที่เลือกเต็ม"
                  : "เกิดข้อผิดพลาด"}
            </p>
            {booking.serviceType === "swimming" && isSwimmingSlotFullError(actionError) && swimmingSlotLabel ? (
              <p className="mt-2 text-sm font-semibold text-rose-700">{swimmingSlotLabel}</p>
            ) : null}
            <p className="mt-2 text-sm font-semibold text-rose-700">{actionError}</p>
            <button
              type="button"
              onClick={() => setOpenErrorPopup(false)}
              className="mt-4 w-full rounded-2xl bg-rose-600 py-2.5 text-sm font-extrabold text-white"
            >
              ปิด
            </button>
          </div>
        </div>
      ) : null}

      {/* ConfirmDialog ศูนย์กลาง */}
      <ConfirmDialog open={confirm.open} options={confirm.options} loading={confirm.loading} onClose={confirm.close} />
    </>
  );
}
