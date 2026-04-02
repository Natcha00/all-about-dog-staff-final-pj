import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

/** Matches backend `BloodGroup` enum values for early validation. */
const BLOOD_GROUPS = new Set([
  "DEA 1.1",
  "DEA 1.2",
  "DEA 3",
  "DEA 4",
  "DEA 5",
  "DEA 6",
  "DEA 7",
  "DEA 8",
  "UNKNOWN",
]);

export async function POST(request: NextRequest) {
  let body: {
    name?: string;
    gender?: string;
    breedId?: number;
    color?: string;
    coatType?: string;
    weightKg?: string | number;
    heightCm?: string | number;
    birthDate?: string | null;
    neuterStatus?: string;
    microchipStatus?: string;
    bloodType?: string;
    disease?: string;
    allergies?: string;
    meals?: {
      breakfast?: boolean;
      lateMorning?: boolean;
      lunch?: boolean;
      afternoon?: boolean;
      dinner?: boolean;
    };
    notes?: string;
    dogPictureUrl?: string | null;
    dogOwnerId?: string | number;
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const dogOwnerIdRaw = body.dogOwnerId;
  const dogOwnerIdParsed =
    dogOwnerIdRaw === undefined || dogOwnerIdRaw === null || dogOwnerIdRaw === ""
      ? undefined
      : typeof dogOwnerIdRaw === "string"
        ? parseInt(dogOwnerIdRaw, 10)
        : dogOwnerIdRaw;
  const dogOwnerId =
    dogOwnerIdParsed !== undefined &&
    Number.isFinite(dogOwnerIdParsed) &&
    dogOwnerIdParsed >= 1
      ? dogOwnerIdParsed
      : undefined;

  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json({ error: "name is required" }, { status: 400 });
  }

  const gender = (body.gender ?? "").trim();
  if (!gender) {
    return NextResponse.json({ error: "gender is required" }, { status: 400 });
  }

  const breedId = body.breedId;
  if (breedId == null || !Number.isFinite(breedId)) {
    return NextResponse.json(
      { error: "breedId is required" },
      { status: 400 }
    );
  }

  const validCoatTypes = ["ขนสั้น", "ขนยาว", "ขนสองชั้น"] as const;
  const coatType = typeof body.coatType === "string" ? body.coatType.trim() : "";
  if (!coatType || !validCoatTypes.includes(coatType as (typeof validCoatTypes)[number])) {
    return NextResponse.json(
      { error: "coatType is required and must be one of: ขนสั้น, ขนยาว, ขนสองชั้น" },
      { status: 400 }
    );
  }

  const weightRaw =
    typeof body.weightKg === "string" ? parseFloat(body.weightKg) : body.weightKg ?? NaN;
  if (!Number.isFinite(weightRaw) || weightRaw <= 0) {
    return NextResponse.json(
      { error: "weight is required and must be a positive number" },
      { status: 400 }
    );
  }

  const heightCmPresent =
    body.heightCm !== undefined && body.heightCm !== null && String(body.heightCm).trim() !== "";
  const heightRaw = heightCmPresent
    ? typeof body.heightCm === "string"
      ? parseFloat(body.heightCm)
      : (body.heightCm as number)
    : NaN;
  const heightOk = heightCmPresent && Number.isFinite(heightRaw) && heightRaw >= 0;
  if (heightCmPresent && !heightOk) {
    return NextResponse.json(
      { error: "height must be a non-negative number when provided" },
      { status: 400 }
    );
  }

  const birthRaw =
    body.birthDate === null || body.birthDate === undefined
      ? ""
      : String(body.birthDate).trim();
  const hasBirthdate = birthRaw.length > 0;

  const meals = body.meals ?? {};
  const bloodCandidate = (body.bloodType ?? "").trim();
  const bloodGroup =
    bloodCandidate && bloodCandidate !== "-" ? bloodCandidate : undefined;
  if (bloodGroup && !BLOOD_GROUPS.has(bloodGroup)) {
    return NextResponse.json(
      {
        error:
          "bloodGroup must be one of: DEA 1.1, DEA 1.2, DEA 3, DEA 4, DEA 5, DEA 6, DEA 7, DEA 8, UNKNOWN",
      },
      { status: 400 }
    );
  }

  const healthInfo: Record<string, unknown> = {
    sterilization: body.neuterStatus === "ทำหมันแล้ว",
    microchip: body.microchipStatus === "มี",
    hasBreakfast: !!meals.breakfast,
    hasAfterBreakfast: !!meals.lateMorning,
    hasLunch: !!meals.lunch,
    hasAfterLunch: !!meals.afternoon,
    hasDinner: !!meals.dinner,
  };
  if (bloodGroup) healthInfo.bloodGroup = bloodGroup;

  const disease = (body.disease ?? "").trim();
  if (disease) healthInfo.underlyingDisease = disease;

  const allergy = (body.allergies ?? "").trim();
  if (allergy) healthInfo.allergy = allergy;

  const detail = (body.notes ?? "").trim();
  if (detail) healthInfo.detail = detail;

  const payload: Record<string, unknown> = {
    name,
    gender,
    breedId: Number(breedId),
    coatType,
    weight: weightRaw,
    healthInfo,
  };

  const color = (body.color ?? "").trim();
  if (color) payload.color = color;

  if (heightOk) payload.height = heightRaw;

  if (hasBirthdate) payload.birthdate = birthRaw;

  const pic =
    body.dogPictureUrl === null || body.dogPictureUrl === undefined
      ? ""
      : String(body.dogPictureUrl).trim();
  if (pic) payload.dogPictureUrl = pic;

  if (dogOwnerId !== undefined) payload.dogOwnerId = dogOwnerId;

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/dog/create-dog`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        body: JSON.stringify(payload),
      })
    );
  } catch (e) {
    console.error("api/dog/create proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to reach dog create service" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
