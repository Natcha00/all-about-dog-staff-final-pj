import type { Staff } from "./staff.types";

/** Local-only samples aligned with `Staff` (backend shape). Not used by API routes. */
export const MOCK_STAFFS: Staff[] = [
  {
    id: 1,
    email: "admin1@example.com",
    firstName: "Admin",
    lastName: "One",
    phoneNumber: "0812345678",
    username: "admin1",
    role: "ADMIN",
  },
  {
    id: 2,
    email: "siri@example.com",
    firstName: "ซีรี",
    lastName: "สุขจอ",
    phoneNumber: "0991112222",
    username: "siri",
    role: "STAFF",
  },
];
