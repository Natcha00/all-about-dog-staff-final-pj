"use client";

import { PetCreateForm } from "@/src/lib/dogs/dog.type";
import { CustomerDraft, PetPicked } from "@/src/lib/walkin/types.mock";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import StepBasic from "./StepBasic";
import TabsHeader from "./TabsHeader";
import StepHealth from "./StepHealth";
import PageLoading from "@/src/components/ui/PageLoading";

type Props = {
  customerId: string;
  customer: CustomerDraft;

  tab: "pick" | "create";
  onTabChange: (t: "pick" | "create") => void;

  selectedPets: PetPicked[];
  setSelectedPets: React.Dispatch<React.SetStateAction<PetPicked[]>>;

  petForm: PetCreateForm;
  setPetForm: React.Dispatch<React.SetStateAction<PetCreateForm>>;
  petErrors: Record<string, string>;
  setPetErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;

  onBack: () => void;
  onNext: () => void;
  onResetCreateForm?: () => void;

};

type DogHealthInfo = {
  sterilization?: boolean;
  microchip?: boolean;
  bloodGroup?: string | null;
  underlyingDisease?: string | null;
  allergy?: string | null;
  hasBreakfast?: boolean;
  hasAfterBreakfast?: boolean;
  hasLunch?: boolean;
  hasAfterLunch?: boolean;
  hasDinner?: boolean;
  detail?: string | null;
};

type DogApiItem = {
  id: number;
  code: string;
  name: string;
  gender: string;
  color: string;
  coatType?: string;
  weight: number;
  height: number;
  birthdate: string;
  dogPictureUrl: string | null;
  breed: {
    id: number;
    nameTh: string;
    nameEng: string;
    size: "small" | "large";
  };
  health?: DogHealthInfo | null;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string | null;
};

function toPetPicked(item: DogApiItem): PetPicked {
  return {
    id: item.id,
    name: item.name,
    size: item.breed?.size === "large" ? "large" : "small",
    breed: item.breed?.nameTh ?? item.breed?.nameEng ?? undefined,
    weightKg: item.weight ?? undefined,
  };
}

export default function StepPet({
  customerId,
  customer,
  tab,
  onTabChange,
  selectedPets,
  setSelectedPets,
  petForm,
  setPetForm,
  petErrors,
  setPetErrors,
  onBack,
  onNext,
  onResetCreateForm,
}: Props) {
  const [createStep, setCreateStep] = useState<1 | 2>(1);
  const [customerPets, setCustomerPets] = useState<PetPicked[]>([]);
  const [customerDogDetails, setCustomerDogDetails] = useState<Record<number, DogApiItem>>({});
  const [petsLoading, setPetsLoading] = useState(false);
  const [petsError, setPetsError] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editingDog, setEditingDog] = useState<DogApiItem | null>(null);

  const fetchCustomerPets = useCallback(() => {
    if (!customerId) {
      setCustomerPets([]);
      setPetsLoading(false);
      return;
    }
    setPetsError(null);
    setPetsLoading(true);
    fetch(`/api/dog?dogOwnerId=${encodeURIComponent(customerId)}`)
      .then((res) => {
        if (!res.ok) {
          return res.json().then((err: { error?: string }) => {
            throw new Error(err?.error ?? "โหลดรายการสุนัขไม่สำเร็จ");
          });
        }
        return res.json();
      })
      .then((data: DogApiItem[]) => {
        setCustomerPets(data.map(toPetPicked));
        const map: Record<number, DogApiItem> = {};
        data.forEach((d) => {
          map[d.id] = d;
        });
        setCustomerDogDetails(map);
      })
      .catch((err: unknown) => {
        setPetsError(err instanceof Error ? err.message : "โหลดรายการสุนัขไม่สำเร็จ");
        setCustomerPets([]);
      })
      .finally(() => setPetsLoading(false));
  }, [customerId]);

  useEffect(() => {
    fetchCustomerPets();
  }, [fetchCustomerPets]);

  const togglePet = (p: PetPicked) => {
    setSelectedPets((prev) =>
      prev.some((x) => x.id === p.id) ? prev.filter((x) => x.id !== p.id) : [...prev, p],
    );
  };

  const validatePetBasic = () => {
    const e: Record<string, string> = {};
    if (!petForm.name.trim()) e.name = "กรุณากรอกชื่อสัตว์เลี้ยง";
    if (!petForm.gender) e.gender = "กรุณาเลือกเพศ";
    if (!petForm.breed.trim()) e.breed = "กรุณาเลือก/ระบุพันธุ์";
    if (!petForm.coatType) e.coatType = "กรุณาเลือกประเภทขน";

    if (!petForm.weightKg.trim()) {
      e.weightKg = "กรุณากรอกน้ำหนัก";
    } else if (!Number.isFinite(Number(petForm.weightKg)) || Number(petForm.weightKg) <= 0) {
      e.weightKg = "กรุณากรอกน้ำหนักเป็นตัวเลขที่ถูกต้อง";
    }

    setPetErrors(e);
    return Object.keys(e).length === 0;
  };

  const createOrUpdatePet = async () => {
    if (!petForm.breedId) {
      setPetErrors((prev) => ({ ...prev, breed: "กรุณาเลือกพันธุ์จากรายการ (ไม่ใช้ \"อื่นๆ\")" }));
      return;
    }
    if (!petForm.coatType) {
      setPetErrors((prev) => ({ ...prev, coatType: "กรุณาเลือกประเภทขน" }));
      return;
    }
    setCreateError(null);
    setCreateLoading(true);
    try {
      if (!editingDog) {
        // CREATE
        const createPayload: Record<string, unknown> = {
          name: petForm.name.trim(),
          gender: petForm.gender || "male",
          breedId: petForm.breedId,
          color: petForm.color.trim(),
          coatType: petForm.coatType,
          weightKg: petForm.weightKg,
          neuterStatus: petForm.neuterStatus,
          microchipStatus: petForm.microchipStatus,
          disease: petForm.disease.trim(),
          allergies: petForm.allergies.trim(),
          meals: petForm.meals,
          notes: petForm.notes.trim(),
          dogOwnerId: customerId,
        };
        const normalizedBloodType = petForm.bloodType.trim();
        if (normalizedBloodType && normalizedBloodType !== "-") {
          createPayload.bloodType = normalizedBloodType;
        }
        if (petForm.birthDate) {
          createPayload.birthDate = petForm.birthDate;
        }
        const res = await fetch("/api/dog/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(createPayload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setCreateError(
            (data as { error?: string; message?: string }).error ??
              (data as { message?: string }).message ??
              "สร้างสุนัขไม่สำเร็จ",
          );
          return;
        }
      } else {
        // UPDATE (PUT /dog/:id)
        const weightNum = Number(petForm.weightKg);
        const meals = petForm.meals;

        // สร้าง payload แบบ partial เฉพาะ field ที่เปลี่ยน
        const payload: Record<string, unknown> = {};

        // สำหรับ staff ต้องมี dogOwnerId เสมอ (อาจเป็น key เดียวถ้าไม่มีอะไรเปลี่ยน)
        if (customerId) {
          payload.dogOwnerId = Number(customerId);
        }

        const original = editingDog;
        const originalGender =
          (original.gender ?? "").toLowerCase().includes("female") ||
          (original.gender ?? "").includes("เมีย")
            ? "female"
            : "male";

        const nextName = petForm.name.trim();
        if (nextName !== (original.name ?? "")) {
          payload.name = nextName;
        }

        const nextGender = (petForm.gender || "male") as "male" | "female";
        if (nextGender !== originalGender) {
          payload.gender = nextGender;
        }

        if (
          petForm.breedId != null &&
          petForm.breedId !== (original.breed?.id ?? undefined)
        ) {
          payload.breedId = petForm.breedId;
        }

        const nextColor = petForm.color.trim();
        if (nextColor !== (original.color ?? "")) {
          payload.color = nextColor;
        }

        const nextCoatType = petForm.coatType || "";
        if (nextCoatType !== (original.coatType ?? "")) {
          payload.coatType = nextCoatType;
        }

        if (Number.isFinite(weightNum) && weightNum > 0) {
          if (weightNum !== (original.weight ?? 0)) {
            payload.weight = weightNum;
          }
        }

        const nextBirthdate = petForm.birthDate.trim();
        if (nextBirthdate && nextBirthdate !== (original.birthdate ?? "")) {
          payload.birthdate = nextBirthdate;
        }

        // healthInfo (ส่งทั้งก้อนเมื่อมีการเปลี่ยน)
        const originalHealth = (original.health ?? {}) as DogHealthInfo;
        const normalizedBloodType = petForm.bloodType.trim();
        const normalizedOriginalBloodGroup = (originalHealth.bloodGroup ?? "").trim();
        const healthInfo: DogHealthInfo = {
          sterilization: petForm.neuterStatus === "ทำหมันแล้ว",
          microchip: petForm.microchipStatus === "มี",
          bloodGroup:
            normalizedBloodType && normalizedBloodType !== "-"
              ? normalizedBloodType
              : undefined,
          underlyingDisease: petForm.disease.trim() || undefined,
          allergy: petForm.allergies.trim() || undefined,
          hasBreakfast: !!meals.breakfast,
          hasAfterBreakfast: !!meals.lateMorning,
          hasLunch: !!meals.lunch,
          hasAfterLunch: !!meals.afternoon,
          hasDinner: !!meals.dinner,
          detail: petForm.notes.trim() || undefined,
        };

        const bool = (v: unknown) => v === true;
        const healthChanged =
          bool(healthInfo.sterilization) !== bool(originalHealth.sterilization) ||
          bool(healthInfo.microchip) !== bool(originalHealth.microchip) ||
          (healthInfo.bloodGroup ?? "") !==
            (normalizedOriginalBloodGroup === "-" ? "" : normalizedOriginalBloodGroup) ||
          (healthInfo.underlyingDisease ?? "") !==
            (originalHealth.underlyingDisease ?? "") ||
          (healthInfo.allergy ?? "") !== (originalHealth.allergy ?? "") ||
          (healthInfo.detail ?? "") !== (originalHealth.detail ?? "") ||
          bool(healthInfo.hasBreakfast) !== bool(originalHealth.hasBreakfast) ||
          bool(healthInfo.hasAfterBreakfast) !==
            bool(originalHealth.hasAfterBreakfast) ||
          bool(healthInfo.hasLunch) !== bool(originalHealth.hasLunch) ||
          bool(healthInfo.hasAfterLunch) !== bool(originalHealth.hasAfterLunch) ||
          bool(healthInfo.hasDinner) !== bool(originalHealth.hasDinner);

        if (healthChanged) {
          payload.healthInfo = healthInfo;
        }

        // ถ้าไม่มีอะไรเปลี่ยน (ยกเว้น dogOwnerId อย่างเดียว) ไม่ต้องยิง PUT
        const keysWithoutOwnerId = Object.keys(payload).filter(
          (k) => k !== "dogOwnerId",
        );
        if (keysWithoutOwnerId.length === 0) {
          setCreateError("ยังไม่มีข้อมูลที่แก้ไข");
          return;
        }

        const res = await fetch(
          `/api/dog/${encodeURIComponent(String(editingDog.id))}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        );
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setCreateError(
            (data as { error?: string; message?: string }).error ??
              (data as { message?: string }).message ??
              "อัปเดตข้อมูลสุนัขไม่สำเร็จ",
          );
          return;
        }
      }

      // common success flow
      setCreateStep(1);
      setEditingDog(null);
      onTabChange("pick");
      onResetCreateForm?.();
      fetchCustomerPets();
    } finally {
      setCreateLoading(false);
    }
  };

  const canNext = selectedPets.length > 0;

  const openEditDog = (id: number) => {
    const dog = customerDogDetails[id];
    if (!dog) return;
    const h = (dog.health ?? {}) as DogHealthInfo;
    setEditingDog(dog);

    setPetForm((prev) => ({
      ...prev,
      name: dog.name ?? "",
      gender:
        (dog.gender ?? "").toLowerCase().includes("female") ||
        (dog.gender ?? "").includes("เมีย")
          ? "female"
          : "male",
      breed: dog.breed?.id != null ? String(dog.breed.id) : prev.breed,
      breedId: dog.breed?.id ?? prev.breedId,
      color: dog.color ?? "",
      coatType: (dog.coatType as PetCreateForm["coatType"]) ?? prev.coatType,
      weightKg: dog.weight != null ? String(dog.weight) : "",
      heightCm: dog.height != null ? String(dog.height) : "",
      birthDate: dog.birthdate ?? "",
      size: dog.breed?.size === "large" ? "ใหญ่" : "เล็ก",
      neuterStatus: h.sterilization ? "ทำหมันแล้ว" : "ยังไม่เคยทำหมัน",
      microchipStatus: h.microchip ? "มี" : "ไม่มี",
      bloodType: h.bloodGroup && h.bloodGroup !== "-" ? h.bloodGroup : "",
      disease: h.underlyingDisease ?? "",
      allergies: h.allergy ?? "",
      meals: {
        breakfast: !!h.hasBreakfast,
        lateMorning: !!h.hasAfterBreakfast,
        lunch: !!h.hasLunch,
        afternoon: !!h.hasAfterLunch,
        dinner: !!h.hasDinner,
      },
      notes: h.detail ?? "",
    }));

    setCreateStep(1);
    onTabChange("create");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeEditDog = () => {
    setEditingDog(null);
  };

  return (
    <section className="rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-5 space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-gray-900">สุนัข</h2>
        <p className="text-sm text-black/50">
          เลือกสุนัขของ {customer.firstName || "-"} หรือเพิ่มสุนัขใหม่
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onTabChange("pick")}
          className={[
            "rounded-2xl py-3 text-sm font-extrabold ring-2 transition active:scale-[0.99]",
            tab === "pick"
              ? "bg-[#FFF7EA] ring-[#F0A23A] text-gray-900"
              : "bg-white ring-black/10 text-black/60 hover:bg-black/5",
          ].join(" ")}
        >
          เลือกสุนัข
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingDog(null);
            onResetCreateForm?.();
            onTabChange("create");
          }}
          className={[
            "rounded-2xl py-3 text-sm font-extrabold ring-2 transition active:scale-[0.99]",
            tab === "create"
              ? "bg-[#FFF7EA] ring-[#F0A23A] text-gray-900"
              : "bg-white ring-black/10 text-black/60 hover:bg-black/5",
          ].join(" ")}
        >
          {editingDog ? "แก้ไขข้อมูลสุนัข" : "เพิ่มสุนัขใหม่"}
        </button>
      </div>

      {/* PICK MODE */}
      {tab === "pick" ? (
        <div className="space-y-4">
          <div className="rounded-2xl ring-1 ring-black/10 bg-white overflow-hidden">
            <div className="px-4 py-3 text-xs font-extrabold text-black/50 bg-black/[0.03]">
              สุนัขของลูกค้า ({customerPets.length})
            </div>

            {petsLoading ? (
              <PageLoading fullScreen={false} message="กำลังโหลดรายการสุนัข..." />
            ) : petsError ? (
              <div className="px-4 py-4 text-sm text-rose-600">{petsError}</div>
            ) : customerPets.length === 0 ? (
              <div className="px-4 py-4 text-sm text-black/60">
                ยังไม่มีสุนัขในระบบของลูกค้าคนนี้ → กด “เพิ่มสุนัขใหม่”
              </div>
            ) : (
              <div className="divide-y divide-black/5 overflow-y-auto max-h-56">
                {customerPets.map((p) => {
                  const active = selectedPets.some((x) => x.id === p.id);
                  return (
                    <div
                      key={p.id}
                      className={[
                        "w-full px-4 py-4 text-left transition",
                        active ? "bg-[#FFF7EA]" : "bg-white hover:bg-black/[0.03]",
                      ].join(" ")}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => togglePet(p)}
                          className="flex-1 text-left"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-extrabold text-gray-900 truncate">{p.name}</p>
                            <p className="text-xs text-black/45">
                              size: {p.size} • {p.breed ?? "-"} • {p.weightKg ?? "-"} kg
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditDog(p.id);
                              }}
                              className="mt-1 text-[11px] text-[#F0A23A] hover:underline"
                            >
                              กดที่นี่เพื่อแก้ไขข้อมูล
                            </button>
                          </div>
                        </button>

                        <span
                          onClick={() => togglePet(p)}
                          className={[
                            "shrink-0 h-6 w-6 rounded-md ring-2 grid place-items-center text-xs font-extrabold",
                            active
                              ? "bg-[#F0A23A] ring-[#F0A23A] text-white"
                              : "bg-white ring-black/15 text-black/40",
                          ].join(" ")}
                        >
                          ✓
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-black/[0.03] ring-1 ring-black/5 p-4 text-sm text-black/60">
            เลือกแล้ว: <b className="text-black">{selectedPets.length}</b> ตัว
            {selectedPets.length ? (
              <div className="mt-2 text-xs text-black/50">
                {selectedPets.map((p) => p.name).join(", ")}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onBack}
              className="w-full rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 active:scale-[0.99] transition"
            >
              กลับ
            </button>

            <button
              type="button"
              disabled={!canNext}
              onClick={onNext}
              className={[
                "w-full rounded-2xl py-3 font-extrabold text-white active:scale-[0.99] transition",
                canNext ? "bg-[#F0A23A] hover:bg-[#e99625]" : "bg-gray-300 cursor-not-allowed",
              ].join(" ")}
            >
              ต่อไป
            </button>
          </div>

          {!canNext ? (
            <p className="text-xs text-rose-600 text-center">กรุณาเลือกสุนัขอย่างน้อย 1 ตัว</p>
          ) : null}
        </div>
      ) : null}

      {/* CREATE MODE */}
      {tab === "create" ? (
        <div className="space-y-4">
          <TabsHeader
            active={createStep}
            progress={createStep === 1 ? 50 : 100}
            leftLabel="ข้อมูลพื้นฐาน"
            rightLabel="สุขภาพและทั่วไป"
          />

          {createStep === 1 ? (
            <StepBasic form={petForm} setForm={setPetForm} errors={petErrors} />
          ) : (
            <StepHealth form={petForm} setForm={setPetForm} />
          )}

          {createStep === 1 ? (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setEditingDog(null);
                  onTabChange("pick");
                  onResetCreateForm?.();
                }}
                className="w-full rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 active:scale-[0.99] transition"
              >
                กลับไปเลือกสุนัข
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!validatePetBasic()) return;
                  setCreateStep(2);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="w-full rounded-2xl py-3 font-extrabold text-white bg-[#F0A23A] active:scale-[0.99] transition"
              >
                ต่อไป
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCreateStep(1)}
                className="w-full rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 active:scale-[0.99] transition"
              >
                กลับ
              </button>

              <button
                type="button"
                disabled={createLoading}
                onClick={createOrUpdatePet}
                className={[
                  "w-full rounded-2xl py-3 font-extrabold text-white active:scale-[0.99] transition",
                  createLoading ? "bg-gray-300 cursor-not-allowed" : "bg-[#F0A23A] hover:bg-[#e99625]",
                ].join(" ")}
              >
                {createLoading
                  ? "กำลังบันทึก..."
                  : editingDog
                    ? "บันทึกการแก้ไข"
                    : "สร้างสุนัขใหม่"}
              </button>
            </div>
          )}

          {createError ? (
            <p className="text-xs text-rose-600 text-center">{createError}</p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
