"use client";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { SearchForm } from "@/components/search/SearchForm";
import type { Region } from "@/lib/types";

const Buta3D = dynamic(() => import("./Buta3D").then((m) => m.Buta3D), { ssr: false });

export function Hero({ regionCounts }: { regionCounts: Partial<Record<Region, number>> }) {
  const t = useTranslations("hero");
  const words = t("title").split(" ");
  return (
    <section className="relative -mt-20 overflow-hidden bg-[radial-gradient(120%_90%_at_85%_30%,#FFE3E8_0%,#FFF7F4_45%,#FFFFFF_100%)] pb-14 pt-28 md:pb-20 md:pt-32">
      <div className="relative mx-auto grid max-w-page items-center gap-6 px-5 md:px-10 lg:grid-cols-[1.05fr_1fr] xl:px-20">
        <div className="relative z-10">
          <h1 className="max-w-2xl text-[40px] font-bold leading-[1.04] tracking-[-0.035em] md:text-[64px]">
            {words.map((w, i) => (
              <motion.span key={i} className="mr-[0.24em] inline-block" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}>
                {i === words.length - 1 || i === words.length - 2 ? <span className="text-brand">{w}</span> : w}
              </motion.span>
            ))}
          </h1>
          <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55, duration: 0.5 }} className="mt-4 max-w-lg text-lg text-ink-muted">
            {t("subtitle")}
          </motion.p>
        </div>
        <div className="relative -my-10 h-[340px] sm:h-[420px] lg:-my-16 lg:h-[560px]">
          <Buta3D className="absolute inset-0" />
        </div>
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="relative z-20 max-w-[900px] lg:col-span-2 lg:-mt-4">
          <SearchForm regionCounts={regionCounts} />
        </motion.div>
      </div>
    </section>
  );
}
