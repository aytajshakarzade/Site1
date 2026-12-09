"use client";
import { ChevronLeft, ChevronRight, Grid3x3 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { SmartImage } from "@/components/ui/SmartImage";
import { Modal } from "@/components/ui/Modal";
import { ImageCarousel } from "./ImageCarousel";
import type { ListingImage } from "@/lib/types";
import { cn, tr } from "@/lib/utils";

export function Gallery({ images, title }: { images: ListingImage[]; title: string }) {
  const t = useTranslations("listing");
  const tn = useTranslations("nav");
  const tc = useTranslations("card");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const go = useCallback((n: number) => { setDir(n > idx ? 1 : -1); setIdx((n + images.length) % images.length); }, [idx, images.length]);
  const openAt = (i: number) => { setIdx(i); setOpen(true); };

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(idx + 1); if (e.key === "ArrowLeft") go(idx - 1); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, idx, go]);

  const alt = (i: number) => `${title} — ${tr(images[i]?.alt, locale)}`;
  const mosaic = images.length >= 5 ? images.slice(0, 5) : images.slice(0, 3);

  return (
    <>
      {/* Mobile: swipe carousel */}
      <div className="-mx-5 md:hidden" onClick={() => openAt(0)}>
        <ImageCarousel images={images} title={title} priority sizes="100vw" className="rounded-none" />
      </div>
      {/* Desktop: editorial mosaic */}
      <div className={cn("relative hidden gap-2 overflow-hidden rounded-xl2 md:grid", mosaic.length === 5 ? "h-[460px] grid-cols-4 grid-rows-2" : "h-[420px] grid-cols-3 grid-rows-2")}>
        {mosaic.map((img, i) => (
          <motion.button
            key={i}
            type="button"
            onClick={() => openAt(i)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.06, duration: 0.5 }}
            className={cn("group relative overflow-hidden", i === 0 && "col-span-2 row-span-2")}
            aria-label={alt(i)}
          >
            <SmartImage src={img.url} alt={alt(i)} fill priority={i === 0} sizes={i === 0 ? "50vw" : "25vw"} className="h-full w-full transition duration-500 group-hover:scale-[1.03] group-hover:brightness-90" />
          </motion.button>
        ))}
        <button type="button" onClick={() => openAt(0)} className="absolute bottom-5 right-5 flex items-center gap-2 rounded-lg border border-ink bg-white px-4 py-2 text-sm font-semibold shadow-sm transition hover:bg-canvas-soft">
          <Grid3x3 className="h-4 w-4" /> {t("showAllPhotos")}
        </button>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={`${idx + 1} / ${images.length}`} closeLabel={tn("close")} size="full">
        <div className="flex h-full flex-col bg-white">
          <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-4 py-6 md:px-20">
            <AnimatePresence mode="popLayout" custom={dir} initial={false}>
              <motion.div
                key={idx}
                custom={dir}
                initial={{ opacity: 0, x: dir * 80 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -80 }}
                transition={{ type: "spring", stiffness: 300, damping: 32 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_, info) => { if (info.offset.x < -60) go(idx + 1); if (info.offset.x > 60) go(idx - 1); }}
                className="relative h-full max-h-[78vh] w-full max-w-5xl"
              >
                <SmartImage src={images[idx].url} alt={alt(idx)} fill sizes="90vw" className="h-full w-full rounded-xl" draggable={false} />
              </motion.div>
            </AnimatePresence>
            <button type="button" onClick={() => go(idx - 1)} aria-label={tc("prev")} className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white shadow hover:scale-105 md:left-6"><ChevronLeft className="h-5 w-5" /></button>
            <button type="button" onClick={() => go(idx + 1)} aria-label={tc("next")} className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white shadow hover:scale-105 md:right-6"><ChevronRight className="h-5 w-5" /></button>
          </div>
          <div className="no-scrollbar flex shrink-0 justify-center gap-2 overflow-x-auto px-4 pb-6">
            {images.map((img, i) => (
              <button key={i} type="button" onClick={() => go(i)} aria-label={tc("photo", { n: i + 1, total: images.length })} aria-current={i === idx} className={cn("relative h-14 w-20 shrink-0 overflow-hidden rounded-lg transition", i === idx ? "ring-2 ring-ink ring-offset-2" : "opacity-60 hover:opacity-100")}>
                <SmartImage src={img.url} alt="" fill sizes="80px" className="h-full w-full" />
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
