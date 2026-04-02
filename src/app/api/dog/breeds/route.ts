import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export type BreedItem = {
  id: number;
  nameTh: string;
  nameEng: string;
  size: "small" | "large";
};

export async function GET() {
  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/dog/breeds`, {
        headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      })
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? "NEXT_BACKEND_API_URL is not set" : "Breeds fetch failed", detail: message },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
