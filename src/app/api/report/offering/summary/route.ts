import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getBaseUrl, withAuthRefreshRaw } from "@/src/app/api/_lib/withAuthRefresh";

const ACCESS_TOKEN_COOKIE = "accessToken";
const REFRESH_TOKEN_COOKIE = "refreshToken";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const start = searchParams.get("start")?.trim();
  const end = searchParams.get("end")?.trim();
  const offeringType = searchParams.get("offeringType")?.trim();

  if (!start || !end) {
    return NextResponse.json(
      { error: "start and end (date or ISO 8601) are required" },
      { status: 400 }
    );
  }
  if (offeringType !== "boarding" && offeringType !== "swimming") {
    return NextResponse.json(
      { error: "offeringType must be boarding or swimming" },
      { status: 400 }
    );
  }

  let base: string;
  try {
    base = getBaseUrl();
  } catch (e) {
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const qs = new URLSearchParams({ start, end, offeringType }).toString();
  const url = `${base}/report/offering/summary?${qs}`;
  const cookieStore = await cookies();

  const { response, cookies: newCookies } = await withAuthRefreshRaw(cookieStore, (accessToken) =>
    fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    })
  );

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: response.statusText }));
    return NextResponse.json(err, { status: response.status });
  }

  const buffer = await response.arrayBuffer();
  const headers = new Headers();
  const ct = response.headers.get("Content-Type");
  if (ct) headers.set("Content-Type", ct);
  const cd = response.headers.get("Content-Disposition");
  if (cd) headers.set("Content-Disposition", cd);

  const nextRes = new NextResponse(buffer, { status: response.status, headers });

  if (newCookies) {
    nextRes.cookies.set(ACCESS_TOKEN_COOKIE, newCookies.accessToken, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7,
    });
    nextRes.cookies.set(REFRESH_TOKEN_COOKIE, newCookies.refreshToken, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return nextRes;
}
