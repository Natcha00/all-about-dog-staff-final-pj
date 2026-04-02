// src/components/ui/staff/BookingSearchBar.tsx
"use client";

import React from "react";
import { Search, X } from "lucide-react";

interface TitleSearch{
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}

export default function BookingSearchBar({
  value,
  onChange,
  placeholder = "ค้นหาหมายเลขจอง/ประเภท/ชื่อสัตว์",
}: TitleSearch) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 py-2">
      <Search className="h-4 w-4 text-gray-500" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent outline-none text-sm"
      />
      {value ? (
        <button type="button" onClick={() => onChange("")} className="p-1">
          <X className="h-4 w-4 text-black-500" />
        </button>
      ) : null}
    </div>
  );
}
