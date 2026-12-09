"use client";
import { motion, useScroll, useTransform } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { SmartImage } from "@/components/ui/SmartImage";
import { SearchForm } from "@/components/search/SearchForm";
import type { Region } from "@/lib/types";
import { Buta } from "@/components/brand/Buta";

export function Hero({ image, regionCounts }: { image: string; regionCounts: Partial<Record<Region, number>> }) {
  const t = useTranslations("hero");
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const words = t("title").split(" ");
  return (
    <section ref={ref} className="relative -mt-20 flex min-h-[640px] items-end overflow-visible pb-16 pt-32 md:min-h-[720px] md:pb-24">
      <div className="absolute inset-0 overflow-hidden rounded-b-[28px] bg-[#2b2b2b] md:rounded-b-[40px]">
        <motion.div style={{ y }} initial={{ scale: 1.08, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0">
          <SmartImage src={image} alt="" fill priority sizes="100vw" className="h-full w-full" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/10 to-black/60" />
        <Buta className="absolute -right-10 top-10 hidden w-[520px] rotate-[14deg] text-white/30 md:block" strokeWidth={1.3} />
        <Buta mirror className="absolute -bottom-40 right-[28%] hidden w-[300px] -rotate-[30deg] text-white/15 lg:block" strokeWidth={1.3} />
      </div>
      <div className="relative mx-auto w-full max-w-page px-5 md:px-10 xl:px-20">
        <h1 className="max-w-3xl text-[40px] font-bold leading-[1.04] tracking-[-0.03em] text-white md:text-[64px]">
          {words.map((w, i) => (
            <motion.span key={i} className="mr-[0.25em] inline-block" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.25 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}>
              {w}
            </motion.span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.5 }} className="mt-4 max-w-xl text-base text-white/90 md:text-lg">
          {t("subtitle")}
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.85, duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="mt-8 max-w-[860px]">
          <SearchForm regionCounts={regionCounts} />
        </motion.div>
      </div>
    </section>
  );
}
