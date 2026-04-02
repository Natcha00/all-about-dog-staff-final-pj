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

  let body: { username?: string; password?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const username = body.username ?? "";
  const password = body.password ?? "";
  if (!username || !password) {
    return NextResponse.json(
      { error: "Missing username or password" },
      { status: 400 }
    );
  }

  const url = `${baseUrl}/staff/login`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }

    const accessToken = (data as { accessToken?: string }).accessToken;
    const refreshToken = (data as { refreshToken?: string }).refreshToken;

    if (!accessToken) {
      return NextResponse.json(
        { error: "Backend did not return accessToken" },
        { status: 502 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "Login successful",
    });

    response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    if (refreshToken) {
      response.cookies.set(REFRESH_TOKEN_COOKIE, refreshToken, {
        httpOnly: true,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });
    }

    return response;
  } catch (e) {
    console.error("api/auth/login proxy", e);
    return NextResponse.json(
      { error: "Failed to reach login service" },
      { status: 502 }
    );
  }
}
