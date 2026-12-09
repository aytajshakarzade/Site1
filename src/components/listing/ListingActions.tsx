"use client";
import { Share } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FavoriteButton } from "./FavoriteButton";
import { CompareToggle } from "./CompareToggle";
import { AddToPlan } from "@/components/features/AddToPlan";

export function ListingActions({ id, title }: { id: string; title: string }) {
  const t = useTranslations("listing");
  const share = async () => {
    const url = window.location.href.split("?")[0];
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); toast.success(t("linkCopied")); }
    } catch { /* user cancelled */ }
  };
  return (
    <div className="flex flex-wrap items-center gap-1">
      <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold underline-offset-4 hover:bg-canvas-soft hover:underline"><Share className="h-4 w-4" /> {t("share")}</button>
      <FavoriteButton id={id} variant="inline" />
      <CompareToggle id={id} variant="inline" />
      <AddToPlan listingId={id} />
    </div>
  );
}
