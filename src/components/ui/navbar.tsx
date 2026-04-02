"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import Image from "next/image";
import { PLACEHOLDER_USER_IMAGE } from "@/src/lib/placeholders";

interface TitleNavbar {
  title?: string;
  subtitle?: string;
  avatarSrc?: string | null;
}

export default function Navbar({
  title = "About Dog",
  subtitle = "บริการดูแลสุนัขครบวงจร",
  avatarSrc,
}: TitleNavbar) {
  const router = useRouter();
  const profileImage = avatarSrc?.trim() || PLACEHOLDER_USER_IMAGE;

  return (
    <header className="sticky top-0 z-50 w-full">
      <div className="bg-[#eff5ff]">
        <div className="h-[env(safe-area-inset-top)]" />

        <div className="border-b border-black/10">
          <div className="page-shell flex h-14 items-center gap-3 px-4">

            {/* Back button */}
            <button
              type="button"
              onClick={() => router.back()}
              className="
                inline-flex h-10 w-10 items-center justify-center
                rounded-full
                bg-white/70
                ring-1 ring-black/10
                hover:bg-white/90
                active:scale-[0.98]
                transition
              "
              aria-label="ย้อนกลับ"
            >
              <ChevronLeft className="h-5 w-5 text-black" />
            </button>

            {/* Title */}
            <div className="min-w-0 flex-1">
              <button 
               type="button"
               onClick={() => router.push("/")}
              className="truncate text-[16px] font-semibold text-black">
                {title}
              </button>
              <p className="truncate text-[12px] text-black/60">
                {subtitle}
              </p>
            </div>

            {/* Profile button */}
            <button
              type="button"
              onClick={() => router.push("/profile")}
              className="
                relative h-10 w-10 overflow-hidden rounded-full
                ring-1 ring-black/10
                hover:scale-[1.03]
                active:scale-[0.97]
                transition
                bg-white/90
              "
              aria-label="โปรไฟล์"
            >
              <Image
                src={profileImage}
                alt="Profile"
                fill
                className="object-cover"
              />
            </button>

          </div>
        </div>
      </div>
    </header>
  );
}
