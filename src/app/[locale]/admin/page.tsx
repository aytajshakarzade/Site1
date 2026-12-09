import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { REGIONS, LISTING_TYPES } from "@/lib/types";
import { formatDate, formatMoney, tr } from "@/lib/utils";
import { Kpi } from "@/components/admin/Kpi";
import { DashboardCharts } from "@/components/admin/DashboardCharts";
import { STATUS_STYLE } from "@/components/account/ReservationsList";
import { Link } from "@/i18n/navigation";

export default async function AdminDashboard({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const a = await requireAdmin();
  if (!a.ok) return null;
  const [t, tr_, tt, tst] = await Promise.all([getTranslations("admin"), getTranslations("regions"), getTranslations("types"), getTranslations("status")]);
  const [listings, users, reservations, plans] = await Promise.all([
    a.sb.from("listings").select("id, region, type, is_active"),
    a.sb.from("profiles").select("id", { count: "exact", head: true }),
    a.sb.from("reservations").select("id, reference, status, total, created_at, check_in, check_out, guest_name, listing:listings(region, title)").order("created_at", { ascending: false }),
    a.sb.from("trip_plans").select("id", { count: "exact", head: true }),
  ]);
  const L = listings.data ?? [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const R = (reservations.data ?? []) as any[];
  const active = R.filter((r) => r.status !== "cancelled");

  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 5 + i, 1));
  const trend = months.map((m) => ({
    label: formatDate(m, locale, { month: "short" }),
    value: R.filter((r) => { const d = new Date(r.created_at); return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth(); }).length,
  }));
  const byRegion = REGIONS.map((r) => ({ label: tr_(r), value: R.filter((x) => x.listing?.region === r).length }));
  const byType = LISTING_TYPES.map((ty) => ({ label: tt(ty), value: L.filter((l) => l.type === ty).length })).filter((d) => d.value > 0);

  const kpis = [
    { label: t("kpiListings"), value: L.length },
    { label: t("kpiActive"), value: L.filter((l) => l.is_active).length },
    { label: t("kpiUsers"), value: users.count ?? 0 },
    { label: t("kpiReservations"), value: R.length },
    { label: t("kpiConfirmed"), value: R.filter((r) => r.status === "confirmed").length },
    { label: t("kpiCancelled"), value: R.filter((r) => r.status === "cancelled").length },
    { label: t("kpiPlans"), value: plans.count ?? 0 },
    { label: t("kpiValue"), value: active.reduce((s, r) => s + Number(r.total), 0), money: true, hint: t("kpiValueHint") },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">{t("dashboard")}</h1>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k, i) => <Kpi key={k.label} {...k} i={i} />)}
      </div>
      <DashboardCharts trend={trend} byRegion={byRegion} byType={byType} />
      <section className="overflow-hidden rounded-xl2 border border-line bg-white">
        <div className="flex items-center justify-between p-5"><h2 className="font-semibold">{t("recent")}</h2><Link href="/admin/reservations" className="text-sm font-semibold underline">{t("reservations")}</Link></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-canvas-soft text-xs uppercase text-ink-muted"><tr><th className="px-5 py-3">{t("reference")}</th><th className="px-5 py-3">{t("customer")}</th><th className="px-5 py-3">{t("listing")}</th><th className="px-5 py-3">{t("dates")}</th><th className="px-5 py-3">{t("total")}</th><th className="px-5 py-3">{t("status")}</th></tr></thead>
            <tbody>
              {R.slice(0, 6).map((r) => (
                <tr key={r.id} className="border-t border-line">
                  <td className="px-5 py-3 font-mono text-xs">{r.reference}</td>
                  <td className="px-5 py-3">{r.guest_name}</td>
                  <td className="px-5 py-3">{tr(r.listing?.title, locale)}</td>
                  <td className="px-5 py-3 whitespace-nowrap">{formatDate(r.check_in, locale, { day: "numeric", month: "short" })} – {formatDate(r.check_out, locale, { day: "numeric", month: "short" })}</td>
                  <td className="px-5 py-3">{formatMoney(Number(r.total), locale)}</td>
                  <td className="px-5 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status as keyof typeof STATUS_STYLE]}`}>{tst(r.status)}</span></td>
                </tr>
              ))}
              {R.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-muted">{t("noData")}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
