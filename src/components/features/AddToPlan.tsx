"use client";
import { CalendarPlus, Check, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { usePlans } from "@/hooks/usePlans";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export function AddToPlan({ listingId, variant = "inline" }: { listingId: string; variant?: "inline" | "button" }) {
  const t = useTranslations("plans");
  const tn = useTranslations("nav");
  const { plans, create, addListing } = usePlans();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const add = (id: string, n: string) => { addListing(id, listingId); toast.success(t("added", { name: n })); setOpen(false); };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cn(variant === "inline" ? "inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold underline-offset-4 hover:bg-canvas-soft hover:underline" : "inline-flex items-center gap-2 rounded-lg border border-ink px-4 py-2.5 text-sm font-semibold hover:bg-canvas-soft")}>
        <CalendarPlus className="h-4 w-4" /> {t("addTo")}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("addTo")} closeLabel={tn("close")} size="sm">
        <div className="space-y-4 p-6">
          {plans.length > 0 && (
            <ul className="space-y-2">
              {plans.map((p) => {
                const has = p.listingIds.includes(listingId);
                return (
                  <li key={p.id}>
                    <button type="button" disabled={has} onClick={() => add(p.id, p.name)} className="flex w-full items-center justify-between rounded-xl border border-line px-4 py-3 text-left hover:border-ink disabled:opacity-60">
                      <span><span className="block font-semibold">{p.name}</span><span className="text-xs text-ink-muted">{has ? t("already") : t("stays", { count: p.listingIds.length })}</span></span>
                      {has ? <Check className="h-4 w-4 text-[#008A05]" /> : <Plus className="h-4 w-4" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <form onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; const p = create(name, null, null); add(p.id, p.name); setName(""); }} className="space-y-2">
            <label htmlFor="plan-name" className="text-sm font-semibold">{plans.length ? t("new") : t("createFirst")}</label>
            <div className="flex gap-2">
              <input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t("namePh")} className="h-11 min-w-0 flex-1 rounded-lg border border-[#B0B0B0] px-3 outline-none focus:border-2 focus:border-ink" />
              <Button type="submit" variant="dark" disabled={!name.trim()}>{t("create")}</Button>
            </div>
          </form>
        </div>
      </Modal>
    </>
  );
}
