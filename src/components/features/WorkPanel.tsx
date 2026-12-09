"use client";
import { Wifi, Laptop, VolumeX, Gauge } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { workScore } from "@/lib/work";
import type { Listing } from "@/lib/types";
import { cn } from "@/lib/utils";

export function WorkMeters({ listing, compact }: { listing: Pick<Listing, "wifiMbps" | "hasDesk" | "quietScore">; compact?: boolean }) {
  const t = useTranslations("work");
  const score = workScore(listing);
  const bar = (v: number) => (
    <span className="relative h-1.5 w-full overflow-hidden rounded-full bg-line">
      <motion.span className="absolute inset-y-0 left-0 rounded-full bg-ink" initial={{ width: 0 }} whileInView={{ width: `${Math.max(4, v * 100)}%` }} viewport={{ once: true }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
    </span>
  );
  return (
    <div className={cn("space-y-2.5 text-sm", compact && "text-xs")}>
      <div className="flex items-center gap-2"><Gauge className="h-4 w-4 shrink-0 text-brand" /><span className="w-24 shrink-0 font-semibold">{t("score")}</span>{bar(score / 100)}<span className="w-10 text-right font-bold tabular-nums">{score}</span></div>
      <div className="flex items-center gap-2"><Wifi className="h-4 w-4 shrink-0" /><span className="w-24 shrink-0">{t("speed")}</span>{bar(Math.min(1, listing.wifiMbps / 250))}<span className="w-20 shrink-0 text-right tabular-nums">{listing.wifiMbps ? t("mbps", { mbps: listing.wifiMbps }) : t("noWifi")}</span></div>
      <div className="flex items-center gap-2"><VolumeX className="h-4 w-4 shrink-0" /><span className="w-24 shrink-0">{t("quiet")}</span>{bar(listing.quietScore / 5)}<span className="w-20 shrink-0 text-right tabular-nums">{listing.quietScore}/5</span></div>
      <div className="flex items-center gap-2"><Laptop className="h-4 w-4 shrink-0" /><span className="w-24 shrink-0">{t("desk")}</span><span className={cn("font-semibold", listing.hasDesk ? "text-[#008A05]" : "text-ink-muted")}>{listing.hasDesk ? t("yes") : t("no")}</span></div>
    </div>
  );
}
