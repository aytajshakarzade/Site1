import { setRequestLocale } from "next-intl/server";
import { ListingForm } from "@/components/admin/ListingForm";
export default async function NewListing({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ListingForm />;
}
