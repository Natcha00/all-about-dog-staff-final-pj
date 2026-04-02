"use client";

import React from "react";

export type TimelineTone = "success" | "info" | "danger";

export type TimelineItem = {
  key: string;
  label: string;
  at?: string;
  tone?: TimelineTone;
  note?: string;
};

export default function TimelineList({ items }: { items: TimelineItem[] }) {
  return (
    <div className="rounded-2xl bg-black/[0.02] ring-1 ring-black/5 overflow-hidden">
      <div className="divide-y divide-black/5">
        {items.map((it) => {
          const dot =
            it.tone === "danger"
              ? "bg-red-500"
              : it.tone === "success"
              ? "bg-emerald-500"
              : "bg-emerald-500";

          return (
            <div key={it.key} className="px-4 py-3">
              <div className="flex items-start gap-3">
                <span className={`mt-1 h-2.5 w-2.5 rounded-full ${dot}`} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-black">
                    {it.label}
                  </div>
                  {it.at ? (
                    <div className="mt-1 text-xs text-black/50">{it.at}</div>
                  ) : null}
                  {it.note ? (
                    <div className="mt-1 text-xs text-black/60">{it.note}</div>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
