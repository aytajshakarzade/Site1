"use client";
import { Users, Moon, Wallet, Calculator } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { Counter } from "@/components/ui/Counter";
import { cn, formatMoney } from "@/lib/utils";

export function budget(nightly: number, nights: number, people: number, extras: number) {
  const accommodation = Math.max(0, nightly) * Math.max(0, nights);
  const total = accommodation + Math.max(0, extras);
  const perPerson = people > 0 ? total / people : 0;
  return { accommodation, extras: Math.max(0, extras), total, perPerson, perPersonNight: people > 0 && nights > 0 ? accommodation / people / nights : 0 };
}

export function BudgetCalculator({ nightly: nightlyInit = 120, nights: nightsInit = 2, people: peopleInit = 4, maxPeople, lockedNightly, compact, className }: {
  nightly?: number; nights?: number; people?: number; maxPeople?: number; lockedNightly?: boolean; compact?: boolean; className?: string;
}) {
  const t = useTranslations("budget");
  const ts = useTranslations("search");
  const locale = useLocale();
  const [nightly, setNightly] = useState(nightlyInit);
  const [nights, setNights] = useState(Math.max(1, nightsInit));
  const [people, setPeople] = useState(Math.max(1, peopleInit));
  const [extras, setExtras] = useState(compact ? 0 : 150);
  useEffect(() => setNightly(nightlyInit), [nightlyInit]);
  useEffect(() => setNights(Math.max(1, nightsInit)), [nightsInit]);
  useEffect(() => setPeople(Math.max(1, peopleInit)), [peopleInit]);
  const r = budget(nightly, nights, people, extras);
  const money = (n: number) => formatMoney(Math.round(n * 100) / 100, locale);

  return (
    <div className={cn("rounded-xl2 border border-line p-6", className)}>
      {!compact && <div className="mb-6 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-brand-soft text-brand"><Calculator className="h-5 w-5" /></span><div><h2 className="text-xl font-semibold">{t("title")}</h2><p className="text-sm text-ink-muted">{t("subtitle")}</p></div></div>}
      {compact && <h3 className="mb-4 text-lg font-semibold">{t("title")}</h3>}
      <div className="space-y-5">
        <div>
          <div className="flex items-center justify-between text-sm"><label htmlFor="b-nightly" className="flex items-center gap-2 font-medium"><Wallet className="h-4 w-4" />{t("nightly")}</label><span className="font-semibold tabular-nums">{money(nightly)}</span></div>
          {lockedNightly ? <p className="mt-1 text-xs text-ink-muted">{t("fromListing")}</p> : <input id="b-nightly" type="range" min={20} max={500} step={5} value={nightly} onChange={(e) => setNightly(Number(e.target.value))} className="budget-range mt-2 h-8 w-full" style={{ background: `linear-gradient(to right,#222 ${((nightly - 20) / 480) * 100}%,#ddd ${((nightly - 20) / 480) * 100}%) center/100% 2px no-repeat` }} />}
        </div>
        <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-medium"><Moon className="h-4 w-4" />{t("nights")}</span><Counter value={nights} min={1} max={30} onChange={setNights} decLabel={ts("decrease")} incLabel={ts("increase")} /></div>
        <div>
          <div className="flex items-center justify-between"><span className="flex items-center gap-2 text-sm font-medium"><Users className="h-4 w-4" />{t("people")}</span><Counter value={people} min={1} max={20} onChange={setPeople} decLabel={ts("decrease")} incLabel={ts("increase")} /></div>
          {maxPeople && people > maxPeople && <p className="mt-1 text-xs text-[#C13515]">{t("tooMany", { max: maxPeople })}</p>}
        </div>
        <div>
          <div className="flex items-center justify-between text-sm"><label htmlFor="b-extras" className="font-medium">{t("extras")}</label><span className="font-semibold tabular-nums">{money(extras)}</span></div>
          <input id="b-extras" type="range" min={0} max={2000} step={10} value={extras} onChange={(e) => setExtras(Number(e.target.value))} className="mt-2 h-8 w-full" style={{ background: `linear-gradient(to right,#222 ${(extras / 2000) * 100}%,#ddd ${(extras / 2000) * 100}%) center/100% 2px no-repeat` }} />
          <p className="text-xs text-ink-muted">{t("extrasHint")}</p>
        </div>
      </div>
      <dl className="mt-6 space-y-2 border-t border-line pt-5 text-[15px]">
        <div className="flex justify-between"><dt className="text-ink-muted">{t("accommodation")}</dt><dd><AnimatedNumber value={r.accommodation} format={money} /></dd></div>
        <div className="flex justify-between"><dt className="text-ink-muted">{t("extrasTotal")}</dt><dd><AnimatedNumber value={r.extras} format={money} /></dd></div>
        <div className="flex justify-between font-semibold"><dt>{t("total")}</dt><dd><AnimatedNumber value={r.total} format={money} /></dd></div>
      </dl>
      <div className="mt-4 rounded-xl bg-ink p-4 text-white">
        <p className="text-sm text-white/75">{t("perPerson")}</p>
        <p className="text-3xl font-bold tracking-tight"><AnimatedNumber value={Math.round(r.perPerson * 100) / 100} format={money} /></p>
        <p className="mt-1 text-xs text-white/70">{t("perPersonNight", { amount: money(Math.round(r.perPersonNight * 100) / 100) })}</p>
      </div>
    </div>
  );
}
