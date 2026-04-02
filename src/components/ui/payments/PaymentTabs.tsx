"use client";

import React from "react";
import { paymentTabs, type PaymentTabKey } from "@/src/lib/payments/paymentTabs";

export default function PaymentTabs({
  value,
  onChange,
  counts,
}: {
  value: PaymentTabKey;
  onChange: (key: PaymentTabKey) => void;
  counts?: Partial<Record<PaymentTabKey, number>>;
}) {
  return (
    <div className="sticky top-[64px] z-10 px-6 pb-3 pt-2 backdrop-blur">
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {paymentTabs.map((t, idx) => {
          const active = t.key === value;
          const count = counts?.[t.key];

          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onChange(t.key)}
              className={[
                "shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold ring-1 transition",
                active
                  ? "bg-white text-black ring-black/10 shadow-sm"
                  : "bg-white/60 text-black/60 ring-black/5 hover:bg-white/75",
              ].join(" ")}
            >
              <span className="mr-1 text-black/35">{idx + 1}.</span>
              {t.label}
              {typeof count === "number" && (
                <span className="ml-2 rounded-full bg-black/5 px-2 text-[12px] text-black/60">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
