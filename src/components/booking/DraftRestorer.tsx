"use client";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link, useRouter } from "@/i18n/navigation";
import { draftStore } from "@/lib/local-store";

/** Checkout opened without params (e.g. after refresh or OAuth): restore from the saved draft. */
export function DraftRestorer() {
  const t = useTranslations("checkout");
  const router = useRouter();
  const draft = draftStore.useStore();
  useEffect(() => {
    const d = draftStore.get();
    if (d) router.replace(`/checkout?${new URLSearchParams({ listing: d.slug, checkIn: d.checkIn, checkOut: d.checkOut, guests: String(d.guests) })}`);
  }, [router]);
  if (draft) return <p className="mx-auto max-w-xl px-5 py-24 text-center text-ink-muted">…</p>;
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="text-lg">{t("noDraft")}</p>
      <Link href="/search" className="mt-6 inline-flex rounded-lg bg-ink px-6 py-3 font-semibold text-white">{t("browse")}</Link>
    </div>
  );
}
