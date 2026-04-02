// src/app/staff/bookings/page.tsx
"use client";

import BookingListItemCard from "@/src/components/ui/StatusBookings/BookingListItemCard";
import PageLoading from "@/src/components/ui/PageLoading";
import BookingSearchBar from "@/src/components/ui/StatusBookings/BookingSearchBar";
import BookingStatusTabs from "@/src/components/ui/StatusBookings/BookingStatusTabs";
import { fetchReservationList } from "@/src/lib/StatusBookings/booking.api";
import { BookingListItem, BookingStatus } from "@/src/lib/StatusBookings/booking.types";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export default function StaffBookingsPage() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const PAGE_SIZE = 10;

  const normalizeStatus = (raw: string | null): BookingStatus | "all" => {
    if (!raw) return "all";

    const allowed: Array<BookingStatus | "all"> = [
      "all",
      "pending",
      "waiting_slip",
      "slip_uploaded",
      "slip_verified",
      "pay_at_store",
      "check_in",
      "finished",
      "cancelled",
    ];

    return allowed.includes(raw as BookingStatus | "all")
      ? (raw as BookingStatus | "all")
      : "all";
  };

  const status = normalizeStatus(searchParams.get("tab"));

  const [q, setQ] = useState("");
  const [items, setItems] = useState<BookingListItem[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // Keep pagination state separately for each tab.
  const [pageByTab, setPageByTab] = useState<Record<string, number>>({
    all: 1,
    pending: 1,
    waiting_slip: 1,
    slip_uploaded: 1,
    slip_verified: 1,
    pay_at_store: 1,
    check_in: 1,
    finished: 1,
    cancelled: 1,
  });

  const currentPage = pageByTab[status] ?? 1;
  const totalPages = Math.ceil(items.length / PAGE_SIZE);
  const safePage = totalPages === 0 ? 1 : Math.min(currentPage, totalPages);

  useEffect(() => {
    // Reset to page 1 when the search keyword changes (for the active tab).
    setPageByTab((prev) => ({ ...prev, [status]: 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  useEffect(() => {
    // Clamp current page if list size changed (e.g. after filtering/refetch).
    if (safePage === currentPage) return;
    setPageByTab((prev) => ({ ...prev, [status]: safePage }));
  }, [safePage, currentPage, status]);

  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    let alive = true;
    setLoading(true);

    fetchReservationList(status)
      .then(({ items: list, counts: nextCounts }) => {
        if (!alive) return;
        setCounts(nextCounts ?? {});
        const keyword = q.trim().toLowerCase();
        const filtered = keyword
          ? list.filter((b) => {
              const petText = b.pets.map((p) => p.name ?? "").join(" ").toLowerCase();
              return (
                b.id.toLowerCase().includes(keyword) ||
                (b.customer?.name ?? "").toLowerCase().includes(keyword) ||
                b.serviceLabel.toLowerCase().includes(keyword) ||
                petText.includes(keyword)
              );
            })
          : list;
        setItems(filtered);
      })
      .catch((e) => {
        if (!alive) return;
        console.error("fetchReservationList", e);
        setItems([]);
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [status, q]);

  const countText = useMemo(() => {
    if (loading) return "กำลังโหลด...";
    return `พบ ${items.length} รายการ`;
  }, [items.length, loading]);

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        <div className="text-center">
          <h1 className="text-2xl font-extrabold text-gray-900">แดชบอร์ดการจอง</h1>
          <p className="text-xs text-gray-500 mt-1">สำหรับพนักงานตรวจสถานะ/ตรวจสลิป</p>
        </div>

        <BookingStatusTabs
          value={status}
          counts={counts}
          onChange={(next) => {
            const params = new URLSearchParams(searchParams.toString());

            if (next === "all") {
              params.delete("tab");
            } else {
              params.set("tab", next);
            }

            const query = params.toString();
            const nextUrl = query ? `${pathname}?${query}` : pathname;

            router.replace(nextUrl, { scroll: false });
          }}
        />
        <BookingSearchBar value={q} onChange={setQ} />

        <div className="flex items-center justify-between">
         
          {q ? (
            <button type="button" onClick={() => setQ("")} className="text-xs font-semibold text-[#399199]">
              ล้างค้นหา
            </button>
          ) : null}
        </div>

        {!loading && items.length > 0 && totalPages > 1 ? (
          <div className="my-4 flex items-center justify-between gap-4">
             <p className="text-xs text-gray-500">{countText}</p>
            <div className="text-xs text-gray-500">
              หน้า {safePage} / {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPageByTab((prev) => ({ ...prev, [status]: safePage - 1 }))}
                className={[
                  "rounded-full border px-3 py-1.5 text-xs font-semibold",
                  safePage <= 1
                    ? "bg-gray-50 border-black/10 text-gray-400 cursor-not-allowed"
                    : "bg-white border-black/10 text-gray-700 hover:bg-black/5",
                ].join(" ")}
              >
                ก่อนหน้า
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPageByTab((prev) => ({ ...prev, [status]: safePage + 1 }))}
                className={[
                  "rounded-full border px-3 py-1.5 text-xs font-semibold",
                  safePage >= totalPages
                    ? "bg-gray-50 border-black/10 text-gray-400 cursor-not-allowed"
                    : "bg-white border-black/10 text-gray-700 hover:bg-black/5",
                ].join(" ")}
              >
                ถัดไป
              </button>
            </div>
          </div>
        ) : null}

        <div className="space-y-3">
          {loading ? (
            <PageLoading fullScreen={false} message="กำลังโหลดรายการ..." />
          ) : items.length === 0 ? (
            <div className="rounded-2xl bg-white border border-black/5 p-4 text-sm text-gray-600">
              ไม่มีรายการที่ตรงเงื่อนไข
            </div>
          ) : (
            pageItems.map((it) => <BookingListItemCard key={it.id} item={it} />)
          )}
        </div>
      </div>
    </main>
  );
}
