import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function GET(request: NextRequest) {
  try {
    const dogOwnerId = request.nextUrl.searchParams.get("dogOwnerId");
    if (!dogOwnerId) {
      return NextResponse.json(
        { error: "Missing required param: dogOwnerId" },
        { status: 400 }
      );
    }
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/dog?dogOwnerId=${encodeURIComponent(dogOwnerId)}`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      })
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? "NEXT_BACKEND_API_URL is not set" : "Dog list fetch failed", detail: message },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
