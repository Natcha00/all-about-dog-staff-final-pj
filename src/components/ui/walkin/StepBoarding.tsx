"use client";

import { BoardingDraft, BoardingLine, PetPicked } from "@/src/lib/walkin/types.mock";
import { useEffect, useState } from "react";
import PageLoading from "@/src/components/ui/PageLoading";

function planToPackage(plan: 1 | 2 | 3): string {
  if (plan === 1) return "standard";
  if (plan === 2) return "shared";
  return "vip";
}

function toDateTime(date: string, time: string): string {
  const t = time.length === 5 ? `${time}:00` : time;
  return `${date}T${t}`;
}
type Plan = 1 | 2 | 3;
type RoomType = "SMALL" | "LARGE" | "VIP";

type RoomAssign = {
  type: RoomType;
  roomNo: number;
  pets: { id: number; name: string; size: string }[];
};

function roomTypeLabel(t: RoomType) {
  if (t === "VIP") return "ห้อง VIP";
  if (t === "SMALL") return "ตึกหมาเล็ก";
  return "ตึกหมาใหญ่";
}

function chunkCount(count: number, size: number) {
  return Math.ceil(Math.max(0, count) / size);
}

function requiredRoomsPerNight(pets: PetPicked[], plan: Plan) {
  const smallCount = pets.filter((p) => p.size === "small").length;
  const largeCount = pets.filter((p) => p.size === "large").length;

  if (plan === 1) {
    return {
      SMALL: smallCount,
      LARGE: largeCount,
      VIP: 0,
    };
  }
  if (plan === 2) {
    return {
      SMALL: chunkCount(smallCount, 3),
      LARGE: chunkCount(largeCount, 2),
      VIP: 0,
    };
  }
  return {
    SMALL: 0,
    LARGE: 0,
    VIP: pets.length > 0 ? 1 : 0,
  };
}

function todayISO() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function calcNights(start: string, end: string) {
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  const diff = (e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(1, Math.ceil(diff));
}

type AvailabilityResult = {
  available: boolean;
  message?: string;
  hint?: string;
  nights?: number;
  need?: { SMALL: number; LARGE: number; VIP: number };
  fails?: Array<{ date?: string; need?: unknown; cap?: unknown }>;
  /** สุนัขอย่างน้อย 1 ตัวมีการจองอื่นในช่วงนี้อยู่แล้ว */
  hasDogInReservationInPeriod?: boolean;
};

type PricingDog = {
  dogId: number;
  name: string;
  groupNumber: number;
  sizeLabel: string;
  breed: string;
  size: string;
  perNight: number;
  subtotal: number;
};

type PricingGroup = {
  groupNumber: number;
  offerCode: string;
  offerLabel: string;
  capacity: number;
  dogIds: Array<{ dogId: number; name: string; sizeLabel: string }>;
};

type PricingResult = {
  offerType?: string;
  period?: { start: string; end: string; nights: number };
  package?: string;
  dogs?: PricingDog[];
  groups?: PricingGroup[];
  pricingSummary?: { total: number; currency: string };
  lines?: BoardingLine[];
  /** สุนัขอย่างน้อย 1 ตัวมีการจองอื่นในช่วงนี้อยู่แล้ว */
  hasDogInReservationInPeriod?: boolean;
};

export default function StepBoarding(props: {
  pets: PetPicked[];
  customerId: string;
  onBack: () => void;
  onNext: (draft: BoardingDraft) => void;
}) {
  const { pets, customerId, onBack, onNext } = props;

  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [plan, setPlan] = useState<1 | 2 | 3>(1);

  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  const [pricing, setPricing] = useState<PricingResult | null>(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);

  const nights = start && end ? calcNights(start, end) : 0;

  const canCheckAvailability =
    pets.length > 0 &&
    !!start &&
    !!end &&
    !!customerId &&
    new Date(end) > new Date(start);

  useEffect(() => {
    if (!canCheckAvailability) {
      setAvailability(null);
      setAvailabilityError(null);
      return;
    }
    const dogIds = pets.map((p) => p.id).join(",");
    const pkg = planToPackage(plan);
    const startDt = toDateTime(start, startTime);
    const endDt = toDateTime(end, endTime);

    setAvailabilityLoading(true);
    setAvailabilityError(null);
    fetch(
      `/api/offering/boarding/available?dogIds=${encodeURIComponent(dogIds)}&offeringType=boarding&start=${encodeURIComponent(startDt)}&end=${encodeURIComponent(endDt)}&package=${encodeURIComponent(pkg)}&dogOwnerId=${encodeURIComponent(customerId)}`
    )
      .then((res) => {
        if (!res.ok) {
          return res.json().then((err: { error?: string }) => {
            throw new Error(err?.error ?? "ตรวจสอบห้องว่างไม่สำเร็จ");
          });
        }
        return res.json();
      })
      .then((data: AvailabilityResult) => {
        setAvailability(data);
      })
      .catch((err: unknown) => {
        setAvailabilityError(err instanceof Error ? err.message : "ตรวจสอบห้องว่างไม่สำเร็จ");
        setAvailability(null);
      })
      .finally(() => setAvailabilityLoading(false));
  }, [canCheckAvailability, pets, plan, start, end, startTime, endTime, customerId]);

  const isAvailableAllNights = availability?.available ?? false;
  const need = availability?.need ?? requiredRoomsPerNight(pets, plan);
  const hasDogOverlap =
    availability?.hasDogInReservationInPeriod === true || pricing?.hasDogInReservationInPeriod === true;

  const canShowSummary =
    pets.length > 0 &&
    !!start &&
    !!end &&
    new Date(end) > new Date(start) &&
    !!plan &&
    isAvailableAllNights;

  useEffect(() => {
    if (!canShowSummary) {
      setPricing(null);
      setPricingError(null);
      return;
    }
    const dogIds = pets.map((p) => p.id).join(",");
    const pkg = planToPackage(plan);
    const startDt = toDateTime(start, startTime);
    const endDt = toDateTime(end, endTime);

    setPricingLoading(true);
    setPricingError(null);
    fetch(
      `/api/offering/boarding/package-pricing?dogIds=${encodeURIComponent(dogIds)}&offeringType=boarding&start=${encodeURIComponent(startDt)}&end=${encodeURIComponent(endDt)}&package=${encodeURIComponent(pkg)}&dogOwnerId=${encodeURIComponent(customerId)}`
    )
      .then((res) => {
        if (!res.ok) {
          return res.json().then((err: { error?: string }) => {
            throw new Error(err?.error ?? "โหลดรายการราคาไม่สำเร็จ");
          });
        }
        return res.json();
      })
      .then((data: PricingResult) => {
        setPricing(data);
      })
      .catch((err: unknown) => {
        setPricingError(err instanceof Error ? err.message : "โหลดรายการราคาไม่สำเร็จ");
        setPricing(null);
      })
      .finally(() => setPricingLoading(false));
  }, [canShowSummary, pets, plan, start, end, startTime, endTime, customerId]);

  const total = pricing?.pricingSummary?.total ?? 0;
  const priceBreakdown = pricing?.dogs ?? [];
  const roomAssignments: RoomAssign[] =
    pricing?.groups?.map((g) => ({
      type: (g.offerCode as RoomType) || "SMALL",
      roomNo: g.groupNumber,
      pets: g.dogIds.map((d) => ({
        id: d.dogId,
        name: d.name,
        size: d.sizeLabel,
      })),
    })) ?? [];


  const [note, setNote] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);



  const canNext =
    pets.length > 0 &&
    !!start &&
    !!end &&
    new Date(end) > new Date(start) &&
    isAvailableAllNights &&
    !hasDogOverlap &&
    !pricingLoading &&
    !!pricing;

  const canNextHint = ((): string => {
    if (pets.length === 0) return "กรุณาเลือกสุนัขอย่างน้อย 1 ตัว";
    if (!start || !end) return "กรุณาเลือกวันเข้าและวันออก";
    if (new Date(end) <= new Date(start)) return "วันออกต้องมากกว่าวันเข้า";
    if (!isAvailableAllNights) return "ห้องไม่ว่างในช่วงที่เลือก กรุณาเลือกวันอื่น";
    if (hasDogOverlap) return "สุนัขบางตัวมีการจองอื่นซ้อนอยู่ กรุณาตรวจสอบหรือเปลี่ยนช่วงวันที่";
    if (pricingLoading) return "กำลังโหลดรายการราคา...";
    if (!pricing) return "รอรายการราคา หรือกรุณาตรวจสอบวันและห้องว่าง";
    return "";
  })();

    function clampToToday(value: string): string {
      if (!value) return "";
      const today = todayISO();
      return value < today ? today : value;
    }

  return (
    <section className="rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-5 space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-gray-900">ฝากเลี้ยง</h2>
        <p className="text-sm text-black/50">เลือกวันเข้า-ออก + แพ็กเกจ</p>
      </div>

      {/* วันที่ */}
      <div className="appearance-none grid grid-cols-2 gap-3">
        <Field
          label="วันเข้า"
          type="date"
          value={start}
          min={todayISO()}
          onChange={(v) => {
            const safeStart = clampToToday(v);
            setStart(safeStart);
            if (end && new Date(end) <= new Date(safeStart)) {
              setEnd("");
            }
          }}
        />

        <Field
          label="วันออก"
          type="date"
          value={end}
          min={start || todayISO()}
          onChange={(v) => {
            if (!v) {
              setEnd("");
              return;
            }
            const minDate = start || todayISO();
            setEnd(v < minDate ? minDate : v);
          }}
        />
      </div>

        {/* แจ้งเตือน: สุนัขมีการจองซ้อน */}
        {hasDogOverlap && (
        <div className="rounded-2xl bg-amber-50 ring-1 ring-amber-300 p-4" role="alert">
          <p className="text-sm font-extrabold text-amber-900">
            สุนัขบางตัวมีการจองอื่นมาแล้วก่อนหน้า
          </p>
          <p className="text-xs text-amber-800/90 mt-1">
            ในช่วงวันที่ที่เลือก มีสุนัขอย่างน้อย 1 ตัวที่กำลังอยู่ในการจองอื่นอยู่แล้ว (ฝากเลี้ยงหรือว่ายน้ำ) กรุณาตรวจสอบก่อนดำเนินการต่อ
          </p>
        </div>
      )}

      {/* แพ็กเกจ */}
      <div className="space-y-2">
        <div className="flex items-end justify-between gap-3">
          <p className="text-sm font-extrabold text-gray-900">แพ็กเกจ</p>
          <p className="text-xs text-black/45">แตะเพื่อเลือก</p>
        </div>

        <PlanSlider value={plan} onChange={setPlan} />

        {/* คำอธิบายใต้สไลด์ (สวย+อ่านง่าย) */}
        <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
          {plan === 1 ? (
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-gray-900">แบบ 1 : มาตรฐาน</p>
              <p className="text-xs text-black/55 leading-relaxed">
                รูปแบบ: แยกกันอยู่ 1 ตัว/ห้องพัก แบ่งห้องพักตามขนาดตัว
              </p>
            </div>
          ) : plan === 2 ? (
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-gray-900">แบบ 2 : นอนด้วยกัน</p>
              <p className="text-xs text-black/55 leading-relaxed">
                รูปแบบ: รวมกันอยู่ 2–3 ตัว/ห้องพัก (ตามเงื่อนไขขนาด)
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <p className="text-sm font-extrabold text-gray-900">แบบ 3 : VIP บ้านเดี่ยว</p>
              <p className="text-xs text-black/55 leading-relaxed">
                ลูกค้ามาจากบ้านเดียวกัน พักด้วยกันในห้องส่วนตัว
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ✅ Availability card */}
      {canCheckAvailability ? (
        availabilityLoading ? (
          <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
            <p className="text-sm font-extrabold text-black/70">กำลังตรวจสอบห้องว่าง...</p>
          </div>
        ) : availabilityError ? (
          <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-4">
            <p className="text-sm font-extrabold text-rose-900">{availabilityError}</p>
          </div>
        ) : availability ? (
          availability.available ? (
            <div className="rounded-2xl bg-emerald-50 ring-1 ring-emerald-200 p-4">
              <p className="text-sm font-extrabold text-emerald-900">
                {availability.message ?? "ห้องว่างตลอดช่วงที่เลือก ✅"}
              </p>
              <p className="text-xs font-semibold text-emerald-800/80 mt-1">
                {start} ถึง {end} = {availability.nights ?? nights} คืน
              </p>
              <p className="text-xs text-emerald-800/80 mt-1">
                ชนิดห้องต่อคืน:{" "}
                {plan === 3
                  ? `VIP ${need.VIP} ห้อง`
                  : `ตึกหมาเล็ก ${need.SMALL} ห้อง, ตึกหมาใหญ่ ${need.LARGE} ห้อง`}
              </p>
            </div>
          ) : (
            <div className="rounded-2xl bg-rose-50 ring-1 ring-rose-200 p-4">
              <p className="text-sm font-extrabold text-rose-900">
                {availability.message ?? "รอบการจองไม่พร้อมให้บริการ"}
              </p>
              <p className="text-xs text-rose-800/80 mt-1">
                {availability.hint ?? "กรุณาเลือกวันใหม่"}
              </p>

              {availability.fails && availability.fails.length > 0 && (
                <div className="mt-2 rounded-2xl bg-white/70 ring-1 ring-black/5 p-3 space-y-2">
                  <p className="text-xs font-extrabold text-black/70">คืนที่มีปัญหา</p>
                  <div className="space-y-2 overflow-y-auto max-h-56 m-1 p-1">
                    {availability.fails.map((f, idx) => {
                      const fNeed = f.need as { SMALL?: number; LARGE?: number; VIP?: number } | undefined;
                      const fCap = f.cap as { SMALL?: number; LARGE?: number; VIP?: number } | undefined;
                      const smallNotEnough = (fNeed?.SMALL ?? 0) > (fCap?.SMALL ?? 0);
                      const largeNotEnough = (fNeed?.LARGE ?? 0) > (fCap?.LARGE ?? 0);
                      const vipNotEnough = (fNeed?.VIP ?? 0) > (fCap?.VIP ?? 0);

                      return (
                        <div
                          key={f.date ?? idx}
                          className="rounded-2xl bg-white ring-1 ring-rose-200 p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-gray-900">{f.date ?? "-"}</span>
                            <span className="rounded-full bg-rose-100 px-2 py-1 text-xs font-extrabold text-rose-700">
                              ห้องไม่พอ
                            </span>
                          </div>
                          <div className="text-xs text-gray-600">
                            <span className="font-semibold text-gray-800">ต้องการจอง:</span>{" "}
                            {plan === 3 ? (
                              <span className={vipNotEnough ? "text-rose-600 font-bold" : ""}>
                                VIP {fNeed?.VIP ?? 0}
                              </span>
                            ) : (
                              <>
                                <span className={smallNotEnough ? "text-rose-600 font-bold" : ""}>
                                  ตึกหมาเล็ก {fNeed?.SMALL ?? 0}
                                </span>
                                {" • "}
                                <span className={largeNotEnough ? "text-rose-600 font-bold" : ""}>
                                  ตึกหมาใหญ่ {fNeed?.LARGE ?? 0}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="text-xs text-gray-600">
                            <span className="font-semibold text-gray-800">ห้องคงเหลือ:</span>{" "}
                            {plan === 3 ? (
                              <span className={vipNotEnough ? "text-rose-600 font-bold" : ""}>
                                VIP {fCap?.VIP ?? 0}
                              </span>
                            ) : (
                              <>
                                <span className={smallNotEnough ? "text-rose-600 font-bold" : ""}>
                                  ตึกหมาเล็ก {fCap?.SMALL ?? 0}
                                </span>
                                {" • "}
                                <span className={largeNotEnough ? "text-rose-600 font-bold" : ""}>
                                  ตึกหมาใหญ่ {fCap?.LARGE ?? 0}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        ) : null
      ) : (
        <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
          <p className="text-sm font-extrabold text-black/70">เช็คห้องว่าง</p>
          <p className="text-xs text-black/45 mt-1">เลือกวันเข้า/ออกให้ครบก่อน แล้วระบบจะตรวจห้องว่างให้</p>
        </div>
      )}

    

      {/* สรุป */}
      {canShowSummary && (
        <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
          <p className="text-sm font-extrabold text-gray-900">สรุป</p>
          <p className="text-sm font-extrabold text-gray-900">
            รายละเอียดราคา ({pricing?.period?.nights ?? nights} คืน)
          </p>
          <div className="rounded-2xl bg-white ring-1 ring-black/10 p-4 space-y-3 shadow-sm mt-2">
            {pricingLoading ? (
              <PageLoading fullScreen={false} message="กำลังโหลดรายการราคา..." />
            ) : pricingError ? (
              <p className="text-sm text-rose-600">{pricingError}</p>
            ) : (
              <>
            <div className="space-y-2">
              {/* ✅ แผนผังห้อง: หมาตัวไหนนอนห้องไหน */}
              {roomAssignments.length > 0 ? (
                <div className="mt-3 rounded-2xl bg-white ring-1 ring-black/10 p-4 overflow-y-auto max-h-56">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-extrabold text-gray-900">รูปแบบเข้าพัก</p>
                  </div>

                  <div className="mt-3 space-y-2">
                    {roomAssignments.map((r) => (
                      <div key={`${r.type}-${r.roomNo}`} className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-3">
                        <div className="flex justify-between">
                        <p className="text-xs font-extrabold text-black/70">
                          {roomTypeLabel(r.type)} • ห้อง {r.roomNo} 
                        </p>
                        <p className="text-xs font-extrabold text-black/70">
                          {r.pets.length} ตัว
                        </p>
                        </div>

                        <div className="mt-1 text-sm text-black/70">
                          {r.pets.map((p) => (
                            <div key={p.id} className="flex items-center justify-between text-black/45">
                              <span className="font-semibold">{p.name}</span>
                              <span className="text-xs">{p.size}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ช่วยบอกว่าเป็น “แนะนำ” */}
                  <p className="mt-2 text-[11px] text-black/45">
                    * เป็นการจัดห้องแบบแนะนำอัตโนมัติ
                  </p>
                </div>
              ) : null}


            </div>

            <div className="h-px bg-black/10" />
            {priceBreakdown.map((item) => (
                <div
                  key={item.dogId}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="text-black/70">
                    <span className="font-semibold text-gray-900">
                      {item.name}
                    </span>{" "}
                    <span className="text-xs text-black/45">
                      ({item.breed || "-"})
                    </span>
                  </div>

                  <span className="font-extrabold text-gray-900">
                    {item.subtotal.toLocaleString()} บาท
                  </span>
                </div>
              ))}
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900">รวมทั้งหมด</span>
              <span className="text-lg font-extrabold text-[#F0A23A]">
                {total.toLocaleString()} บาท
              </span>
            </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* ✅ Note (toggle box) */}
      <div className="rounded-2xl bg-white ring-1 ring-black/10 overflow-hidden">
        <button
          type="button"
          onClick={() => setNoteOpen((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-white hover:bg-black/[0.03] transition"
        >
          <div className="text-left">
            <p className="text-sm font-extrabold text-gray-900">แนบหมายเหตุ</p>
            <p className="text-xs text-black/45">
              {note?.trim()
                ? `มีข้อความแล้ว (${note.trim().length} ตัวอักษร)`
                : "เพิ่มข้อความประกอบรายการ (ถ้ามี)"}
            </p>
          </div>

          <span
            className={[
              "shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ring-1",
              noteOpen
                ? "bg-[#fff7ea] text-[#B25A00] ring-[#F0A23A]/40"
                : "bg-black/[0.04] text-black/60 ring-black/10",
            ].join(" ")}
          >
            {noteOpen ? "ซ่อน" : "เปิด"}
          </span>
        </button>

        {noteOpen && (
          <div className="px-4 pb-4">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="เช่น ต้องการห้องใกล้กล้อง / น้องแพ้อาหาร / โทรแจ้งก่อนรับกลับ ฯลฯ"
              className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#BFE7E9] focus:border-[#399199]"
            />

            <div className="mt-2 flex items-center justify-between">
              <p className="text-xs text-black/45">
                * หมายเหตุนี้เป็นข้อความภายในรายการจอง
              </p>

              {note.trim() && (
                <button
                  type="button"
                  onClick={() => setNote("")}
                  className="text-xs font-extrabold text-rose-600 hover:underline"
                >
                  ล้างข้อความ
                </button>
              )}
            </div>
          </div>
        )}
      </div>


      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70"
        >
          กลับ
        </button>

        <button
          type="button"
          disabled={!canNext}
          onClick={() =>
            onNext({
              serviceType: "boarding",
              start,
              end,
              startTime,
              endTime,
              plan,
              total,
              customerNote: note,
              lines: pricing?.lines ?? [],
              dogs: pricing?.dogs ?? [],
            })
          }
          className={[
            "w-full rounded-2xl py-3 font-extrabold text-white",
            canNext
              ? "bg-[#F0A23A] hover:bg-[#e99625]"
              : "bg-gray-300 cursor-not-allowed",
          ].join(" ")}
        >
          ต่อไป
        </button>
      </div>

      {!canNext && canNextHint ? (
        <p className="text-xs text-rose-600 text-center">
          {canNextHint}
        </p>
      ) : null}
    </section>
  );
}

function Field(props: {
  label: string;
  type: "date";
  value: string;
  min: string;
  onChange: (v: string) => void;
}) {
  const { label, type, value, onChange, min } = props;
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold text-gray-900">{label}</p>
      <input
        type={type}
        value={value}
        min={min}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm"
      />
    </div>
  );
}


function PlanSlider(props: { value: 1 | 2 | 3; onChange: (v: 1 | 2 | 3) => void }) {
  const { value, onChange } = props;

  // ตำแหน่งของ pill (0%, 100%, 200%)
  const translate =
    value === 1 ? "translate-x-0" : value === 2 ? "translate-x-full" : "translate-x-[200%]";

  return (
    <div className="rounded-2xl bg-white ring-1 ring-black/10 p-1">
      <div className="relative grid grid-cols-3">
        {/* pill ที่เลื่อน */}
        <div
          className={[
            "absolute inset-y-0 left-0 w-1/3 rounded-2xl bg-[#fff7ea] ring-1 ring-[#F0A23A]/40",
            "transition-transform duration-300 ease-out",
            translate,
          ].join(" ")}
        />

        {/* buttons */}
        <PlanSlideBtn active={value === 1} onClick={() => onChange(1)}>
          แบบ 1
        </PlanSlideBtn>
        <PlanSlideBtn active={value === 2} onClick={() => onChange(2)}>
          แบบ 2
        </PlanSlideBtn>
        <PlanSlideBtn active={value === 3} onClick={() => onChange(3)}>
          VIP
        </PlanSlideBtn>
      </div>
    </div>
  );
}

function PlanSlideBtn(props: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  const { active, onClick, children } = props;

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "relative z-10 h-11 rounded-2xl",
        "text-sm font-extrabold transition",
        active ? "text-gray-900" : "text-black/55 hover:text-gray-900",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
