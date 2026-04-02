import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function POST(request: NextRequest) {
  let body: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumber?: string;
    address?: string;
    profilePictureUrl?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const payload: Record<string, string> = {
    firstName: body.firstName ?? "",
    lastName: body.lastName ?? "",
    phoneNumber: body.phoneNumber ?? "",
  };
  if (body.address != null && String(body.address).trim() !== "") {
    payload.address = String(body.address).trim();
  }
  if (body.email != null && String(body.email).trim() !== "") {
    payload.email = String(body.email).trim();
  }
  if (body.profilePictureUrl != null && String(body.profilePictureUrl).trim() !== "") {
    payload.profilePictureUrl = String(body.profilePictureUrl).trim();
  }

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/dog-owner/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
        body: JSON.stringify(payload),
      })
    );
  } catch (e) {
    console.error("api/dog-owner/create proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to reach dog-owner service" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
