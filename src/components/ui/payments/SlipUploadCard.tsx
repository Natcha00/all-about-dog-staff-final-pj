"use client";

import React, { useState } from "react";

export default function SlipUploadCard({
  onSubmit,
}: {
  onSubmit: (file: File, previewUrl: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  const onPick = (f: File | null) => {
    setFile(f);
    if (!f) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(f);
    setPreview(url);
  };

  return (
    <section className="rounded-2xl bg-white/80 p-4 ring-1 ring-black/5 shadow-sm space-y-3">
      <div>
        <div className="text-[14px] font-extrabold text-black">แนบสลิป</div>
        <p className="mt-1 text-[12px] text-black/55">
          อัปโหลดรูปสลิปเพื่อให้พนักงานตรวจสอบ
        </p>
      </div>

      <div className="rounded-2xl bg-black/[0.03] p-4 ring-1 ring-black/10">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
          className="text-[12px]"
        />

        {preview && (
          <div className="mt-3 overflow-hidden rounded-2xl ring-1 ring-black/10 bg-white relative w-full min-h-[120px]">
            {/* blob URL from createObjectURL - next/image does not support blob: */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="preview slip" className="w-full h-auto" />
          </div>
        )}
      </div>

      <button
        type="button"
        disabled={!file}
        onClick={() => file && onSubmit(file, preview)}
        className="w-full rounded-2xl bg-[#F0A23A] py-3 font-semibold text-white hover:opacity-95 active:scale-[0.99] transition disabled:opacity-50"
      >
        ยืนยันแนบสลิป
      </button>
    </section>
  );
}
