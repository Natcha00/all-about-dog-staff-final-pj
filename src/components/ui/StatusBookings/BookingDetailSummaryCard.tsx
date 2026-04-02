"use client";

import React from "react";
import PoikaiCard from "../PoikaiCard";

type Row = {
  label: string;
  value: React.ReactNode;
};

export default function BookingDetailSummaryCard({
  rows,
  status,
  code,
}: {
  code: string;
  status: React.ReactNode;
  rows: Row[];
}) {
  return (
    <PoikaiCard title="รายละเอียดการจอง" subtitle={`หมายเลข ${code}`}>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between items-center">
          <p className="text-gray-600">สถานะ</p>
          {status}
        </div>

        <div className="border-t border-black/5 pt-3 space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex justify-between gap-4">
              <p className="text-gray-600">{r.label}</p>
              <p className="font-semibold text-gray-900 text-right">
                {r.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </PoikaiCard>
  );
}
