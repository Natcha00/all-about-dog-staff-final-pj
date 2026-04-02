"use client";

import React from "react";
import { Search } from "lucide-react";

export default function PaymentSearchBar({
  q,
  onChange,
}: {
  q: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="rounded-2xl bg-white/70 ring-1 ring-black/5 shadow-sm p-3 flex items-center gap-2">
      <Search className="h-4 w-4 text-black/35" />
      <input
        value={q}
        onChange={(e) => onChange(e.target.value)}
        placeholder="ค้นหาเลขจอง / ประเภทการจอง / ชื่อผู้โอน"
        className="flex-1 bg-transparent outline-none text-[13px] placeholder:text-black/35"
      />
    </div>
  );
}
