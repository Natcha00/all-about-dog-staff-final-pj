import { NextRequest, NextResponse } from "next/server";

const ACCESS_TOKEN_COOKIE = "accessToken";
const REFRESH_TOKEN_COOKIE = "refreshToken";

export async function POST(request: NextRequest) {
  const baseUrl = process.env.NEXT_BACKEND_API_URL?.replace(/\/$/, "") ?? "";
  if (!baseUrl) {
    return NextResponse.json(
      { error: "NEXT_BACKEND_API_URL is not set" },
      { status: 500 }
    );
  }

  let body: { refreshToken?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const refreshToken = body.refreshToken ?? "";
  if (!refreshToken) {
    return NextResponse.json(
      { error: "Missing refreshToken" },
      { status: 400 }
    );
  }

  const url = `${baseUrl}/staff/refresh-token`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({ refreshToken }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // backend น่าจะส่ง message ที่พร้อมใช้ เช่น "Invalid refresh token for staff or admin"
      return NextResponse.json(data, { status: res.status });
    }

    const accessToken = (data as { accessToken?: string }).accessToken;
    const newRefreshToken = (data as { refreshToken?: string }).refreshToken;

    if (!accessToken) {
      return NextResponse.json(
        { error: "Backend did not return accessToken" },
        { status: 502 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "Refresh successful",
    });

    response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    if (newRefreshToken) {
      response.cookies.set(REFRESH_TOKEN_COOKIE, newRefreshToken, {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });
    }

    return response;
  } catch (e) {
    console.error("api/auth/refresh-token proxy", e);
    return NextResponse.json(
      { error: "Failed to reach refresh-token service" },
      { status: 502 }
    );
  }
}

