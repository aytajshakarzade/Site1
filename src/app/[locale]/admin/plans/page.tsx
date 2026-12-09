import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { PlansTable, type AdminPlan } from "@/components/admin/PlansTable";
import { tr } from "@/lib/utils";

export default async function AdminPlans({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const a = await requireAdmin();
  if (!a.ok) return null;
  const [{ data: plans }, { data: profiles }, { data: listings }] = await Promise.all([
    a.sb.from("trip_plans").select("*").order("created_at", { ascending: false }),
    a.sb.from("profiles").select("id, full_name, email"),
    a.sb.from("listings").select("id, title"),
  ]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: AdminPlan[] = (plans ?? []).map((p: any) => {
    const o = profiles?.find((x) => x.id === p.user_id);
    return {
      id: p.id, name: p.name, owner: o?.full_name || o?.email || "—", check_in: p.check_in, check_out: p.check_out, created_at: p.created_at,
      count: p.listing_ids?.length ?? 0,
      listings: (p.listing_ids ?? []).map((id: string) => tr(listings?.find((l) => l.id === id)?.title, locale)).filter(Boolean).join(", "),
    };
  });
  return <PlansTable rows={rows} />;
}
