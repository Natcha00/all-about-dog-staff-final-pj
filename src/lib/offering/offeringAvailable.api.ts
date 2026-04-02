// Types and fetch for GET /offering/available?date=... (via /api/offering/available)

export type OfferingAvailableCounts = {
  LARGE: number;
  SMALL: number;
  VIP: number;
};

export type BoardingAvailable = {
  date: string;
  used: OfferingAvailableCounts;
  left: OfferingAvailableCounts;
  total: OfferingAvailableCounts;
};

export type SwimmingSlot = {
  time: string;
  capacity: number;
  booked: number;
  remaining: number;
  statusLabel: string;
  isFull: boolean;
  isEmpty: boolean;
};

export type SwimmingAvailable = {
  date: string;
  slots: SwimmingSlot[];
};

export type OfferingAvailableResponse = {
  boarding: BoardingAvailable;
  swimming: SwimmingAvailable;
};

/** Fetches offering availability via Next.js API Route (proxy to backend). */
export async function fetchOfferingAvailable(dateISO: string): Promise<OfferingAvailableResponse | null> {
  const url = `/api/offering/available?date=${encodeURIComponent(dateISO)}`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data: OfferingAvailableResponse = await res.json();
    if (!data.boarding || !data.swimming) return null;
    return data;
  } catch (e) {
    console.error("fetchOfferingAvailable", e);
    return null;
  }
}
