"use client";

import React, { useCallback, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Upload, Trash2, ImageIcon } from "lucide-react";
import { formatDateTimeThai } from "@/src/lib/date/date.utils";

const MAX_FILE_SIZE_MB = 5;
const ACCEPT_IMAGE = "image/jpeg,image/png,image/webp";

type BannerItem = {
  id?: number;
  imageUrl?: string;
  createdAt?: string;
  // fallback fields if backend uses different naming
  newsId?: number | string;
};

function isBannerList(value: unknown): value is BannerItem[] {
  return Array.isArray(value) && value.every(
    (item) => typeof item === "object" && item !== null
  );
}

function getBannerId(item: BannerItem): string {
  const anyItem = item as any;
  const rawId = anyItem.id ?? anyItem.bannerId ?? anyItem.newsId;
  return rawId != null ? String(rawId) : "";
}

export default function AdminBannerPage() {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [fullImageUrl, setFullImageUrl] = useState<string | null>(null);

  const fetchBanners = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch("/api/news/banner", { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError((data as { error?: string }).error || `โหลดไม่สำเร็จ (${res.status})`);
        setBanners([]);
        return;
      }
      const data = await res.json();
      console.log('data', data)
      if (isBannerList(data)) {
        setBanners(data);
      } else if (Array.isArray(data)) {
        setBanners(data);
      } else if (data?.banners && isBannerList(data.banners)) {
        setBanners(data.banners);
      } else {
        setBanners([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
      setBanners([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setUploadError(null);
    if (uploadPreview) URL.revokeObjectURL(uploadPreview);
    setUploadPreview(null);
    setUploadFile(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("กรุณาเลือกไฟล์รูปภาพเท่านั้น");
      return;
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setUploadError(`ขนาดไฟล์ไม่เกิน ${MAX_FILE_SIZE_MB} MB`);
      return;
    }
    setUploadFile(file);
    setUploadPreview(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    setUploadError(null);
    try {
      const form = new FormData();
      form.append("file", uploadFile);
      const res = await fetch("/api/news/edit-banner", {
        method: "POST",
        body: form,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setUploadError((data as { error?: string }).error || "อัปโหลดไม่สำเร็จ");
        return;
      }
      if (uploadPreview) URL.revokeObjectURL(uploadPreview);
      setUploadFile(null);
      setUploadPreview(null);
      setUploadError(null);
      await fetchBanners();
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    // ตรวจสอบให้แน่ใจว่า id เป็นตัวเลขจริง ๆ ก่อนยิง API
    if (typeof id !== "number" || Number.isNaN(id)) {
      setError("ไม่สามารถลบได้: banner id ไม่ถูกต้อง");
      return;
    }

    setDeleteId(id);
    try {
      const res = await fetch(`/api/news/banner/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError((data as { error?: string }).error || "ลบไม่สำเร็จ");
        return;
      }
      setConfirmDeleteId(null);
      await fetchBanners();
    } catch (e) {
      setError(e instanceof Error ? e.message : "เกิดข้อผิดพลาด");
    } finally {
      setDeleteId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-5">
        <div className="flex items-center justify-center">
          {/* <Link
            href="/"
            className="rounded-full p-2 text-black/70 hover:bg-black/5 active:scale-95 transition"
            aria-label="กลับ"
          >
            <ArrowLeft className="h-6 w-6" />
          </Link> */}
          <h1 className="text-2xl font-extrabold text-gray-900">
            จัดการแบนเนอร์
          </h1>
        </div>

        {/* Upload */}
        <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10 space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">อัปโหลดแบนเนอร์</h2>
          <input
            type="file"
            accept={ACCEPT_IMAGE}
            onChange={onFileChange}
            className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-xl file:border-0 file:bg-black/5 file:px-4 file:py-2 file:text-sm file:font-medium file:text-gray-800"
          />
          {uploadPreview && (
            <div className="relative aspect-[2/1] max-h-40 w-full rounded-xl overflow-hidden bg-black/5">
              <Image
                src={uploadPreview}
                alt="Preview"
                fill
                className="object-contain"
                unoptimized
              />
            </div>
          )}
          {uploadError && (
            <p className="text-sm text-red-600">{uploadError}</p>
          )}
          <button
            type="button"
            onClick={handleUpload}
            disabled={!uploadFile || uploading}
            className="w-full rounded-xl bg-[#399199] py-3 text-white font-semibold disabled:opacity-50 active:scale-[0.99] transition flex items-center justify-center gap-2"
          >
            <Upload className="h-5 w-5" />
            {uploading ? "กำลังอัปโหลด..." : "อัปโหลดแบนเนอร์"}
          </button>
        </div>

        {/* List */}
        <div className="rounded-3xl bg-white p-4 ring-1 ring-black/10 space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">รายการแบนเนอร์</h2>
          {loading ? (
            <p className="text-sm text-gray-500 py-4">กำลังโหลด...</p>
          ) : error ? (
            <p className="text-sm text-red-600 py-4">{error}</p>
          ) : banners.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-gray-500">
              <ImageIcon className="h-12 w-12 mb-2 opacity-50" />
              <p className="text-sm">ยังไม่มีแบนเนอร์</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {banners.map((b) => {
                const rawId = getBannerId(b);
                const numericId = Number(rawId);
                // ถ้า id ไม่ใช่ตัวเลขจริง ๆ จะไม่แสดงปุ่มลบและไม่ยิง API
                if (!rawId || Number.isNaN(numericId)) {
                  return null;
                }
                const id = numericId;
                const imageUrl = b.imageUrl ?? (b as any).url ?? "";
                return (
                  <li
                    key={id || JSON.stringify(b)}
                    className="flex items-center gap-3 rounded-xl border border-black/10 p-3"
                  >
                    <button
                      type="button"
                      onClick={() => imageUrl && setFullImageUrl(imageUrl)}
                      className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-black/10"
                    >
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={id ? `Banner ${id}` : "Banner"}
                          fill
                          className="object-cover"
                          sizes="96px"
                          unoptimized
                        />
                      ) : (
                        <div className="absolute inset-0 grid place-items-center">
                          <ImageIcon className="h-6 w-6 text-gray-400" />
                        </div>
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      {id && (
                        <p className="text-xs text-gray-500">ID: {id}</p>
                      )}
                      {b.createdAt && (
                        <p className="text-xs text-gray-500">
                          {formatDateTimeThai(b.createdAt)}
                        </p>
                      )}
                    </div>
                    {id ? (
                      confirmDeleteId === id ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDelete(id)}
                            disabled={deleteId !== null}
                            className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                          >
                            ยืนยัน
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700"
                          >
                            ยกเลิก
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(id)}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50 transition shrink-0"
                          aria-label="ลบ"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      )
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {fullImageUrl && (
        <div
          className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center px-4"
          onClick={() => setFullImageUrl(null)}
        >
          <div
            className="relative w-full max-w-xl max-h-[90vh] rounded-2xl bg-black/80 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setFullImageUrl(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white"
            >
              ปิด
            </button>
            <div className="relative w-full h-[60vh]">
              <Image
                src={fullImageUrl}
                alt="Banner fullscreen"
                fill
                className="object-contain"
                unoptimized
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
