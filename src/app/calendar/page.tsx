"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import type { DatesSetArg, EventClickArg, EventInput } from "@fullcalendar/core";
import { useRouter } from "next/navigation";

import { fetchCalendarItems, type CalendarPetEvent } from "@/src/lib/staffBooking/staffBooking.api";

type UiEvent = EventInput & {
  extendedProps: {
    bookingId: string;
    petId: number;
    serviceType: "boarding" | "swimming";
    tickCount: 0 | 1 | 2;
    status: string; // เพิ่มสถานะที่แสดง
  };
};

function ymd(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* =========================
   UI bits
========================= */

function TopBar({
  loading,
  onToday,
  onPrev,
  onNext,
}: {
  loading: boolean;
  onToday: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-black/45">STAFF</div>
        <div className="text-2xl font-extrabold text-gray-900">Calendar</div>
        <div className="mt-1 text-sm text-black/55">
          Boarding = รายวัน(ข้ามคืน) • Swimming = รายชั่วโมง
          {loading ? <span className="ml-2 text-black/60">• กำลังโหลด...</span> : null}
        </div>
      </div>

      <div className="flex shrink-0 gap-2">
        <button
          className="rounded-xl bg-white px-3 py-2 text-sm font-extrabold ring-1 ring-black/10 hover:bg-black/[0.02] active:scale-[0.99] transition"
          onClick={onToday}
          type="button"
        >
          วันนี้
        </button>
        <button
          className="rounded-xl bg-white px-3 py-2 text-sm font-extrabold ring-1 ring-black/10 hover:bg-black/[0.02] active:scale-[0.99] transition"
          onClick={onPrev}
          type="button"
          aria-label="เดือนก่อนหน้า"
        >
          ←
        </button>
        <button
          className="rounded-xl bg-white px-3 py-2 text-sm font-extrabold ring-1 ring-black/10 hover:bg-black/[0.02] active:scale-[0.99] transition"
          onClick={onNext}
          type="button"
          aria-label="เดือนถัดไป"
        >
          →
        </button>
      </div>
    </div>
  );
}

function Legend() {
  const items = [
    { cls: "evt-boarding", label: "Boarding (รายวัน)" },
    { cls: "evt-swim-wait", label: "Swim: รอ" },
    { cls: "evt-swim-progress", label: "Swim: กำลังทำ" },
    { cls: "evt-swim-done", label: "Swim: เสร็จ" },
    { cls: "evt-slip_verified", label: "ยืนยันการชำระเงิน" },
    { cls: "evt-pay_at_store", label: "รอชำระเงินหน้าร้าน" },
    { cls: "evt-checked_in", label: "Check-in" },
    { cls: "evt-finished", label: "จบการใช้บริการ" },
  ];

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      {items.map((it) => (
        <div
          key={it.label}
          className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 ring-1 ring-black/10"
        >
          <span className={`h-2.5 w-2.5 rounded-full ${it.cls}`} />
          <span className="text-xs font-semibold text-black/70">{it.label}</span>
        </div>
      ))}
      <div className="text-xs text-black/45">
        * กดรายการในปฏิทินเพื่อไปหน้ารายละเอียด booking
      </div>
    </div>
  );
}

function CalendarStyles() {
  return (
    <style jsx global>{`
      .fc {
        font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, "Helvetica Neue", Arial;
      }

      /* toolbar */
      .fc .fc-toolbar-title {
        font-size: 20.7px;
        font-weight: 900;
        color: rgba(0, 0, 0, 0.85);
      }

      .fc .fc-button {
        border-radius: 12px !important;
        border: 1px solid rgba(0, 0, 0, 0.1) !important;
        background: white !important;
        color: rgba(0, 0, 0, 0.75) !important;
        font-weight: 800 !important;
        padding: 8px 10px !important;
        box-shadow: none !important;
      }

      .fc .fc-button:focus {
        box-shadow: none !important;
      }

      .fc .fc-button.fc-button-active {
        background: rgba(59, 130, 246, 0.12) !important;
        border-color: rgba(59, 130, 246, 0.25) !important;
        color: rgba(37, 99, 235, 1) !important;
      }

      /* event pills */
      .fc .fc-event {
        border: none !important;
        border-radius: 10px !important;
        padding: 2px 8px !important;
        overflow: hidden;
      }

      .fc .fc-event .fc-event-title {
        font-weight: 800;
        font-size: 13.8px;
      }

      /* color tokens */
      .evt-boarding {
        background: rgba(16, 185, 129, 0.92) !important;
        color: white !important;
      }
      .evt-swim-wait {
        background: rgba(249, 115, 22, 0.92) !important;
        color: white !important;
      }
      .evt-swim-progress {
        background: rgba(59, 130, 246, 0.92) !important;
        color: white !important;
      }
      .evt-swim-done {
        background: rgba(168, 85, 247, 0.92) !important;
        color: white !important;
      }
      .evt-slip_verified {
        background: rgba(0, 128, 0, 0.92) !important; /* สีเขียวสำหรับ "ยืนยันการชำระเงิน" */
        color: white !important;
      }
      .evt-pay_at_store {
        background: rgba(13, 148, 136, 0.92) !important;
        color: white !important;
      }
      .evt-checked_in {
        background: rgba(0, 255, 255, 0.92) !important; /* สีฟ้าสำหรับ "Check-in" */
        color: white !important;
      }
      .evt-finished {
        background: rgba(255, 105, 180, 0.92) !important; /* สีชมพูสำหรับ "จบการใช้บริการ" */
        color: white !important;
      }
    `}</style>
  );
}

/* =========================
   Page
========================= */

export default function StaffCalendarPage() {

  const router = useRouter();
  const calRef = useRef<FullCalendar | null>(null);

  const [events, setEvents] = useState<UiEvent[]>([]);
  const [loading, setLoading] = useState(false);

  // ✅ mapping แยกชัด: data -> UI event
  const mapToEventInput = useCallback((x: CalendarPetEvent): UiEvent => {
    let statusLabel = "";
    let classNames = [];

    // กำหนด label และ classNames ตามสถานะของการจอง
    switch (x.key) {
      case "pending":
        statusLabel = "สร้างรายการจอง";
        classNames.push("evt-pending");
        break;
      case "waiting_payment":
        statusLabel = "รอแนบสลิป";
        classNames.push("evt-waiting_payment");
        break;
      case "slip_uploaded":
        statusLabel = "อัปโหลดสลิปแล้ว";
        classNames.push("evt-slip_uploaded");
        break;
      case "slip_verified":
        statusLabel = "ยืนยันการชำระเงิน";
        classNames.push("evt-slip_verified");
        break;
      case "pay_at_store":
        statusLabel = "รอชำระเงินหน้าร้าน";
        classNames.push("evt-pay_at_store");
        break;
      case "checked_in":
        statusLabel = "Check-in";
        classNames.push("evt-checked_in");
        break;
      case "finished":
        statusLabel = "จบการใช้บริการ";
        classNames.push("evt-finished");
        break;
      default:
        statusLabel = "สถานะไม่ทราบ";
        classNames.push("evt-unknown");
    }

    return {
      id: x.key,
      title: `${x.title} - ${statusLabel}`, // เพิ่มสถานะใน title
      start: x.start,
      end: x.end,
      allDay: x.allDay,
      classNames,
      extendedProps: {
        bookingId: x.bookingId,
        petId: x.petId,
        serviceType: x.serviceType,
        tickCount: x.tickCount,
        status: statusLabel, // เพิ่มสถานะใน extendedProps
      },
    };
  }, []);

  // ✅ load ช่วงวัน (แยกชัด + ป้องกัน state ตีกัน)
  const loadRange = useCallback(
    async (startISO: string, endExISO: string) => {
      setLoading(true);
      try {
        const data = await fetchCalendarItems(startISO, endExISO);

        // กรองการแสดงผลที่ paymentStatus = "verified" และ status = "check_in" หรือ "finished"
        const filteredData = data.filter(item =>
          item.extendedProps.paymentStatus === "verified" &&
          (item.extendedProps.status === "check_in" || item.extendedProps.status === "finished")
        );

        setEvents(filteredData.map(mapToEventInput));
      } finally {
        setLoading(false);
      }
    },
    [mapToEventInput]
  );  // ✅ click -> ไป booking detail

  const onDatesSet = useCallback(
    (arg: DatesSetArg) => {
      const startISO = ymd(arg.start);
      const endExISO = ymd(arg.end); // ใช้เพื่อแปลงวันที่เป็นรูปแบบ ISO
      loadRange(startISO, endExISO); // เรียกใช้ function loadRange ที่ประกาศไว้
    },
    [loadRange]
  );
  const onEventClick = useCallback(
    (arg: EventClickArg) => {
      const bookingId = (arg.event.extendedProps as any)?.bookingId as string | undefined;
      if (bookingId) router.push(`/bookings/${encodeURIComponent(bookingId)}`);
    },
    [router]
  );

  // ✅ toolbar actions
  const api = () => calRef.current?.getApi();
  const onToday = () => api()?.today();
  const onPrev = () => api()?.prev();
  const onNext = () => api()?.next();


  return (
    <main className="min-h-screen bg-[#F7F9FC] px-3 py-4 page-shell">
      <div className="w-full">
        <TopBar loading={loading} onToday={onToday} onPrev={onPrev} onNext={onNext} />
        <Legend />

        <div className="rounded-3xl bg-white p-2 ring-1 ring-black/10 shadow-sm overflow-hidden">
          <FullCalendar
            ref={calRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={{
              left: "title",
              center: "",
              right: "dayGridMonth,timeGridDay",
            }}
            buttonText={{
              dayGridMonth: "รายเดือน",
              timeGridDay: "รายวัน",
            }}
            height="auto"
            firstDay={0}
            nowIndicator
            editable={false}
            selectable={false}
            events={events}
            datesSet={onDatesSet}
            eventClick={onEventClick}
            dayMaxEvents={3}
            eventDisplay="block"
            eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
          />
        </div>

        <CalendarStyles />
      </div>
    </main>
  );
}