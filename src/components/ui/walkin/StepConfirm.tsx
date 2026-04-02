"use client";

import { BoardingDraft, BookingDraft, CustomerDraft, PetPicked, SwimmingDraft } from "@/src/lib/walkin/types.mock";
import React, { useMemo, useState } from "react";

function planToPackage(plan: 1 | 2 | 3): string {
  if (plan === 1) return "standard";
  if (plan === 2) return "shared";
  return "vip";
}

function toDateTime(date: string, time: string): string {
  const t = time.length === 5 ? `${time}:00` : time;
  return `${date}T${t}`;
}

function toSwimmingPeriodEnd(date: string, time: string): string {
  const hh = time.length >= 2 ? time.slice(0, 2) : "00";
  return `${date}T${hh}:59:59`;
}

/* =========================
   ✅ type guards (แก้ union access)
========================= */
function isBoardingDraft(b: BookingDraft): b is Extract<BookingDraft, { serviceType: "boarding" }> {
  return b.serviceType === "boarding";
}
function isSwimmingDraft(b: BookingDraft): b is Extract<BookingDraft, { serviceType: "swimming" }> {
  return b.serviceType === "swimming";
}

/* =========================
   ✅ room assignment helpers (เหมือนหน้า detail)
========================= */
type RoomType = "SMALL" | "LARGE" | "VIP";
type RoomAssignment = {
  type: RoomType;
  roomNo: number;
  pets: Array<{ id: number; name: string; breed?: string | null; size?: "small" | "large" }>;
};

function chunk<T>(arr: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function buildRoomAssignments(params: {
  pets: Array<{ id: number; name: string; size: "small" | "large"; breed?: string | null }>;
  plan: 1 | 2 | 3;
}): RoomAssignment[] {
  const { pets, plan } = params;
  if (!pets.length) return [];

  if (plan === 3) {
    return [
      {
        type: "VIP",
        roomNo: 1,
        pets: pets.map((p) => ({ ...p })),
      },
    ];
  }

  const small = pets.filter((p) => p.size === "small");
  const large = pets.filter((p) => p.size === "large");

  if (plan === 1) {
    const smallRooms: RoomAssignment[] = small.map((p, idx) => ({
      type: "SMALL",
      roomNo: idx + 1,
      pets: [{ ...p }],
    }));
    const largeRooms: RoomAssignment[] = large.map((p, idx) => ({
      type: "LARGE",
      roomNo: idx + 1,
      pets: [{ ...p }],
    }));
    return [...smallRooms, ...largeRooms];
  }

  // plan 2: small 3/room, large 2/room
  const smallRooms: RoomAssignment[] = chunk(small, 3).map((grp, idx) => ({
    type: "SMALL",
    roomNo: idx + 1,
    pets: grp.map((p) => ({ ...p })),
  }));

  const largeRooms: RoomAssignment[] = chunk(large, 2).map((grp, idx) => ({
    type: "LARGE",
    roomNo: idx + 1,
    pets: grp.map((p) => ({ ...p })),
  }));

  return [...smallRooms, ...largeRooms];
}

function planLabel(plan: 1 | 2 | 3) {
  if (plan === 1) return "แบบ 1 : มาตรฐาน";
  if (plan === 2) return "แบบ 2 : นอนด้วยกัน";
  return "แบบ 3 : VIP บ้านเดี่ยว";
}

function roomTypeLabel(type: RoomType) {
  if (type === "SMALL") return "ตึกหมาเล็ก";
  if (type === "LARGE") return "ตึกหมาใหญ่";
  return "VIP";
}

/* =========================
   misc UI helpers
========================= */
function makeRef(prefix: string) {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `${prefix}${yyyy}${mm}${dd}-${rand}`;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <p className="text-sm font-semibold text-black/55">{label}</p>
      <div className="text-sm font-extrabold text-gray-900 text-right">{value}</div>
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-black/[0.04] px-3 py-1 text-xs font-extrabold text-black/70 ring-1 ring-black/10">
      {children}
    </span>
  );
}

/* ✅ Collapse section (เล็ก ๆ ไม่รก) */
function Collapsible({
  title,
  hint,
  open,
  onToggle,
  children,
}: {
  title: string;
  hint?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white/70 ring-1 ring-black/5 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between px-4 py-4 active:scale-[0.99] transition"
        aria-expanded={open}
      >
        <div className="text-left">
          <p className="text-sm font-extrabold text-gray-900">{title}</p>
          {hint ? <p className="text-xs text-black/45 mt-0.5">{hint}</p> : null}
        </div>

        <span className="shrink-0 rounded-full bg-black/[0.04] px-3 py-1 text-xs font-extrabold text-black/70 ring-1 ring-black/10">
          {open ? "ซ่อน" : "ดู"}
        </span>
      </button>

      {open ? <div className="px-4 pb-4">{children}</div> : null}
    </div>
  );
}

export default function StepConfirm(props: {
  customer: CustomerDraft;
  customerId: string;
  pets: PetPicked[];
  booking: BookingDraft;
  onBack: () => void;
  onConfirm: (ref: string) => void;
}) {
  const { pets, booking, customerId, onBack, onConfirm } = props;

  const [showConfirm, setShowConfirm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // ✅ ซ่อนเฉพาะ 2 ส่วนใหญ่
  const [openRooms, setOpenRooms] = useState(false);
  const [openPriceBreakdown, setOpenPriceBreakdown] = useState(false);

  const title = isBoardingDraft(booking) ? "ยืนยันการจองฝากเลี้ยง" : "ยืนยันการจองสระว่ายน้ำ";

  const ref = useMemo(() => {
    return isBoardingDraft(booking) ? makeRef("BD") : makeRef("SW");
  }, [booking]);

  const total = booking.total ?? 0;

  // ✅ nights (เฉพาะ boarding) — end เป็นวันออกแบบ exclusive
  const nights = useMemo(() => {
    if (!isBoardingDraft(booking)) return 0;

    const startMs = new Date(`${booking.start}T00:00:00`).getTime();
    const endMs = new Date(`${booking.end}T00:00:00`).getTime();
    const diffDays = Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24));
    return Math.max(1, diffDays);
  }, [booking]);

  // ✅ normalize pets สำหรับจัดห้อง
  const pickedPets = useMemo(() => {
    return (pets ?? []).map((p) => ({
      id: Number(p.id),
      name: String(p.name ?? `ID:${p.id}`),
      size: (p.size === "large" ? "large" : "small") as "small" | "large",
      breed: (p.breed ?? null) as string | null,
    }));
  }, [pets]);

  // ✅ room assignments เฉพาะ boarding
  const roomAssignments = useMemo<RoomAssignment[]>(() => {
    if (!isBoardingDraft(booking)) return [];
    if (!pickedPets.length) return [];
    return buildRoomAssignments({ pets: pickedPets, plan: booking.plan });
  }, [booking, pickedPets]);

  // ✅ breakdown boarding — จาก API package-pricing (`dogs` per dog: perNight, subtotal)
  const boardingBreakdown = useMemo(() => {
    if (!isBoardingDraft(booking)) return [];
    const dogs = booking.dogs;
    if (!dogs?.length) return [];
    const n = nights || 1;
    return dogs.map((d) => ({
      id: d.dogId,
      name: d.name,
      breed: d.breed,
      price: d.subtotal,
      meta: `${n} คืน • ${d.perNight}/คืน`,
    }));
  }, [booking, nights]);

  // ✅ breakdown swimming (from API lines)
  const swimBreakdown = useMemo(() => {
    if (!isSwimmingDraft(booking) || !booking.lines?.length) return [];
    return booking.lines.map((line) => {
      const pet = pets.find((p) => p.id === line.dogId);
      return {
        id: line.dogId,
        name: pet?.name ?? `ID:${line.dogId}`,
        breed: pet?.breed ?? undefined,
        price: line.price,
      };
    });
  }, [booking, pets]);

  const breakdownToShow = isSwimmingDraft(booking) ? swimBreakdown : boardingBreakdown;

  // ✅ service rows: “แสดงเลย” แต่ลดจำนวนช่องให้เหลือจำเป็น
  const serviceRows = useMemo(() => {
    if (isBoardingDraft(booking)) {
      return [
        { label: "ประเภทบริการ", value: "ฝากเลี้ยง" },
        { label: "วันที่เข้า", value: booking.start || "-" },
        { label: "วันที่ออก", value: booking.end || "-" },
        { label: "แพ็กเกจ", value: planLabel(booking.plan) },
        { label: "จำนวนคืน", value: `${nights || 1} คืน` },
      ];
    }

    return [
      { label: "ประเภทบริการ", value: "ว่ายน้ำ" },
      { label: "วันที่ใช้บริการ", value: booking.date || "-" },
      { label: "รอบเวลา", value: booking.time || "-" },
      {
        label: "ตัวเลือก",
        value: (
          <div className="flex items-center gap-2 justify-end">
            <Pill>{booking.isVip ? "VIP" : "-"}</Pill>
            <Pill>{booking.ownerPlay ? "เจ้าของลงเล่น" : "เจ้าของไม่ลงเล่น"}</Pill>
          </div>
        ),
      },
    ];
  }, [booking, ref, nights]);

  const noteText = (booking.customerNote ?? "").trim();

  // ✅ pets inline (สรุปเป็นบรรทัดเดียว)
  const petsInline = useMemo(() => (pets ?? []).map((p) => p.name).filter(Boolean).join(", ") || "-", [pets]);

  const [openNote, setOpenNote] = useState(false);
  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="text-center">
        <p className="text-sm text-black/45">{isBoardingDraft(booking) ? "บริการฝากเลี้ยง" : "บริการสระว่ายน้ำ"}</p>
        <h2 className="mt-1 text-2xl font-extrabold text-gray-900">{title}</h2>
        <p className="mt-1 text-xs text-black/45">ตรวจสอบข้อมูลก่อนกดยืนยัน</p>
      </div>

      {/* ✅ Card: รายละเอียด (แสดงเลย แต่สั้นลง) */}
      <div className="rounded-3xl bg-white/80 ring-1 ring-black/5 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-black/5">
          <p className="text-lg font-extrabold text-gray-900">รายละเอียด</p>
          <p className="text-xs text-black/45 mt-1 truncate">{petsInline}</p>
        </div>

        <div className="px-5 divide-y divide-black/5">
          {serviceRows.map((r) => (
            <Row key={r.label} label={r.label} value={r.value} />
          ))}
        </div>
      </div>

      {/* ✅ Card: ราคา (โฟกัสราคารวม + ซ่อนเฉพาะส่วนยาว) */}
      <div className="rounded-3xl bg-white/80 ring-1 ring-black/5 shadow-sm p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-black/45">
              {isSwimmingDraft(booking) ? "ราคาประมาณ" : "ราคารวม"}
            </p>
            <p className="text-3xl font-extrabold text-gray-900 mt-1">{total.toLocaleString()} บาท</p>
          </div>
        </div>
        {isSwimmingDraft(booking) ? (
          <p className="mt-2 text-xs text-red-500">
            * เป็นราคาประมาณในระบบ ราคาจริงตามน้ำหนักที่ชั่งหน้าร้านในวันใช้บริการ และรอบเวลาที่เลือกจะถูกสำรองไว้ให้เมื่อพนักงานอนุมัติการจองแล้ว
          </p>
        ) : null}

        {/* ✅ รูปแบบเข้าพัก: ซ่อน (เฉพาะ boarding) */}
        {isBoardingDraft(booking) && roomAssignments.length > 0 ? (
          <div className="mt-4">
            <Collapsible
              title="รูปแบบเข้าพัก"
              hint={`${planLabel(booking.plan)} • ${roomAssignments.length} ห้อง`}
              open={openRooms}
              onToggle={() => setOpenRooms((v) => !v)}
            >
              <div className="space-y-3">
                {roomAssignments.map((rm) => (
                  <div key={`${rm.type}-${rm.roomNo}`} className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-extrabold text-gray-900">
                        {roomTypeLabel(rm.type)} • ห้อง {rm.roomNo}
                      </p>
                      <p className="text-xs font-bold text-black/45">{rm.pets.length} ตัว</p>
                    </div>

                    {/* ✅ รายชื่อสัตว์แบบบรรทัดเดียว */}
                    <p className="mt-2 text-sm text-black/70">{rm.pets.map((p) => p.name).join(", ") || "-"}</p>
                  </div>
                ))}
                <p className="text-[11px] text-black/40">* เป็นการจัดห้องแบบแนะนำอัตโนมัติ</p>
              </div>
            </Collapsible>
          </div>
        ) : null}

        {/* ✅ รายละเอียดราคา: ซ่อน (default ปิด) */}
        {breakdownToShow.length > 0 ? (
          <div className="mt-3">
            <Collapsible
              title="รายละเอียดราคา"
              hint={isBoardingDraft(booking) ? `${nights || 1} คืน` : "ต่อรอบบริการ"}
              open={openPriceBreakdown}
              onToggle={() => setOpenPriceBreakdown((v) => !v)}
            >
              <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
                <div className="space-y-3">
                  {breakdownToShow.map((x: any) => (
                    <div key={x.id} className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-gray-900 truncate">
                          {x.name}{" "}
                          <span className="text-xs font-semibold text-black/45">({x.breed || "-"})</span>
                        </p>
                        {"meta" in x && x.meta ? <p className="mt-1 text-[11px] text-black/45">{x.meta}</p> : null}
                      </div>

                      <p className="text-sm font-extrabold text-gray-900 whitespace-nowrap">
                        {x.price.toLocaleString()} บาท
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </Collapsible>
          </div>
        ) : null}
      </div>

      {/* Note */}
      {noteText ? (
  <div className="mt-4 rounded-2xl bg-white/70 ring-1 ring-black/5 overflow-hidden">
    <button
      type="button"
      onClick={() => setOpenNote((v) => !v)}
      className="w-full flex items-center justify-between px-4 py-4 active:scale-[0.99] transition"
      aria-expanded={openNote}
    >
      <div className="text-left">
        <p className="text-sm font-extrabold text-gray-900">หมายเหตุ</p>
        <p className="text-xs text-black/45 mt-0.5">
          ข้อความจากลูกค้า
        </p>
      </div>

      <span className="shrink-0 rounded-full bg-black/[0.04] px-3 py-1 text-xs font-extrabold text-black/70 ring-1 ring-black/10">
        {openNote ? "ปิด" : "เปิด"}
      </span>
    </button>

    {openNote ? (
      <div className="px-4 pb-4">
        <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
          <p className="text-sm text-black/70 whitespace-pre-wrap">
            {noteText}
          </p>
        </div>
      </div>
    ) : null}
  </div>
) : null}

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 active:scale-[0.99] transition"
        >
          กลับ
        </button>

        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setShowConfirm(true);
          }}
          className="w-full rounded-2xl bg-[#F0A23A] py-3 font-extrabold text-white active:scale-[0.99] transition"
        >
          ยืนยัน
        </button>
      </div>

      {/* Confirm Modal (คงเดิม) */}
      {showConfirm ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className="w-full max-w-sm md:max-w-md rounded-3xl bg-white ring-1 ring-black/10 shadow-[0_20px_60px_rgba(0,0,0,0.25)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-black/5 bg-white/70">
              <p className="text-base font-extrabold text-gray-900">ยืนยันการทำรายการ</p>
              <p className="mt-1 text-sm text-black/55">ระบบจะบันทึกและไปหน้าสำเร็จ</p>
            </div>

            <div className="px-5 py-4">
              <div className="rounded-2xl bg-[#fff7ea]/60 ring-1 ring-black/5 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-black/60">{isSwimmingDraft(booking) ? "ราคาประมาณ" : "ราคารวม"}</p>
                  <p className="text-sm font-extrabold text-black/90">{total.toLocaleString()} บาท</p>
                </div>
              </div>

              {createError ? (
                <p className="mt-3 text-sm text-rose-600">{createError}</p>
              ) : null}

              <div className="mt-4 flex gap-3">
                <button
                  type="button"
                  className="flex-1 rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 active:scale-[0.99] transition"
                  onClick={() => setShowConfirm(false)}
                >
                  ยกเลิก
                </button>

                <button
                  type="button"
                  disabled={creating}
                  className={[
                    "flex-1 rounded-2xl py-3 font-extrabold text-white active:scale-[0.99] transition",
                    creating ? "bg-gray-300 cursor-not-allowed" : "bg-[#F0A23A]",
                  ].join(" ")}
                  onClick={async () => {
                    if (creating) return;
                    if (isBoardingDraft(booking)) {
                      const b = booking as BoardingDraft;
                      const dogIds = pets.map((p) => Number(p.id)).filter(Number.isFinite);
                      if (dogIds.length === 0) {
                        setCreateError("กรุณาเลือกสุนัขอย่างน้อย 1 ตัว");
                        return;
                      }
                      setCreating(true);
                      setCreateError(null);
                      try {
                        const startDt = toDateTime(b.start, b.startTime);
                        const endDt = toDateTime(b.end, b.endTime);
                        const res = await fetch("/api/reservation/create", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            dogIds,
                            offeringType: "boarding",
                            start: startDt,
                            end: endDt,
                            package: planToPackage(b.plan),
                            remark: (b.customerNote ?? "").trim(),
                            dogOwnerId: Number(customerId) || undefined,
                          }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                          setCreateError(
                            (data as { error?: string }).error ??
                              (data as { message?: string }).message ??
                              "สร้างการจองไม่สำเร็จ"
                          );
                          return;
                        }
                        setShowConfirm(false);
                        const refFromApi =
                          (data as { ref?: string }).ref ??
                          (data as { code?: string }).code ??
                          (data as { id?: string }).id;
                        onConfirm(refFromApi != null ? String(refFromApi) : ref);
                      } catch (err) {
                        setCreateError(
                          err instanceof Error ? err.message : "สร้างการจองไม่สำเร็จ"
                        );
                      } finally {
                        setCreating(false);
                      }
                    } else if (isSwimmingDraft(booking)) {
                      const s = booking as SwimmingDraft;
                      const dogIds = pets.map((p) => Number(p.id)).filter(Number.isFinite);
                      if (dogIds.length === 0) {
                        setCreateError("กรุณาเลือกสุนัขอย่างน้อย 1 ตัว");
                        return;
                      }
                      setCreating(true);
                      setCreateError(null);
                      try {
                        const startDt = toDateTime(s.date, s.time);
                        const endDt = toSwimmingPeriodEnd(s.date, s.time);
                        const res = await fetch("/api/reservation/create", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            dogIds,
                            offeringType: "swimming",
                            start: startDt,
                            end: endDt,
                            package: "standard",
                            remark: (s.customerNote ?? "").trim(),
                            dogOwnerId: Number(customerId) || undefined,
                          }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                          setCreateError(
                            (data as { error?: string }).error ??
                              (data as { message?: string }).message ??
                              "สร้างการจองไม่สำเร็จ"
                          );
                          return;
                        }
                        setShowConfirm(false);
                        const refFromApi =
                          (data as { ref?: string }).ref ??
                          (data as { code?: string }).code ??
                          (data as { id?: string }).id;
                        onConfirm(refFromApi != null ? String(refFromApi) : ref);
                      } catch (err) {
                        setCreateError(
                          err instanceof Error ? err.message : "สร้างการจองไม่สำเร็จ"
                        );
                      } finally {
                        setCreating(false);
                      }
                    } else {
                      setShowConfirm(false);
                      onConfirm(ref);
                    }
                  }}
                >
                  {creating ? "กำลังสร้าง..." : "ยืนยัน"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}