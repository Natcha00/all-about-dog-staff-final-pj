import type {
  Staff,
  CreateStaffPayload,
  UpdateStaffProfilePayload,
  ChangeStaffPasswordPayload,
} from "./staff.types";

async function handleRes<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : res.status === 404
          ? "Staff not found"
          : "Request failed";
    throw new Error(msg);
  }
  return data as T;
}

/** GET /staff/all (via /api/staff/all). Cookie auth. */
export async function fetchStaffList(_q?: string): Promise<Staff[]> {
  const res = await fetch("/api/staff/all", { credentials: "include", cache: "no-store" });
  const list = await handleRes<Staff[]>(res);
  return Array.isArray(list) ? list : [];
}

/** GET /staff/profile/:id (via /api/staff/profile/[id]). */
export async function fetchStaffById(id: string): Promise<Staff | null> {
  const res = await fetch(`/api/staff/profile/${encodeURIComponent(id)}`, {
    credentials: "include",
    cache: "no-store",
  });
  if (res.status === 404) return null;
  return handleRes<Staff>(res);
}

/** PUT /staff/profile/:id – partial update. Password optional (min 6, max 100). */
export async function updateStaffProfile(
  id: string,
  payload: UpdateStaffProfilePayload
): Promise<Staff> {
  const res = await fetch(`/api/staff/profile/${encodeURIComponent(id)}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  await handleRes<{ id: number }>(res);
  const updated = await fetchStaffById(id);
  if (!updated) throw new Error("Staff not found");
  return updated;
}

/** Change password via PUT /staff/profile/:id with { password }. */
export async function changeStaffPassword(
  id: string,
  payload: ChangeStaffPasswordPayload
): Promise<void> {
  const res = await fetch(`/api/staff/profile/${encodeURIComponent(id)}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: payload.newPassword }),
  });
  await handleRes<{ id: number }>(res);
}

/** DELETE /staff/profile/:id. */
export async function deleteStaff(id: string): Promise<void> {
  const res = await fetch(`/api/staff/profile/${encodeURIComponent(id)}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (res.status === 404) {
    const data = await res.json().catch(() => null);
    const msg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Staff not found";
    throw new Error(msg);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const msg =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : "Delete failed";
    throw new Error(msg);
  }
}

/**
 * POST /staff/createStaff (via /api/staff/createStaff).
 * Returns { id: number }. Throws on 400 (username/email exists, validation).
 */
export async function createStaff(payload: CreateStaffPayload): Promise<{ id: number }> {
  const res = await fetch("/api/staff/createStaff", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      username: payload.username.trim(),
      password: payload.password,
      role: payload.role,
      ...(payload.email?.trim() ? { email: payload.email.trim() } : {}),
      ...(payload.phoneNumber?.trim() ? { phoneNumber: payload.phoneNumber.trim() } : {}),
    }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    const msg = parseCreateError(data, res.status);
    throw new Error(msg);
  }

  const id = typeof data === "object" && data !== null && typeof (data as { id?: number }).id === "number"
    ? (data as { id: number }).id
    : 0;
  return { id };
}

function parseCreateError(data: unknown, status: number): string {
  if (status === 400 && typeof data === "object" && data !== null) {
    const o = data as Record<string, unknown>;
    if (typeof o.message === "string") return o.message;
    if (typeof o.error === "string") return o.error;
    if (Array.isArray(o.message)) return (o.message as string[]).join(", ");
  }
  return "ไม่สามารถสร้างพนักงานได้ กรุณาตรวจสอบข้อมูล";
}
