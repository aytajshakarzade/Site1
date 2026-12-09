"use client";
import { ArrowUp, Plus, Trash2, ChevronLeft } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { saveListing, type ListingInputT } from "@/app/[locale]/admin/actions";
import { AMENITIES, LISTING_TYPES, LOCALES, REGIONS, type Locale } from "@/lib/types";
import { AMENITY_NAMES } from "@/lib/amenity-names";
import { AMENITY_ICONS } from "@/lib/amenity-icons";
import { Button } from "@/components/ui/Button";
import { SmartImage } from "@/components/ui/SmartImage";
import { cn, tr } from "@/lib/utils";

const EMPTY: ListingInputT = {
  slug: "", title: { az: "", en: "", ru: "" }, description: { az: "", en: "", ru: "" }, region: "baku", type: "apartment",
  price: 100, maxGuests: 2, bedrooms: 1, beds: 1, bathrooms: 1, rating: 4.8, hostName: "", hostAvatar: "", isActive: true, isFeatured: false, amenities: ["wifi"], images: [], wifiMbps: 50, hasDesk: false, quietScore: 3,
};

export function ListingForm({ initial }: { initial?: ListingInputT }) {
  const t = useTranslations("admin");
  const tr_ = useTranslations("regions");
  const tt = useTranslations("types");
  const locale = useLocale();
  const router = useRouter();
  const [v, setV] = useState<ListingInputT>(initial ?? EMPTY);
  const [lang, setLang] = useState<Locale>("az");
  const [newImg, setNewImg] = useState("");
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<string | null>(null);
  const set = <K extends keyof ListingInputT>(k: K, val: ListingInputT[K]) => setV((p) => ({ ...p, [k]: val }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (v.images.length < 3) return setErrors(t("minPhotos"));
    if (LOCALES.some((l) => !v.title[l].trim() || !v.description[l].trim())) {
      setErrors(`${t("title_")} / ${t("description")}: AZ · EN · RU`);
      setLang(LOCALES.find((l) => !v.title[l].trim() || !v.description[l].trim())!);
      return;
    }
    setErrors(null);
    start(async () => {
      const res = await saveListing(v);
      if (!res.ok) return void toast.error(res.error === "SLUG_TAKEN" ? `${t("slug")}: ✗` : res.error);
      toast.success(t("saved"));
      router.push("/admin/listings");
      router.refresh();
    });
  };

  const input = "h-11 w-full rounded-lg border border-[#B0B0B0] bg-white px-3 text-[15px] outline-none focus:border-2 focus:border-ink";
  const label = "mb-1.5 block text-sm font-semibold";
  const num = (k: "price" | "maxGuests" | "bedrooms" | "beds" | "bathrooms" | "rating", step = 1) => (
    <div><label className={label} htmlFor={k}>{t(k === "maxGuests" ? "guests" : k)}</label><input id={k} type="number" step={step} min={0} className={input} value={v[k]} onChange={(e) => set(k, Number(e.target.value))} required /></div>
  );

  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/listings" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white" aria-label={t("back")}><ChevronLeft className="h-5 w-5" /></Link>
        <h1 className="text-2xl font-semibold">{initial ? t("editListing") : t("newListing")}</h1>
      </div>

      <section className="rounded-xl2 border border-line bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold">{t("content")}</h2>
          <div className="flex rounded-full bg-canvas-soft p-1" role="tablist">
            {LOCALES.map((l) => (
              <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className="relative rounded-full px-4 py-1.5 text-sm font-semibold">
                {lang === l && <motion.span layoutId="lang-tab" className="absolute inset-0 rounded-full bg-white shadow" />}
                <span className="relative">{l.toUpperCase()}{(!v.title[l] || !v.description[l]) && <span className="ml-1 text-brand">•</span>}</span>
              </button>
            ))}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={lang} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.15 }} className="space-y-4">
            <div><label className={label} htmlFor="title">{t("title_")} ({lang.toUpperCase()})</label><input id="title" lang={lang} className={input} value={v.title[lang]} maxLength={200} onChange={(e) => set("title", { ...v.title, [lang]: e.target.value })} /></div>
            <div><label className={label} htmlFor="desc">{t("description")} ({lang.toUpperCase()})</label><textarea id="desc" lang={lang} rows={5} maxLength={2000} className="w-full rounded-lg border border-[#B0B0B0] px-3 py-2 text-[15px] outline-none focus:border-2 focus:border-ink" value={v.description[lang]} onChange={(e) => set("description", { ...v.description, [lang]: e.target.value })} /></div>
          </motion.div>
        </AnimatePresence>
      </section>

      <section className="grid gap-4 rounded-xl2 border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <h2 className="font-semibold sm:col-span-2 lg:col-span-3">{t("details")}</h2>
        <div><label className={label} htmlFor="slug">{t("slug")}</label><input id="slug" className={input} value={v.slug} pattern="[a-z0-9-]{3,80}" required onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} /></div>
        <div><label className={label} htmlFor="region">{t("region")}</label><select id="region" className={input} value={v.region} onChange={(e) => set("region", e.target.value as ListingInputT["region"])}>{REGIONS.map((r) => <option key={r} value={r}>{tr_(r)}</option>)}</select></div>
        <div><label className={label} htmlFor="type">{t("type")}</label><select id="type" className={input} value={v.type} onChange={(e) => set("type", e.target.value as ListingInputT["type"])}>{LISTING_TYPES.map((r) => <option key={r} value={r}>{tt(r)}</option>)}</select></div>
        {num("price", 1)}{num("maxGuests")}{num("bedrooms")}{num("beds")}{num("bathrooms")}{num("rating", 0.01)}
        <div><label className={label} htmlFor="host">{t("hostName")}</label><input id="host" className={input} value={v.hostName} required onChange={(e) => set("hostName", e.target.value)} /></div>
        <div className="sm:col-span-2"><label className={label} htmlFor="hostav">{t("hostAvatar")}</label><input id="hostav" type="url" className={input} value={v.hostAvatar} onChange={(e) => set("hostAvatar", e.target.value)} /></div>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-5 w-5 accent-ink" checked={v.isActive} onChange={(e) => set("isActive", e.target.checked)} />{t("active")}</label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-5 w-5 accent-ink" checked={v.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} />{t("featured")}</label>
      </section>

      <section className="grid gap-4 rounded-xl2 border border-line bg-white p-5 sm:grid-cols-3">
        <h2 className="font-semibold sm:col-span-3">{t("work")}</h2>
        <div><label className={label} htmlFor="wifi">{t("wifi")}</label><input id="wifi" type="number" min={0} max={2000} className={input} value={v.wifiMbps} onChange={(e) => set("wifiMbps", Number(e.target.value))} /></div>
        <div><label className={label} htmlFor="quiet">{t("quiet")}</label><input id="quiet" type="number" min={1} max={5} className={input} value={v.quietScore} onChange={(e) => set("quietScore", Math.min(5, Math.max(1, Number(e.target.value))))} /></div>
        <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium"><input type="checkbox" className="h-5 w-5 accent-ink" checked={v.hasDesk} onChange={(e) => set("hasDesk", e.target.checked)} />{t("hasDesk")}</label>
      </section>

      <section className="rounded-xl2 border border-line bg-white p-5">
        <h2 className="mb-4 font-semibold">{tr({ az: "İmkanlar", en: "Amenities", ru: "Удобства" }, locale)}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {AMENITIES.map((a) => {
            const on = v.amenities.includes(a);
            const Icon = AMENITY_ICONS[a];
            return <button key={a} type="button" aria-pressed={on} onClick={() => set("amenities", on ? v.amenities.filter((x) => x !== a) : [...v.amenities, a])} className={cn("flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm", on ? "border-2 border-ink bg-canvas-soft" : "border-line")}><Icon className="h-4 w-4 shrink-0" />{tr(AMENITY_NAMES[a], locale)}</button>;
          })}
        </div>
      </section>

      <section className="rounded-xl2 border border-line bg-white p-5">
        <h2 className="mb-4 font-semibold">{t("photos")} ({v.images.length})</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence initial={false}>
            {v.images.map((url, i) => (
              <motion.li key={url + i} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="group relative">
                <SmartImage src={url} alt="" width={240} height={180} className="aspect-[4/3] w-full rounded-lg" />
                <div className="absolute right-1.5 top-1.5 flex gap-1">
                  {i > 0 && <button type="button" aria-label={t("moveUp")} onClick={() => { const a = [...v.images]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set("images", a); }} className="grid h-7 w-7 place-items-center rounded-full bg-white shadow"><ArrowUp className="h-3.5 w-3.5" /></button>}
                  <button type="button" aria-label={t("removePhoto")} onClick={() => set("images", v.images.filter((_, k) => k !== i))} className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#C13515] shadow"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-white px-1.5 text-[10px] font-semibold">1</span>}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <div className="mt-4 flex gap-2">
          <input type="url" value={newImg} onChange={(e) => setNewImg(e.target.value)} placeholder={t("photoUrl")} aria-label={t("photoUrl")} className={input} />
          <Button type="button" variant="secondary" onClick={() => { if (/^https:\/\/\S+$/.test(newImg)) { set("images", [...v.images, newImg]); setNewImg(""); } }}><Plus className="h-4 w-4" />{t("addPhoto")}</Button>
        </div>
      </section>

      {errors && <p role="alert" className="rounded-lg bg-[#FFF8F6] p-3 text-sm text-[#C13515]">{errors}</p>}
      <div className="sticky bottom-0 flex justify-end gap-3 border-t border-line bg-canvas-soft/95 py-4 backdrop-blur">
        <Link href="/admin/listings" className="rounded-lg px-4 py-3 font-semibold underline">{t("cancel")}</Link>
        <Button type="submit" variant="dark" size="lg" loading={pending}>{t("save")}</Button>
      </div>
    </form>
  );
}
