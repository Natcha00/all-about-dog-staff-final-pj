import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code") ?? "";
    if (!code) {
      return NextResponse.json({ error: "Missing code parameter" }, { status: 400 });
    }
    const dogOwnerId = request.nextUrl.searchParams.get("dogOwnerId") ?? "";
    const searchParams = new URLSearchParams({ code });
    if (dogOwnerId) searchParams.set("dogOwnerId", dogOwnerId);

    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/reservation/detail?${searchParams.toString()}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })
    );
  } catch (e) {
    console.error("api/reservation/detail proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to fetch reservation detail" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
