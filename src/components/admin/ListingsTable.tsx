"use client";
import { Pencil, Plus, Trash2, Search, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { deleteListing, setListingActive } from "@/app/[locale]/admin/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SmartImage } from "@/components/ui/SmartImage";
import { LISTING_TYPES, REGIONS, type L10n } from "@/lib/types";
import { cn, formatMoney, tr } from "@/lib/utils";

export type AdminListingRow = { id: string; slug: string; title: L10n; region: string; type: string; price: number; maxGuests: number; isActive: boolean; isFeatured: boolean; rating: number; image: string };

export function ListingsTable({ rows: initial }: { rows: AdminListingRow[] }) {
  const t = useTranslations("admin");
  const tr_ = useTranslations("regions");
  const tt = useTranslations("types");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("");
  const [type, setType] = useState("");
  const [del, setDel] = useState<AdminListingRow | null>(null);
  const [pending, start] = useTransition();
  const filtered = useMemo(() => rows.filter((r) => (!region || r.region === region) && (!type || r.type === type) && (!q || [r.title.az, r.title.en, r.title.ru, r.slug].some((s) => s?.toLowerCase().includes(q.toLowerCase())))), [rows, q, region, type]);

  const toggle = (r: AdminListingRow) => start(async () => {
    const res = await setListingActive(r.id, !r.isActive);
    if (!res.ok) return void toast.error(res.error);
    setRows((p) => p.map((x) => (x.id === r.id ? { ...x, isActive: !x.isActive } : x)));
    toast.success(t("saved"));
  });
  const remove = () => del && start(async () => {
    const res = await deleteListing(del.id);
    if (!res.ok) { toast.error(res.error === "HAS_RESERVATIONS" ? t("deleteBlocked") : res.error); setDel(null); return; }
    setRows((p) => p.filter((x) => x.id !== del.id));
    setDel(null);
    toast.success(t("deleted"));
  });

  const sel = "h-10 rounded-lg border border-line bg-white px-3 text-sm";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{t("listings")}</h1>
        <Link href="/admin/listings/new" className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover"><Plus className="h-4 w-4" />{t("newListing")}</Link>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className={cn(sel, "w-full pl-9")} /></label>
        <select value={region} onChange={(e) => setRegion(e.target.value)} className={sel} aria-label={t("region")}><option value="">{t("allRegions")}</option>{REGIONS.map((r) => <option key={r} value={r}>{tr_(r)}</option>)}</select>
        <select value={type} onChange={(e) => setType(e.target.value)} className={sel} aria-label={t("type")}><option value="">{t("allTypes")}</option>{LISTING_TYPES.map((r) => <option key={r} value={r}>{tt(r)}</option>)}</select>
      </div>
      <p className="text-xs text-ink-muted">{t("rows", { count: filtered.length })}</p>
      <div className="overflow-x-auto rounded-xl2 border border-line bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-canvas-soft text-xs uppercase text-ink-muted"><tr><th className="px-4 py-3">{t("title_")}</th><th className="px-4 py-3">{t("region")}</th><th className="px-4 py-3">{t("price")}</th><th className="px-4 py-3">{t("guests")}</th><th className="px-4 py-3">{t("status")}</th><th className="px-4 py-3 text-right">{t("actions")}</th></tr></thead>
          <tbody>
            <AnimatePresence initial={false}>
              {filtered.map((r) => (
                <motion.tr key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="border-t border-line">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <SmartImage src={r.image} alt="" width={56} height={44} className="h-11 w-14 shrink-0 rounded-lg" />
                      <div className="min-w-0"><p className="truncate font-semibold">{tr(r.title, locale)}</p><p className="truncate text-xs text-ink-muted">{tt(r.type as "villa")} · <Star className="inline h-3 w-3 fill-ink" /> {r.rating}{r.isFeatured && <span className="ml-2 rounded bg-brand-soft px-1.5 text-brand">{t("featured")}</span>}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3">{tr_(r.region as "baku")}</td>
                  <td className="px-4 py-3 font-semibold">{formatMoney(r.price, locale)}</td>
                  <td className="px-4 py-3">{r.maxGuests}</td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => toggle(r)} disabled={pending} role="switch" aria-checked={r.isActive} aria-label={r.isActive ? t("deactivate") : t("activate")} className="flex items-center gap-2">
                      <span className={cn("relative h-6 w-10 rounded-full transition-colors", r.isActive ? "bg-ink" : "bg-line")}><motion.span layout className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow", r.isActive ? "right-0.5" : "left-0.5")} /></span>
                      <span className="text-xs">{r.isActive ? t("active") : t("inactive")}</span>
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/listings/${r.id}`} className="grid h-9 w-9 place-items-center rounded-full hover:bg-canvas-soft" aria-label={t("edit")}><Pencil className="h-4 w-4" /></Link>
                      <button type="button" onClick={() => setDel(r)} className="grid h-9 w-9 place-items-center rounded-full text-[#C13515] hover:bg-[#FFF8F6]" aria-label={t("delete")}><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
            {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-ink-muted">{t("empty")}</td></tr>}
          </tbody>
        </table>
      </div>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} onConfirm={remove} loading={pending} title={t("deleteTitle")} text={t("deleteText", { name: del ? tr(del.title, locale) : "" })} confirmLabel={t("delete")} cancelLabel={t("cancel")} closeLabel={tn("close")} />
    </div>
  );
}
