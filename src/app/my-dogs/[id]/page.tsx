"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { DefaultCardProfileDog, DogNameWithGender } from "@/src/components/ui/my-dogs/profileDogTab";
import InfoDog, { PetInfoMock } from "@/src/components/ui/my-dogs/infoDog";
import HistoryTab, { ServiceHistoryItem } from "@/src/components/ui/my-dogs/historyTab";
import BtnContainerHeath, { TabItem } from "@/src/components/ui/my-dogs/btnContainerHeath";
import QrCode from "@/src/components/ui/my-dogs/qrCode";
import VaccineTab from "@/src/components/ui/my-dogs/vaccineTab";
import PageLoading from "@/src/components/ui/PageLoading";

type DogProfileApi = {
  header?: {
    petId: number;
    displayName?: string;
    imageUrl?: string | null;
    badges?: { alertLabel?: string };
    qr?: { code?: string; imageCode?: string };
  };
  profile?: {
    general?: {
      name?: string;
      gender?: string;
      age?: string;
      weightKg?: string;
      heightCm?: string;
      breed?: string;
      color?: string;
      coatType?: string;
      size?: string;
      birthday?: string;
    };
    careInfo?: {
      sterilized?: boolean;
      microchip?: boolean;
      bloodType?: string;
      disease?: string;
      allergy?: string | null;
      mealsPerDay?: number;
      feedingTime?: {
        hasBreakfast?: boolean;
        hasAfterBreakfast?: boolean;
        hasLunch?: boolean;
        hasAfterLunch?: boolean;
        hasDinner?: boolean;
      };
    };
    extraNote?: string;
  };
  vaccine?: { vaccineList?: unknown[] };
  serviceHistory?: {
    swimmingHistoryList?: unknown[];
    boardingHistoryList?: unknown[];
  };
};

const tabs: TabItem[] = [
  { id: "info", label: "ข้อมูลสัตว์" },
  { id: "vaccine", label: "สมุดวัคซีน" },
  { id: "history", label: "ประวัติการใช้" },
];

function normalizeOptionalText(value?: string): string {
  const text = (value ?? "").trim();
  return text && text !== "-" ? text : "-";
}

function mapApiToDogHeader(api: DogProfileApi): DogNameWithGender | null {
  const h = api?.header;
  const g = api?.profile?.general;
  const c = api?.profile?.careInfo;
  if (!h?.displayName && !g?.name) return null;

  const genderStr = (g?.gender ?? "").trim();
  const gender: "male" | "female" =
    genderStr.includes("ผู้") || genderStr.toLowerCase().includes("male") ? "male" : "female";

  const allergic =
    c?.allergy?.trim() ||
    api?.header?.badges?.alertLabel?.replace(/^สิ่งที่แพ้:\s*/i, "").trim() ||
    "-";

  return {
    name: h?.displayName ?? g?.name ?? "-",
    gender,
    img: h?.imageUrl ?? undefined,
    ageText: normalizeOptionalText(g?.age),
    allergic: allergic || "-",
  };
}

function mapApiToPetInfoMock(api: DogProfileApi): PetInfoMock {
  const g = api?.profile?.general ?? {};
  const c = api?.profile?.careInfo ?? {};
  const genderStr = (g.gender ?? "").trim();
  const gender: "male" | "female" =
    genderStr.includes("ผู้") || genderStr.toLowerCase().includes("male") ? "male" : "female";

  const feeding = c.feedingTime ?? {};
  const mealTime: string[] = [];
  if (feeding.hasBreakfast) mealTime.push("เช้า");
  if (feeding.hasAfterBreakfast) mealTime.push("หลังเช้า");
  if (feeding.hasLunch) mealTime.push("เที่ยง");
  if (feeding.hasAfterLunch) mealTime.push("หลังเที่ยง");
  if (feeding.hasDinner) mealTime.push("เย็น");

  return {
    name: g.name ?? "-",
    gender,
    breed: g.breed ?? "-",
    color: g.color ?? "-",
    coatType: g.coatType ?? "-",
    weightKg: Number(g.weightKg) || 0,
    heightCm: Number(g.heightCm) || 0,
    size: (g.size === "ใหญ่" ? "ใหญ่" : "เล็ก") as "เล็ก" | "ใหญ่",
    birthDate: normalizeOptionalText(g.birthday),
    ageText: normalizeOptionalText(g.age),
    sterilizeHistory: c.sterilized ? "ทำหมันแล้ว" : "ไม่เคยทำหมัน",
    microchip: c.microchip ? "มี" : "ไม่มี",
    bloodType: normalizeOptionalText(c.bloodType),
    disease: c.disease ?? "ไม่มี",
    allergic: c.allergy ?? "ไม่มี",
    mealsPerDay: c.mealsPerDay ?? 0,
    mealTime,
    note: api?.profile?.extraNote ?? "-",
  };
}

function mapServiceHistory(api: DogProfileApi): ServiceHistoryItem[] {
  const swim = api?.serviceHistory?.swimmingHistoryList ?? [];
  const board = api?.serviceHistory?.boardingHistoryList ?? [];
  const items: ServiceHistoryItem[] = [];

  (swim as Array<{ id?: number; checkIn?: string; checkOut?: string; refCode?: string }>).forEach(
    (s, i) => {
      items.push({
        id: s.id ?? `swim-${i}`,
        serviceType: "ว่ายน้ำ",
        checkIn: s.checkIn ?? "-",
        checkOut: s.checkOut ?? "-",
        refCode: s.refCode,
      });
    }
  );

  type BoardItem = {
    id?: number;
    checkIn?: string;
    checkOut?: string;
    refCode?: string;
    nights?: number;
    roomType?: string;
  };
  (board as BoardItem[]).forEach((b, i) => {
    items.push({
      id: b.id ?? `board-${i}`,
      serviceType: "ฝากเลี้ยง",
      checkIn: b.checkIn ?? "-",
      checkOut: b.checkOut ?? "-",
      refCode: b.refCode,
      nights: b.nights ?? 0,
      roomType: b.roomType,
    });
  });

  return items;
}

export default function DogProfilePage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const id = params?.id ? decodeURIComponent(String(params.id)) : "";
  const dogOwnerId = searchParams?.get("dogOwnerId") ?? "";

  const [api, setApi] = useState<DogProfileApi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentItem, setCurrentItem] = useState<string>("info");
  const [viewOnly, setViewOnly] = useState(false);

  useEffect(() => {
    if (!id || !dogOwnerId) {
      setApi(null);
      setLoading(false);
      setError(!dogOwnerId ? "ไม่มีรหัสลูกค้า (dogOwnerId)" : null);
      setViewOnly(false);
      return;
    }

    setViewOnly(true); // ดูจากหน้ารายชื่อลูกค้า = ดูได้อย่างเดียว
    setLoading(true);
    setError(null);
    fetch(
      `/api/dog/${encodeURIComponent(id)}/profile?dogOwnerId=${encodeURIComponent(dogOwnerId)}`
    )
      .then((res) => {
        if (!res.ok) return res.json().then((body) => Promise.reject(new Error(body?.error ?? "โหลดไม่สำเร็จ")));
        return res.json();
      })
      .then((data: DogProfileApi) => {
        setApi(data);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "โหลดไม่สำเร็จ");
        setApi(null);
      })
      .finally(() => setLoading(false));
  }, [id, dogOwnerId]);

  const dog = useMemo(() => (api ? mapApiToDogHeader(api) : null), [api]);
  const petInfoMock = useMemo(() => (api ? mapApiToPetInfoMock(api) : null), [api]);
  const historyItems = useMemo(() => (api ? mapServiceHistory(api) : []), [api]);
  const qrCode = useMemo(
    () => ({ label: api?.header?.qr?.code ? `รหัส: ${api.header.qr.code}` : undefined, qrSrc: undefined }),
    [api]
  );

  if (loading) {
    return <PageLoading message="กำลังโหลด..." />;
  }

  if (error || !dog) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <p className="text-gray-600 text-center">{error ?? "ไม่พบข้อมูลสัตว์เลี้ยง"}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 min-h-screen overflow-y-auto">
      <div className="text-center text-2xl font-semibold m-4 text-gray-700">
        สัตว์เลี้ยงของฉัน
      </div>

      <DefaultCardProfileDog
        name={dog.name}
        gender={dog.gender}
        img={dog.img}
        ageText={dog.ageText}
        allergic={dog.allergic}
        viewOnly={viewOnly}
      />

      {/* <QrCode label={qrCode.label} qrSrc={qrCode.qrSrc} /> */}

      <BtnContainerHeath
        data={tabs}
        currentItem={currentItem}
        setCurrentItem={setCurrentItem}
      />

      {petInfoMock && <InfoDog currentItem={currentItem} petInfoMock={petInfoMock} />}
      <VaccineTab currentItem={currentItem} viewOnly={viewOnly} />
      <HistoryTab currentItem={currentItem} items={historyItems} />
    </div>
  );
}
