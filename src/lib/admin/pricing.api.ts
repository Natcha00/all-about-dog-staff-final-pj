import type {
  AdminBreed,
  OfferBreedPricing,
  OfferCoatPricing,
  OfferSizePricing,
  OfferVipPricing,
  OfferingRef,
} from "./pricing.types";

function normalizeList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object" && Array.isArray((data as { data?: unknown }).data)) {
    return (data as { data: T[] }).data;
  }
  return [];
}

function pickMessage(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const o = data as Record<string, unknown>;
  if (typeof o.message === "string") return o.message;
  if (typeof o.error === "string") return o.error;
  if (Array.isArray(o.message) && o.message.every((x) => typeof x === "string")) {
    return (o.message as string[]).join(", ");
  }
  return null;
}

export function formatPricingApiError(status: number, data: unknown): string {
  const fromBody = pickMessage(data);
  if (status === 401) return fromBody ?? "กรุณาเข้าสู่ระบบใหม่";
  if (status === 403) return fromBody ?? "ต้องเป็นผู้ดูแลระบบ (ADMIN) เท่านั้น";
  if (status === 404) return fromBody ?? "ไม่พบข้อมูลที่ต้องการ";
  if (status === 409) return fromBody ?? "ข้อมูลซ้ำกับที่มีอยู่แล้ว (เช่น สายพันธุ์หรือขนาดซ้ำใน offering เดียวกัน)";
  return fromBody ?? `คำขอล้มเหลว (${status})`;
}

async function readError(res: Response): Promise<string> {
  const data = await res.json().catch(() => null);
  return formatPricingApiError(res.status, data);
}

async function jsonRes<T>(res: Response): Promise<T> {
  if (!res.ok) {
    throw new Error(await readError(res));
  }
  if (res.status === 204 || res.status === 205) {
    return undefined as T;
  }
  const text = await res.text();
  if (!text.trim()) {
    return undefined as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined as T;
  }
}

const jsonHeaders = { "Content-Type": "application/json" };

export async function fetchAdminBreeds(): Promise<AdminBreed[]> {
  const res = await fetch("/api/admin/breeds", { credentials: "include", cache: "no-store" });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(formatPricingApiError(res.status, data));
  }
  return normalizeList<AdminBreed>(data);
}

export async function fetchCoatPricingList(): Promise<OfferCoatPricing[]> {
  const res = await fetch("/api/admin/offer-coat-pricing", { credentials: "include", cache: "no-store" });
  const data = await jsonRes<unknown>(res);
  return normalizeList<OfferCoatPricing>(data);
}

export async function createCoatPricing(body: Record<string, unknown>): Promise<void> {
  const res = await fetch("/api/admin/offer-coat-pricing", {
    method: "POST",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function patchCoatPricing(id: number, body: Record<string, unknown>): Promise<void> {
  const res = await fetch(`/api/admin/offer-coat-pricing/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function deleteCoatPricing(id: number): Promise<void> {
  const res = await fetch(`/api/admin/offer-coat-pricing/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await jsonRes(res);
}

export async function fetchBreedPricingList(): Promise<OfferBreedPricing[]> {
  const res = await fetch("/api/admin/offer-breed-pricing", { credentials: "include", cache: "no-store" });
  const data = await jsonRes<unknown>(res);
  return normalizeList<OfferBreedPricing>(data);
}

export async function createBreedPricing(body: Record<string, unknown>): Promise<void> {
  const res = await fetch("/api/admin/offer-breed-pricing", {
    method: "POST",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function patchBreedPricing(id: number, body: Record<string, unknown>): Promise<void> {
  const res = await fetch(`/api/admin/offer-breed-pricing/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function deleteBreedPricing(id: number): Promise<void> {
  const res = await fetch(`/api/admin/offer-breed-pricing/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await jsonRes(res);
}

export async function fetchSizePricingList(): Promise<OfferSizePricing[]> {
  const res = await fetch("/api/admin/offer-size-pricing", { credentials: "include", cache: "no-store" });
  const data = await jsonRes<unknown>(res);
  return normalizeList<OfferSizePricing>(data);
}

export async function createSizePricing(body: Record<string, unknown>): Promise<void> {
  const res = await fetch("/api/admin/offer-size-pricing", {
    method: "POST",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function patchSizePricing(id: number, body: Record<string, unknown>): Promise<void> {
  const res = await fetch(`/api/admin/offer-size-pricing/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function deleteSizePricing(id: number): Promise<void> {
  const res = await fetch(`/api/admin/offer-size-pricing/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await jsonRes(res);
}

export async function fetchVipPricingList(): Promise<OfferVipPricing[]> {
  const res = await fetch("/api/admin/offer-vip-pricing", { credentials: "include", cache: "no-store" });
  const data = await jsonRes<unknown>(res);
  return normalizeList<OfferVipPricing>(data);
}

export async function createVipPricing(body: Record<string, unknown>): Promise<void> {
  const res = await fetch("/api/admin/offer-vip-pricing", {
    method: "POST",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function patchVipPricing(id: number, body: Record<string, unknown>): Promise<void> {
  const res = await fetch(`/api/admin/offer-vip-pricing/${id}`, {
    method: "PATCH",
    credentials: "include",
    headers: jsonHeaders,
    body: JSON.stringify(body),
  });
  await jsonRes(res);
}

export async function deleteVipPricing(id: number): Promise<void> {
  const res = await fetch(`/api/admin/offer-vip-pricing/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  await jsonRes(res);
}

/** List/detail: prefer joined `offering` name; `fallback` when relation missing. */
export function offeringDisplayName(offering: OfferingRef | undefined, fallback: string): string {
  if (!offering) return fallback;
  const t = offering.nameTh ?? offering.name ?? offering.type ?? offering.offeringType;
  return t ?? fallback;
}
