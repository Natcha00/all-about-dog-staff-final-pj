import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getBaseUrl, withAuthRefresh } from "@/src/app/api/_lib/withAuthRefresh";

export async function GET(request: NextRequest) {
  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();

    const searchParams = request.nextUrl.searchParams;
    const qs = Array.from(searchParams.entries())
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");

    const url = `${base}/report/dashboard${qs ? `?${qs}` : ""}`;

    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(url, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      {
        error:
          message === "NEXT_BACKEND_API_URL is not set"
            ? message
            : "Failed to load report dashboard",
      },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}

