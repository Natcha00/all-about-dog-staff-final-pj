import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

type SelectPaymentBody = {
  code?: string;
  method?: "slip" | "cash";
  dogOwnerId?: number;
};

export async function POST(request: NextRequest) {
  let body: SelectPaymentBody = {};
  try {
    body = await request.json();
  } catch {
    // ignore
  }

  const code = body.code ?? "";
  const method = body.method;
  if (!code || (method !== "slip" && method !== "cash")) {
    return NextResponse.json({ error: "Missing or invalid code/method in body" }, { status: 400 });
  }

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/reservation/payment/select`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        body: JSON.stringify({
          code,
          method,
          ...(typeof body.dogOwnerId === "number" ? { dogOwnerId: body.dogOwnerId } : {}),
        }),
      })
    );
  } catch (e) {
    console.error("api/reservation/payment/select proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to select payment method" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
