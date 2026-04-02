export type StaffRole = "admin" | "staff";

/** Matches backend GET /staff/all and GET /staff/profile/:id */
export type Staff = {
  id: number;
  email: string | null;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  username: string;
  role: string;
};

/** Display name for UI */
export function staffDisplayName(s: Staff): string {
  const parts = [s.firstName, s.lastName].filter(Boolean);
  return parts.length ? parts.join(" ").trim() : s.username;
}

export type CreateStaffPayload = {
  firstName: string;
  lastName: string;
  username: string;
  password: string;
  role: StaffRole;
  email?: string | null;
  phoneNumber?: string | null;
};

/** Partial update for PUT /staff/profile/:id */
export type UpdateStaffProfilePayload = {
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phoneNumber?: string | null;
  username?: string;
  password?: string;
  role?: StaffRole;
};

export type ChangeStaffPasswordPayload = {
  newPassword: string;
};
