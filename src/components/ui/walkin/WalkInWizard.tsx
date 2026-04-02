"use client";

import { useEffect, useMemo, useState } from "react";

import StepCustomer from "./StepCustomer";
import StepPet from "./StepPet";
import StepService from "./StepService";
import StepBoarding from "./StepBoarding";
import StepSwimming from "./StepSwimming";
import StepConfirm from "./StepConfirm";
import StepSuccess from "./StepSuccess";
import { PetCreateForm } from "@/src/lib/dogs/dog.type";

import { calcAgeLabel, countMeals } from "@/src/lib/dogs/dog.utills";

import {
  BookingDraft,
  CustomerDraft,
  EMPTY_CUSTOMER,
  PetPicked,
  ServiceType,
} from "@/src/lib/walkin/types.mock";

type Step = "customer" | "pet" | "service" | "boarding" | "swimming" | "confirm" | "success";

const ORANGE = "#F0A23A";

const initialPetForm: PetCreateForm = {
  imageFile: null,
  imagePreview: "",
  name: "",
  gender: "",
  breed: "",
  color: "",
  coatType: "",
  weightKg: "",
  heightCm: "",
  size: "เล็ก",
  birthDate: "",
  ageLabel: "-",
  neuterStatus: "ยังไม่เคยทำหมัน",
  microchipStatus: "ไม่มี",
  bloodType: "",
  disease: "",
  allergies: "",
  meals: {
    breakfast: false,
    lateMorning: false,
    lunch: false,
    afternoon: false,
    dinner: false,
  },
  mealCount: 0,
  notes: "",
};


export default function WalkInWizard() {
  const [step, setStep] = useState<Step>("customer");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);


  // customer
  const [customerId, setCustomerId] = useState<string>("");
  const [customer, setCustomer] = useState<CustomerDraft>(EMPTY_CUSTOMER);

  // pet (multi)
  const [selectedPets, setSelectedPets] = useState<PetPicked[]>([]);
  const [petTab, setPetTab] = useState<"pick" | "create">("pick");

  // create pet form state (เก็บบน wizard → ย้อนกลับไม่หาย)
  const [petForm, setPetForm] = useState<PetCreateForm>(initialPetForm);
  const [petErrors, setPetErrors] = useState<Record<string, string>>({});

  // service
  const [serviceType, setServiceType] = useState<ServiceType | null>(null);

  // booking draft
  const [booking, setBooking] = useState<BookingDraft | null>(null);

  // success
  const [successRef, setSuccessRef] = useState("");

  // derive step progress
  const progress = useMemo(() => {
    const map: Record<Step, number> = {
      customer: 16,
      pet: 33,
      service: 50,
      boarding: 66,
      swimming: 66,
      confirm: 83,
      success: 100,
    };
    return map[step];
  }, [step]);

  // auto compute pet derived fields (age/mealCount) — size มาจากพันธุ์ใน StepBasic
  useMemo(() => {
    const nextAge = petForm.birthDate ? calcAgeLabel(petForm.birthDate) : "-";
    const nextMealCount = countMeals(petForm.meals);

    if (petForm.ageLabel !== nextAge || petForm.mealCount !== nextMealCount) {
      setPetForm((prev) => ({ ...prev, ageLabel: nextAge, mealCount: nextMealCount }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [petForm.birthDate, JSON.stringify(petForm.meals)]);

  const resetAll = () => {
    setStep("customer");
    setCustomerId("");
    setCustomer(EMPTY_CUSTOMER);
    setSelectedPets([]);
    setPetTab("pick");
    setPetForm(initialPetForm);
    setPetErrors({});
    setServiceType(null);
    setBooking(null);
    setSuccessRef("");
  };

  const resetCreateForm = () => {
    setPetForm(initialPetForm);
    setPetErrors({});
  };

  const canGoService = selectedPets.length > 0;
  const canGoConfirm = !!serviceType && !!booking;
  useEffect(() => {
    if (!customerId) return; // กันตอนเริ่ม
    setSelectedPets([]);
    setPetTab("pick");
    setServiceType(null);
    setBooking(null);
    setSuccessRef("");
  }, [customerId]);



  return (
    <div className="page-shell w-full space-y-5">
      {/* Header + Step bar */}
      <div className="text-center">
        <h1 className="text-2xl font-extrabold text-gray-900">Walk-in Booking </h1>
        <p className="mt-1 text-sm text-black/50">ลงทะเบียนลูกค้า / เลือกสุนัข / จองบริการแทนลูกค้า</p>
      </div>

      <div className="rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-4">
        <div className="flex items-center justify-between text-xs font-extrabold text-black/45">
          <span className={step === "customer" ? "text-black" : ""}>1 ลูกค้า</span>
          <span className={step === "pet" ? "text-black" : ""}>2 สุนัข</span>
          <span className={step === "service" ? "text-black" : ""}>3 บริการ</span>
          <span className={step === "confirm" ? "text-black" : ""}>4 ยืนยัน</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-black/5 overflow-hidden">
          <div className="h-full bg-[#F0A23A] transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Step 1: Customer */}
      {step === "customer" && (
        <StepCustomer
          value={customer}
          onChange={setCustomer}
          onCreated={(id, draft) => {
            setSelectedPets([]);
            setCustomerId(id);
            setCustomer(draft);
            setStep("pet");
          }}
        />
      )}

      {/* Step 2: Pet */}
      {step === "pet" && (
        <StepPet
          customerId={customerId}
          customer={customer}
          tab={petTab}
          onTabChange={setPetTab}
          selectedPets={selectedPets}
          setSelectedPets={setSelectedPets}
          petForm={petForm}
          setPetForm={setPetForm}
          petErrors={petErrors}
          setPetErrors={setPetErrors}
          onBack={() => {
            setCustomer(EMPTY_CUSTOMER);
            setCustomerId("");
            setStep("customer");
          }}
          onNext={() => {
            if (!canGoService) return;
            setStep("service");
          }}
          onResetCreateForm={resetCreateForm}
        />
      )}

      {/* Step 3: Service */}
      {step === "service" && (
        <StepService
          pets={selectedPets}
          onBack={() => setStep("pet")}
          onPick={(t) => {
            setServiceType(t);
            setStep(t); // "boarding" | "swimming"
          }}
        />
      )}

      {/* Step 4A: Boarding */}
      {step === "boarding" && serviceType === "boarding" && (
        <StepBoarding
          pets={selectedPets}
          customerId={customerId}
          onBack={() => setStep("service")}
          onNext={(draft) => {
            setBooking(draft);
            setStep("confirm");
          }}
        />
      )}

      {/* Step 4B: Swimming */}
      {step === "swimming" && serviceType === "swimming" && (
        <StepSwimming
          pets={selectedPets}
          customerId={customerId}
          onBack={() => setStep("service")}
          onNext={(draft) => {
            setBooking(draft);
            setStep("confirm");
          }}
        />
      )}

      {/* Step 5: Confirm */}
      {step === "confirm" && canGoConfirm && (
        <StepConfirm
          customer={customer}
          customerId={customerId}
          pets={selectedPets}
          booking={booking!}
          onBack={() => setStep(serviceType === "boarding" ? "boarding" : "swimming")}
          onConfirm={(ref) => {
            setSuccessRef(ref);
            setStep("success");
          }}
        />
      )}

      {/* Step 6: Success */}
      {step === "success" && <StepSuccess refCode={successRef || "-"} onReset={resetAll} />}

      {/* Guards (debug helper) */}
      {step !== "customer" && !customerId ? (
        <p className="text-xs text-rose-600 text-center">ยังไม่มี customerId (ต้องเลือก/สร้างลูกค้าก่อน)</p>
      ) : null}

      {["service", "boarding", "swimming", "confirm"].includes(step) && selectedPets.length === 0 ? (
        <p className="text-xs text-rose-600 text-center">ยังไม่ได้เลือกสุนัข (ต้องเลือกอย่างน้อย 1 ตัว)</p>
      ) : null}

   
    </div>
  );
}
