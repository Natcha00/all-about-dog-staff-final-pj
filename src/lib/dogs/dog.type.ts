export type Gender = "male" | "female";

export type PetSize = "เล็ก" | "ใหญ่";

/** ประเภทขน — ใช้ทั้งตอนสร้างสุนัขและรับจาก profile */
export type CoatType = "ขนสั้น" | "ขนยาว" | "ขนสองชั้น";

export type NeuterStatus = "ยังไม่เคยทำหมัน" | "ทำหมันแล้ว";
export type MicrochipStatus = "ไม่มี" | "มี";

export type MealKey = "breakfast" | "lateMorning" | "lunch" | "afternoon" | "dinner";

export type PetCreateForm = {
  // basic
  imageFile?: File | null;
  imagePreview?: string;

  name: string;
  gender: Gender | "";
  breed: string;
  breedId?: number;

  color: string;
  coatType: CoatType | "";  // required when creating dog
  weightKg: string;   // เก็บเป็น string เพื่อ input ง่าย
  heightCm: string;

  size: PetSize;      // จากพันธุ์ (backend คำนวณให้แล้ว)
  birthDate: string;  // optional yyyy-mm-dd (empty when unknown)
  ageLabel: string;   // คำนวณจาก birthDate

  // health
  neuterStatus: NeuterStatus;
  microchipStatus: MicrochipStatus;
  bloodType: string;

  disease: string;
  allergies: string;

  meals: Record<MealKey, boolean>;
  mealCount: number;

  notes: string;
};
