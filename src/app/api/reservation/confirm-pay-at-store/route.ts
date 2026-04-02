import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function POST(request: NextRequest) {
  let body: { code?: string; dogOwnerId?: number } = {};
  try {
    body = await request.json();
  } catch {
    // ignore
  }
  const code = body.code ?? "";
  const dogOwnerId = body.dogOwnerId;
  if (!code || dogOwnerId == null) {
    return NextResponse.json({ error: "Missing code or dogOwnerId in body" }, { status: 400 });
  }

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/reservation/confirm-pay-at-store`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        body: JSON.stringify({ code, dogOwnerId }),
      })
    );
  } catch (e) {
    console.error("api/reservation/confirm-pay-at-store proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      {
        error:
          message === "NEXT_BACKEND_API_URL is not set"
            ? message
            : "Failed to confirm pay at store / check-in",
      },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
