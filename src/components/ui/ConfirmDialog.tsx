"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

export type ConfirmOptions = {
  title: string;
  description?: string;
  danger?: boolean;
  confirmText?: string;
  cancelText?: string;
  loadingText?: string;
  // ให้ async ได้
  onConfirm: () => void | Promise<void>;
};

export default function ConfirmDialog({
  open,
  options,
  loading,
  onClose,
}: {
  open: boolean;
  options: ConfirmOptions | null;
  loading?: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !options) return null;

  const {
    title,
    description,
    danger,
    confirmText = "ยืนยัน",
    cancelText = "ยกเลิก",
    loadingText = "กำลังดำเนินการ...",
    onConfirm,
  } = options;

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div
        className="w-full max-w-sm md:max-w-md rounded-3xl bg-white shadow-2xl ring-1 ring-black/10 overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-black/5 flex items-start justify-between gap-3">
          <div>
            <p className="text-base font-extrabold text-gray-900">{title}</p>
            {description ? (
              <p className="mt-1 text-sm text-black/60 whitespace-pre-line">{description}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={!!loading}
            className="grid h-8 w-8 place-items-center rounded-full bg-black/[0.05] disabled:opacity-60"
            aria-label="ปิด"
          >
            <X className="h-4 w-4 text-black/60" />
          </button>
        </div>

        {/* Actions */}
        <div className="px-5 py-4 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={!!loading}
            className="flex-1 rounded-2xl bg-black/[0.06] py-3 font-extrabold text-black/70 disabled:opacity-60"
          >
            {cancelText}
          </button>

          <button
            type="button"
            disabled={!!loading}
            onClick={onConfirm}
            className={[
              "flex-1 rounded-2xl py-3 font-extrabold text-white disabled:opacity-60",
              danger ? "bg-rose-600" : "bg-[#F0A23A]",
            ].join(" ")}
          >
            {loading ? loadingText : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
