import type { CustomerDog, CustomerProfile } from "./customer.types";

/** ทำให้ id สะอาด: รองรับ "c_4365" หรือ "4365" */
function normalizeCustomerId(id: string) {
  return decodeURIComponent(id || "").trim().replace(/^c_/, "");
}

export async function fetchCustomerProfile(id: string): Promise<CustomerProfile | null> {
  const cleanId = normalizeCustomerId(id);
  if (!cleanId) return null;

  try {
    const res = await fetch(`/api/dog-owner/${encodeURIComponent(cleanId)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      id: String(data.id),
      name: [data.firstName, data.lastName].filter(Boolean).join(" ").trim() || "-",
      phone: data.phoneNumber ?? undefined,
      email: data.email ?? undefined,
      address: data.address ?? undefined,
      profilePictureUrl: data.profilePictureUrl ?? undefined,
    };
  } catch {
    return null;
  }
}

export async function fetchCustomerDogs(customerId: string): Promise<CustomerDog[]> {
  const cleanId = normalizeCustomerId(customerId);
  if (!cleanId) return [];

  try {
    const res = await fetch(
      `/api/dog?dogOwnerId=${encodeURIComponent(cleanId)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : [];
    return list.map((d: { id: number; name: string; dogPictureUrl?: string | null; breed?: { nameTh?: string; nameEng?: string; size?: string } | null }) => ({
      id: String(d.id),
      name: d.name ?? "-",
      breed: d.breed?.nameTh ?? d.breed?.nameEng ?? undefined,
      size: d.breed?.size === "small" || d.breed?.size === "large" ? d.breed.size : undefined,
      imageUrl: d.dogPictureUrl ?? undefined,
    }));
  } catch {
    return [];
  }
}
