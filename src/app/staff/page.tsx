"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchStaffList, deleteStaff } from "@/src/lib/staff/staff.api";
import type { Staff } from "@/src/lib/staff/staff.types";
import { staffDisplayName } from "@/src/lib/staff/staff.types";
import { Plus, Search, MoreVertical, Pencil, Trash2 } from "lucide-react";
import PageLoading from "@/src/components/ui/PageLoading";

function Chip({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex rounded-full bg-black/[0.04] px-2.5 py-1 text-[11px] font-bold text-black/65">{children}</span>;
}

export default function StaffManagePage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const reload = () => {
    setLoading(true);
    fetchStaffList()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    reload();
  }, []);

  const filtered = useMemo(() => {
    const kw = (q ?? "").trim().toLowerCase();
    if (!kw) return items;
    return items.filter(
      (s) =>
        staffDisplayName(s).toLowerCase().includes(kw) ||
        (s.username ?? "").toLowerCase().includes(kw) ||
        (s.email ?? "").toLowerCase().includes(kw) ||
        (s.phoneNumber ?? "").toLowerCase().includes(kw)
    );
  }, [items, q]);

  const countText = useMemo(
    () => (loading ? "กำลังโหลด..." : `ทั้งหมด ${filtered.length} คน`),
    [filtered.length, loading]
  );

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-gray-900">จัดการพนักงาน</h1>
          <p className="mt-1 text-xs text-black/50">เพิ่ม/แก้ไขข้อมูล • เปลี่ยนรหัสผ่าน</p>
        </div>

        {/* search + add */}
        <div className="rounded-3xl bg-white ring-1 ring-black/10 p-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 rounded-2xl bg-black/[0.03] ring-1 ring-black/5 px-3 py-2">
              <Search className="h-4 w-4 text-black/40" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ค้นหาพนักงาน"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => router.push("/staff/new")}
              className="rounded-2xl bg-[#F59E0B] px-3 py-2 text-sm font-extrabold text-white inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              เพิ่มพนักงาน
            </button>
          </div>

          <div className="mt-2 text-xs text-black/45">{countText}</div>
        </div>

        {/* list */}
        <div className="space-y-3">
          {loading ? (
            <PageLoading fullScreen={false} message="กำลังโหลด..." />
          ) : items.length === 0 ? (
            <div className="rounded-3xl bg-white ring-1 ring-black/10 p-4 text-sm text-black/60">ไม่พบพนักงาน</div>
          ) : (
            filtered.map((s) => (
              <div key={s.id} className="relative rounded-3xl bg-white ring-1 ring-black/10 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[15px] font-extrabold text-gray-900 truncate">{staffDisplayName(s)}</div>
                    <div className="mt-1 text-xs text-black/55">
                      @{s.username} • {s.email ?? "-"} • {s.phoneNumber ?? "-"}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Chip>{s.role === "admin" ? "Admin" : "Staff"}</Chip>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setOpenMenuId((v) => (v === String(s.id) ? null : String(s.id)))}
                    className="grid h-9 w-9 place-items-center rounded-2xl bg-black/[0.03] ring-1 ring-black/5 active:scale-95 transition"
                    aria-label="menu"
                  >
                    <MoreVertical className="h-5 w-5 text-black/55" />
                  </button>
                </div>

                {openMenuId === String(s.id) ? (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => router.push(`/staff/${s.id}`)}
                      className="rounded-2xl bg-white py-3 font-extrabold text-gray-900 ring-1 ring-black/10 hover:bg-black/5 inline-flex items-center justify-center gap-2"
                    >
                      <Pencil className="h-4 w-4 text-black/60" />
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = confirm(`ลบพนักงาน ${staffDisplayName(s)}?`);
                        if (!ok) return;
                        await deleteStaff(String(s.id));
                        setOpenMenuId(null);
                        reload();
                      }}
                      className="rounded-2xl bg-white py-3 font-extrabold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50 inline-flex items-center justify-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      ลบ
                    </button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
