"use client";

import React from "react";
import PoikaiCard from "../PoikaiCard";

type BillItem = {
  label: string;
  qty: number;
  nights?: number;
  price: number;
};

export default function BillSummaryCard({
  items,
  total,
}: {
  items: BillItem[];
  total: number;
}) {
  return (
    <PoikaiCard title="บิลค่าใช้จ่าย">
      <div className="text-sm">
        <table className="w-full border border-black/10 rounded-xl overflow-hidden">
          <thead className="bg-gray-50 text-gray-700">
            <tr>
              <th className="p-2 text-left">รายการ</th>
              <th className="p-2 text-center">จำนวน</th>
              <th className="p-2 text-right">ราคา</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i} className="border-t border-black/5">
                <td className="p-2">{it.label}</td>
                <td className="p-2 text-center">
                  {it.qty}
                  {it.nights ? ` × ${it.nights} คืน` : ""}
                </td>
                <td className="p-2 text-right font-semibold">
                  {it.price.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-3 flex justify-between font-bold text-base">
          <span>รวม</span>
          <span>{total.toLocaleString()} บาท</span>
        </div>
      </div>
    </PoikaiCard>
  );
}
