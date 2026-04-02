import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const ACCESS_TOKEN_COOKIE = "accessToken";
const REFRESH_TOKEN_COOKIE = "refreshToken";

const COOKIE_OPTIONS = {
  httpOnly: true,
  path: "/" as const,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 60 * 60 * 24 * 30,
};

const ACCESS_TOKEN_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function getBaseUrl(): string {
  const url = process.env.NEXT_BACKEND_API_URL;
  if (!url) throw new Error("NEXT_BACKEND_API_URL is not set");
  return url.replace(/\/$/, "");
}

async function responseToNextResponse(res: Response): Promise<NextResponse> {
  const status = res.status;
  const contentType = res.headers.get("content-type") ?? "application/json";
  const text = await res.text();

  if (status === 204 || status === 205) {
    return new NextResponse(null, { status });
  }

  try {
    const data = text ? JSON.parse(text) : {};
    return NextResponse.json(data, { status });
  } catch {
    return new NextResponse(text, {
      status,
      headers: { "Content-Type": contentType },
    });
  }
}

export type CookieStore = Awaited<ReturnType<typeof cookies>>;

/**
 * Call a backend request with accessToken. On 401, tries staff refresh-token then retries once.
 * Returns NextResponse. If refresh fails, returns 401 so client can redirect to login.
 */
export async function withAuthRefresh(
  cookieStore: CookieStore,
  makeRequest: (accessToken: string) => Promise<Response>
): Promise<NextResponse> {
  let accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken?.trim()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let res = await makeRequest(accessToken);

  if (res.status !== 401) {
    return responseToNextResponse(res);
  }

  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken?.trim()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const base = getBaseUrl();
  let refreshRes: Response;
  try {
    refreshRes = await fetch(`${base}/staff/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { error: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้", detail: message },
      { status: 502 }
    );
  }

  const refreshText = await refreshRes.text();
  let refreshData: { accessToken?: string; refreshToken?: string; message?: string; error?: string } = {};
  try {
    refreshData = refreshText ? JSON.parse(refreshText) : {};
  } catch {
    // ignore
  }
  const newAccessToken = refreshData.accessToken;
  const newRefreshToken = refreshData.refreshToken ?? refreshToken;

  if (!refreshRes.ok || !newAccessToken) {
    return NextResponse.json(
      { error: refreshData.message ?? refreshData.error ?? "Unauthorized" },
      { status: 401 }
    );
  }

  res = await makeRequest(newAccessToken);
  const nextRes = await responseToNextResponse(res);
  nextRes.cookies.set(ACCESS_TOKEN_COOKIE, newAccessToken, {
    ...COOKIE_OPTIONS,
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  nextRes.cookies.set(REFRESH_TOKEN_COOKIE, newRefreshToken, COOKIE_OPTIONS);
  return nextRes;
}

/**
 * Same as withAuthRefresh but returns the raw Response so the caller can forward
 * non-JSON responses (e.g. CSV download). If refresh happened, returns cookies to set.
 */
export async function withAuthRefreshRaw(
  cookieStore: CookieStore,
  makeRequest: (accessToken: string) => Promise<Response>
): Promise<{
  response: Response;
  cookies?: { accessToken: string; refreshToken: string };
}> {
  let accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken?.trim()) {
    return {
      response: new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    };
  }

  let res = await makeRequest(accessToken);

  if (res.status !== 401) {
    return { response: res };
  }

  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken?.trim()) {
    return {
      response: new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    };
  }

  const base = getBaseUrl();
  let refreshRes: Response;
  try {
    refreshRes = await fetch(`${base}/staff/refresh-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return {
      response: new Response(
        JSON.stringify({ error: "ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้", detail: message }),
        { status: 502, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  const refreshText = await refreshRes.text();
  let refreshData: { accessToken?: string; refreshToken?: string; message?: string; error?: string } = {};
  try {
    refreshData = refreshText ? JSON.parse(refreshText) : {};
  } catch {
    // ignore
  }
  const newAccessToken = refreshData.accessToken;
  const newRefreshToken = refreshData.refreshToken ?? refreshToken;

  if (!refreshRes.ok || !newAccessToken) {
    return {
      response: new Response(
        JSON.stringify({
          error: refreshData.message ?? refreshData.error ?? "Unauthorized",
        }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      ),
    };
  }

  res = await makeRequest(newAccessToken);
  return {
    response: res,
    cookies: { accessToken: newAccessToken, refreshToken: newRefreshToken },
  };
}

export { getBaseUrl, responseToNextResponse };
