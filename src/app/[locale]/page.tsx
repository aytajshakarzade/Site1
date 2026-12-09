import { getTranslations, setRequestLocale } from "next-intl/server";
import { Search, Heart, CalendarCheck, Calculator, ArrowRight, Scale, Laptop, Gift, Map } from "lucide-react";
import { Buta, ButaBackdrop } from "@/components/brand/Buta";
import { Link } from "@/i18n/navigation";
import { getListings } from "@/lib/data";
import { HERO_IMAGE, REGION_IMAGES } from "@/lib/catalog";
import { REGIONS } from "@/lib/types";
import { Hero } from "@/components/home/Hero";
import { HomeExplorer } from "@/components/home/HomeExplorer";
import { ListingRow } from "@/components/home/ListingRow";
import { Reveal } from "@/components/home/Reveal";
import { SmartImage } from "@/components/ui/SmartImage";

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [listings, t, tr, tn] = await Promise.all([getListings(), getTranslations("home"), getTranslations("regions"), getTranslations("nav")]);
  const counts = Object.fromEntries(REGIONS.map((r) => [r, listings.filter((l) => l.region === r).length]));
  const byRating = [...listings].sort((a, b) => b.rating - a.rating);

  const steps = [
    { icon: Search, title: t("how1Title"), text: t("how1") },
    { icon: Heart, title: t("how2Title"), text: t("how2") },
    { icon: CalendarCheck, title: t("how3Title"), text: t("how3") },
  ];

  return (
    <>
      <Hero image={HERO_IMAGE} regionCounts={counts} />

      <section className="relative mx-auto max-w-page px-5 pt-16 md:px-10 xl:px-20" aria-labelledby="dest-h">
        <Buta className="pointer-events-none absolute right-6 top-4 hidden w-40 rotate-12 text-brand/15 md:block" />
        <Reveal>
          <h2 id="dest-h" className="text-[22px] font-semibold">{t("destinations")}</h2>
          <p className="text-ink-muted">{t("destinationsSub")}</p>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {REGIONS.map((r, i) => (
            <Reveal key={r} delay={i * 0.05}>
              <Link href={`/search?region=${r}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden rounded-card">
                  <SmartImage src={REGION_IMAGES[r]} alt={tr(r)} fill sizes="(max-width:768px) 50vw, 16vw" className="h-full w-full transition-transform duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute inset-x-3 bottom-3 text-white">
                    <p className="text-lg font-semibold">{tr(r)}</p>
                    <p className="text-sm text-white/85">{t("staysCount", { count: counts[r] })}</p>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <ListingRow title={t("guestFavorites")} subtitle={t("guestFavoritesSub")} listings={byRating.slice(0, 8)} href="/search?sort=rating" />
      <ListingRow title={t("mountain")} listings={listings.filter((l) => ["chalet", "aframe", "forest"].includes(l.type))} href="/search?category=cabins" />
      <ListingRow title={t("luxury")} listings={listings.filter((l) => l.type === "villa")} href="/search?category=villas" />
      <ListingRow title={t("weekend")} listings={listings.filter((l) => l.tags.includes("weekend"))} href="/search?sort=price_asc" />
      <ListingRow title={t("family")} listings={listings.filter((l) => l.tags.includes("family") || l.maxGuests >= 6)} href="/search?guests=6" />

      <HomeExplorer listings={listings} />

      <section id="how" className="mx-auto max-w-page scroll-mt-24 px-5 pt-20 md:px-10 xl:px-20">
        <Reveal><h2 className="text-[22px] font-semibold">{t("how")}</h2></Reveal>
        <ol className="mt-6 grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={i} delay={i * 0.08}>
              <li className="h-full rounded-xl2 border border-line p-6">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand"><s.icon className="h-5 w-5" /></span>
                <h3 className="mt-4 font-semibold">{i + 1}. {s.title}</h3>
                <p className="mt-1 text-[15px] text-ink-muted">{s.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
        <div className="relative mt-16 overflow-hidden rounded-xl2 bg-canvas-soft p-6 md:p-10">
          <ButaBackdrop />
          <Reveal className="relative">
            <h2 className="text-[26px] font-bold tracking-tight">{t("toolsTitle")}</h2>
            <p className="text-ink-muted">{t("toolsLead")}</p>
          </Reveal>
          <ul className="relative mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { href: "/compare", icon: Scale, label: tn("compare") },
              { href: "/budget", icon: Calculator, label: tn("budget") },
              { href: "/work", icon: Laptop, label: tn("work") },
              { href: "/surprise", icon: Gift, label: tn("surprise") },
              { href: "/plans", icon: Map, label: tn("plans") },
            ].map((f, i) => (
              <Reveal key={f.href} delay={i * 0.06}>
                <li><Link href={f.href} className="group flex h-full flex-col gap-4 rounded-xl2 border border-line bg-white p-5 transition hover:-translate-y-1 hover:shadow-card">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-brand text-white transition-transform group-hover:scale-110"><f.icon className="h-5 w-5" /></span>
                  <span className="flex items-center justify-between font-semibold">{f.label}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                </Link></li>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal>
          <Link href="/budget" className="group mt-6 flex items-center justify-between gap-4 rounded-xl2 bg-ink p-6 text-white md:p-8">
            <div className="flex items-center gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand"><Calculator className="h-6 w-6" /></span>
              <div>
                <p className="text-lg font-semibold">{t("tools")}</p>
                <p className="text-white/75">{t("toolsSub")}</p>
              </div>
            </div>
            <span className="hidden items-center gap-2 font-semibold sm:flex">{t("openBudget")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
        </Reveal>
      </section>
    </>
  );
}
