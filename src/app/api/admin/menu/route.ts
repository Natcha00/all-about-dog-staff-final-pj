import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function GET() {
  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/staff/admin/menu`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      })
    ).then(async (nextRes) => {
      if (nextRes.status !== 200) return nextRes;
      const data = await nextRes.json();
      const showAdminMenu = typeof data === "boolean" ? data : false;
      const out = NextResponse.json(showAdminMenu);
      nextRes.headers.getSetCookie?.().forEach((c) => out.headers.append("Set-Cookie", c));
      return out;
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to reach admin menu service" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
