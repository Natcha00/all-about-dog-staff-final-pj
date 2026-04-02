"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4">
      <h2 className="text-lg font-extrabold text-gray-900">เกิดข้อผิดพลาด</h2>
      <p className="page-shell text-center text-sm text-black/60">
        {error.message || "Something went wrong. Please try again."}
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-2xl bg-[#399199] px-5 py-3 text-sm font-extrabold text-white transition active:scale-[0.99]"
      >
        ลองอีกครั้ง
      </button>
    </div>
  );
}
