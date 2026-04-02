import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function GET() {
  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    const nextRes = await withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/staff/all`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      })
    );
    if (nextRes.status !== 200) return nextRes;
    const data = await nextRes.json();
    const out = NextResponse.json(Array.isArray(data) ? data : []);
    nextRes.headers.getSetCookie?.().forEach((c) => out.headers.append("Set-Cookie", c));
    return out;
  } catch (e) {
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to reach staff service" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
