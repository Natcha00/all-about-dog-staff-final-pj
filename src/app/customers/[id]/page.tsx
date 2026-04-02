// src/app/staff/customers/[id]/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChevronRight, PawPrint, User2 } from "lucide-react";
import Image from "next/image";

import { PLACEHOLDER_DOG_IMAGE } from "@/src/lib/placeholders";
import PoikaiCard from "@/src/components/ui/PoikaiCard";
import PageLoading from "@/src/components/ui/PageLoading";
import type { CustomerDog, CustomerProfile } from "@/src/lib/StatusBookings/customer.types";
import { fetchCustomerDogs, fetchCustomerProfile } from "@/src/lib/StatusBookings/customer.api";

const ORANGE = "#F2A245";

function DogRow({ d, onClick }: { d: CustomerDog; onClick: () => void }) {
  const sizeLabel = d.size === "small" ? "เล็ก" : d.size === "large" ? "ใหญ่" : "-";

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-4 rounded-2xl bg-black/[0.03] hover:bg-black/[0.06] active:scale-[0.99] transition p-4 text-left ring-1 ring-black/5"
    >
      <div className="h-12 w-12 rounded-2xl bg-white ring-1 ring-black/10 overflow-hidden shrink-0 relative">
        <Image
          src={d.imageUrl || PLACEHOLDER_DOG_IMAGE}
          alt={d.name}
          fill
          className="object-cover"
          sizes="48px"
          unoptimized={!!d.imageUrl}
        />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-extrabold text-gray-900 truncate">{d.name}</p>
        <p className="text-[13px] text-black/50 truncate mt-0.5">
          {d.breed ?? "ไม่ระบุสายพันธุ์"} · ขนาด {sizeLabel}
        </p>
      </div>
      <ChevronRight className="h-5 w-5 text-black/30 shrink-0" aria-hidden />
    </button>
  );
}

export default function StaffCustomerProfilePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const idRaw = params?.id ? decodeURIComponent(params.id) : "";

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [dogs, setDogs] = useState<CustomerDog[]>([]);
  const [loading, setLoading] = useState(true);

  const customerName = profile?.name ?? "ข้อมูลลูกค้า";
  const phoneNumber = profile?.phone ?? "ไม่ระบุ";

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([fetchCustomerProfile(idRaw), fetchCustomerDogs(idRaw)])
      .then(([p, ds]) => {
        if (!alive) return;
        setProfile(p);
        setDogs(ds);
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => { alive = false; };
  }, [idRaw]);

  if (loading) {
    return <PageLoading message="กำลังโหลด..." />;
  }

  return (
    <main className="min-h-screen bg-[#F0F4F8]">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#F0F4F8]/90 backdrop-blur-md border-b border-black/5">
        <div className="page-shell px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl p-2 -ml-2 text-black/70 hover:bg-black/5 active:scale-95 transition"
            aria-label="กลับ"
          >
            {/* <ChevronRight className="h-6 w-6 rotate-180" /> */}
          </button>
          <h1 className="text-base font-extrabold text-gray-900 truncate flex-1 text-center">
            ข้อมูลผู้จอง
          </h1>
          <div className="w-10" />
        </div>
      </header>

      <div className="page-shell px-4 py-5 pb-32 space-y-5">
        {/* Profile card — tap to open baseCustomer */}
        <button
          type="button"
          onClick={() => router.push(`/customers/${params.id}/baseCustomer`)}
          className="w-full text-left rounded-3xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden active:scale-[0.99] transition"
        >
          <div className="p-5 flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="h-20 w-20 rounded-2xl bg-gray-100 ring-1 ring-black/10 overflow-hidden relative">
                {profile?.profilePictureUrl ? (
                  <Image
                    src={profile.profilePictureUrl}
                    alt={customerName}
                    fill
                    className="object-cover"
                    sizes="80px"
                    unoptimized
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center">
                    <User2 className="h-9 w-9 text-black/25" />
                  </div>
                )}
              </div>
              {/* <span
                className="absolute -bottom-1 -right-1 rounded-lg bg-black/70 text-white text-[10px] font-bold px-1.5 py-0.5"
                title="โหมดพนักงาน"
              >
                ดูอย่างเดียว
              </span> */}
            </div>
            <div className="min-w-0 flex-1">
              {profile ? (
                <>
                  <p className="text-lg font-extrabold text-gray-900 truncate">{customerName}</p>
                  <p className="text-sm text-black/50 truncate mt-0.5">เบอร์โทร {phoneNumber}</p>
                </>
              ) : (
                <>
                  <p className="text-lg font-extrabold text-gray-900">ไม่พบลูกค้า</p>
                  <p className="text-sm text-black/50 mt-0.5">ID: {idRaw}</p>
                </>
              )}
            </div>
            <ChevronRight className="h-5 w-5 text-black/30 shrink-0" aria-hidden />
          </div>
          {/* <div className="px-5 pb-3 flex justify-end items-end">
            <span className="inline-block rounded-full bg-black/5 px-3 py-1 text-xs font-semibold text-black/60">
              ดูข้อมูลส่วนตัว
            </span>
          </div> */}
        </button>

        {/* Dogs list */}
        <PoikaiCard
          title="สุนัขในบัญชี"
          subtitle={`ทั้งหมด ${dogs.length} ตัว`}
          icon={<PawPrint className="h-4 w-4 text-black/50" />}
          contentClassName="space-y-3"
        >
          {dogs.length === 0 ? (
            <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-6 text-center">
              <PawPrint className="h-10 w-10 text-black/20 mx-auto mb-2" />
              <p className="text-sm text-black/55">ยังไม่มีสุนัขในบัญชีนี้</p>
            </div>
          ) : (
            <div className="space-y-3">
              {dogs.map((d) => (
                <DogRow
                  key={d.id}
                  d={d}
                  onClick={() => router.push(`/my-dogs/${encodeURIComponent(d.id)}?dogOwnerId=${encodeURIComponent(idRaw)}`)}
                />
              ))}
            </div>
          )}
        </PoikaiCard>
      </div>

      {/* Footer */}
      <footer className="fixed inset-x-0 bottom-0 z-50 bg-white/95 backdrop-blur border-t border-black/5">
        <div className="page-shell px-4 py-3">
          <div
            className="w-full rounded-2xl py-3.5 text-center text-sm font-extrabold text-white/80"
            style={{ background: ORANGE }}
            title="โหมดพนักงาน: ดูได้อย่างเดียว"
          >
            โหมดพนักงาน: ดูได้อย่างเดียว
          </div>
        </div>
      </footer>
    </main>
  );
}
