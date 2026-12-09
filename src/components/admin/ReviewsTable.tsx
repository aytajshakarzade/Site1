"use client";
import { Trash2, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteReview } from "@/app/[locale]/admin/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatDate, tr } from "@/lib/utils";
import type { L10n } from "@/lib/types";

export type AdminReview = { id: string; author_name: string; rating: number; comment: L10n; created_at: string; listing: L10n };

export function ReviewsTable({ rows: initial }: { rows: AdminReview[] }) {
  const t = useTranslations("admin");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [del, setDel] = useState<AdminReview | null>(null);
  const [pending, start] = useTransition();
  const remove = () => del && start(async () => {
    const r = await deleteReview(del.id);
    if (!r.ok) return void toast.error(r.error);
    setRows((p) => p.filter((x) => x.id !== del.id));
    setDel(null);
    toast.success(t("reviewDeleted"));
  });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t("reviews")}</h1>
      <p className="text-xs text-ink-muted">{t("rows", { count: rows.length })}</p>
      <div className="overflow-x-auto rounded-xl2 border border-line bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-canvas-soft text-xs uppercase text-ink-muted"><tr><th className="px-4 py-3">{t("author")}</th><th className="px-4 py-3">{t("listing")}</th><th className="px-4 py-3">{t("rating")}</th><th className="px-4 py-3">{t("comment")}</th><th className="px-4 py-3 text-right">{t("actions")}</th></tr></thead>
          <tbody>
            <AnimatePresence initial={false}>
              {rows.map((r) => (
                <motion.tr key={r.id} layout exit={{ opacity: 0 }} className="border-t border-line">
                  <td className="px-4 py-3"><p className="font-medium">{r.author_name}</p><p className="text-xs text-ink-muted">{formatDate(r.created_at, locale)}</p></td>
                  <td className="px-4 py-3">{tr(r.listing, locale)}</td>
                  <td className="px-4 py-3"><span className="flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-ink" />{r.rating}</span></td>
                  <td className="max-w-sm px-4 py-3"><p className="line-clamp-2">{tr(r.comment, locale)}</p></td>
                  <td className="px-4 py-3 text-right"><button type="button" onClick={() => setDel(r)} aria-label={t("delete")} className="inline-grid h-9 w-9 place-items-center rounded-full text-[#C13515] hover:bg-[#FFF8F6]"><Trash2 className="h-4 w-4" /></button></td>
                </motion.tr>
              ))}
            </AnimatePresence>
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-ink-muted">{t("empty")}</td></tr>}
          </tbody>
        </table>
      </div>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} loading={pending} title={t("deleteReviewTitle")} text={t("deleteReviewText", { name: del?.author_name ?? "" })} confirmLabel={t("delete")} cancelLabel={t("cancel")} closeLabel={tn("close")} />
    </div>
  );
}
