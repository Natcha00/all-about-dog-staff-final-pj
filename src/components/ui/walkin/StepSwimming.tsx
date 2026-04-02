"use client";

import { SwimmingDraft, SwimmingLine, PetPicked } from "@/src/lib/walkin/types.mock";
import React, { useEffect, useState } from "react";
import PageLoading from "@/src/components/ui/PageLoading";

type ApiSlot = {
  time: string;
  capacity: number;
  booked: number;
  remaining: number;
  statusLabel: string;
  isFull: boolean;
  isEmpty: boolean;
  sizeBooked: { large: number; small: number };
  /** Slot was previously reserved by selected dog(s) in same period */
  isEverReserved?: boolean;
};

type PricingResult = {
  offerType?: string;
  date?: string;
  petsSummary?: { total: number; small: number; large: number; label: string };
  rules?: { ownerPlayHint?: string; slotHint?: string };
  slots?: ApiSlot[];
  pricing?: {
    currency: string;
    items: Array<{ dogId: number; name: string; breed: string; price: number }>;
    total: number;
  };
  lines?: SwimmingLine[];
  /** สุนัขอย่างน้อย 1 ตัวมีการจองอื่นในวันนี้อยู่แล้ว */
  hasDogInReservationInPeriod?: boolean;
};

function todayISO() {
  const d = new Date();
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function countPicked(pets: PetPicked[]) {
  return pets.reduce(
    (acc, p) => {
      if (p.size === "large") acc.large += 1;
      else acc.small += 1;
      return acc;
    },
    { small: 0, large: 0 },
  );
}

function isSelectable(slot: ApiSlot, isVip: boolean, need: { small: number; large: number }) {
  if (slot.isEverReserved === true) return false;
  if (slot.isFull) return false;
  if (isVip) return slot.isEmpty;
  return slot.remaining >= need.small + need.large;
}

export default function StepSwimming(props: {
  pets: PetPicked[];
  customerId: string;
  onBack: () => void;
  onNext: (draft: SwimmingDraft) => void;
}) {
  const { pets, customerId, onBack, onNext } = props;

  const [dateISO, setDateISO] = useState<string>(todayISO());
  const [selectedTime, setSelectedTime] = useState<string>("");

  const [isVip, setIsVip] = useState<boolean>(false);
  const [ownerPlay, setOwnerPlay] = useState<boolean>(false);

  const [pricing, setPricing] = useState<PricingResult | null>(null);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingError, setPricingError] = useState<string | null>(null);

  const need = countPicked(pets);
  const canFetch = pets.length > 0 && !!dateISO && !!customerId;

  useEffect(() => {
    if (!canFetch) {
      setPricing(null);
      setPricingError(null);
      return;
    }
    const dogIds = pets.map((p) => p.id).join(",");
    setPricingLoading(true);
    setPricingError(null);
    fetch(
      `/api/offering/swimming/package-pricing?dogIds=${encodeURIComponent(dogIds)}&offeringType=swimming&date=${encodeURIComponent(dateISO)}&package=standard&dogOwnerId=${encodeURIComponent(customerId)}`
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
  }, [canFetch, pets, dateISO, customerId]);

  const slots: ApiSlot[] = pricing?.slots ?? [];

  useEffect(() => {
    setSelectedTime("");
  }, [dateISO]);

  useEffect(() => {
    if (!isVip || !selectedTime) return;
    const slot = slots.find((s) => s.time === selectedTime);
    if (!slot || !isSelectable(slot, true, need)) setSelectedTime("");
  }, [isVip, selectedTime, slots, need]);

  const total = pricing?.pricing?.total ?? 0;
  const priceBreakdown = pricing?.pricing?.items ?? [];

  const canNext =
    !!dateISO &&
    !!selectedTime &&
    (() => {
      const slot = slots.find((s) => s.time === selectedTime);
      return slot ? isSelectable(slot, isVip, need) : false;
    })();

  const [note, setNote] = useState<string>("");
  const [noteOpen, setNoteOpen] = useState<boolean>(false);

  const handleDateChange = (value: string) => {
    if (!value) {
      setDateISO("");
      return;
    }
    const today = todayISO();
    setDateISO(value < today ? today : value);
  };

 

  return (
    <section className="rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-5 space-y-4">
      <div>
        <h2 className="text-xl font-extrabold text-gray-900">สระว่ายน้ำ</h2>
        <p className="text-sm text-black/50">เลือกวัน → เลือกรอบ</p>
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-semibold text-gray-900">วันที่</p>
        <input
          type="date"
          value={dateISO}
          min={todayISO()}
          onChange={(e) => handleDateChange(e.target.value)}
          className="appearance-none h-11 w-full rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none focus:ring-2 focus:ring-[#BFE7E9] focus:border-[#399199]"
        />
      </div>

      {/* แจ้งเตือน: สุนัขมีการจองซ้อน */}
      {pricing?.hasDogInReservationInPeriod === true && (
        <div className="rounded-2xl bg-amber-50 ring-1 ring-amber-300 p-4" role="alert">
          <p className="text-sm font-extrabold text-amber-900">
            สุนัขบางตัวมีการจองอื่นมาแล้วก่อนหน้า
          </p>
          <p className="text-xs text-amber-800/90 mt-1">
            ในวันที่ที่เลือก มีสุนัขอย่างน้อย 1 ตัวที่กำลังอยู่ในการจองอื่นอยู่แล้ว (ฝากเลี้ยงหรือว่ายน้ำ) กรุณาตรวจสอบก่อนดำเนินการต่อ
          </p>
        </div>
      )}

      <div className="rounded-2xl ring-1 ring-black/10 bg-white p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold text-gray-900">เลือกรอบ</p>
            <p className="text-xs text-black/45 mt-0.5">
              {pricing?.rules?.slotHint ?? "เลือกรอบที่รองรับขนาดใกล้เคียงกับน้อง ๆ เพื่อป้องกันอุบัติเหตุ"}
            </p>
          </div>

          {/* <div className="shrink-0 rounded-2xl bg-black/[0.03] ring-1 ring-black/5 px-3 py-2 text-xs font-extrabold text-black/60">
            {pricing?.petsSummary?.label ?? `สุนัขของฉัน เล็ก ${need.small} • ใหญ่ ${need.large}`}
          </div> */}
        </div>

        {pricingLoading ? (
          <PageLoading fullScreen={false} message="กำลังโหลดรอบเวลา..." />
        ) : pricingError ? (
          <p className="text-sm text-rose-600 py-4">{pricingError}</p>
        ) : (
        <div className="grid grid-cols-3 gap-3">
          {slots.map((s) => {
            const disabled = !isSelectable(s, isVip, need);
            const active = selectedTime === s.time;
            const slotStatusLabel = s.isEverReserved ? "เคยจองแล้ว" : s.statusLabel;

            return (
              <div key={s.time} className="flex flex-col items-center justify-center h-full">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setSelectedTime(s.time)}
                  className={[
                    "rounded-2xl py-3 text-sm font-extrabold ring-2 transition active:scale-[0.99] text-left px-3 w-full",
                    disabled
                      ? "bg-gray-200 ring-gray-200 text-black/30 cursor-not-allowed"
                      : active
                        ? "bg-[#fff7ea] ring-[#F0A23A] text-black"
                        : "bg-white ring-black/10 text-black/70 hover:bg-black/[0.02]",
                  ].join(" ")}
                >
                  <div className="text-center">{s.time}</div>
                </button>
                <div className="mt-2 w-full text-center text-[11px] font-semibold leading-4">
                  <div className={s.isFull ? "text-black/45" : "text-black/70"}>{slotStatusLabel}</div>
                  <div className="text-black/45">จองแล้ว {s.booked}/{s.capacity}</div>
                  <div className="text-black/45">พันธุ์ใหญ่: {s.sizeBooked.large}</div>
                  <div className="text-black/45">พันธุ์เล็ก: {s.sizeBooked.small}</div>
                </div>
              </div>
            );
          })}
        </div>
        )}

        {/* <div className="flex items-start gap-3 pt-2">
          <input
            type="checkbox"
            checked={isVip}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIsVip(e.target.checked)}
            className="mt-1 h-5 w-5"
          />
          <div>
            <p className="text-sm font-extrabold text-gray-900">เหมารอบ (VIP)</p>
            <p className="text-xs text-black/45">* VIP เลือกได้เฉพาะรอบที่ "ว่างสนิท"</p>
            <p className="text-xs text-black/45">* เฉพาะวันธรรมดา ไม่รวมวันหยุดและนักขัตฤกษ์</p>
          </div>
        </div> */}

        <div className="flex items-start justify-between gap-3 pt-1">
          <div>
            <p className="text-sm font-extrabold text-gray-900">เจ้าของลงเล่นกับสุนัข</p>
            <p className="text-xs text-black/45">{pricing?.rules?.ownerPlayHint ?? "ฟรี (เลือกได้)"}</p>
          </div>

          <button
            type="button"
            onClick={() => setOwnerPlay((v) => !v)}
            className={[
              "relative inline-flex h-9 w-16 items-center rounded-full transition",
              ownerPlay ? "bg-emerald-500" : "bg-gray-200",
            ].join(" ")}
          >
            <span
              className={[
                "inline-block h-7 w-7 transform rounded-full bg-white shadow-sm transition",
                ownerPlay ? "translate-x-8" : "translate-x-1",
              ].join(" ")}
            />
          </button>
        </div>
      </div>

      {selectedTime ? (
        <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4">
          <p className="text-sm font-extrabold text-gray-900">สรุป</p>

          <p className="text-sm font-extrabold text-gray-900 mt-2">รายละเอียดราคา (ประมาณการ)</p>
          <div className="rounded-2xl bg-white ring-1 ring-black/10 p-4 space-y-3 shadow-sm mt-2">
            <div className="space-y-2">
              {priceBreakdown.map((item) => (
                <div key={item.dogId} className="flex items-center justify-between text-sm">
                  <div className="text-black/70">
                    <span className="font-semibold text-gray-900">{item.name}</span>{" "}
                    <span className="text-xs text-black/45">({item.breed || "-"})</span>
                  </div>

                  <span className="font-extrabold text-gray-900">{item.price.toLocaleString()} บาท</span>
                </div>
              ))}
            </div>

            <div className="h-px bg-black/10" />

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900">รวมทั้งหมด (ประมาณ)</span>
              <span className="text-lg font-extrabold text-[#F0A23A]">{total.toLocaleString()} บาท</span>
            </div>
            <p className="text-xs text-black/45">* ราคาสุทธิหน้างานอาจเปลี่ยนตามเงื่อนไขการให้บริการ</p>
          </div>
        </div>
      ) : null}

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
              {note?.trim() ? `มีข้อความแล้ว (${note.trim().length} ตัวอักษร)` : "เพิ่มข้อความประกอบรายการ (ถ้ามี)"}
            </p>
          </div>

          <span
            className={[
              "shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ring-1",
              noteOpen ? "bg-[#fff7ea] text-[#B25A00] ring-[#F0A23A]/40" : "bg-black/[0.04] text-black/60 ring-black/10",
            ].join(" ")}
          >
            {noteOpen ? "ซ่อน" : "เปิด"}
          </span>
        </button>

        {noteOpen ? (
          <div className="px-4 pb-4">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder="เช่น น้องกลัวน้ำ / ขอให้ใช้ชูชีพ / แพ้น้ำหอม ฯลฯ"
              className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-[#BFE7E9] focus:border-[#399199]"
            />

            <div className="mt-2 flex items-center justify-between">
              <p className="text-xs text-black/45">* หมายเหตุนี้เป็นข้อความภายในรายการจอง</p>

              {note.trim() ? (
                <button type="button" onClick={() => setNote("")} className="text-xs font-extrabold text-rose-600 hover:underline">
                  ล้างข้อความ
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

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
            if (!canNext) return;
            onNext({
              serviceType: "swimming",
              date: dateISO,
              time: selectedTime,
              isVip,
              ownerPlay,
              total,
              customerNote: note.trim() || undefined,
              lines: pricing?.lines ?? [],
            });
          }}
          className={[
            "w-full rounded-2xl py-3 font-extrabold text-white active:scale-[0.99] transition",
            canNext ? "bg-[#F0A23A] hover:bg-[#e99625]" : "bg-gray-300",
          ].join(" ")}
        >
          ต่อไป
        </button>
      </div>

      {!canNext ? (
        <p className="text-xs text-rose-600 text-center">กรุณาเลือกวัน + รอบ ให้ครบ</p>
      ) : null}
    </section>
  );
}