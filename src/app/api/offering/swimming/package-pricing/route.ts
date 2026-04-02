import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const dogIds = searchParams.get("dogIds") ?? "";
  const offeringType = searchParams.get("offeringType") ?? "swimming";
  const date = searchParams.get("date") ?? "";
  const package_ = searchParams.get("package") ?? "standard";
  const dogOwnerId = searchParams.get("dogOwnerId") ?? "";

  if (!dogIds || !date || !dogOwnerId) {
    return NextResponse.json(
      { error: "Missing required params: dogIds, date, dogOwnerId" },
      { status: 400 }
    );
  }

  const params = new URLSearchParams({
    dogIds,
    offeringType,
    date,
    package: package_,
    dogOwnerId,
  });

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/offering/swimming/package-pricing?${params.toString()}`, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })
    );
  } catch (e) {
    console.error("api/offering/swimming/package-pricing proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to fetch swimming package pricing" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
