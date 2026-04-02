"use client";

import React from "react";

export function CoconutButton({
  children,
  variant = "primary",
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  variant?: "primary" | "outline" | "danger";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const base =
    "w-full rounded-2xl py-3 font-semibold transition active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none";

  const styles =
    variant === "primary"
      ? "bg-[#F0A23A] text-white hover:opacity-95"
      : variant === "danger"
      ? "bg-red-600 text-white hover:opacity-95"
      : "border-2 border-[#F0A23A] text-[#F0A23A] hover:bg-[#FFF3E3]";

  return (
    <button type="button" onClick={onClick} disabled={disabled} className={[base, styles].join(" ")}>
      {children}
    </button>
  );
}
