"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import PaymentTabs from "@/src/components/ui/payments/PaymentTabs";
import PaymentSearchBar from "@/src/components/ui/payments/PaymentSearchBar";
import PaymentList from "@/src/components/ui/payments/PaymentList";

import { mockPayments } from "@/src/lib/payments/paymentMock";
import { tabStatusMap, type PaymentTabKey, type PaymentStatus } from "@/src/lib/payments/paymentTabs";

export default function PaymentsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<PaymentTabKey>("pending");
  const [q, setQ] = useState("");

  const counts = useMemo(() => {
    const c: Partial<Record<PaymentTabKey, number>> = {};
    (Object.keys(tabStatusMap) as PaymentTabKey[]).forEach((k) => {
      c[k] = mockPayments.filter((x) => tabStatusMap[k].includes(x.status)).length;
    });
    return c;
  }, []);

  const list = useMemo(() => {
    const allowed: PaymentStatus[] = tabStatusMap[tab];
    const base = mockPayments.filter((x) => allowed.includes(x.status));

    const keyword = q.trim().toLowerCase();
    if (!keyword) return base;

    return base.filter((x) =>
      `${x.code} ${x.serviceTitle} ${x.slipPayerName ?? ""} ${x.slipRef ?? ""}`
        .toLowerCase()
        .includes(keyword)
    );
  }, [tab, q]);

  return (
    <div className="page-shell space-y-4">
      <header className="pt-2 text-center">
        <h1 className="text-[22px] font-extrabold text-black">
          ตรวจสอบสลิปและยืนยันการชำระ
        </h1>
        <p className="mt-1 text-[12px] text-black/55">
          เลือกรายการเพื่อดูรายละเอียด และดำเนินการตามขั้นตอน
        </p>
      </header>

      <PaymentTabs value={tab} onChange={setTab} counts={counts} />
      <PaymentSearchBar q={q} onChange={setQ} />

      <PaymentList
        items={list}
        onOpen={(code) => router.push(`/payments/${code}`)}
      />
    </div>
  );
}
