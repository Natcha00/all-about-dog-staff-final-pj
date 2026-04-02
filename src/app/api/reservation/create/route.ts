import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

/** New create reservation body: backend builds lines from dogIds + period + package */
type CreateReservationBody = {
  dogIds: number[];
  offeringType: "boarding" | "swimming";
  start: string;
  end: string;
  package: string;
  remark?: string;
  dogOwnerId?: number;
};

function parseDogIds(v: unknown): number[] {
  if (Array.isArray(v)) {
    return v.map((x) => (typeof x === "string" ? parseInt(x, 10) : Number(x))).filter(Number.isFinite);
  }
  if (typeof v === "string") {
    return v.split(",").map((s) => parseInt(s.trim(), 10)).filter(Number.isFinite);
  }
  return [];
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const dogIds = parseDogIds(body.dogIds);
  if (dogIds.length === 0) {
    return NextResponse.json({ error: "dogIds is required and must contain at least one dog id" }, { status: 400 });
  }

  const offeringType = body.offeringType === "swimming" ? "swimming" : "boarding";
  const start = typeof body.start === "string" ? body.start : "";
  const end = typeof body.end === "string" ? body.end : "";
  const packageName = typeof body.package === "string" ? body.package : "standard";
  if (!start || !end) {
    return NextResponse.json({ error: "start and end (ISO 8601 date-time) are required" }, { status: 400 });
  }

  const remark = typeof body.remark === "string" ? body.remark : "";
  const dogOwnerId =
    body.dogOwnerId !== undefined && body.dogOwnerId !== null
      ? typeof body.dogOwnerId === "string"
        ? parseInt(body.dogOwnerId, 10)
        : Number(body.dogOwnerId)
      : undefined;

  const payload: CreateReservationBody = {
    dogIds,
    offeringType,
    start,
    end,
    package: packageName,
    remark,
  };
  if (dogOwnerId !== undefined && Number.isFinite(dogOwnerId)) {
    payload.dogOwnerId = dogOwnerId;
  }

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/reservation/create`, {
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
    console.error("api/reservation/create proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to create reservation" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
