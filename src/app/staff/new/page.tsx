"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { createStaff } from "@/src/lib/staff/staff.api";

export default function StaffCreatePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const validationError = (() => {
    if (!firstName.trim()) return "กรุณากรอกชื่อ";
    if (firstName.length > 100) return "ชื่อสูงสุด 100 ตัวอักษร";
    if (!lastName.trim()) return "กรุณากรอกนามสกุล";
    if (lastName.length > 100) return "นามสกุลสูงสุด 100 ตัวอักษร";
    if (!username.trim()) return "กรุณากรอก username";
    if (username.length > 20) return "username สูงสุด 20 ตัวอักษร";
    if (password.length < 6 || password.length > 100) return "รหัสผ่านต้อง 6–100 ตัวอักษร";
    if (password !== confirmPassword) return "รหัสผ่านไม่ตรงกัน";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "รูปแบบอีเมลไม่ถูกต้อง";
    if (phone.length > 20) return "เบอร์โทรสูงสุด 20 ตัวอักษร";
    return null;
  })();

  const canSubmit =
    !loading &&
    !validationError &&
    firstName.trim() &&
    lastName.trim() &&
    username.trim() &&
    password.length >= 6 &&
    password.length <= 100 &&
    password === confirmPassword;

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="relative flex items-center justify-end py-6">
            <p className="absolute left-1/2 -translate-x-1/2 text-sm font-extrabold text-gray-900">เพิ่มพนักงาน</p>
          </div>
      <div className="w-full space-y-4">
        {/* <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-2xl bg-white ring-1 ring-black/10 px-3 py-2 text-sm font-semibold"
          >
            ← กลับ
          </button>
          <div className="text-sm font-extrabold text-gray-900">ลงทะเบียนพนักงาน</div>
          <div className="w-10" />
        </div> */}

        <div className="rounded-3xl bg-white ring-1 ring-black/10 p-5 space-y-3">
          {submitError && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
              {submitError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="text-xs font-bold text-black/60">ชื่อ <span className="text-red-600">*</span></div>
            <input
              value={firstName}
              onChange={(e) => { setFirstName(e.target.value); setSubmitError(null); }}
              maxLength={101}
              className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
              placeholder="โปรดระบุ"
            />
          </div>
            <div>
              <div className="text-xs font-bold text-black/60">นามสกุล <span className="text-red-600">*</span></div>
              <input
                value={lastName}
                onChange={(e) => { setLastName(e.target.value); setSubmitError(null); }}
                maxLength={101}
                className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
                placeholder="โปรดระบุ"
              />
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-black/60">username <span className="text-red-600">*</span></div>
            <input
              value={username}
              onChange={(e) => { setUsername(e.target.value); setSubmitError(null); }}
              maxLength={21}
              className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
              placeholder="โปรดระบุ"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-xs font-bold text-black/60">เบอร์โทร</div>
              <input
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setSubmitError(null); }}
                maxLength={21}
                className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
                placeholder="โปรดระบุ"
              />
            </div>
            <div>
              <div className="text-xs font-bold text-black/60">Role</div>
              <select value={role} onChange={(e) => setRole(e.target.value as "admin" | "staff")} className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none bg-white">
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-black/60">อีเมล</div>
            <input value={email} onChange={(e) => { setEmail(e.target.value); setSubmitError(null); }} className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none" placeholder="example@example.com" />
          </div>

          <div>
            <div className="text-xs font-bold text-black/60">รหัสผ่าน <span className="text-red-600">*</span></div>
            <div className="relative mt-1">
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={showPassword ? "text" : "password"}
                className="w-full rounded-2xl border border-black/10 px-3 py-3 pr-12 text-sm outline-none"
                placeholder="อย่างน้อย 6 ตัวอักษร"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-xl text-black/50 hover:bg-black/5 hover:text-black/70 transition"
                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                title={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-black/60">ยืนยันรหัสผ่าน <span className="text-red-600">*</span></div>
            <div className="relative mt-1">
              <input
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                type={showConfirmPassword ? "text" : "password"}
                className={`w-full rounded-2xl border px-3 py-3 pr-12 text-sm outline-none ${
                  passwordMismatch ? "border-red-300 bg-red-50/50" : "border-black/10"
                }`}
                placeholder="กรอกรหัสผ่านอีกครั้ง"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-xl text-black/50 hover:bg-black/5 hover:text-black/70 transition"
                aria-label={showConfirmPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                title={showConfirmPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
              >
                {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {passwordMismatch && (
              <p className="mt-1 text-xs text-red-600">รหัสผ่านไม่ตรงกัน กรุณากรอกให้ตรงกับช่องรหัสผ่าน</p>
            )}
          </div>

          <button
            type="button"
            disabled={!canSubmit}
            onClick={async () => {
              try {
                setLoading(true);
                setSubmitError(null);
                await createStaff({
                  firstName: firstName.trim(),
                  lastName: lastName.trim(),
                  username: username.trim(),
                  phoneNumber: phone.trim() || undefined,
                  email: email.trim() || undefined,
                  role,
                  password,
                });
                alert("ลงทะเบียนสำเร็จ");
                router.push("/staff");
              } catch (e: unknown) {
                setSubmitError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
              } finally {
                setLoading(false);
              }
            }}
            className={`mt-2 w-full rounded-2xl py-4 text-base font-extrabold text-white transition disabled:opacity-60 ${
              canSubmit ? "bg-[#F59E0B] active:scale-[0.99]" : "bg-gray-300 cursor-not-allowed"
            }`}
          >
            ลงทะเบียน
          </button>
        </div>
      </div>
    </main>
  );
}
