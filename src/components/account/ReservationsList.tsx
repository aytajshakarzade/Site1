"use client";
import { CalendarX2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { SmartImage } from "@/components/ui/SmartImage";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { cn, formatDate, formatMoney, todayISO } from "@/lib/utils";

export type ResRow = { id: string; reference: string; check_in: string; check_out: string; guests: number; total: number; status: "pending" | "confirmed" | "cancelled"; listing_title: string; listing_slug: string; image: string };

export const STATUS_STYLE = { pending: "bg-[#FFF4E5] text-[#8A4B00]", confirmed: "bg-[#E8F5E9] text-[#1B5E20]", cancelled: "bg-canvas-soft text-ink-muted" } as const;

export function ReservationsList({ rows }: { rows: ResRow[] }) {
  const t = useTranslations("account");
  const ts = useTranslations("search");
  const tst = useTranslations("status");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const router = useRouter();
  const [list, setList] = useState(rows);
  const [target, setTarget] = useState<ResRow | null>(null);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    if (!target) return;
    setBusy(true);
    const { error } = await getBrowserSupabase()!.rpc("cancel_my_reservation", { p_id: target.id });
    setBusy(false);
    if (error) return void toast.error(error.message);
    setList((l) => l.map((r) => (r.id === target.id ? { ...r, status: "cancelled" } : r)));
    setTarget(null);
    toast.success(t("cancelled"));
    router.refresh();
  };

  if (!list.length)
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-md">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-canvas-soft"><CalendarX2 className="h-6 w-6" /></span>
        <h2 className="mt-5 text-[22px] font-semibold">{t("noReservations")}</h2>
        <p className="mt-1 text-ink-muted">{t("noReservationsHint")}</p>
        <Link href="/search" className="mt-6 inline-flex rounded-lg border border-ink px-6 py-3 font-semibold">{t("startSearching")}</Link>
      </motion.div>
    );

  const fmt = (d: string) => formatDate(d, locale, { day: "numeric", month: "short", year: "numeric" });
  return (
    <>
      <ul className="grid gap-5 md:grid-cols-2">
        <AnimatePresence initial={false}>
          {list.map((r, i) => (
            <motion.li key={r.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="flex gap-4 rounded-xl2 border border-line p-4">
              <Link href={`/rooms/${r.listing_slug}`} className="shrink-0"><SmartImage src={r.image} alt={r.listing_title} width={112} height={112} className="h-28 w-28 rounded-xl" /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-semibold">{r.listing_title}</p>
                  <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_STYLE[r.status])}>{tst(r.status)}</span>
                </div>
                <p className="font-mono text-xs text-ink-muted">{t("ref", { ref: r.reference })}</p>
                <p className="mt-1 text-sm">{fmt(r.check_in)} – {fmt(r.check_out)}</p>
                <p className="text-sm text-ink-muted">{ts("guests", { count: r.guests })} · <span className="font-semibold text-ink">{formatMoney(Number(r.total), locale)}</span></p>
                <div className="mt-2 flex gap-4 text-sm">
                  <Link href={`/trips/${r.reference}`} className="font-semibold underline">{t("view")}</Link>
                  {r.status !== "cancelled" && r.check_out >= todayISO() && <button type="button" onClick={() => setTarget(r)} className="font-semibold text-[#C13515] underline">{t("cancel")}</button>}
                </div>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <ConfirmDialog open={!!target} onClose={() => setTarget(null)} onConfirm={cancel} loading={busy} title={t("cancelTitle")} text={t("cancelText", { ref: target?.reference ?? "" })} confirmLabel={t("cancel")} cancelLabel={t("keep")} closeLabel={tn("close")} />
    </>
  );
}
