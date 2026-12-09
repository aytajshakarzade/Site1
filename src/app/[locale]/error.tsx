"use client";
import { useTranslations } from "next-intl";
export default function ErrorBoundary({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("errors");
  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <h1 className="text-2xl font-semibold">{t("generic")}</h1>
      <button type="button" onClick={reset} className="mt-6 rounded-lg bg-ink px-6 py-3 font-semibold text-white">{t("retry")}</button>
    </div>
  );
}
