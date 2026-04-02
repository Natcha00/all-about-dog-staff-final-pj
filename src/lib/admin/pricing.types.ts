export type CoatType = "ขนสั้น" | "ขนยาว" | "ขนสองชั้น";

export type SizeKind = "small" | "large";

/** Loose shape for joined `offering` from list endpoints */
export type OfferingRef = {
  id?: number;
  name?: string;
  nameTh?: string;
  type?: string;
  offeringType?: string;
};

export type AdminBreed = {
  id: number;
  nameTh: string;
  nameEng?: string;
  size?: SizeKind;
};

export type AdminOffering = {
  id: number;
  name?: string;
  nameTh?: string;
  type?: string;
  offeringType?: string;
};

export type OfferCoatPricing = {
  id: number;
  /** Still returned on GET; do not send on POST/PATCH */
  offeringId?: number;
  coat: CoatType;
  minWeightKg: number | null;
  maxWeightKg: number | null;
  price: number | string;
  offering?: OfferingRef;
};

export type OfferBreedPricing = {
  id: number;
  offeringId?: number;
  /** May be omitted when API only nests `breed.id` */
  breedId?: number;
  normalPrice: number | string;
  specialPrice: number | string;
  minWeightKg?: number | null;
  maxWeightKg?: number | null;
  offering?: OfferingRef;
  breed?: { id?: number; nameTh?: string; nameEng?: string };
};

export type OfferSizePricing = {
  id: number;
  offeringId?: number;
  size: SizeKind;
  normalPrice: number | string;
  specialPrice: number | string;
  offering?: OfferingRef;
};

export type OfferVipPricing = {
  id: number;
  offeringId?: number;
  normalPrice: number | string;
  specialPrice: number | string;
  offering?: OfferingRef;
};
