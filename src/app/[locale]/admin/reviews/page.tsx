import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { ReviewsTable, type AdminReview } from "@/components/admin/ReviewsTable";

export default async function AdminReviews({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const a = await requireAdmin();
  if (!a.ok) return null;
  const { data } = await a.sb.from("reviews").select("id, author_name, rating, comment, created_at, listing:listings(title)").order("created_at", { ascending: false });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <ReviewsTable rows={(data ?? []).map((r: any) => ({ ...r, listing: r.listing?.title ?? {} }))} />;
}
