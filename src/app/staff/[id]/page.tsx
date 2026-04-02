"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { changeStaffPassword, fetchStaffById, updateStaffProfile } from "@/src/lib/staff/staff.api";
import type { Staff } from "@/src/lib/staff/staff.types";
import { staffDisplayName } from "@/src/lib/staff/staff.types";
import PageLoading from "@/src/components/ui/PageLoading";

/* =========================
   Poikai Confirm Modal
========================= */
function ConfirmModal({
  open,
  title,
  description,
  confirmText = "ยืนยัน",
  cancelText = "ยกเลิก",
  tone = "warning", // "warning" | "danger"
  onClose,
  onConfirm,
  children,
}: {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: "warning" | "danger";
  onClose: () => void;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const confirmCls =
    tone === "danger"
      ? "bg-red-600 text-white"
      : "bg-[#F2A245] text-white"; // warning/orange

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm md:max-w-md rounded-3xl bg-white ring-1 ring-black/10 shadow-[0_20px_60px_rgba(0,0,0,0.25)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-black/5 bg-white/70">
          <p className="text-base font-extrabold text-gray-900">{title}</p>
          {description ? <p className="mt-1 text-sm text-black/55">{description}</p> : null}
        </div>

        <div className="px-5 py-4">
          {children ? (
            <div className="rounded-2xl bg-[#FFF7EA]/60 ring-1 ring-black/5 p-4">{children}</div>
          ) : null}

          <div className="mt-4 flex gap-3">
            <button
              type="button"
              className="flex-1 rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 active:scale-[0.99] transition"
              onClick={onClose}
            >
              {cancelText}
            </button>

            <button
              type="button"
              className={[
                "flex-1 rounded-2xl py-3 font-extrabold active:scale-[0.99] transition",
                confirmCls,
              ].join(" ")}
              onClick={() => {
                onClose();
                onConfirm();
              }}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StaffEditPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id ? decodeURIComponent(params.id) : "";

  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");

  const [newPassword, setNewPassword] = useState("");

  // confirm states
  const [openSaveConfirm, setOpenSaveConfirm] = useState(false);
  const [openPwConfirm, setOpenPwConfirm] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const s = await fetchStaffById(id);
      setStaff(s ?? null);
      if (s) {
        setFirstName(s.firstName ?? "");
        setLastName(s.lastName ?? "");
        setPhone(s.phoneNumber ?? "");
        setEmail(s.email ?? "");
        setRole((s.role === "admin" ? "admin" : "staff") as "admin" | "staff");
      }
      setLoading(false);
    })();
  }, [id]);

  const isProfileDirty = useMemo(() => {
    if (!staff) return false;
    const a = (x?: string | null) => (x ?? "").trim();
    return (
      a(firstName) !== a(staff.firstName) ||
      a(lastName) !== a(staff.lastName) ||
      a(phone) !== a(staff.phoneNumber) ||
      a(email) !== a(staff.email) ||
      role !== (staff.role === "admin" ? "admin" : "staff")
    );
  }, [staff, firstName, lastName, phone, email, role]);

  const canSaveProfile = !!staff && isProfileDirty;

  const canChangePassword = newPassword.trim().length >= 6;

  if (loading) {
    return <PageLoading message="กำลังโหลด..." />;
  }
  if (!staff) {
    return (
      <main className="min-h-screen bg-[#F7F9FC] px-4 py-6">
        <button
          className="rounded-2xl bg-white ring-1 ring-black/10 px-3 py-2 text-sm font-semibold"
          onClick={() => router.push("/staff")}
          type="button"
        >
          ← กลับ
        </button>
        <div className="mt-4 rounded-3xl bg-white ring-1 ring-black/10 p-4 text-sm text-black/60">
          ไม่พบพนักงาน
        </div>
      </main>
    );
  }

  const doSaveProfile = async () => {
    try {
      const updated = await updateStaffProfile(id, {
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        phoneNumber: phone.trim() || null,
        email: email.trim() || null,
        role,
      });
      setStaff(updated);
      setOpenSaveConfirm(false);
      alert("บันทึกข้อมูลสำเร็จ");
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    }
  };

  const doChangePassword = async () => {
    try {
      await changeStaffPassword(id, { newPassword });
      setNewPassword("");
      setOpenPwConfirm(false);
      alert("เปลี่ยนรหัสผ่านสำเร็จ");
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        {/* profile */}
        <div className="relative flex items-center justify-end py-4">
            <p className="absolute left-1/2 -translate-x-1/2 text-sm font-extrabold text-gray-900">แก้ไขข้อมูล</p>
          </div>
        <div className="rounded-3xl bg-white ring-1 ring-black/10 p-5 space-y-3 ">
          <div className="text-[15px] font-extrabold text-gray-900 ">{staffDisplayName(staff)}</div>
          <div className="text-xs text-black/50">@{staff.username}</div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-xs font-bold text-black/60">ชื่อ</div>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
                placeholder="ชื่อ"
              />
            </div>
            <div>
              <div className="text-xs font-bold text-black/60">นามสกุล</div>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
                placeholder="นามสกุล"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-black/60">เบอร์โทร</div>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
            />
          </div>

          <div>
            <div className="text-xs font-bold text-black/60">Role</div>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as "admin" | "staff")}
              className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none bg-white"
            >
              <option value="staff">Staff</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div>
            <div className="text-xs font-bold text-black/60">อีเมล</div>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
            />
          </div>

          <button
            type="button"
            disabled={!canSaveProfile}
            onClick={() => setOpenSaveConfirm(true)}
            className={[
              "mt-1 w-full rounded-2xl py-4 text-base font-extrabold text-white transition",
              canSaveProfile ? "bg-[#399199] active:scale-[0.99]" : "bg-gray-200 cursor-not-allowed",
            ].join(" ")}
          >
            บันทึกข้อมูล
          </button>

          {!canSaveProfile ? (
            <p className="text-xs text-black/40">* แก้ไขข้อมูลก่อน จึงจะบันทึกได้</p>
          ) : null}
        </div>

        {/* password */}
        <div className="rounded-3xl bg-white ring-1 ring-black/10 p-5 space-y-3">
          <div className="text-sm font-extrabold text-gray-900">เปลี่ยนรหัสผ่าน</div>
          <input
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            type="password"
            placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
            className="w-full rounded-2xl border border-black/10 px-3 py-3 text-sm outline-none"
          />

          <button
            type="button"
            disabled={!canChangePassword}
            onClick={() => setOpenPwConfirm(true)}
            className={[
              "w-full rounded-2xl py-4 text-base font-extrabold transition text-white ",
              canChangePassword ? "bg-[#F2A245] text-white" : "bg-gray-200 text-gray-500",
            ].join(" ")}
          >
            เปลี่ยนรหัสผ่าน
          </button>
        </div>

        <button
          type="button"
          onClick={() => router.push("/staff")}
          className="w-full rounded-2xl bg-white ring-1 ring-black/10 py-4 text-base font-extrabold text-black/80"
        >
          กลับหน้ารายชื่อ
        </button>
      </div>

      {/* ✅ Confirm: Save profile */}
      <ConfirmModal
        open={openSaveConfirm}
        title="ยืนยันการบันทึกข้อมูล"
        description="ตรวจสอบข้อมูลให้ถูกต้องก่อนบันทึก"
        confirmText="บันทึก"
        onClose={() => setOpenSaveConfirm(false)}
        onConfirm={doSaveProfile}
      >
        <div className="space-y-2 text-sm text-black/70">
          <div className="flex items-center justify-between">
            <span>ชื่อ</span>
            <span className="font-semibold text-black/90">{firstName || "-"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>นามสกุล</span>
            <span className="font-semibold text-black/90">{lastName || "-"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>เบอร์โทร</span>
            <span className="font-semibold text-black/90">{phone || "-"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>อีเมล</span>
            <span className="font-semibold text-black/90">{email || "-"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Role</span>
            <span className="font-semibold text-black/90">{role}</span>
          </div>
        </div>
      </ConfirmModal>

      {/* ✅ Confirm: Change password */}
      <ConfirmModal
        open={openPwConfirm}
        title="ยืนยันการเปลี่ยนรหัสผ่าน"
        description="การเปลี่ยนรหัสผ่านจะมีผลทันที"
        confirmText="เปลี่ยนรหัสผ่าน"
        tone="warning"
        onClose={() => setOpenPwConfirm(false)}
        onConfirm={doChangePassword}
      >
        <div className="text-sm text-black/70">
          เปลี่ยนรหัสผ่านของ <span className="font-extrabold text-black/90">{staff.username}</span>
        </div>
      </ConfirmModal>
    </main>
  );
}
