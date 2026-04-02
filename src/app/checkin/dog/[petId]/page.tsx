"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import { fetchPetProfile } from "@/src/lib/checkin/checkin.api";
import { PLACEHOLDER_DOG_IMAGE } from "@/src/lib/placeholders";
import { PetProfile } from "@/src/lib/checkin/pet.types";

function GenderIcon({ gender }: { gender: "male" | "female" }) {
  return (
    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white ring-1 ring-black/10">
      <span className="text-3xl font-black leading-none">{gender === "male" ? "♂" : "♀"}</span>
    </span>
  );
}

export default function StaffPetProfilePage() {
  const router = useRouter();
  const params = useParams<{ petId: string }>();
  const petId = Number(params.petId);

  const [pet, setPet] = useState<PetProfile | null>(null);
  const [bookingCount, setBookingCount] = useState<number>(0);

  useEffect(() => {
    (async () => {
      const res = await fetchPetProfile(petId);
      setPet(res?.pet ?? null);
      setBookingCount(res?.bookings?.length ?? 0);
    })();
  }, [petId]);

  return (
    <main className="min-h-screen bg-[#EAF1FF] px-4 py-6 pb-24">
      <div className="page-shell w-full space-y-4">
        {/* top */}
        <div className="flex items-center justify-between">
         
          <div className="text-sm font-extrabold text-gray-900">ข้อมูลสัตว์เลี้ยง</div>
          <div className="w-[78px]" />
        </div>

        {!pet ? (
          <div className="rounded-3xl bg-white p-5 ring-1 ring-black/10 text-sm text-black/60">
            ไม่พบสุนัข (petId: {petId})
          </div>
        ) : (
          <>
            {/* profile card (เหมือนภาพ) */}
            <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10">
              <div className="flex items-center gap-4">
                <div className="h-24 w-24 overflow-hidden rounded-full bg-black/10 ring-1 ring-black/10 relative">
                  <Image
                    src={pet.avatarUrl ?? PLACEHOLDER_DOG_IMAGE}
                    alt={pet.name}
                    fill
                    className="object-cover"
                    sizes="96px"
                    unoptimized={!!(pet.avatarUrl && (pet.avatarUrl.startsWith("http") || pet.avatarUrl.startsWith("data:")))}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-3xl font-extrabold text-gray-900 truncate">{pet.name}</div>
                      <div className="mt-1 text-xl font-medium text-gray-900">{pet.ageText}</div>
                      <div className="mt-1 text-xl font-extrabold text-rose-600">
                        {pet.allergyText ?? "สิ่งที่แพ้: -"}
                      </div>
                      <div className="mt-2 text-sm text-black/50">
                        รายการจองทั้งหมด: <span className="font-semibold text-black/70">{bookingCount}</span>
                      </div>
                    </div>
                    <GenderIcon gender={pet.gender} />
                  </div>
                </div>
              </div>
            </div>

            {/* big action buttons (เหมือนภาพ) */}
            <div className="space-y-5 pt-2">
              <button
                type="button"
                onClick={() => alert("mock: หน้ารายละเอียดสัตว์เลี้ยง (ยังไม่ทำ)")}
                className="w-full rounded-[999px] bg-[#6DB7C3] py-6 text-xl font-extrabold text-black/90 shadow-[0_10px_30px_rgba(0,0,0,0.06)]"
              >
                ดูรายละเอียดสัตว์เลี้ยง
              </button>

              <button
                type="button"
                onClick={() => router.push(`/checkin/dog/${pet.id}/checkin`)}
                className="w-full rounded-[999px] bg-[#6DB7C3] py-6 text-xl font-extrabold text-black/90 shadow-[0_10px_30px_rgba(0,0,0,0.06)]"
              >
                เข้าใช้บริการ (Check-in)
              </button>

              <button
                type="button"
                onClick={() => router.push(`/checkin/dog/${pet.id}/checkout`)}
                className="w-full rounded-[999px] bg-[#6DB7C3] py-6 text-xl font-extrabold text-black/90 shadow-[0_10px_30px_rgba(0,0,0,0.06)]"
              >
                ออกจากบริการ (Check-out)
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
