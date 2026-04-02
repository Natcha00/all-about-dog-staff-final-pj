"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import { PLACEHOLDER_DOG_IMAGE } from "@/src/lib/placeholders";
import type { BookingDetail, ServiceItem } from "@/src/lib/StatusBookings/booking.types";
import { fetchPetProfile } from "@/src/lib/checkin/checkin.api";
import { PetProfile } from "@/src/lib/checkin/pet.types";

function findServiceItemForPet(booking: BookingDetail, petId: number): ServiceItem | null {
  const items = booking.serviceItems ?? [];
  return items.find((x) => x.petId === petId) ?? null;
}

export default function StaffPetCheckoutPickBookingPage() {
  const router = useRouter();
  const params = useParams<{ petId: string }>();
  const petId = Number(params.petId);

  const [pet, setPet] = useState<PetProfile | null>(null);
  const [bookings, setBookings] = useState<BookingDetail[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string>("");

  useEffect(() => {
    (async () => {
      const res = await fetchPetProfile(petId);
      setPet(res?.pet ?? null);
      setBookings(res?.bookings ?? []);
      setSelectedBookingId("");
    })();
  }, [petId]);

  const list = useMemo(() => {
    // ✅ หน้า check-out: โฟกัส booking ที่กำลังใช้บริการอยู่
    if (!pet) return bookings;
    return bookings.filter((b) => {
      const it = findServiceItemForPet(b, pet.id);
      if (!it) return false;
      return it.status === "active";
    });
  }, [bookings, pet]);

  const selectedBooking = useMemo(
    () => list.find((b) => b.id === selectedBookingId) ?? null,
    [list, selectedBookingId]
  );

  const canConfirm = useMemo(() => !!selectedBooking, [selectedBooking]);

  return (
    <main className="min-h-screen bg-[#EAF1FF] px-4 py-6 pb-24">
      <div className="page-shell w-full space-y-4">
        <div className="flex items-center justify-between">
         
          <div className="text-sm font-extrabold text-gray-900">ออกจากบริการ (Check-out)</div>
          <div className="w-[78px]" />
        </div>

        {!pet ? (
          <div className="rounded-3xl bg-white p-5 ring-1 ring-black/10 text-sm text-black/60">ไม่พบสุนัข</div>
        ) : (
          <>
            <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10">
              <div className="flex items-center gap-3">
                <div className="h-16 w-16 overflow-hidden rounded-full bg-black/10 ring-1 ring-black/10 relative">
                  <Image
                    src={pet.avatarUrl ?? PLACEHOLDER_DOG_IMAGE}
                    alt={pet.name}
                    fill
                    className="object-cover"
                    sizes="64px"
                    unoptimized={!!(pet.avatarUrl && (pet.avatarUrl.startsWith("http") || pet.avatarUrl.startsWith("data:")))}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xl font-extrabold text-gray-900">{pet.name}</div>
                  <div className="text-sm text-black/60">{pet.ageText}</div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10">
              <div className="text-sm font-extrabold text-gray-900">รายการที่ยังอยู่ในการบริการ</div>

              {list.length === 0 ? (
                <div className="mt-3 rounded-2xl bg-black/[0.03] p-3 text-sm text-black/60">
                  ไม่มีรายการที่ “กำลังใช้บริการ”
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {list.map((b) => {
                    const it = findServiceItemForPet(b, pet.id);
                    const checked = selectedBookingId === b.id;

                    return (
                      <label
                        key={b.id}
                        className={[
                          "block rounded-2xl border p-3 bg-white",
                          checked ? "border-black" : "border-black/20",
                        ].join(" ")}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="booking"
                            className="mt-1"
                            checked={checked}
                            onChange={() => setSelectedBookingId(b.id)}
                          />

                          <div className="min-w-0 text-sm text-gray-900">
                            <div><span className="font-extrabold">รายการจอง:</span> {b.id}</div>
                            <div><span className="font-extrabold">ประเภทบริการ:</span> {b.serviceLabel}</div>
                            <div><span className="font-extrabold">วันที่ต้องใช้บริการ:</span> {b.useAtText}</div>
                            {it?.checkInAtText ? (
                              <div className="mt-1 text-sm text-black/70">
                                <span className="font-extrabold">เข้าใช้บริการ:</span> {it.checkInAtText}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={!canConfirm}
                onClick={() => {
                  if (!selectedBookingId) return;
                  router.push(`/bookings/${encodeURIComponent(selectedBookingId)}`);
                }}
                className={[
                  "mt-4 w-full rounded-2xl py-4 font-extrabold",
                  canConfirm ? "bg-[#F59E0B] text-white" : "bg-gray-200 text-gray-500",
                ].join(" ")}
              >
                ออกจากบริการ
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
