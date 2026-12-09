import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("errors");
  return (
    <div className="mx-auto flex max-w-page flex-col items-start gap-4 px-5 py-24 md:px-10 xl:px-20">
      <p className="text-8xl font-extrabold tracking-tighter text-brand">404</p>
      <h1 className="max-w-lg text-3xl font-semibold">{t("notFoundTitle")}</h1>
      <p className="text-ink-muted">{t("notFoundCode")}</p>
      <Link href="/" className="mt-2 rounded-lg bg-ink px-6 py-3 font-semibold text-white">{t("goHome")}</Link>
    </div>
  );
}
