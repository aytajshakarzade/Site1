"use client";
import { Trash2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteTripPlan } from "@/app/[locale]/admin/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatDate } from "@/lib/utils";

export type AdminPlan = { id: string; name: string; owner: string; check_in: string | null; check_out: string | null; count: number; listings: string; created_at: string };

export function PlansTable({ rows: initial }: { rows: AdminPlan[] }) {
  const t = useTranslations("admin");
  const tp = useTranslations("plans");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [del, setDel] = useState<AdminPlan | null>(null);
  const [pending, start] = useTransition();
  const fmt = (d: string) => formatDate(d, locale, { day: "numeric", month: "short", year: "numeric" });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t("plans")}</h1>
      <p className="text-xs text-ink-muted">{t("rows", { count: rows.length })}</p>
      <div className="overflow-x-auto rounded-xl2 border border-line bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-canvas-soft text-xs uppercase text-ink-muted"><tr><th className="px-4 py-3">{tp("name")}</th><th className="px-4 py-3">{t("owner")}</th><th className="px-4 py-3">{t("dates")}</th><th className="px-4 py-3">{t("listings")}</th><th className="px-4 py-3">{t("created")}</th><th className="px-4 py-3 text-right">{t("actions")}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="px-4 py-3 font-semibold">{r.name}</td>
                <td className="px-4 py-3">{r.owner}</td>
                <td className="whitespace-nowrap px-4 py-3">{r.check_in && r.check_out ? `${fmt(r.check_in)} – ${fmt(r.check_out)}` : tp("noDates")}</td>
                <td className="max-w-xs px-4 py-3"><p className="font-semibold">{tp("stays", { count: r.count })}</p><p className="line-clamp-1 text-xs text-ink-muted">{r.listings}</p></td>
                <td className="px-4 py-3">{fmt(r.created_at)}</td>
                <td className="px-4 py-3 text-right"><button type="button" onClick={() => setDel(r)} aria-label={t("delete")} className="inline-grid h-9 w-9 place-items-center rounded-full text-[#C13515] hover:bg-[#FFF8F6]"><Trash2 className="h-4 w-4" /></button></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-muted">{t("empty")}</td></tr>}
          </tbody>
        </table>
      </div>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} loading={pending} onConfirm={() => del && start(async () => { const r = await deleteTripPlan(del.id); if (!r.ok) return void toast.error(r.error); setRows((p) => p.filter((x) => x.id !== del.id)); setDel(null); toast.success(t("planDeleted")); })}
        title={t("deletePlanTitle")} text={del?.name ?? ""} confirmLabel={t("delete")} cancelLabel={t("cancel")} closeLabel={tn("close")} />
    </div>
  );
}
