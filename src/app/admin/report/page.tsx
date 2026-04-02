"use client";

import { useState } from "react";

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseFilenameFromContentDisposition(header: string | null): string | null {
  if (!header) return null;
  const match = /filename\*?=(?:UTF-8'')?"?([^";\n]+)"?/i.exec(header);
  if (match) return match[1].trim();
  const simple = /filename="?([^";\n]+)"?/i.exec(header);
  return simple ? simple[1].trim() : null;
}

export default function AdminReportPage() {
  const firstOfMonth = (() => {
    const d = new Date();
    d.setDate(1);
    return toYmd(d);
  })();
  const lastOfMonth = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    d.setDate(0);
    return toYmd(d);
  })();

  const [start, setStart] = useState(firstOfMonth);
  const [end, setEnd] = useState(lastOfMonth);
  const [offeringType, setOfferingType] = useState<"boarding" | "swimming">("boarding");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    if (loading) return;
    if (!start || !end) {
      setError("กรุณาเลือกช่วงวันที่");
      return;
    }
    if (new Date(start) > new Date(end)) {
      setError("วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const params = new URLSearchParams({
        start: start.includes("T") ? start : `${start}T00:00:00.000Z`,
        end: end.includes("T") ? end : `${end}T23:59:59.999Z`,
        offeringType,
      });
      const res = await fetch(`/api/report/offering/summary?${params.toString()}`, {
        method: "GET",
        credentials: "same-origin",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const message =
          (data as { error?: string }).error ??
          (data as { message?: string }).message ??
          `ดาวน์โหลดไม่สำเร็จ (${res.status})`;
        setError(message);
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const suggestedName =
        parseFilenameFromContentDisposition(disposition) ??
        `${offeringType}-summary-${start.replace(/-/g, "")}-to-${end.replace(/-/g, "")}.csv`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = suggestedName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "ดาวน์โหลดไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-6">
        <header className="space-y-1 text-center">
          <h1 className="text-2xl font-extrabold text-gray-900">รายงานสรุปการจองบริการ</h1>
          <p className="text-xs text-gray-500">ดาวน์โหลดรายงาน CSV ตามช่วงวันที่และประเภทบริการ</p>
        </header>

        <section className="rounded-3xl bg-white p-5 ring-1 ring-black/10 shadow-sm space-y-4">
          <h2 className="text-[15px] font-semibold text-gray-900">ตัวกรอง</h2>

          <div className="space-y-1">
            <label className="block text-xs font-medium text-gray-600">ช่วงวันที่</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  type="date"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg"
                />
                <p className="mt-1 text-[11px] text-gray-500">วันเริ่มต้น</p>
              </div>
              <div>
                <input
                  type="date"
                  value={end}
                  onChange={(e) => setEnd(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg"
                />
                <p className="mt-1 text-[11px] text-gray-500">วันสิ้นสุด</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-600">ประเภทบริการ</label>
            <div className="flex gap-2">
              <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 cursor-pointer transition has-[:checked]:border-[#399199] has-[:checked]:bg-[#399199]/10 has-[:checked]:text-[#399199] border-gray-200 bg-gray-50 text-gray-700">
                <input
                  type="radio"
                  name="offeringType"
                  value="boarding"
                  checked={offeringType === "boarding"}
                  onChange={() => setOfferingType("boarding")}
                  className="sr-only"
                />
                <span className="text-sm font-medium">ฝากเลี้ยง (Boarding)</span>
              </label>
              <label className="flex-1 flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 cursor-pointer transition has-[:checked]:border-[#399199] has-[:checked]:bg-[#399199]/10 has-[:checked]:text-[#399199] border-gray-200 bg-gray-50 text-gray-700">
                <input
                  type="radio"
                  name="offeringType"
                  value="swimming"
                  checked={offeringType === "swimming"}
                  onChange={() => setOfferingType("swimming")}
                  className="sr-only"
                />
                <span className="text-sm font-medium">ว่ายน้ำ (Swimming)</span>
              </label>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 ring-1 ring-red-200 px-3 py-2.5">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleDownload}
            disabled={loading}
            className={[
              "w-full rounded-2xl py-3.5 font-extrabold text-white transition active:scale-[0.99]",
              loading
                ? "bg-gray-300 cursor-not-allowed"
                : "bg-[#399199] hover:bg-[#2d7379] focus:outline-none focus:ring-2 focus:ring-[#399199] focus:ring-offset-2",
            ].join(" ")}
          >
            {loading ? "กำลังดาวน์โหลด..." : "ดาวน์โหลดรายงาน (Export CSV)"}
          </button>
        </section>

        <div className="rounded-2xl bg-gray-50/80 ring-1 ring-black/5 p-4 space-y-2">
          <p className="text-xs font-semibold text-gray-700">ความหมายคอลัมน์ในไฟล์ CSV</p>
          <ul className="text-[11px] text-gray-600 space-y-1">
            <li><strong>code</strong> — รหัสการจอง</li>
            <li><strong>status</strong> — สถานะการจอง</li>
            <li><strong>startDateTime</strong> — วันเวลาเริ่มต้น</li>
            <li><strong>endDateTime</strong> — วันเวลาสิ้นสุด</li>
            <li><strong>remark</strong> — หมายเหตุ</li>
            <li><strong>offeringType</strong> — ประเภทบริการ (boarding / swimming)</li>
            <li><strong>price</strong> — ราคา</li>
            <li><strong>quantity</strong> — จำนวน</li>
            <li><strong>groupNumber</strong> — หมายเลขกลุ่ม/ห้อง</li>
            <li><strong>buildingName</strong> — ชื่อตึก/อาคาร</li>
            <li><strong>isVip</strong> — เป็นรายการ VIP หรือไม่</li>
            <li><strong>dogName</strong> — ชื่อสุนัข</li>
            <li><strong>dogBreed</strong> — สายพันธุ์สุนัข</li>
            <li><strong>dogSize</strong> — ขนาดสุนัข (เล็ก/ใหญ่)</li>
            <li><strong>dogCoat</strong> — ประเภทขนสุนัข</li>
            <li><strong>dogOwnerName</strong> — ชื่อเจ้าของสุนัข</li>
            <li><strong>slip</strong> — ลิงก์/URL หลักฐานสลิปการชำระเงิน</li>
            <li><strong>slipStatus</strong> — สถานะสลิป (approved / pending)</li>
            <li><strong>slipRejectedReason</strong> — เหตุผลที่ปฏิเสธสลิป (ถ้ามี)</li>
            <li><strong>slipApprovedBy</strong> — ผู้ยืนยัน/ตรวจสลิป</li>
            <li><strong>slipUpdatedAt</strong> — วันเวลาที่อัปเดตสลิป</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
