import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-4">
      <h2 className="text-lg font-extrabold text-gray-900">ไม่พบหน้าที่ต้องการ</h2>
      <p className="page-shell text-center text-sm text-black/60">
        Could not find the requested resource.
      </p>
      <Link
        href="/"
        className="rounded-2xl bg-[#399199] px-5 py-3 text-sm font-extrabold text-white transition active:scale-[0.99]"
      >
        กลับหน้าหลัก
      </Link>
    </div>
  );
}
