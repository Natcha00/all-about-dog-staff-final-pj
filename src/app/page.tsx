"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AccountMenuItem from "../components/ui/ServiceMenu";

import {
  ClipboardCheck,
  Home,
  CalendarDays,
  Dog,
  UserCog,
  FlaskConical,
  Building2,
  CircleDollarSign,
} from "lucide-react";

const iconMap: Record<string, React.ReactNode> = {
  "clipboard-check": <ClipboardCheck className="h-6 w-6" />,
  "home-check": <Home className="h-6 w-6" />,
  calendar: <CalendarDays className="h-6 w-6" />,
  dog: <Dog className="h-6 w-6" />,
  admin: <UserCog className="h-6 w-6" />,
  test: <FlaskConical className="h-6 w-6" />,
  building: <Building2 className="h-6 w-6" />,
  pricing: <CircleDollarSign className="h-6 w-6" />,
};

export const petServiceMenu = {
  pageTitle: "สัตว์เลี้ยงที่เข้าใช้บริการ",
  items: [
    {
      key: "pending-approval",
      title: "รายการรออนุมัติ",
      subtitle: "คำขอที่รอตรวจสอบ/อนุมัติ",
      iconKey: "clipboard-check",
      route: "/bookings",
      tone: "default" as const,
    },
    {
      key: "walk-in",
      title: "จองบริการแทนลูกค้า",
      subtitle: "ลงทะเบียน/จองบริการ",
      iconKey: "dog",
      route: "/walkin",
      tone: "default" as const,
    },
    {
      key: "confirm-service",
      title: "ยืนยันใช้บริการ",
      subtitle: "ยืนยันการเข้าใช้บริการ/เช็คอิน",
      iconKey: "home-check",
      route: "/checkin",
      tone: "default" as const,
    },
    {
      key: "service-schedule",
      title: "ตารางเข้าใช้บริการ",
      subtitle: "ดูตารางนัด/วันเข้าใช้บริการ",
      iconKey: "calendar",
      route: "/availability",
      tone: "default" as const,
    },
    {
      key: "admin-staff",
      title: "จัดการพนักงาน",
      subtitle: "แก้ไขพนักงาน",
      iconKey: "admin",
      route: "/staff",
      tone: "default" as const,
      adminOnly: true,
    },
    {
      key: "admin-banner",
      title: "จัดการแบนเนอร์",
      subtitle: "แก้ไขแบนเนอร์",
      iconKey: "building",
      route: "/news",
      tone: "default" as const,
      adminOnly: true,
    },
    {
      key: "admin-report",
      title: "จัดการรายงาน",
      subtitle: "รายงานการจอง",
      iconKey: "clipboard-check",
      route: "/admin/report",
      tone: "default" as const,
      adminOnly: true,
    },
    {
      key: "admin-pricing",
      title: "จัดการราคา",
      subtitle: "ราคาตามขน / สายพันธุ์ / ขนาด / VIP",
      iconKey: "pricing",
      route: "/admin/pricing",
      tone: "default" as const,
      adminOnly: true,
    },
  ],
};


export default function AccountPage() {
  const router = useRouter();
  const [showAdminMenu, setShowAdminMenu] = useState<boolean>(false);
  const [testLoginStatus, setTestLoginStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [testLoginMessage, setTestLoginMessage] = useState<string>("");
  const [adminLoginStatus, setAdminLoginStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [adminLoginMessage, setAdminLoginMessage] = useState<string>("");

  const refetchAdminMenu = async () => {
    try {
      const res = await fetch("/api/admin/menu", { cache: "no-store" });
      if (res.ok) {
        const value = await res.json();
        setShowAdminMenu(value === true);
      } else {
        setShowAdminMenu(false);
      }
    } catch {
      setShowAdminMenu(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/menu", { cache: "no-store" });
        if (cancelled) return;
        if (res.ok) {
          const value = await res.json();
          setShowAdminMenu(value === true);
        } else {
          setShowAdminMenu(false);
        }
      } catch {
        if (!cancelled) setShowAdminMenu(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const menuItems = petServiceMenu.items.filter(
    (it) => !("adminOnly" in it && it.adminOnly) || showAdminMenu
  );

  const handleTestLogin = async () => {
    setTestLoginStatus("loading");
    setTestLoginMessage("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "staff01",
          password: "password123",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTestLoginStatus("error");
        setTestLoginMessage((data as { error?: string }).error || `HTTP ${res.status}`);
        return;
      }
      setTestLoginStatus("success");
      setTestLoginMessage("Login สำเร็จ accessToken ถูกบันทึกใน cookies แล้ว");
      await refetchAdminMenu();
    } catch (e) {
      setTestLoginStatus("error");
      setTestLoginMessage(e instanceof Error ? e.message : "Network error");
    }
  };

  const handleAdminLogin = async () => {
    setAdminLoginStatus("loading");
    setAdminLoginMessage("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: "admin01",
          password: "password123",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAdminLoginStatus("error");
        setAdminLoginMessage((data as { error?: string }).error || `HTTP ${res.status}`);
        return;
      }
      setAdminLoginStatus("success");
      setAdminLoginMessage("Login แอดมินสำเร็จ accessToken ถูกบันทึกใน cookies แล้ว");
      await refetchAdminMenu();
    } catch (e) {
      setAdminLoginStatus("error");
      setAdminLoginMessage(e instanceof Error ? e.message : "Network error");
    }
  };

  return (
    <main className="min-h-dvh">
      <div className="page-shell px-4 py-6">
        <h1 className="text-center text-[34px] font-extrabold text-black">
          บัญชีผู้ใช้
        </h1>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {menuItems.map((it) => (
            <AccountMenuItem
              key={it.key}
              title={it.title}
              subtitle={it.subtitle}
              icon={iconMap[it.iconKey]}
              onClick={() => router.push(it.route)}
            />
          ))}

        </div>
      </div>
    </main>
  );
}
