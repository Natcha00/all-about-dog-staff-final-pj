import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { withAuthRefresh, getBaseUrl } from "@/src/app/api/_lib/withAuthRefresh";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const code = (formData.get("code") ?? "").toString();
  const dogOwnerIdRaw = formData.get("dogOwnerId");
  const dogOwnerId = typeof dogOwnerIdRaw === "string" && dogOwnerIdRaw ? dogOwnerIdRaw : null;
  const file = formData.get("file");

  if (!code || !(file instanceof Blob)) {
    return NextResponse.json({ error: "Missing code or file in form data" }, { status: 400 });
  }

  const backendForm = new FormData();
  backendForm.append("code", code);
  if (dogOwnerId) backendForm.append("dogOwnerId", dogOwnerId);
  backendForm.append("file", file);

  try {
    const base = getBaseUrl();
    const cookieStore = await cookies();
    return withAuthRefresh(cookieStore, (accessToken) =>
      fetch(`${base}/reservation/slip/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        body: backendForm,
      })
    );
  } catch (e) {
    console.error("api/reservation/slip/upload proxy", e);
    const message = e instanceof Error ? e.message : "NEXT_BACKEND_API_URL is not set";
    return NextResponse.json(
      { error: message === "NEXT_BACKEND_API_URL is not set" ? message : "Failed to upload slip" },
      { status: message === "NEXT_BACKEND_API_URL is not set" ? 500 : 502 }
    );
  }
}
