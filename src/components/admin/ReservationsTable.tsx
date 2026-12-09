"use client";
import { Search, Eye, CheckCircle2, XCircle } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { setReservationStatus } from "@/app/[locale]/admin/actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { STATUS_STYLE } from "@/components/account/ReservationsList";
import { cn, formatDate, formatMoney } from "@/lib/utils";

export type AdminRes = { id: string; reference: string; guest_name: string; guest_email: string; guest_phone: string | null; message: string | null; listing: string; check_in: string; check_out: string; guests: number; nights: number; subtotal: number; service_fee: number; total: number; status: "pending" | "confirmed" | "cancelled"; created_at: string };

export function ReservationsTable({ rows: initial }: { rows: AdminRes[] }) {
  const t = useTranslations("admin");
  const tst = useTranslations("status");
  const tb = useTranslations("booking");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const [rows, setRows] = useState(initial);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [view, setView] = useState<AdminRes | null>(null);
  const [act, setAct] = useState<{ r: AdminRes; to: "confirmed" | "cancelled" } | null>(null);
  const [pending, start] = useTransition();
  const filtered = useMemo(() => rows.filter((r) => (!status || r.status === status) && (!q || [r.reference, r.guest_name, r.guest_email].some((s) => s.toLowerCase().includes(q.toLowerCase())))), [rows, q, status]);
  const fmt = (d: string) => formatDate(d, locale, { day: "numeric", month: "short", year: "numeric" });

  const apply = () => act && start(async () => {
    const res = await setReservationStatus(act.r.id, act.to);
    if (!res.ok) { toast.error(res.error === "DATES_UNAVAILABLE" ? tb("errUnavailable") : res.error); setAct(null); return; }
    setRows((p) => p.map((x) => (x.id === act.r.id ? { ...x, status: act.to } : x)));
    setView((v) => (v && v.id === act.r.id ? { ...v, status: act.to } : v));
    setAct(null);
    toast.success(t("updated"));
  });
  const sel = "h-10 rounded-lg border border-line bg-white px-3 text-sm";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t("reservations")}</h1>
      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-[240px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${t("reference")} / ${t("customer")}`} aria-label={t("search")} className={cn(sel, "w-full pl-9")} /></label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={sel} aria-label={t("status")}><option value="">{t("allStatuses")}</option>{(["pending", "confirmed", "cancelled"] as const).map((s) => <option key={s} value={s}>{tst(s)}</option>)}</select>
      </div>
      <p className="text-xs text-ink-muted">{t("rows", { count: filtered.length })}</p>
      <div className="overflow-x-auto rounded-xl2 border border-line bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-canvas-soft text-xs uppercase text-ink-muted"><tr><th className="px-4 py-3">{t("reference")}</th><th className="px-4 py-3">{t("customer")}</th><th className="px-4 py-3">{t("listing")}</th><th className="px-4 py-3">{t("dates")}</th><th className="px-4 py-3">{t("total")}</th><th className="px-4 py-3">{t("status")}</th><th className="px-4 py-3 text-right">{t("actions")}</th></tr></thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className="border-t border-line transition-colors hover:bg-canvas-soft/60">
                <td className="px-4 py-3 font-mono text-xs">{r.reference}</td>
                <td className="px-4 py-3"><p className="font-medium">{r.guest_name}</p><p className="text-xs text-ink-muted">{r.guest_email}</p></td>
                <td className="px-4 py-3">{r.listing}</td>
                <td className="whitespace-nowrap px-4 py-3">{fmt(r.check_in)} – {fmt(r.check_out)}</td>
                <td className="px-4 py-3 font-semibold">{formatMoney(r.total, locale)}</td>
                <td className="px-4 py-3"><span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_STYLE[r.status])}>{tst(r.status)}</span></td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <button type="button" onClick={() => setView(r)} aria-label={t("details_")} className="grid h-9 w-9 place-items-center rounded-full hover:bg-canvas-soft"><Eye className="h-4 w-4" /></button>
                    {r.status === "pending" && <button type="button" onClick={() => setAct({ r, to: "confirmed" })} aria-label={t("confirmRes")} className="grid h-9 w-9 place-items-center rounded-full text-[#008A05] hover:bg-[#E8F5E9]"><CheckCircle2 className="h-4 w-4" /></button>}
                    {r.status !== "cancelled" && <button type="button" onClick={() => setAct({ r, to: "cancelled" })} aria-label={t("cancelRes")} className="grid h-9 w-9 place-items-center rounded-full text-[#C13515] hover:bg-[#FFF8F6]"><XCircle className="h-4 w-4" /></button>}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-ink-muted">{t("empty")}</td></tr>}
          </tbody>
        </table>
      </div>
      <Modal open={!!view} onClose={() => setView(null)} title={view?.reference} closeLabel={tn("close")}>
        {view && (
          <dl className="grid grid-cols-2 gap-4 p-6 text-sm">
            <div className="col-span-2"><dt className="text-ink-muted">{t("listing")}</dt><dd className="font-semibold">{view.listing}</dd></div>
            <div><dt className="text-ink-muted">{t("name")}</dt><dd>{view.guest_name}</dd></div>
            <div><dt className="text-ink-muted">{t("email")}</dt><dd className="break-all">{view.guest_email}</dd></div>
            <div><dt className="text-ink-muted">{t("phone")}</dt><dd>{view.guest_phone ?? "—"}</dd></div>
            <div><dt className="text-ink-muted">{t("guests")}</dt><dd>{view.guests}</dd></div>
            <div><dt className="text-ink-muted">{t("dates")}</dt><dd>{fmt(view.check_in)} – {fmt(view.check_out)} ({tb("nights", { count: view.nights })})</dd></div>
            <div><dt className="text-ink-muted">{t("status")}</dt><dd><span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATUS_STYLE[view.status])}>{tst(view.status)}</span></dd></div>
            <div><dt className="text-ink-muted">{tb("serviceFee")}</dt><dd>{formatMoney(view.service_fee, locale)}</dd></div>
            <div><dt className="text-ink-muted">{t("total")}</dt><dd className="font-semibold">{formatMoney(view.total, locale)}</dd></div>
            <div className="col-span-2"><dt className="text-ink-muted">{t("message")}</dt><dd className="whitespace-pre-line">{view.message ?? "—"}</dd></div>
            <div className="col-span-2 text-xs text-ink-muted">{t("created")}: {formatDate(view.created_at, locale, { dateStyle: "medium", timeStyle: "short" } as Intl.DateTimeFormatOptions)}</div>
          </dl>
        )}
      </Modal>
      <ConfirmDialog open={!!act} onClose={() => setAct(null)} onConfirm={apply} loading={pending} danger={act?.to === "cancelled"}
        title={act ? (act.to === "confirmed" ? t("confirmResTitle", { ref: act.r.reference }) : t("cancelResTitle", { ref: act.r.reference })) : ""}
        text={act ? `${act.r.guest_name} · ${act.r.listing}` : ""} confirmLabel={act?.to === "confirmed" ? t("confirmRes") : t("cancelRes")} cancelLabel={t("cancel")} closeLabel={tn("close")} />
    </div>
  );
}
