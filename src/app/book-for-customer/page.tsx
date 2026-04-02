// src/app/staff/availability/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { staffFetchAvailability } from "@/src/lib/staffBooking/staffBooking.api";

function toDDMMYYYYFromISO(iso: string) {
  // 2023-11-13 -> 13/11/2023
  if (!iso) return "";
  const [yyyy, mm, dd] = iso.split("-");
  if (!dd || !mm || !yyyy) return "";
  return `${dd.padStart(2, "0")}/${mm.padStart(2, "0")}/${yyyy}`;
}

function todayISO() {
  const d = new Date();
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function StaffAvailabilityPage() {
  // ✅ เก็บเป็น ISO เพื่อใช้กับ <input type="date"> และ API ได้ตรง ๆ
  const [dateISO, setDateISO] = useState(todayISO());
  const [service, setService] = useState<"boarding" | "swimming">("boarding");
  const [roomsFree, setRoomsFree] = useState<number>(0);

  const dateText = useMemo(() => toDDMMYYYYFromISO(dateISO), [dateISO]);

  useEffect(() => {
    (async () => {
      if (service !== "boarding") return;
      if (!dateISO) return;

      const res = await staffFetchAvailability({
        serviceType: "boarding",
        startDateISO: dateISO,
        endDateISO: dateISO,
        petCount: 1,
      });

      setRoomsFree(res.serviceType === "boarding" ? res.roomsFree : 0);
    })();
  }, [dateISO, service]);

  return (
    <main className="min-h-screen bg-[#EAF1FF] px-4 py-6 pb-24">
      <div className="page-shell w-full space-y-5">
        <h1 className="text-3xl font-extrabold text-gray-900 text-center">
          ตารางเข้าใช้บริการ
        </h1>

        <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10 space-y-3">
          {/* ✅ Date picker จริง */}
          <div className="flex items-center gap-3">
            <div className="text-xl font-extrabold text-gray-900">วันที่</div>

            <div className="flex-1">
              {/* แสดง dd/mm/yyyy ให้ดูสวย (แต่ค่าจริงใช้ dateISO) */}
              <div className="mb-1 text-xs font-semibold text-black/50">
                {dateText || "-"}
              </div>

              <input
                type="date"
                value={dateISO}
                onChange={(e) => setDateISO(e.target.value)}
                className="
                  w-full rounded-2xl border border-black/10
                  px-4 py-3 text-base outline-none
                  bg-white
                "
              />
            </div>

            <div className="text-2xl">📅</div>
          </div>

          <div className="flex justify-center gap-4">
            <button
              className={`rounded-3xl px-3 py-4 ring-2 ${
                service === "boarding" ? "ring-[#399199]" : "ring-black/10"
              } bg-[#FFF7EA]`}
              onClick={() => setService("boarding")}
              type="button"
            >
              <div className="text-3xl">🏠</div>
              <div className="mt-1 font-extrabold">รับฝากเลี้ยง</div>
            </button>

            <button
              className={`rounded-3xl px-3 py-4 ring-2 ${
                service === "swimming" ? "ring-[#399199]" : "ring-black/10"
              } bg-[#FFF7EA]`}
              onClick={() => setService("swimming")}
              type="button"
            >
              <div className="text-3xl">🏊</div>
              <div className="mt-1 font-extrabold">สระว่ายน้ำ</div>
            </button>
          </div>
        </div>

        {service === "boarding" ? (
          <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10">
            <div className="text-2xl font-extrabold text-gray-900">
              ห้องพัก (จำนวนห้อง)
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-black/10">
              <table className="w-full text-left">
                <thead className="bg-black/[0.03] text-gray-700">
                  <tr>
                    <th className="px-4 py-3 font-extrabold">ห้องพัก</th>
                    <th className="px-4 py-3 font-extrabold text-center">จอง</th>
                    <th className="px-4 py-3 font-extrabold text-center">
                      พักอยู่
                    </th>
                    <th className="px-4 py-3 font-extrabold text-center">ว่าง</th>
                  </tr>
                </thead>
                <tbody>
                  <Row
                    label="ตึกเล็ก(13)"
                    booked={4}
                    staying={7}
                    free={Math.max(0, roomsFree - 7)}
                  />
                  <Row label="ตึกใหญ่(9)" booked={3} staying={4} free={2} />
                  <Row
                    label="ห้อง VIP(1)"
                    booked={0}
                    staying={0}
                    free={1}
                    dashBooked
                    dashStaying
                  />
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10 text-sm text-black/60">
            หน้านี้เน้นสรุป “ห้องว่าง (boarding)” ตามรูป — ส่วนสระว่ายน้ำให้ไปดูใน
            Calendar รายวัน (timeGridDay)
          </div>
        )}
      </div>
    </main>
  );
}

function Row(props: {
  label: string;
  booked: number;
  staying: number;
  free: number;
  dashBooked?: boolean;
  dashStaying?: boolean;
}) {
  return (
    <tr className="border-t border-black/5">
      <td className="px-4 py-4 font-extrabold">{props.label}</td>
      <td className="px-4 py-4 text-center font-semibold">
        {props.dashBooked ? "-" : props.booked}
      </td>
      <td className="px-4 py-4 text-center font-semibold">
        {props.dashStaying ? "-" : props.staying}
      </td>
      <td className="px-4 py-4 text-center font-extrabold">{props.free}</td>
    </tr>
  );
}
