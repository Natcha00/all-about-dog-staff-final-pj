// src/app/staff/checkin/results/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PageLoading from "@/src/components/ui/PageLoading";

type ReservationSearchItem = {
  id: number;
  code: string;
  status: string;
  startDateTime: string;
  endDateTime: string;
  remark?: string;
  offeringType: string;
  reservationLines: Array<{
    id: number;
    price: number;
    quantity: number;
    groupNumber: number;
    dog: { id: number; name: string; [k: string]: unknown };
    [k: string]: unknown;
  }>;
  dogOwner: {
    id: number;
    firstName: string;
    lastName: string;
    phoneNumber?: string;
    [k: string]: unknown;
  };
};

function formatUseAt(iso: string): string {
  try {
    const d = new Date(iso);
    const date = d.toLocaleDateString("th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const time = d.toLocaleTimeString("th-TH", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return `${date} ${time}`;
  } catch {
    return iso;
  }
}

function serviceLabel(offeringType: string): string {
  if (offeringType === "swimming") return "ว่ายน้ำ";
  if (offeringType === "boarding") return "ฝากเลี้ยง";
  return offeringType || "บริการ";
}

function statusThai(status: string): string {
  if (status === "pending") return "รออนุมัติ";
  if (status === "waiting_slip") return "รอแนบสลิป";
  if (status === "slip_uploaded") return "รอตรวจสลิป";
  if (status === "slip_verified") return "ผ่านการชำระเงิน";
  if (status === "pay_at_store") return "รอชำระเงินหน้าร้าน";
  if (status === "check_in") return "กำลังใช้บริการ";
  if (status === "finished") return "เสร็จสิ้น";
  if (status === "cancelled") return "ยกเลิก";
  return status;
}

export default function StaffCheckinResultsPage() {
  const router = useRouter();
  const sp = useSearchParams();

  const code = sp.get("code") ?? "";
  const dogName = sp.get("dogName") ?? "";
  const dogOwnerName = sp.get("dogOwnerName") ?? "";
  const phone = sp.get("phone") ?? "";

  const [items, setItems] = useState<ReservationSearchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hasQuery = code.trim() || dogName.trim() || dogOwnerName.trim() || phone.trim();

  useEffect(() => {
    if (!hasQuery) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    const qs = [
      ["code", code.trim()],
      ["dogName", dogName.trim()],
      ["dogOwnerName", dogOwnerName.trim()],
      ["phone", phone.trim()],
    ]
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");

    fetch(`/api/reservation/search?${qs}`)
      .then((res) => {
        if (!res.ok) {
          return res.json().then((body) => {
            throw new Error((body?.error ?? body?.message) || "ค้นหาไม่สำเร็จ");
          });
        }
        return res.json();
      })
      .then((data: ReservationSearchItem[]) => {
        setItems(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "ค้นหาไม่สำเร็จ");
        setItems([]);
      })
      .finally(() => setLoading(false));
  }, [code, dogName, dogOwnerName, phone, hasQuery]);

  const count = items.length;

  const grouped = useMemo(() => {
    const m = new Map<string, ReservationSearchItem[]>();
    for (const r of items) {
      const owner =
        r.dogOwner?.firstName != null && r.dogOwner?.lastName != null
          ? `${r.dogOwner.firstName} ${r.dogOwner.lastName}`.trim()
          : "ไม่ทราบเจ้าของ";
      m.set(owner, [...(m.get(owner) ?? []), r]);
    }
    return [...m.entries()];
  }, [items]);

  const criteriaText = [
    code ? `รหัส=${code}` : "",
    dogName ? `สัตว์=${dogName}` : "",
    dogOwnerName ? `เจ้าของ=${dogOwnerName}` : "",
    phone ? `โทร=${phone}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <main className="min-h-screen bg-[#EAF1FF] px-4 py-6 pb-24 page-shell">
      <div className="w-full space-y-4">
        <div className="flex items-center justify-between">
       
          <div className="text-sm font-extrabold text-gray-900">ค้นหารายการจอง</div>
          <div className="w-[78px]" />
        </div>

        <div className="rounded-3xl bg-white p-5 ring-1 ring-black/10">
          <div className="text-3xl font-extrabold text-gray-900">ผลการค้นหา</div>
          <div className="mt-2 text-sm text-black/60">
            {loading ? "กำลังค้นหา..." : `${count} รายการ`}
          </div>
          {criteriaText ? (
            <div className="mt-2 text-xs text-black/50">เงื่อนไข: {criteriaText}</div>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-3xl bg-white p-5 ring-1 ring-black/10 text-sm text-rose-600">
            {error}
          </div>
        ) : loading ? (
          <PageLoading fullScreen={false} message="กำลังค้นหา..." />
        ) : count === 0 ? (
          <div className="rounded-3xl bg-white p-5 ring-1 ring-black/10 text-sm text-black/60">
            ไม่พบรายการที่ตรงกับเงื่อนไข
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map(([owner, list]) => (
              <div key={owner} className="rounded-3xl bg-white ring-1 ring-black/10 overflow-hidden">
                <div className="bg-black/[0.03] px-4 py-3">
                  <div className="text-lg font-extrabold text-gray-900">{owner}</div>
                </div>

                <div className="divide-y divide-black/10">
                  {list.map((r) => (
                    <div key={r.id} className="px-4 py-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-base font-extrabold text-gray-900">
                          [{r.code}] {serviceLabel(r.offeringType)}
                        </div>
                        <div className="mt-1 text-sm text-black/60">
                          วันที่: {formatUseAt(r.startDateTime)}
                        </div>
                        <div className="mt-1 text-sm text-black/60">
                          สถานะ: {statusThai(r.status)}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const ownerId = r.dogOwner?.id;
                          const path = `/bookings/${encodeURIComponent(r.code)}`;
                          const query = ownerId != null ? `?dogOwnerId=${encodeURIComponent(String(ownerId))}` : "";
                          router.push(`${path}${query}`);
                        }}
                        className="shrink-0 rounded-2xl border border-black px-4 py-2 text-sm font-extrabold"
                      >
                        ดูรายละเอียด
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
