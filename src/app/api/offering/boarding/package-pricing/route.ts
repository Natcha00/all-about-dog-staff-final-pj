import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const dogIds = searchParams.get("dogIds") ?? "";
  const offeringType = searchParams.get("offeringType") ?? "boarding";
  const start = searchParams.get("start") ?? "";
  const end = searchParams.get("end") ?? "";
  const package_ = searchParams.get("package") ?? "standard";
  const dogOwnerId = searchParams.get("dogOwnerId") ?? "";

  if (!dogIds || !start || !end || !dogOwnerId) {
    return NextResponse.json(
      { error: "Missing required params: dogIds, start, end, dogOwnerId" },
      { status: 400 }
    );
  }

  const params = new URLSearchParams({
    dogIds,
    offeringType,
    start,
    end,
    package: package_,
    dogOwnerId,
  });

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/offering/boarding/package-pricing?${params.toString()}`, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })
    );
  } catch (e) {
    console.error("api/offering/boarding/package-pricing proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to fetch package pricing" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
