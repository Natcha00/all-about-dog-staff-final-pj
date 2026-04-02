"use client";

import { useRouter } from "next/navigation";
import { LogOut, KeyRound } from "lucide-react";
import { useState, useEffect } from "react";

type StaffProfile = {
  id: number;
  email: string | null;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  username: string;
  role: string;
};

function displayName(p: StaffProfile): string {
  const parts = [p.firstName, p.lastName].filter(Boolean);
  return parts.length ? parts.join(" ").trim() : p.username;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/profile", { credentials: "include", cache: "no-store" })
      .then((res) => {
        if (res.status === 401) {
          router.replace("/login");
          return null;
        }
        if (!res.ok) return res.json().then((d) => Promise.reject(new Error((d?.error as string) || "โหลดไม่สำเร็จ")));
        return res.json();
      })
      .then((data) => {
        if (!cancelled && data) setProfile(data as StaffProfile);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "โหลดโปรไฟล์ไม่สำเร็จ");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [router]);

  const [showConfirm, setShowConfirm] = useState(false);
  const ORANGE = "#F2A245";
  
  const [showLogout, setShowLogout] = useState(false);
  const doLogout = async () => {
    setShowLogout(false);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      router.push("/login");
    }
  };


  return (
    <main className="min-h-dvh bg-[#eff5ff]">
      <header className="top-0 z-50 w-full bg-[#eff5ff]/90 backdrop-blur-md border-b border-black/5">
        <div className="h-[env(safe-area-inset-top)]" />
        <div className="py-4 text-center">
          <h1 className="text-xl font-extrabold text-gray-900">โปรไฟล์</h1>
          <p className="text-xs text-gray-500 mt-0.5">จัดการข้อมูลบัญชีผู้ใช้</p>
        </div>
      </header>

      <section className="page-shell px-5 pt-8 pb-16">
        {loading ? (
          <div className="rounded-2xl bg-white/90 shadow-sm ring-1 ring-black/5 p-10 text-center text-sm text-black/50">
            กำลังโหลด...
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-white/90 shadow-sm ring-1 ring-black/5 p-6 text-center text-sm text-red-600">
            {error}
          </div>
        ) : profile ? (
        <div className="space-y-6">
          {/* Hero: name + username + role in one card */}
          <div className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
            <div className="px-5 pt-6 pb-5 flex flex-col items-center">
              <h2 className="text-lg font-bold text-gray-900 tracking-tight">
                {displayName(profile)}
              </h2>
              <p className="mt-1 text-sm text-black/50">{profile.username}</p>
              <span className="mt-3 inline-block rounded-full bg-black/6 px-3 py-1 text-xs font-semibold text-black/70">
                {profile.role === "admin" ? "Admin" : "Staff"}
              </span>
            </div>
          </div>

          {/* Optional: email & phone — compact list */}
          {((profile.email ?? "").trim() || (profile.phoneNumber ?? "").trim()) ? (
            <div className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
              <div className="px-5 py-4">
                <p className="text-xs font-medium text-black/40 uppercase tracking-wide">ข้อมูลติดต่อ</p>
                <dl className="mt-3 space-y-2.5">
                  {(profile.email ?? "").trim() ? (
                    <div>
                      <dt className="text-[11px] text-black/40">อีเมล</dt>
                      <dd className="text-sm font-medium text-gray-900 mt-0.5">{profile.email}</dd>
                    </div>
                  ) : null}
                  {(profile.phoneNumber ?? "").trim() ? (
                    <div>
                      <dt className="text-[11px] text-black/40">เบอร์โทร</dt>
                      <dd className="text-sm font-medium text-gray-900 mt-0.5">{profile.phoneNumber}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            </div>
          ) : null}

          {/* Actions — more spacing */}
          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={() => router.push("/profile/change-password")}
              className="
                w-full h-12 rounded-2xl
                bg-white text-gray-800
                shadow-sm ring-1 ring-black/10
                hover:bg-gray-50 active:scale-[0.99]
                transition
                flex items-center justify-center gap-2.5
                font-semibold text-[15px]
              "
            >
              <KeyRound className="h-5 w-5 text-black/60" />
              เปลี่ยนรหัสผ่าน
            </button>

            <button
              type="button"
              onClick={() => setShowConfirm(true)}
              className="
                w-full h-12 rounded-2xl
                bg-black/[0.04] text-gray-700
                ring-1 ring-black/10
                hover:bg-black/[0.06] active:scale-[0.99]
                transition
                flex items-center justify-center gap-2.5
                font-semibold text-[15px]
              "
            >
              <LogOut className="h-5 w-5 text-black/50" />
              ออกจากระบบ
            </button>
          </div>
        </div>
        ) : null}
      </section>
      {showConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-sm p-4"
          onClick={() => setShowConfirm(false)}
        >
          <div
            className="w-full max-w-sm md:max-w-md rounded-3xl bg-white ring-1 ring-black/10 shadow-[0_20px_60px_rgba(0,0,0,0.25)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-black/5 bg-white/70">
              <p className="text-base font-extrabold text-black">ยืนยันการออกจากระบบ</p>
              <p className="mt-1 text-sm text-black/55">ต้องการออกจากระบบใช่ไหม</p>
            </div>

            <div className="px-5 py-4">
              <div className="mt-3 flex gap-3">
                <button
                  type="button"
                  className="flex-1 rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70"
                  onClick={() => setShowConfirm(false)}
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  className="flex-1 rounded-2xl py-3 font-extrabold text-white"
                  style={{ background: ORANGE }}
                  onClick={doLogout}                >
                  ยืนยัน
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
