// src/app/staff/checkin/search/page.tsx
"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Search } from "lucide-react";

function Input({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}) {
  return (
    <div className="space-y-2">
      <div className="text-sm font-extrabold text-gray-900">{label}</div>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        className="w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-base outline-none focus:ring-2 focus:ring-black/10"
      />
    </div>
  );
}

export default function StaffCheckinSearchPage() {
  const router = useRouter();

  const [bookingId, setBookingId] = useState("");
  const [petName, setPetName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");

  const canSubmit = useMemo(() => {
    return bookingId.trim() || petName.trim() || ownerName.trim() || phone.trim();
  }, [bookingId, petName, ownerName, phone]);

  const onSubmit = () => {
    if (!canSubmit) return;

    const codeVal = bookingId.trim();
    const dogNameVal = petName.trim();
    const ownerVal = ownerName.trim();
    const phoneVal = phone.trim();

    const qs = [
      ["code", codeVal],
      ["dogName", dogNameVal],
      ["dogOwnerName", ownerVal],
      ["phone", phoneVal],
    ]
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");

    router.push(`/checkin/results?${qs}`);
  };

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        <div className="flex justify-center">
          <div className="text-sm font-extrabold text-gray-900">ค้นหารายการจอง</div>
        </div>

        <div className="rounded-3xl bg-white p-5 ring-1 ring-black/5">
          <div className="text-xs font-semibold text-black/50">SEARCH</div>
          <div className="mt-1 text-2xl font-extrabold text-gray-900">ค้นหาด้วยข้อมูลลูกค้า</div>
          <div className="mt-2 text-sm text-black/55">ใส่ข้อมูลอย่างน้อย 1 ช่อง</div>
        </div>

        <div className="rounded-3xl bg-white p-5 ring-1 ring-black/5 space-y-4">
          <Input label="ชื่อสัตว์เลี้ยง" value={petName} onChange={setPetName} placeholder="เช่น อึ่งเปา" />
          <Input label="ชื่อเจ้าของ" value={ownerName} onChange={setOwnerName} placeholder="เช่น คุณพั้น" />
          <Input label="เบอร์โทรศัพท์" value={phone} onChange={setPhone} placeholder="เช่น 0812345678" inputMode="tel" />
          <Input label="หมายเลขรายการจอง (ถ้ามี)" value={bookingId} onChange={setBookingId} placeholder="เช่น 202320076" inputMode="numeric" />
        </div>

        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className={[
            "w-full rounded-2xl py-4 font-extrabold transition inline-flex items-center justify-center gap-2",
            canSubmit ? "bg-[#F59E0B] text-white" : "bg-gray-200 text-gray-500",
          ].join(" ")}
        >
          <Search className="h-5 w-5" />
          ค้นหา
        </button>
      </div>
    </main>
  );
}
