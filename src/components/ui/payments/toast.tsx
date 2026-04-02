"use client";
import React from "react";

export default function Toast({
  open,
  text,
}: {
  open: boolean;
  text: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed left-1/2 top-[72px] z-[100] -translate-x-1/2">
      <div className="rounded-2xl bg-white/90 px-4 py-3 text-[13px] font-semibold text-black ring-1 ring-black/10 shadow-sm backdrop-blur">
        {text}
      </div>
    </div>
  );
}
