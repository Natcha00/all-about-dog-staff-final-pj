import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh } from "@/src/app/api/_lib/withAuthRefresh";
import { staffAdminUrl } from "@/src/app/api/_lib/staffAdminUrl";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Ctx) {
  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  try {
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(staffAdminUrl(`/offer-breed-pricing/${encodeURIComponent(id)}`), {
        headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      })
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Request failed", detail: message },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}

export async function PATCH(request: NextRequest, context: Ctx) {
  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(staffAdminUrl(`/offer-breed-pricing/${encodeURIComponent(id)}`), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(body),
        cache: "no-store",
      })
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Request failed", detail: message },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: Ctx) {
  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  try {
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(staffAdminUrl(`/offer-breed-pricing/${encodeURIComponent(id)}`), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      })
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Request failed", detail: message },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
