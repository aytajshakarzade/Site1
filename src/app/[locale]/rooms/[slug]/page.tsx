import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Star, Award, Users, BedDouble, Bed, Bath } from "lucide-react";
import { getBusyRanges, getListingBySlug, getListings } from "@/lib/data";
import { AMENITY_NAMES } from "@/lib/amenity-names";
import { AMENITY_ICONS } from "@/lib/amenity-icons";
import { formatDate, formatNumber, tr } from "@/lib/utils";
import { Gallery } from "@/components/listing/Gallery";
import { ListingActions } from "@/components/listing/ListingActions";
import { ListingBookingArea } from "@/components/listing/ListingBookingArea";
import { ListingCard } from "@/components/listing/ListingCard";
import { Avatar } from "@/components/ui/Avatar";
import { Reveal } from "@/components/home/Reveal";
import { WorkMeters } from "@/components/features/WorkPanel";
import { Buta } from "@/components/brand/Buta";

type P = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params;
  const l = await getListingBySlug(slug);
  if (!l) return {};
  return { title: tr(l.title, locale), description: tr(l.description, locale), openGraph: { images: l.images[0] ? [{ url: l.images[0].url }] : [] } };
}

export default async function ListingPage({ params, searchParams }: P) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const l = await getListingBySlug(slug);
  if (!l) notFound();
  const [all, busy, t, tr_, tt, tb] = await Promise.all([getListings(), getBusyRanges(l.id), getTranslations("listing"), getTranslations("regions"), getTranslations("types"), getTranslations("brand")]);
  const related = all.filter((x) => x.region === l.region && x.id !== l.id).slice(0, 4);
  const title = tr(l.title, locale);
  const valid = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : undefined);
  const initial = { checkIn: valid(sp.checkIn), checkOut: valid(sp.checkOut), guests: Number(sp.guests) || undefined };

  return (
    <article className="mx-auto max-w-[1280px] px-5 pb-32 pt-0 md:px-10 md:pt-6 lg:pb-10">
      <div className="hidden items-end justify-between gap-6 pb-6 md:flex">
        <h1 className="text-[26px] font-semibold leading-tight">{title}</h1>
        <ListingActions id={l.id} title={title} />
      </div>
      <Gallery images={l.images} title={title} />
      <p className="mt-2 text-xs text-ink-muted">{tb("photos")}</p>

      <div className="flex items-start justify-between gap-4 pt-6 md:hidden">
        <h1 className="text-[26px] font-semibold leading-tight">{title}</h1>
      </div>
      <div className="md:hidden"><ListingActions id={l.id} title={title} /></div>

      <div className="mt-6 md:mt-10">
        <ListingBookingArea listing={l} busy={busy} initial={initial}>
          <section className="border-b border-line pb-8">
            <h2 className="text-[22px] font-semibold">{tt(l.type)} · {tr_(l.region)}</h2>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-ink-muted">
              <li className="flex items-center gap-1.5"><Users className="h-4 w-4" />{t("guests", { count: l.maxGuests })}</li>
              <li className="flex items-center gap-1.5"><BedDouble className="h-4 w-4" />{t("bedrooms", { count: l.bedrooms })}</li>
              <li className="flex items-center gap-1.5"><Bed className="h-4 w-4" />{t("beds", { count: l.beds })}</li>
              <li className="flex items-center gap-1.5"><Bath className="h-4 w-4" />{t("baths", { count: l.bathrooms })}</li>
            </ul>
            <p className="mt-3 flex items-center gap-1.5 font-semibold"><Star className="h-4 w-4 fill-ink" />{formatNumber(l.rating, locale, 2)} · <a href="#reviews" className="underline">{t("reviews", { count: l.reviews.length })}</a></p>
          </section>

          <section className="flex items-center gap-4 border-b border-line py-8">
            <Avatar src={l.hostAvatar} name={l.hostName} size={48} />
            <div>
              <p className="font-semibold">{t("hostedBy", { name: l.hostName })}</p>
              <p className="text-sm text-ink-muted">{t("hostSince", { year: l.hostSince })} · {t("fictionalHost")}</p>
            </div>
          </section>

          <section className="border-b border-line py-8">
            <h2 className="mb-3 text-[22px] font-semibold">{t("about")}</h2>
            <p className="whitespace-pre-line text-[16px] leading-7">{tr(l.description, locale)}</p>
          </section>

          <section className="border-b border-line py-8">
            <h2 className="mb-5 text-[22px] font-semibold">{t("offers")}</h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {l.amenities.map((a) => {
                const Icon = AMENITY_ICONS[a];
                return <li key={a} className="flex items-center gap-4"><Icon className="h-6 w-6" strokeWidth={1.5} aria-hidden />{tr(AMENITY_NAMES[a], locale)}</li>;
              })}
            </ul>
          </section>

          <section className="relative overflow-hidden border-b border-line py-8">
            <Buta className="absolute -right-10 -top-8 w-48 rotate-12 text-brand/10" animate={false} />
            <h2 className="mb-5 text-[22px] font-semibold">{(await getTranslations("work"))("panel")}</h2>
            <div className="relative max-w-md"><WorkMeters listing={l} /></div>
            <p className="mt-3 text-xs text-ink-muted">{(await getTranslations("work"))("fictional")}</p>
          </section>

          <section id="reviews" className="scroll-mt-24 border-b border-line py-8">
            <h2 className="mb-6 flex items-center gap-2 text-[22px] font-semibold"><Star className="h-5 w-5 fill-ink" />{formatNumber(l.rating, locale, 2)} · {t("reviews", { count: l.reviews.length })}</h2>
            <ul className="grid gap-8 md:grid-cols-2">
              {l.reviews.map((r, i) => (
                <Reveal key={r.id} delay={i * 0.05}>
                  <li>
                    <div className="flex items-center gap-3">
                      <Avatar src={r.avatar} name={r.author} size={44} />
                      <div><p className="font-semibold">{r.author}</p><p className="text-sm text-ink-muted">{formatDate(r.date, locale, { month: "long", year: "numeric" })}</p></div>
                    </div>
                    <p className="mt-2 flex gap-0.5" aria-label={`${r.rating}/5`}>{Array.from({ length: 5 }, (_, k) => <Star key={k} className={k < r.rating ? "h-3 w-3 fill-ink" : "h-3 w-3 text-line"} />)}</p>
                    <p className="mt-2 leading-6">{tr(r.comment, locale)}</p>
                  </li>
                </Reveal>
              ))}
            </ul>
          </section>

          <section className="py-8">
            <h2 className="mb-4 text-[22px] font-semibold">{t("meetHost")}</h2>
            <div className="flex flex-col gap-6 rounded-xl2 bg-canvas-soft p-6 sm:flex-row sm:items-center">
              <div className="flex flex-col items-center rounded-xl2 bg-white px-10 py-6 text-center shadow-card">
                <Avatar src={l.hostAvatar} name={l.hostName} size={96} />
                <p className="mt-3 text-2xl font-bold">{l.hostName}</p>
                <p className="flex items-center gap-1 text-xs font-semibold"><Award className="h-3.5 w-3.5" />{t("fictionalHost")}</p>
              </div>
              <p className="text-[15px] leading-6">{tr(l.hostBio, locale)}</p>
            </div>
          </section>
        </ListingBookingArea>
      </div>

      {related.length > 0 && (
        <section className="border-t border-line pt-10">
          <h2 className="mb-6 text-[22px] font-semibold">{t("related", { region: tr_(l.region) })}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">{related.map((r, i) => <ListingCard key={r.id} listing={r} index={i} />)}</div>
        </section>
      )}
    </article>
  );
}
