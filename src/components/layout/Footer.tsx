import { getTranslations } from "next-intl/server";
import { Info } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { LanguageButton } from "./LanguageModal";
import { REGIONS } from "@/lib/types";
import { Logo } from "@/components/brand/Logo";
import { Buta } from "@/components/brand/Buta";

export async function Footer() {
  const t = await getTranslations("footer");
  const tn = await getTranslations("nav");
  const tb = await getTranslations("brand");
  const tr = await getTranslations("regions");
  const th = await getTranslations("home");
  const col = "space-y-3 text-sm";
  return (
    <footer className="relative mt-24 overflow-hidden border-t border-line bg-canvas-soft pb-24 md:pb-0">
      <Buta animate={false} className="pointer-events-none absolute -right-16 -top-12 w-[320px] rotate-[20deg] text-brand/[0.07]" />
      <div className="mx-auto max-w-page px-5 py-12 md:px-10 xl:px-20">
        <div className="mb-10 flex gap-3 rounded-xl border border-line bg-white p-5 text-sm text-ink-muted" role="note">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
          <p><span className="font-semibold text-ink">{tb("badge")}. </span>{tb("disclaimer")} {tb("photos")}</p>
        </div>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className={col}>
            <Logo />
            <p className="max-w-xs text-ink-muted">{tb("disclaimerShort")}</p>
          </div>
          <div className={col}>
            <h3 className="font-semibold">{t("regions")}</h3>
            <ul className="grid grid-cols-2 gap-2">{REGIONS.map((r) => <li key={r}><Link className="hover:underline" href={`/search?region=${r}`}>{tr(r)}</Link></li>)}</ul>
          </div>
          <div className={col}>
            <h3 className="font-semibold">{t("explore")}</h3>
            <ul className="space-y-2">
              <li><Link className="hover:underline" href="/search">{tn("search")}</Link></li>
              <li><Link className="hover:underline" href="/favorites">{tn("favorites")}</Link></li>
              <li><Link className="hover:underline" href="/compare">{tn("compare")}</Link></li>
              <li><Link className="hover:underline" href="/budget">{tn("budget")}</Link></li>
              <li><Link className="hover:underline" href="/work">{tn("work")}</Link></li>
              <li><Link className="hover:underline" href="/surprise">{tn("surprise")}</Link></li>
              <li><Link className="hover:underline" href="/plans">{tn("plans")}</Link></li>
            </ul>
          </div>
          <div className={col}>
            <h3 className="font-semibold">{t("support")}</h3>
            <ul className="space-y-2">
              <li><Link className="hover:underline" href="/#how">{th("how")}</Link></li>
              <li><Link className="hover:underline" href="/account">{tn("account")}</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col-reverse items-start justify-between gap-4 border-t border-line pt-6 text-sm md:flex-row md:items-center">
          <p>{t("rights", { year: new Date().getFullYear() })}</p>
          <LanguageButton withLabel className="-ml-3 hover:bg-white" />
        </div>
      </div>
    </footer>
  );
}
