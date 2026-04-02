"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, Eye, EyeOff, Lock } from "lucide-react";
import { useMemo, useState } from "react";

export default function ChangePasswordPage() {
  const router = useRouter();

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirmEye, setShowConfirmEye] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const error = useMemo(() => {
    if (!oldPassword || !newPassword || !confirmPassword) return "";
    if (oldPassword.length < 6 || oldPassword.length > 100) return "รหัสผ่านเดิมต้อง 6–100 ตัวอักษร";
    if (newPassword.length < 6 || newPassword.length > 100) return "รหัสผ่านใหม่ต้อง 6–100 ตัวอักษร";
    if (newPassword !== confirmPassword) return "รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน";
    if (oldPassword === newPassword) return "รหัสผ่านใหม่ต้องไม่เหมือนรหัสผ่านเดิม";
    return "";
  }, [oldPassword, newPassword, confirmPassword]);

  const canSubmit =
    oldPassword.length > 0 &&
    newPassword.length > 0 &&
    confirmPassword.length > 0 &&
    !error;

  const onSave = async () => {
    if (!canSubmit) return;
    setApiError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/profile/change-password", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      if (res.status === 204 || res.ok) {
        setShowConfirm(false);
        setLoading(false);
        alert("เปลี่ยนรหัสผ่านสำเร็จ");
        router.back();
        return;
      }
      const data = await res.json().catch(() => ({}));
      const msg =
        typeof data === "object" && data !== null && "error" in data
          ? String((data as { error: string }).error)
          : "เปลี่ยนรหัสผ่านไม่สำเร็จ";
      setApiError(msg);
    } catch (e) {
      setApiError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setLoading(false);
    }
  };

  const ORANGE = "#F2A245";

  return (
    <main className="min-h-dvh bg-[#eff5ff]">
      {/* Top bar */}
      <header className=" top-0 z-50 w-full bg-[#eff5ff]/80 backdrop-blur-md">
        <div className="h-[env(safe-area-inset-top)]" />
        <div className="page-shell flex flex-col items-center justify-center h-14 px-4">

          <p className="text-[15px] font-semibold text-black truncate">
            เปลี่ยนรหัสผ่าน
          </p>
          <p className="text-[12px] text-black/50 truncate">
            กรุณากรอกรหัสผ่านเดิมและตั้งรหัสผ่านใหม่
          </p>
        </div>
      </header>

      <section className="page-shell px-4 pb-10 pt-4">
        {/* Card */}
        <div className="rounded-3xl bg-white/80 backdrop-blur ring-1 ring-black/10 shadow-sm p-4">
          {apiError && (
            <div className="mb-3 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-[12px] text-red-700">
              {apiError}
            </div>
          )}
          <Field
            label="Old password"
            value={oldPassword}
            onChange={setOldPassword}
            placeholder="กรอกรหัสผ่านเดิม"
            show={showOld}
            onToggleShow={() => setShowOld((v) => !v)}
          />

          <div className="mt-3">
            <Field
              label="New password"
              value={newPassword}
              onChange={(v) => { setNewPassword(v); setApiError(null); }}
              placeholder="ตั้งรหัสผ่านใหม่ (6 ตัวอักษรขึ้นไป)"
              show={showNew}
              onToggleShow={() => setShowNew((v) => !v)}
            />
          </div>

          <div className="mt-3">
            <Field
              label="Confirm password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="ยืนยันรหัสผ่านใหม่"
              show={showConfirmEye}
              onToggleShow={() => setShowConfirmEye((v) => !v)}
            />
          </div>

          {/* Error */}
          {error ? (
            <p className="mt-3 text-[12px] text-red-600">{error}</p>
          ) : (
            <p className="mt-3 text-[12px] text-black/40">
              แนะนำ: ใช้ตัวอักษรพิมพ์ใหญ่/เล็ก + ตัวเลข เพื่อความปลอดภัย
            </p>
          )}

          {/* Actions */}
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="
                flex-1 h-12 rounded-2xl bg-white
                ring-1 ring-black/10 font-semibold
                hover:bg-black/[0.03] active:scale-[0.99] transition
              "
            >
              ยกเลิก
            </button>

            <button
              type="button"
              onClick={() => { setApiError(null); setShowConfirm(true); }}
              disabled={!canSubmit || loading}
              className={[
                "flex-1 h-12 rounded-2xl text-base font-extrabold text-white transition",
                canSubmit ? "bg-[#F2A245] text-white" : "bg-gray-200 text-gray-500",
              ].join(" ")}              >
              บันทึก
            </button>

          </div>
        </div>

  
      </section>
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
          onClick={() => !loading && setShowConfirm(false)}
        >
          <div
            className="w-full max-w-sm md:max-w-md rounded-3xl bg-white ring-1 ring-black/10 shadow-[0_20px_60px_rgba(0,0,0,0.25)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-black/5 bg-white/70">
              <p className="text-base font-extrabold text-black">ยืนยันการบันทึก</p>
              <p className="mt-1 text-sm text-black/55">ต้องการบันทึกรหัสผ่านใหม่ใช่ไหม</p>
              {apiError && <p className="mt-2 text-sm text-red-600">{apiError}</p>}
            </div>

            <div className="px-5 py-4">
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  className="flex-1 rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 disabled:opacity-50"
                  onClick={() => setShowConfirm(false)}
                  disabled={loading}
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  className="flex-1 rounded-2xl py-3 font-extrabold text-white disabled:opacity-70"
                  style={{ background: ORANGE }}
                  onClick={onSave}
                  disabled={loading}
                >
                  {loading ? "กำลังบันทึก..." : "ยืนยัน"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  show,
  onToggleShow,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  show: boolean;
  onToggleShow: () => void;
}) {
  return (
    <div className="rounded-2xl bg-white ring-1 ring-black/10 px-4 py-3">
      <p className="text-[12px] font-medium text-black/50">{label}</p>

      <div className="mt-2 flex items-center gap-2">
        <input
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="
            w-full bg-transparent outline-none
            text-[15px] text-black placeholder:text-black/30
          "
        />

        <button
          type="button"
          onClick={onToggleShow}
          className="
            inline-flex h-9 w-9 items-center justify-center rounded-full
            bg-white/70 ring-1 ring-black/10
            hover:bg-white active:scale-[0.98] transition
          "
          aria-label="สลับการแสดงรหัสผ่าน"
        >
          {show ? (
            <EyeOff className="h-4 w-4 text-black" />
          ) : (
            <Eye className="h-4 w-4 text-black" />
          )}
        </button>
      </div>
    </div>
  );
}
