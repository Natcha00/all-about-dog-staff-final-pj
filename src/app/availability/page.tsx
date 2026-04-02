"use client";

import React, { useEffect, useMemo, useState } from "react";
import { fetchOfferingAvailable } from "@/src/lib/offering/offeringAvailable.api";
import type { BoardingAvailable, SwimmingSlot } from "@/src/lib/offering/offeringAvailable.api";
import PageLoading from "@/src/components/ui/PageLoading";

// ฟังก์ชั่นแปลง ISO เป็นวันที่ในรูปแบบ dd/mm/yyyy
function toDDMMYYYYFromISO(iso: string) {
  if (!iso) return "";
  const [yyyy, mm, dd] = iso.split("-");
  if (!dd || !mm || !yyyy) return "";
  return `${dd.padStart(2, "0")}/${mm.padStart(2, "0")}/${yyyy}`;
}

// ฟังก์ชั่นดึงวันที่ปัจจุบันในรูปแบบ ISO
function todayISO() {
  const d = new Date();
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function StaffAvailabilityPage() {
  const [dateISO, setDateISO] = useState(todayISO());
  const [service, setService] = useState<"boarding" | "swimming">("boarding");
  const [boarding, setBoarding] = useState<BoardingAvailable | null>(null);
  const [swimmingSlots, setSwimmingSlots] = useState<SwimmingSlot[]>([]);
  const [swimmingDate, setSwimmingDate] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const dateText = useMemo(() => toDDMMYYYYFromISO(dateISO), [dateISO]);

  useEffect(() => {
    if (!dateISO) return;
    let alive = true;
    setLoading(true);
    fetchOfferingAvailable(dateISO)
      .then((data) => {
        if (!alive || !data) return;
        setBoarding(data.boarding);
        setSwimmingSlots(data.swimming?.slots ?? []);
        setSwimmingDate(data.swimming?.date ?? null);
      })
      .catch(() => {
        if (!alive) return;
        setBoarding(null);
        setSwimmingSlots([]);
        setSwimmingDate(null);
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [dateISO]);
    return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-5">
        <h1 className="text-3xl font-extrabold text-gray-900 text-center">
          ตารางเข้าใช้บริการ
        </h1>

        <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10 space-y-3">
          <div className="flex items-center gap-3">
            <div className="text-xl font-extrabold text-gray-900">วันที่</div>

            <div className="flex-1">
              <input
                type="date"
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="w-full h-11 rounded-2xl border border-black/10 bg-white px-4 text-sm outline-none appearance-none leading-none focus:ring-2 focus:ring-[#BFE7E9] focus:border-[#399199]"
              />
            </div>
          </div>

          <div className="flex justify-center gap-4">
            <button
              className={`rounded-3xl px-3 py-4 ring-2 ${service === "boarding" ? "ring-[#399199]" : "ring-black/10"} bg-[#FFF7EA]`}
              onClick={() => setService("boarding")}
              type="button"
            >
              <div className="text-3xl">🏠</div>
              <div className="mt-1 font-extrabold">รับฝากเลี้ยง</div>
            </button>

            <button
              className={`rounded-3xl px-3 py-4 ring-2 ${service === "swimming" ? "ring-[#399199]" : "ring-black/10"} bg-[#FFF7EA]`}
              onClick={() => setService("swimming")}
              type="button"
            >
              <div className="text-3xl">🏊</div>
              <div className="mt-1 font-extrabold">สระว่ายน้ำ</div>
            </button>
          </div>
        </div>

        {loading ? (
          <PageLoading fullScreen={false} message="กำลังโหลด..." />
        ) : service === "boarding" && boarding ? (
          <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10">
            <div className="flex items-baseline justify-between gap-3">
              <div>
                <div className="text-2xl font-extrabold text-gray-900">ห้องพัก (จำนวนห้อง)</div>
                <p className="text-xs text-gray-500 mt-1">
                  ข้อมูลสำหรับวันที่ {toDDMMYYYYFromISO(boarding.date)}
                </p>
              </div>
            </div>

            {(() => {
              const totalRooms =
                boarding.total.SMALL + boarding.total.LARGE + boarding.total.VIP;
              const usedRooms =
                boarding.used.SMALL + boarding.used.LARGE + boarding.used.VIP;
              const leftRooms =
                boarding.left.SMALL + boarding.left.LARGE + boarding.left.VIP;

              return (
                <p className="mt-3 text-sm text-gray-700">
                  ใช้งานแล้ว {usedRooms} / {totalRooms} ห้อง • ว่าง {leftRooms} ห้อง
                </p>
              );
            })()}

            <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-black/10">
              <table className="w-full text-left text-sm">
                <thead className="bg-black/[0.03] text-gray-700">
                  <tr>
                    <th className="px-4 py-3 font-extrabold">ห้องพัก</th>
                    <th className="px-4 py-3 font-extrabold text-center">ความจุ</th>
                    <th className="px-4 py-3 font-extrabold text-center">จองแล้ว</th>
                    <th className="px-4 py-3 font-extrabold text-center">ว่าง</th>
                  </tr>
                </thead>
                <tbody>
                  <Row label={`ตึกเล็ก`} total={boarding.total.SMALL} used={boarding.used.SMALL} left={boarding.left.SMALL} />
                  <Row label={`ตึกใหญ่`} total={boarding.total.LARGE} used={boarding.used.LARGE} left={boarding.left.LARGE} />
                  <Row label={`ห้อง VIP`} total={boarding.total.VIP} used={boarding.used.VIP} left={boarding.left.VIP} />
                </tbody>
              </table>
            </div>
          </div>
        ) : service === "boarding" ? (
          <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10 text-center text-gray-500">
            ไม่มีข้อมูลห้องพัก
          </div>
        ) : service === "swimming" ? (
          <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-2xl font-extrabold text-gray-900">สระว่ายน้ำ (เวลาจอง)</div>
                {swimmingSlots.length > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    ข้อมูลสำหรับวันที่ {toDDMMYYYYFromISO(swimmingDate ?? dateISO)}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-black/10">
              <table className="w-full text-left text-sm">
                <thead >
                  <tr className="bg-black/[0.03] text-gray-700">
                    <th className="px-3 py-2 font-extrabold">เวลา</th>
                    <th className="px-2 py-2 font-extrabold text-center">ความจุ</th>
                    <th className="px-2 py-2 font-extrabold text-center">จองแล้ว</th>
                    <th className="px-2 py-2 font-extrabold text-center">ว่าง</th>
                    {/* <th className="px-2 py-2 font-extrabold text-center">สถานะ</th> */}
                  </tr>
                </thead>
                <tbody>
                  {swimmingSlots.length > 0 ? (
                    swimmingSlots.map((slot, index) => (
                      <tr key={index} className="border-t border-black/5">
                        <td className="px-3 py-3 font-extrabold">{slot.time}</td>
                        <td className="px-2 py-3 text-center">{slot.capacity}</td>
                        <td className="px-2 py-3 text-center">{slot.booked}</td>
                        <td className="px-2 py-3 text-center font-extrabold">{slot.remaining}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="text-center px-4 py-4">
                        ไม่มีข้อมูล
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function Row(props: {
  total: number;
  label: string;
  used: number;
  left: number;
}) {
  return (
    <tr className="border-t border-black/5">
      <td className="px-4 py-4 font-extrabold">{props.label}</td>
      <td className="px-4 py-4 text-center font-extrabold">{props.total}</td>
      <td className="px-4 py-4 text-center font-semibold">{props.used}</td>
      <td className="px-4 py-4 text-center font-extrabold">{props.left}</td>
    </tr>
  );
}