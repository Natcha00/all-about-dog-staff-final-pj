"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Scanner, type IDetectedBarcode } from "@yudiel/react-qr-scanner";
import { QrCode, CheckCircle2, CameraOff, RefreshCw } from "lucide-react";

function codeFromQr(qr: string): string {
  const s = (qr ?? "").trim();
  return s.includes(":") ? s.split(":").pop() ?? s : s;
}

export default function StaffCheckinScanPage() {
  const router = useRouter();
  const [qr, setQr] = useState("");
  const [cameraError, setCameraError] = useState<string | null>(null);
  /** Remount scanner after error or "สแกนใหม่" */
  const [scanSession, setScanSession] = useState(0);

  const cleaned = useMemo(() => qr.trim(), [qr]);
  const disabled = !cleaned;

  const handleScan = useCallback((detectedCodes: IDetectedBarcode[]) => {
    const first = detectedCodes[0]?.rawValue?.trim();
    if (!first) return;
    setQr(first);
    setCameraError(null);
  }, []);

  const handleScannerError = useCallback((error: unknown) => {
    const msg =
      error instanceof Error
        ? error.message
        : typeof error === "string"
          ? error
          : "เปิดกล้องไม่ได้";
    setCameraError(msg || "เปิดกล้องไม่ได้");
  }, []);

  const onConfirm = () => {
    if (!cleaned) return;
    const code = codeFromQr(cleaned);
    const qs = [
      ["code", code],
      ["dogName", ""],
      ["dogOwnerName", ""],
      ["phone", ""],
    ]
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join("&");
    router.push(`/checkin/results?${qs}`);
  };

  const onScanAgain = () => {
    setQr("");
    setCameraError(null);
    setScanSession((k) => k + 1);
  };

  const showScanner = !cameraError;

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        <div className="flex items-center justify-center">
          <div className="text-sm font-extrabold text-gray-900">สแกน QR การจอง</div>
        </div>

        <div className="rounded-3xl bg-white p-3 ring-1 ring-black/10">
          <div className="relative overflow-hidden rounded-2xl bg-black/[0.06]">
            {showScanner ? (
              <div className="aspect-[3/4] w-full min-h-[280px] [&_video]:object-cover">
                <Scanner
                  key={scanSession}
                  onScan={handleScan}
                  onError={handleScannerError}
                  constraints={{ facingMode: "environment" }}
                  formats={["qr_code"]}
                  paused={Boolean(qr)}
                  scanDelay={300}
                  allowMultiple={false}
                  components={{ finder: true }}
                  styles={{
                    container: { width: "100%", height: "100%", minHeight: 280 },
                    video: { width: "100%", height: "100%", objectFit: "cover" },
                  }}
                />
              </div>
            ) : null}

            {qr && !cameraError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-2xl bg-black/40">
                <CheckCircle2 className="h-14 w-14 text-green-400" />
                <p className="text-white font-semibold">สแกนสำเร็จ</p>
                <p className="text-white/80 text-sm">กด สแกนใหม่ เพื่อสแกนอีกครั้ง</p>
              </div>
            ) : null}

            {cameraError ? (
              <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl bg-black/50 p-4 aspect-[3/4]">
                <CameraOff className="h-12 w-12 text-white/80" />
                <p className="text-sm text-white text-center">{cameraError}</p>
                <button
                  type="button"
                  onClick={onScanAgain}
                  className="inline-flex items-center gap-2 rounded-2xl bg-white/90 px-4 py-2 text-sm font-semibold text-gray-900"
                >
                  <RefreshCw className="h-4 w-4" />
                  ลองอีกครั้ง
                </button>
              </div>
            ) : null}

            {!cameraError && !qr ? (
              <div className="pointer-events-none absolute inset-0 grid place-items-center">
                <div className="h-60 w-60 rounded-3xl border-2 border-white/60 border-dashed" />
              </div>
            ) : null}
            {!qr && !cameraError ? (
              <div className="absolute bottom-4 left-0 right-0 px-4">
                <div className="rounded-2xl bg-white/70 px-4 py-3 text-center text-sm font-semibold text-black ring-1 ring-black/10 backdrop-blur">
                  วาง QR ให้อยู่ในกรอบ
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
            <QrCode className="h-4 w-4 text-black/60" />
            ค่าจาก QR
          </div>
          <input
            value={qr}
            onChange={(e) => setQr(e.target.value)}
            placeholder="สแกนหรือพิมพ์ เช่น BOOKING:202320076"
            className="mt-2 w-full rounded-2xl border border-black/10 bg-white px-4 py-3 text-base outline-none"
          />
          {qr ? (
            <button
              type="button"
              onClick={onScanAgain}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-black/15 bg-gray-100 py-3 text-sm font-semibold text-gray-700"
            >
              <RefreshCw className="h-4 w-4" />
              สแกนใหม่
            </button>
          ) : null}
          <button
            type="button"
            onClick={onConfirm}
            disabled={disabled}
            className={[
              "mt-3 inline-flex w-full items-center justify-center text-white gap-2 rounded-2xl py-4 font-extrabold transition",
              !disabled ? "bg-[#F2A245] text-white" : "bg-gray-200 text-gray-500",
            ].join(" ")}
          >
            <CheckCircle2 className="h-5 w-5" />
            เปิดรายการจอง
          </button>
        </div>
      </div>
    </main>
  );
}
