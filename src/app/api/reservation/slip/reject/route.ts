import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function POST(request: NextRequest) {
  let body: { code?: string; dogOwnerId?: number; reason?: string } = {};
  try {
    body = await request.json();
  } catch {
    // ignore
  }
  const code = body.code ?? "";
  const reason = body.reason ?? "";
  if (!code || !reason) {
    return NextResponse.json({ error: "Missing code or reason in body" }, { status: 400 });
  }

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/reservation/slip/reject`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        body: JSON.stringify({
          code,
          reason,
          ...(typeof body.dogOwnerId === "number" ? { dogOwnerId: body.dogOwnerId } : {}),
        }),
      })
    );
  } catch (e) {
    console.error("api/reservation/slip/reject proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to reject slip" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
