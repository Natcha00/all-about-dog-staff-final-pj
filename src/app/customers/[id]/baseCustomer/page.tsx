"use client";

import { fetchCustomerDogs, fetchCustomerProfile } from "@/src/lib/StatusBookings/customer.api";
import { CustomerDog, CustomerProfile } from "@/src/lib/StatusBookings/customer.types";
import { MapPin } from "lucide-react";
import Image from "next/image";
import { PLACEHOLDER_USER_IMAGE } from "@/src/lib/placeholders";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import PageLoading from "@/src/components/ui/PageLoading";

function Label({ children }: { children: React.ReactNode }) {
    return <p className="text-sm font-semibold text-black/80 mb-1.5">{children}</p>;
}

function ReadonlyInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
    const { className, ...rest } = props;

    return (
        <input
            {...rest}
            readOnly
            className={[
                "h-11 w-full rounded-2xl border bg-white px-4 text-sm outline-none",
                "border-black/10",
                "bg-black/5 text-black/70",
                className || "",
            ].join(" ")}
        />
    );
}

export default function BaseCustomer() {
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<CustomerProfile | null>(null);
    const params = useParams<{ id: string }>();
    const [dogs, setDogs] = useState<CustomerDog[]>([]);

    const idRaw = params?.id ? decodeURIComponent(params.id) : "";
    const firstName = useMemo(() => {
        const parts = (profile?.name ?? "").trim().split(/\s+/).filter(Boolean);
        return parts[0] ?? "-";
    }, [profile?.name]);

    const lastName = useMemo(() => {
        const parts = (profile?.name ?? "").trim().split(/\s+/).filter(Boolean);
        if (parts.length <= 1) return "-";
        return parts.slice(1).join(" ");
    }, [profile?.name]);

    useEffect(() => {
        let alive = true;
        setLoading(true);

        Promise.all([fetchCustomerProfile(idRaw), fetchCustomerDogs(idRaw)])
            .then(([p, ds]) => {
                if (!alive) return;
                setProfile(p);
                setDogs(ds);
            })
            .finally(() => {
                if (!alive) return;
                setLoading(false);
            });

        return () => {
            alive = false;
        };
    }, [idRaw]);



    return (
        <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
            <div className="w-full pt-8 space-y-4">
                <h1 className="text-center text-2xl font-extrabold text-black">ข้อมูลส่วนตัว</h1>
                <section className="rounded-3xl bg-white/70 ring-1 ring-black/5 shadow-sm p-5 space-y-4">
                    <p className="text-sm font-extrabold text-black/80">ข้อมูลหลัก</p>

                    {loading ? (
                        <PageLoading fullScreen={false} message="กำลังโหลด..." />
                    ) : !profile ? (
                        <div className="rounded-2xl bg-white border border-black/5 p-4 text-sm text-gray-600">
                            ไม่พบข้อมูลลูกค้า (id: {idRaw})
                        </div>
                    ) : (
                        <>
                            <div className="flex justify-center pb-4">
                                <div className="relative h-20 w-20 rounded-full bg-white ring-1 ring-black/10 overflow-hidden">
                                    <Image
                                        src={profile.profilePictureUrl || PLACEHOLDER_USER_IMAGE}
                                        alt={profile.name}
                                        fill
                                        className="object-cover"
                                        sizes="80px"
                                        unoptimized={!!profile.profilePictureUrl}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>ชื่อ</Label>
                                    <ReadonlyInput value={firstName} />
                                </div>
                                <div>
                                    <Label>นามสกุล</Label>
                                    <ReadonlyInput value={lastName} />
                                </div>
                            </div>

                            <div>
                                <Label>เบอร์โทรศัพท์</Label>
                                <ReadonlyInput value={profile.phone ?? "-"} />
                            </div>

                            <div className="pt-2 border-t border-black/5">
                                <p className="text-sm font-extrabold text-black/80 mb-3">ที่อยู่</p>
                                <div className="rounded-2xl border border-black/10 bg-black/5 p-3">
                                    <div className="flex items-start gap-2 text-black/70">
                                        <MapPin className="h-4 w-4 mt-0.5" />
                                        <p className="text-sm leading-relaxed">
                                            {profile.address ?? "-"}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-black/5">
                                <p className="text-sm font-extrabold text-black/80 mb-2">อีเมล</p>
                                <ReadonlyInput value={profile.email ?? "-"} />
                            </div>

                            <div className="pt-2 border-t border-black/5">
                                {/* <p className="text-sm font-extrabold text-black/80 mb-2">หมายเหตุ</p> */}
                                <div className="rounded-2xl border border-black/10 bg-black/5 p-3">
                                    <p className="text-sm text-black/70 leading-relaxed">{profile.note ?? "-"}</p>
                                </div>
                            </div>
                        </>
                    )}
                </section>
            </div>
        </main>
    )
}