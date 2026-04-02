"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";

export default function SlipReviewPanel({
  slipUrl,
  amount,
  slipRef,
  slipPayerName,
  canDecide,
  onApprove,
  onReject,
}: {
  slipUrl?: string | null;
  amount: number;
  slipRef?: string | null;
  slipPayerName?: string | null;
  canDecide: boolean; // เฉพาะ WAITING_REVIEW
  onApprove: () => void;
  onReject: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"idle" | "reject">("idle");

  const hint = useMemo(() => {
    return `ตรวจสอบยอด/วันเวลา/เลขอ้างอิง/ชื่อผู้โอน เท่าที่ปรากฏ แล้วเทียบกับบิล`;
  }, []);

  return (
    <div className="space-y-3">
      <div className="text-[13px] text-black/55">{hint}</div>

      {/* slip */}
      {slipUrl ? (
        <div className="rounded-2xl overflow-hidden ring-1 ring-black/10 bg-white relative w-full h-[360px]">
          <Image
            src={slipUrl}
            alt="slip"
            fill
            className="object-contain bg-white"
            sizes="(max-width: 448px) 100vw, 448px"
            unoptimized
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-black/15 bg-black/[0.02] p-8 text-center text-sm text-black/50">
          ยังไม่มีสลิป
        </div>
      )}

      {/* quick fields */}
      <div className="rounded-2xl bg-white/70 ring-1 ring-black/5 shadow-sm p-4 space-y-2">
        <div className="flex justify-between text-[13px]">
          <span className="text-black/55">ยอดตามบิล</span>
          <span className="font-semibold text-black">{amount.toLocaleString()} บาท</span>
        </div>
        <div className="flex justify-between text-[13px]">
          <span className="text-black/55">เลขอ้างอิง (จากสลิป)</span>
          <span className="font-semibold text-black">{slipRef ?? "-"}</span>
        </div>
        <div className="flex justify-between text-[13px]">
          <span className="text-black/55">ชื่อผู้โอน (จากสลิป)</span>
          <span className="font-semibold text-black">{slipPayerName ?? "-"}</span>
        </div>
      </div>

      {/* actions */}
      {canDecide ? (
        <div className="space-y-2">
          {mode === "reject" && (
            <div className="rounded-2xl bg-white/70 ring-1 ring-black/5 shadow-sm p-3">
              <div className="text-[12px] font-semibold text-black/70">
                เหตุผลที่ปฏิเสธ
              </div>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="เช่น ยอดไม่ตรง / ภาพไม่ชัด / เลขอ้างอิงไม่ตรง"
                className="mt-2 w-full rounded-2xl bg-white p-3 text-[13px] ring-1 ring-black/10 outline-none min-h-[96px]"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onApprove}
              disabled={!slipUrl}
              className={[
                "rounded-2xl py-3 font-extrabold transition",
                slipUrl ? "bg-emerald-600 text-white hover:opacity-95 active:scale-[0.99]" : "bg-gray-200 text-gray-500",
              ].join(" ")}
            >
              อนุมัติสลิป
            </button>

            {mode === "idle" ? (
              <button
                type="button"
                onClick={() => setMode("reject")}
                className="rounded-2xl py-3 font-extrabold bg-red-600 text-white hover:opacity-95 active:scale-[0.99] transition"
              >
                ปฏิเสธ
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onReject(reason.trim() || "ไม่ผ่านการตรวจสอบ")}
                className="rounded-2xl py-3 font-extrabold bg-red-600 text-white hover:opacity-95 active:scale-[0.99] transition"
              >
                ยืนยันปฏิเสธ
              </button>
            )}
          </div>

          {mode === "reject" ? (
            <button
              type="button"
              onClick={() => {
                setMode("idle");
                setReason("");
              }}
              className="w-full rounded-2xl py-3 font-semibold bg-white/70 ring-1 ring-black/10 text-black/70 hover:bg-white/85 active:scale-[0.99] transition"
            >
              ยกเลิกการปฏิเสธ
            </button>
          ) : null}
        </div>
      ) : (
        <div className="text-[12px] text-black/55">
          โหมดอ่านอย่างเดียว (สถานะไม่ใช่ “รอตรวจสลิป”)
        </div>
      )}
    </div>
  );
}
