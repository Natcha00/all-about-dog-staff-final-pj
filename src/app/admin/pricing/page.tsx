"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import type { AdminBreed, CoatType, SizeKind } from "@/src/lib/admin/pricing.types";
import {
  createBreedPricing,
  createCoatPricing,
  createSizePricing,
  createVipPricing,
  deleteBreedPricing,
  deleteCoatPricing,
  deleteSizePricing,
  deleteVipPricing,
  fetchAdminBreeds,
  fetchBreedPricingList,
  fetchCoatPricingList,
  fetchSizePricingList,
  fetchVipPricingList,
  offeringDisplayName,
  patchBreedPricing,
  patchCoatPricing,
  patchSizePricing,
  patchVipPricing,
} from "@/src/lib/admin/pricing.api";
import type { OfferBreedPricing, OfferCoatPricing, OfferSizePricing, OfferVipPricing } from "@/src/lib/admin/pricing.types";

type ServiceKey = "swimming" | "boarding";
type LeafKey = "coat" | "breed" | "size" | "vip";

const SWIMMING_SUB: { key: LeafKey; label: string; hint: string }[] = [
  { key: "coat", label: "ขน", hint: "สั้น · ยาว · สองชั้น" },
  { key: "breed", label: "สายพันธุ์", hint: "รายสายพันธุ์" },
];

const BOARDING_SUB: { key: LeafKey; label: string; hint: string }[] = [
  { key: "size", label: "ขนาด", hint: "ตามน้ำหนัก / ขนาด" },
  { key: "vip", label: "VIP", hint: "ห้องพิเศษ" },
];

const COAT_OPTIONS: CoatType[] = ["ขนสั้น", "ขนยาว", "ขนสองชั้น"];

function numOrNull(s: string): number | null {
  const t = s.trim();
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function numReq(s: string): number {
  const n = Number(s.trim());
  return Number.isFinite(n) ? n : NaN;
}

/** List/detail may use `breedId` and/or nested `breed.id` */
function breedIdFromRow(row: OfferBreedPricing | undefined): string {
  if (!row) return "";
  const raw = row.breedId ?? row.breed?.id;
  if (raw == null) return "";
  return String(raw);
}

function ModalShell({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal
        className="max-h-[min(90dvh,720px)] w-full page-shell overflow-y-auto rounded-3xl bg-white p-5 shadow-xl ring-1 ring-black/10"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-gray-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-gray-500 hover:bg-black/[0.05]"
            aria-label="ปิด"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium text-gray-600">{label}</label>
      {children}
    </div>
  );
}

function FixedContextHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl bg-black/[0.04] px-3 py-2.5 text-xs leading-relaxed text-gray-700 ring-1 ring-black/5">
      {children}
    </p>
  );
}

export default function AdminPricingPage() {
  const [service, setService] = useState<ServiceKey>("swimming");
  const [leaf, setLeaf] = useState<LeafKey>("coat");
  const [breeds, setBreeds] = useState<AdminBreed[]>([]);

  const [coatRows, setCoatRows] = useState<OfferCoatPricing[]>([]);
  const [breedRows, setBreedRows] = useState<OfferBreedPricing[]>([]);
  const [sizeRows, setSizeRows] = useState<OfferSizePricing[]>([]);
  const [vipRows, setVipRows] = useState<OfferVipPricing[]>([]);

  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [modal, setModal] = useState<
    | { kind: "coat"; mode: "add" | "edit"; row?: OfferCoatPricing }
    | { kind: "breed"; mode: "add" | "edit"; row?: OfferBreedPricing }
    | { kind: "size"; mode: "add" | "edit"; row?: OfferSizePricing }
    | { kind: "vip"; mode: "add" | "edit"; row?: OfferVipPricing }
    | null
  >(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const b = await fetchAdminBreeds();
        if (!cancelled) setBreeds(b);
      } catch {
        if (!cancelled) setBreeds([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const tab = leaf;

  const reloadList = useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      if (leaf === "coat") setCoatRows(await fetchCoatPricingList());
      else if (leaf === "breed") setBreedRows(await fetchBreedPricingList());
      else if (leaf === "size") setSizeRows(await fetchSizePricingList());
      else setVipRows(await fetchVipPricingList());
    } catch (e) {
      setListError(e instanceof Error ? e.message : "โหลดไม่สำเร็จ");
    } finally {
      setListLoading(false);
    }
  }, [leaf]);

  useEffect(() => {
    reloadList();
  }, [reloadList]);

  const selectService = (s: ServiceKey) => {
    setService(s);
    setLeaf(s === "swimming" ? "coat" : "size");
  };

  const breedById = useMemo(() => {
    const m = new Map<number, AdminBreed>();
    breeds.forEach((b) => m.set(b.id, b));
    return m;
  }, [breeds]);

  const deleteRow = async () => {
    if (!modal || modal.mode !== "edit") return;
    const id = modal.row?.id;
    if (!id || !confirm("ลบรายการนี้?")) return;
    setSaving(true);
    setFormError(null);
    try {
      if (modal.kind === "coat") await deleteCoatPricing(id);
      else if (modal.kind === "breed") await deleteBreedPricing(id);
      else if (modal.kind === "size") await deleteSizePricing(id);
      else await deleteVipPricing(id);
      setModal(null);
      await reloadList();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "ลบไม่สำเร็จ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F9FC] px-4 py-6 pb-28 page-shell">
      <div className="w-full space-y-4">
        <header className="text-center space-y-1">
          <h1 className="text-2xl font-extrabold text-gray-900">จัดการราคา</h1>
          <p className="text-xs text-gray-500">ว่ายน้ำ · ขน / สายพันธุ์ — ฝากเลี้ยง · ขนาด / VIP</p>
        </header>

        <section className="rounded-3xl bg-white p-4 ring-1 ring-black/10 shadow-sm space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-600">บริการ</label>
            <div
              role="tablist"
              aria-label="บริการหลัก"
              className="flex gap-2"
            >
              {(
                [
                  { key: "swimming" as const, label: "ว่ายน้ำ" },
                  { key: "boarding" as const, label: "ฝากเลี้ยง" },
                ] as const
              ).map(({ key, label }) => {
                const active = service === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => selectService(key)}
                    className={[
                      "min-h-[44px] flex-1 rounded-full px-3 py-2 text-sm font-semibold border transition active:scale-[0.99]",
                      "outline-none focus-visible:ring-2 focus-visible:ring-black/10",
                      active
                        ? "bg-[#F0A23A]/15 border-[#F0A23A] text-[#B86B12]"
                        : "bg-white border-black/10 text-gray-700 hover:bg-black/5",
                    ].join(" ")}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-black/5 pt-4 space-y-2">
            <label className="block text-sm font-medium text-gray-600">ประเภทราคา</label>
            <p className="text-[11px] text-gray-500">
              {service === "swimming" ? "ตั้งราคาตามประเภทขนและสายพันธุ์" : "ตั้งราคาตามขนาดและแพ็ก VIP"}
            </p>
            <div
              role="tablist"
              aria-label="ประเภทราคา"
              className="flex flex-wrap gap-2 justify-center"
            >
              {(service === "swimming" ? SWIMMING_SUB : BOARDING_SUB).map((t) => {
                const active = leaf === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    title={t.hint}
                    onClick={() => setLeaf(t.key)}
                    className={[
                      "rounded-full px-3 py-2 text-sm font-semibold border transition whitespace-nowrap active:scale-[0.99]",
                      "outline-none focus-visible:ring-2 focus-visible:ring-black/10",
                      active
                        ? "bg-[#F0A23A]/15 border-[#F0A23A] text-[#B86B12]"
                        : "bg-white border-black/10 text-gray-700 hover:bg-black/5",
                    ].join(" ")}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {listError && (
          <div className="rounded-xl bg-red-50 px-3 py-2.5 ring-1 ring-red-200">
            <p className="text-sm text-red-700">{listError}</p>
          </div>
        )}

        {(tab === "coat" || tab === "breed") && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                if (tab === "coat") setModal({ kind: "coat", mode: "add" });
                else setModal({ kind: "breed", mode: "add" });
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#F0A23A] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#e99625] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              เพิ่ม
            </button>
          </div>
        )}

        <section className="rounded-3xl bg-white p-4 ring-1 ring-black/10 shadow-sm min-h-[200px]">
          {listLoading ? (
            <p className="text-center text-sm text-gray-500 py-8">กำลังโหลด...</p>
          ) : tab === "coat" ? (
            <CoatTable
              rows={coatRows}
              onEdit={(row) => {
                setFormError(null);
                setModal({ kind: "coat", mode: "edit", row });
              }}
            />
          ) : tab === "breed" ? (
            <BreedTable
              rows={breedRows}
              breedById={breedById}
              onEdit={(row) => {
                setFormError(null);
                setModal({ kind: "breed", mode: "edit", row });
              }}
            />
          ) : tab === "size" ? (
            <SizeTable
              rows={sizeRows}
              onEdit={(row) => {
                setFormError(null);
                setModal({ kind: "size", mode: "edit", row });
              }}
            />
          ) : (
            <VipTable
              rows={vipRows}
              onEdit={(row) => {
                setFormError(null);
                setModal({ kind: "vip", mode: "edit", row });
              }}
            />
          )}
        </section>
      </div>

      {modal?.kind === "coat" && (
        <CoatModal
          modal={modal}
          formError={formError}
          saving={saving}
          onClose={() => setModal(null)}
          onDelete={deleteRow}
          onSubmit={async (payload) => {
            setSaving(true);
            setFormError(null);
            try {
              if (modal.mode === "add") await createCoatPricing(payload);
              else if (modal.row) await patchCoatPricing(modal.row.id, payload);
              setModal(null);
              await reloadList();
            } catch (e) {
              setFormError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}

      {modal?.kind === "breed" && (
        <BreedModal
          key={modal.mode === "edit" && modal.row ? `breed-${modal.row.id}` : "breed-add"}
          modal={modal}
          breeds={breeds}
          formError={formError}
          saving={saving}
          onClose={() => setModal(null)}
          onDelete={deleteRow}
          onSubmit={async (payload) => {
            setSaving(true);
            setFormError(null);
            try {
              if (modal.mode === "add") await createBreedPricing(payload);
              else if (modal.row) await patchBreedPricing(modal.row.id, payload);
              setModal(null);
              await reloadList();
            } catch (e) {
              setFormError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}

      {modal?.kind === "size" && (
        <SizeModal
          modal={modal}
          formError={formError}
          saving={saving}
          onClose={() => setModal(null)}
          onDelete={deleteRow}
          onSubmit={async (payload) => {
            setSaving(true);
            setFormError(null);
            try {
              if (modal.mode === "add") await createSizePricing(payload);
              else if (modal.row) await patchSizePricing(modal.row.id, payload);
              setModal(null);
              await reloadList();
            } catch (e) {
              setFormError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}

      {modal?.kind === "vip" && (
        <VipModal
          modal={modal}
          formError={formError}
          saving={saving}
          onClose={() => setModal(null)}
          onDelete={deleteRow}
          onSubmit={async (payload) => {
            setSaving(true);
            setFormError(null);
            try {
              if (modal.mode === "add") await createVipPricing(payload);
              else if (modal.row) await patchVipPricing(modal.row.id, payload);
              setModal(null);
              await reloadList();
            } catch (e) {
              setFormError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
            } finally {
              setSaving(false);
            }
          }}
        />
      )}
    </main>
  );
}

function CoatTable({
  rows,
  onEdit,
}: {
  rows: OfferCoatPricing[];
  onEdit: (row: OfferCoatPricing) => void;
}) {
  if (rows.length === 0) {
    return <p className="text-center text-sm text-gray-500 py-6">ยังไม่มีรายการ</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li
          key={r.id}
          className="flex items-start justify-between gap-3 rounded-2xl bg-black/[0.02] px-3 py-3 ring-1 ring-black/5"
        >
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-bold text-gray-900">
              {r.coat} · {offeringDisplayName(r.offering, "ว่ายน้ำ")}
            </p>
            <p className="text-xs text-gray-600">
              น้ำหนัก: {r.minWeightKg ?? "—"} – {r.maxWeightKg ?? "—"} kg · ราคา {String(r.price)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEdit(r)}
            className="shrink-0 rounded-xl p-2 text-[#F0A23A] hover:bg-[#F0A23A]/10"
            aria-label="แก้ไข"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function BreedTable({
  rows,
  breedById,
  onEdit,
}: {
  rows: OfferBreedPricing[];
  breedById: Map<number, AdminBreed>;
  onEdit: (row: OfferBreedPricing) => void;
}) {
  if (rows.length === 0) {
    return <p className="text-center text-sm text-gray-500 py-6">ยังไม่มีรายการ</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const bid = r.breedId ?? r.breed?.id;
        const bn = r.breed?.nameTh ?? (bid != null ? breedById.get(bid)?.nameTh : undefined) ?? (bid != null ? `#${bid}` : "—");
        return (
          <li
            key={r.id}
            className="flex items-start justify-between gap-3 rounded-2xl bg-black/[0.02] px-3 py-3 ring-1 ring-black/5"
          >
            <div className="min-w-0 space-y-1 text-sm">
              <p className="font-bold text-gray-900">
                {bn} · {offeringDisplayName(r.offering, "ว่ายน้ำ")}
              </p>
              <p className="text-xs text-gray-600">
                ปกติ {String(r.normalPrice)} · พิเศษ {String(r.specialPrice)}
                {(r.minWeightKg != null || r.maxWeightKg != null) && (
                  <> · น้ำหนัก {r.minWeightKg ?? "—"} – {r.maxWeightKg ?? "—"}</>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onEdit(r)}
              className="shrink-0 rounded-xl p-2 text-[#F0A23A] hover:bg-[#F0A23A]/10"
              aria-label="แก้ไข"
            >
              <Pencil className="h-4 w-4" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function SizeTable({
  rows,
  onEdit,
}: {
  rows: OfferSizePricing[];
  onEdit: (row: OfferSizePricing) => void;
}) {
  if (rows.length === 0) {
    return <p className="text-center text-sm text-gray-500 py-6">ยังไม่มีรายการ</p>;
  }
  const label = (s: SizeKind) => (s === "small" ? "เล็ก (small)" : "ใหญ่ (large)");
  const buildingFallback = (s: SizeKind) => (s === "large" ? "ตึกใหญ่" : "ตึกเล็ก");
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li
          key={r.id}
          className="flex items-start justify-between gap-3 rounded-2xl bg-black/[0.02] px-3 py-3 ring-1 ring-black/5"
        >
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-bold text-gray-900">
              {label(r.size)} · {offeringDisplayName(r.offering, buildingFallback(r.size))}
            </p>
            <p className="text-xs text-gray-600">
              ปกติ {String(r.normalPrice)} · พิเศษ {String(r.specialPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEdit(r)}
            className="shrink-0 rounded-xl p-2 text-[#F0A23A] hover:bg-[#F0A23A]/10"
            aria-label="แก้ไข"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function VipTable({
  rows,
  onEdit,
}: {
  rows: OfferVipPricing[];
  onEdit: (row: OfferVipPricing) => void;
}) {
  if (rows.length === 0) {
    return <p className="text-center text-sm text-gray-500 py-6">ยังไม่มีรายการ</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li
          key={r.id}
          className="flex items-start justify-between gap-3 rounded-2xl bg-black/[0.02] px-3 py-3 ring-1 ring-black/5"
        >
          <div className="min-w-0 space-y-1 text-sm">
            <p className="font-bold text-gray-900">VIP · {offeringDisplayName(r.offering, "VIP ฝาก")}</p>
            <p className="text-xs text-gray-600">
              ปกติ {String(r.normalPrice)} · พิเศษ {String(r.specialPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEdit(r)}
            className="shrink-0 rounded-xl p-2 text-[#F0A23A] hover:bg-[#F0A23A]/10"
            aria-label="แก้ไข"
          >
            <Pencil className="h-4 w-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function CoatModal({
  modal,
  formError,
  saving,
  onClose,
  onDelete,
  onSubmit,
}: {
  modal: { mode: "add" | "edit"; row?: OfferCoatPricing };
  formError: string | null;
  saving: boolean;
  onClose: () => void;
  onDelete: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [coat, setCoat] = useState<CoatType>(modal.row?.coat ?? "ขนสั้น");
  const [minW, setMinW] = useState(modal.row?.minWeightKg != null ? String(modal.row.minWeightKg) : "");
  const [maxW, setMaxW] = useState(modal.row?.maxWeightKg != null ? String(modal.row.maxWeightKg) : "");
  const [price, setPrice] = useState(modal.row ? String(modal.row.price) : "");

  const title = modal.mode === "add" ? "เพิ่มราคาตามขน" : "แก้ไขราคาตามขน";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const p = numReq(price);
    if (!Number.isFinite(p)) {
      setLocalError("กรุณาระบุราคาเป็นตัวเลข");
      return;
    }
    const payload: Record<string, unknown> = {
      coat,
      minWeightKg: numOrNull(minW),
      maxWeightKg: numOrNull(maxW),
      price: p,
    };
    void onSubmit(payload);
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <FixedContextHint>
          บริการ <strong>ว่ายน้ำ</strong>
        </FixedContextHint>
        <Field label="ประเภทขน">
          <select
            value={coat}
            onChange={(e) => setCoat(e.target.value as CoatType)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
          >
            {COAT_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field label="น้ำหนักต่ำสุด (kg)">
          <input
            value={minW}
            onChange={(e) => setMinW(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        <Field label="น้ำหนักไม่เกิน (kg)">
          <p className="text-xs text-gray-600 leading-relaxed mb-1">
            (ถ้าไม่กรอก น้ำหนักไม่จำกัด)
          </p>
          <input
            value={maxW}
            onChange={(e) => setMaxW(e.target.value)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        <Field label="ราคา">
          <input
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        {(formError || localError) && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {formError ?? localError}
          </div>
        )}
        <div className="flex flex-col gap-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#F0A23A] py-3 font-extrabold text-white shadow-sm transition hover:bg-[#e99625] active:scale-[0.99] disabled:opacity-50"
          >
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </button>
          {modal.mode === "edit" && (
            <button
              type="button"
              disabled={saving}
              onClick={onDelete}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 py-3 font-bold text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              ลบ
            </button>
          )}
        </div>
      </form>
    </ModalShell>
  );
}

function BreedModal({
  modal,
  breeds,
  formError,
  saving,
  onClose,
  onDelete,
  onSubmit,
}: {
  modal: { mode: "add" | "edit"; row?: OfferBreedPricing };
  breeds: AdminBreed[];
  formError: string | null;
  saving: boolean;
  onClose: () => void;
  onDelete: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [breedId, setBreedId] = useState(() =>
    modal.row ? breedIdFromRow(modal.row) : breeds[0]?.id != null ? String(breeds[0].id) : ""
  );
  const [normalPrice, setNormalPrice] = useState(modal.row ? String(modal.row.normalPrice) : "");
  const [specialPrice, setSpecialPrice] = useState(modal.row ? String(modal.row.specialPrice) : "");
  const [minW, setMinW] = useState(modal.row?.minWeightKg != null ? String(modal.row.minWeightKg) : "");
  const [maxW, setMaxW] = useState(modal.row?.maxWeightKg != null ? String(modal.row.maxWeightKg) : "");

  const title = modal.mode === "add" ? "เพิ่มราคาตามสายพันธุ์" : "แก้ไขราคาตามสายพันธุ์";

  const breedIdsInList = useMemo(() => new Set(breeds.map((b) => b.id)), [breeds]);
  const currentBreedNum = numReq(breedId);
  const breedMissingFromList =
    Number.isFinite(currentBreedNum) && !breedIdsInList.has(currentBreedNum) && breedId !== "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const bid = numReq(breedId);
    const n = numReq(normalPrice);
    const s = numReq(specialPrice);
    if (![bid, n, s].every((x) => Number.isFinite(x))) {
      setLocalError("กรุณากรอกสายพันธุ์และราคาให้ครบถ้วนเป็นตัวเลข");
      return;
    }
    const payload: Record<string, unknown> = {
      breedId: bid,
      normalPrice: n,
      specialPrice: s,
      minWeightKg: numOrNull(minW),
      maxWeightKg: numOrNull(maxW),
    };
    void onSubmit(payload);
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <FixedContextHint>
          บริการ <strong>ว่ายน้ำ</strong>
        </FixedContextHint>
        <Field label="สายพันธุ์">
          {breeds.length > 0 ? (
            <select
              value={breedId}
              onChange={(e) => setBreedId(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="">— เลือกสายพันธุ์ —</option>
              {breedMissingFromList && modal.row && (
                <option value={breedId}>
                  {modal.row.breed?.nameTh ?? `สายพันธุ์ #${breedId} (ไม่อยู่ในรายการ)`}
                </option>
              )}
              {breeds.map((b) => (
                <option key={b.id} value={String(b.id)}>
                  {b.nameTh}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="number"
              value={breedId}
              onChange={(e) => setBreedId(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              placeholder="breedId"
            />
          )}
        </Field>
        <Field label="ราคาปกติ">
          <input
            value={normalPrice}
            onChange={(e) => setNormalPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        <Field label="ราคาพิเศษ">
          <input
            value={specialPrice}
            onChange={(e) => setSpecialPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        <Field label="น้ำหนักต่ำสุด (kg) — ไม่บังคับ">
          <input value={minW} onChange={(e) => setMinW(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm" />
        </Field>
        <Field label="น้ำหนักสูงสุด (kg) — ไม่บังคับ">
          <input value={maxW} onChange={(e) => setMaxW(e.target.value)} className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm" />
        </Field>
        {(formError || localError) && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {formError ?? localError}
          </div>
        )}
        <div className="flex flex-col gap-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#F0A23A] py-3 font-extrabold text-white shadow-sm transition hover:bg-[#e99625] active:scale-[0.99] disabled:opacity-50"
          >
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </button>
          {modal.mode === "edit" && (
            <button
              type="button"
              disabled={saving}
              onClick={onDelete}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 py-3 font-bold text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              ลบ
            </button>
          )}
        </div>
      </form>
    </ModalShell>
  );
}

function SizeModal({
  modal,
  formError,
  saving,
  onClose,
  onDelete,
  onSubmit,
}: {
  modal: { mode: "add" | "edit"; row?: OfferSizePricing };
  formError: string | null;
  saving: boolean;
  onClose: () => void;
  onDelete: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [size, setSize] = useState<SizeKind>(modal.row?.size ?? "small");
  const [normalPrice, setNormalPrice] = useState(modal.row ? String(modal.row.normalPrice) : "");
  const [specialPrice, setSpecialPrice] = useState(modal.row ? String(modal.row.specialPrice) : "");

  const title = modal.mode === "add" ? "เพิ่มราคาตามขนาด" : "แก้ไขราคาตามขนาด";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const n = numReq(normalPrice);
    const s = numReq(specialPrice);
    if (![n, s].every((x) => Number.isFinite(x))) {
      setLocalError("กรุณากรอกราคาให้ครบถ้วนเป็นตัวเลข");
      return;
    }
    void onSubmit({ size, normalPrice: n, specialPrice: s });
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <FixedContextHint>
          <strong>หมาพันธุ์ใหญ่</strong> → ตึกใหญ่ · <strong>หมาพันธุ์เล็ก</strong> → ตึกเล็ก
        </FixedContextHint>
        <Field label="ขนาด">
          <div className="flex gap-2">
            {(["small", "large"] as const).map((sz) => (
              <label
                key={sz}
                className={[
                  "flex-1 cursor-pointer rounded-xl border-2 px-3 py-2 text-center text-sm font-semibold transition",
                  size === sz ? "border-[#F0A23A] bg-[#F0A23A]/10 text-[#B86B12]" : "border-gray-200 bg-gray-50",
                ].join(" ")}
              >
                <input
                  type="radio"
                  name="size"
                  className="sr-only"
                  checked={size === sz}
                  onChange={() => setSize(sz)}
                />
                {sz === "small" ? "เล็ก" : "ใหญ่"}
              </label>
            ))}
          </div>
        </Field>
        <Field label="ราคาปกติ">
          <input
            value={normalPrice}
            onChange={(e) => setNormalPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        <Field label="ราคาพิเศษ">
          <input
            value={specialPrice}
            onChange={(e) => setSpecialPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        {(formError || localError) && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {formError ?? localError}
          </div>
        )}
        <div className="flex flex-col gap-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#F0A23A] py-3 font-extrabold text-white shadow-sm transition hover:bg-[#e99625] active:scale-[0.99] disabled:opacity-50"
          >
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </button>
          {modal.mode === "edit" && (
            <button
              type="button"
              disabled={saving}
              onClick={onDelete}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 py-3 font-bold text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              ลบ
            </button>
          )}
        </div>
      </form>
    </ModalShell>
  );
}

function VipModal({
  modal,
  formError,
  saving,
  onClose,
  onDelete,
  onSubmit,
}: {
  modal: { mode: "add" | "edit"; row?: OfferVipPricing };
  formError: string | null;
  saving: boolean;
  onClose: () => void;
  onDelete: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [normalPrice, setNormalPrice] = useState(modal.row ? String(modal.row.normalPrice) : "");
  const [specialPrice, setSpecialPrice] = useState(modal.row ? String(modal.row.specialPrice) : "");

  const title = modal.mode === "add" ? "เพิ่มราคา VIP" : "แก้ไขราคา VIP";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const n = numReq(normalPrice);
    const s = numReq(specialPrice);
    if (![n, s].every((x) => Number.isFinite(x))) {
      setLocalError("กรุณากรอกราคาให้ครบถ้วนเป็นตัวเลข");
      return;
    }
    void onSubmit({ normalPrice: n, specialPrice: s });
  };

  return (
    <ModalShell title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <FixedContextHint>
           <strong>ตึก VIP</strong>
        </FixedContextHint>
        <Field label="ราคาปกติ">
          <input
            value={normalPrice}
            onChange={(e) => setNormalPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        <Field label="ราคาพิเศษ">
          <input
            value={specialPrice}
            onChange={(e) => setSpecialPrice(e.target.value)}
            required
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
            inputMode="decimal"
          />
        </Field>
        {(formError || localError) && (
          <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
            {formError ?? localError}
          </div>
        )}
        <div className="flex flex-col gap-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-2xl bg-[#F0A23A] py-3 font-extrabold text-white shadow-sm transition hover:bg-[#e99625] active:scale-[0.99] disabled:opacity-50"
          >
            {saving ? "กำลังบันทึก..." : "บันทึก"}
          </button>
          {modal.mode === "edit" && (
            <button
              type="button"
              disabled={saving}
              onClick={onDelete}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 py-3 font-bold text-red-700 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              ลบ
            </button>
          )}
        </div>
      </form>
    </ModalShell>
  );
}
