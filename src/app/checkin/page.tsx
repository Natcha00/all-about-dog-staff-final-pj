"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { QrCode, Search } from "lucide-react";

export default function StaffCheckinHomePage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-gray-900">Check-in / Check-out</h1>
          <p className="text-xs text-gray-500 mt-1">เลือกวิธีค้นหาการจอง</p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/checkin/scan")}
          className="w-full rounded-3xl bg-white p-5 ring-1 ring-black/10 hover:bg-black/[0.03] flex items-center gap-3"
        >
          <span className="h-12 w-12 rounded-2xl bg-black/[0.06] ring-1 ring-black/10 grid place-items-center">
            <QrCode className="h-6 w-6 text-black/70" />
          </span>
          <div className="text-left">
            <div className="text-base font-extrabold text-gray-900">สแกน QR (สุนัข)</div>
            <div className="text-sm text-black/55">ได้โปรไฟล์สุนัข + รายการจองทั้งหมด</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => router.push("/checkin/search")}
          className="w-full rounded-3xl bg-white p-5 ring-1 ring-black/10 hover:bg-black/[0.03] flex items-center gap-3"
        >
          <span className="h-12 w-12 rounded-2xl bg-black/[0.06] ring-1 ring-black/10 grid place-items-center">
            <Search className="h-6 w-6 text-black/70" />
          </span>
          <div className="text-left">
            <div className="text-base font-extrabold text-gray-900">ค้นหาด้วยข้อมูล</div>
            <div className="text-sm text-black/55">เลขจอง / ชื่อสุนัข / เจ้าของ / เบอร์</div>
          </div>
        </button>
      </div>
    </main>
  );
}
