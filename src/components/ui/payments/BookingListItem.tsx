// "use client";

// import Link from "next/link";
// import type { Booking } from "@/lib/bookings/booking.types";
// import { statusLabel } from "@/lib/bookings/booking.repository";

// export default function BookingListItem({
//   booking,
//   onApprove,
//   onReject,
// }: {
//   booking: Booking;
//   onApprove: (id: string) => void;
//   onReject: (id: string) => void;
// }) {
//   const rightAction =
//     booking.status === "pending" ? (
//       <div className="flex gap-2">
//         <button
//           type="button"
//           onClick={() => onApprove(booking.id)}
//           className="rounded-full bg-emerald-100 px-4 py-1 text-sm font-bold text-emerald-800"
//         >
//           อนุมัติ
//         </button>
//         <button
//           type="button"
//           onClick={() => onReject(booking.id)}
//           className="rounded-full bg-rose-100 px-4 py-1 text-sm font-bold text-rose-700"
//         >
//           ปฏิเสธ
//         </button>
//       </div>
//     ) : booking.status === "slip_uploaded" ? (
//       <Link
//         href={`/services/bookings/${booking.id}/slip`}
//         className="rounded-full bg-[#F0A23A] px-4 py-1 text-sm font-bold text-white"
//       >
//         ตรวจสลิป
//       </Link>
//     ) : (
//       <Link
//         href={`/services/bookings/${booking.id}`}
//         className="rounded-full bg-black/5 px-4 py-1 text-sm font-bold text-black/70"
//       >
//         ดู
//       </Link>
//     );

//   return (
//     <div className="border-b border-black/10 px-4 py-3">
//       <div className="flex items-start justify-between gap-3">
//         <div className="min-w-0">
//           <div className="text-sm font-extrabold text-black">
//             [{booking.id}] {booking.serviceLabel}
//           </div>

//           <div className="mt-1 text-xs text-black/60">
//             วันที่: {booking.startAt}
//             {booking.endAt ? ` ถึง ${booking.endAt}` : ""}
//             {booking.slotLabel ? ` ${booking.slotLabel}` : ""}
//           </div>

//           <div className="mt-1 text-xs text-black/50">{statusLabel(booking.status)}</div>

//           <Link
//             href={`/services/bookings/${booking.id}`}
//             className="mt-1 inline-block text-xs font-semibold text-black/40 underline underline-offset-2"
//           >
//             รายละเอียดเพิ่มเติม
//           </Link>
//         </div>

//         <div className="shrink-0">{rightAction}</div>
//       </div>
//     </div>
//   );
// }
