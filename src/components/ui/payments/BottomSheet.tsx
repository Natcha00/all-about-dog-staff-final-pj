"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

export default function BottomSheet({
  open,
  title,
  rightAction,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  rightAction?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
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

  return (
    <div className="fixed inset-0 z-50">
      {/* overlay */}
      <button
        type="button"
        aria-label="close overlay"
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />

      {/* ✅ wrapper: ห้ามใช้ m-10 กับ absolute */}
      <div className="absolute inset-x-0 bottom-0 mx-auto w-full page-shell px-4 pb-4">
        {/* ✅ sheet: จำกัดความสูงไม่ให้เกินจอ */}
        <div className="rounded-t-3xl bg-white shadow-2xl ring-1 ring-black/10 max-h-[55vh] flex flex-col overflow-hidden">
          {/* handle */}
          <div className="flex justify-center pt-3">
            <div className="h-1.5 w-12 rounded-full bg-black/10" />
          </div>

          {/* header */}
          <div className="flex items-center justify-between px-4 pt-3 pb-2">
            <div className="text-[16px] font-extrabold text-black/90">{title}</div>
            <div className="flex items-center gap-2">
              {rightAction}
              <button
                type="button"
                onClick={onClose}
                className="grid h-9 w-9 place-items-center rounded-full bg-black/[0.04] active:scale-95 transition"
                aria-label="ปิด"
              >
                <X className="h-5 w-5 text-black/70" />
              </button>
            </div>
          </div>

          {/* ✅ content: ให้เลื่อนในกล่องแทนที่จะดันออกนอกจอ */}
          <div className="px-4 pb-5 overflow-y-auto">{children}</div>
        </div>
      </div>
    </div>
  );
}
