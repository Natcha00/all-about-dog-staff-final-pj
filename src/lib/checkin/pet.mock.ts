import { PLACEHOLDER_DOG_IMAGE } from "@/src/lib/placeholders";

export type PetProfile = {
  id: number;
  name: string;
  gender: "male" | "female";
  ageText: string;
  allergyText?: string;
  avatarUrl?: string;
  owner: { id: string; name: string; phone?: string };
  qrValue: string;
};

export const PETS: PetProfile[] = [
  {
    id: 101,
    name: "ปลาป๋อง",
    gender: "male",
    ageText: "2 ปี 4 เดือน",
    allergyText: "สิ่งที่แพ้: -",
    avatarUrl: PLACEHOLDER_DOG_IMAGE,
    owner: { id: "c_1001", name: "คุณบีม", phone: "0999999999" },
    qrValue: "PET:101",
  },
  {
    id: 102,
    name: "อัลมอนด์",
    gender: "female",
    ageText: "1 ปี 2 เดือน",
    allergyText: "สิ่งที่แพ้: ไก่",
    avatarUrl: PLACEHOLDER_DOG_IMAGE,
    owner: { id: "c_1001", name: "คุณบีม", phone: "0999999999" },
    qrValue: "PET:102",
  },
];
