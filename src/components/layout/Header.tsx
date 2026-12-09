"use client";
import { Search, X } from "lucide-react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import { Logo } from "@/components/brand/Logo";
import { LanguageButton } from "./LanguageModal";
import { UserMenu } from "./UserMenu";
import { SearchForm } from "@/components/search/SearchForm";
import { cn } from "@/lib/utils";
import type { Region } from "@/lib/types";

export function Header() {
  const t = useTranslations("search");
  const tn = useTranslations("nav");
  const tb = useTranslations("brand");
  const tr = useTranslations("regions");
  const pathname = usePathname();
  const params = useSearchParams();
  const isHome = pathname === "/";
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));
  useEffect(() => {
    if (!searchOpen) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setSearchOpen(false);
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [searchOpen]);

  const overHero = isHome && !scrolled;
  const region = params.get("region") as Region | null;
  const guests = Number(params.get("guests")) || 0;
  const checkIn = params.get("checkIn") ?? undefined;
  const checkOut = params.get("checkOut") ?? undefined;

  if (pathname.startsWith("/admin")) return null;

  return (
    <header className={cn("sticky top-0 z-40 transition-colors duration-300", overHero ? "bg-transparent text-ink" : "border-b border-line bg-white/95 text-ink backdrop-blur")}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-ink">{tn("skip")}</a>
      <div className="mx-auto flex h-20 max-w-page items-center justify-between gap-4 px-5 md:px-10 xl:px-20">
        <Link href="/" aria-label={tn("home")} className="flex shrink-0 items-center gap-2">
          <motion.span initial={{ x: -8 }} animate={{ x: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}>
            <Logo className="[&>span]:hidden lg:[&>span]:inline" />
          </motion.span>
          <span className={cn("hidden rounded-full px-2 py-0.5 text-[11px] font-semibold xl:inline", "bg-brand-soft text-brand")}>{tb("badge")}</span>
        </Link>

        <motion.button
          type="button"
          onClick={() => setSearchOpen(true)}
          initial={false}
          animate={{ opacity: overHero ? 0 : 1, y: overHero ? -8 : 0, scale: overHero ? 0.96 : 1 }}
          transition={{ duration: 0.25 }}
          style={{ pointerEvents: overHero ? "none" : "auto" }}
          aria-hidden={overHero}
          tabIndex={overHero ? -1 : 0}
          aria-label={t("openSearch")}
          className="flex min-w-0 flex-1 items-center rounded-full border border-line bg-white py-2 pl-5 pr-2 text-left text-ink shadow-search transition hover:shadow-card md:max-w-[440px] md:flex-none"
        >
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{region ? tr(region) : t("anywhere")}</span>
          <span className="mx-3 hidden h-6 w-px bg-line sm:block" />
          <span className="hidden truncate text-sm font-semibold sm:block">{checkIn && checkOut ? `${checkIn.slice(5)} → ${checkOut.slice(5)}` : t("anyWeek")}</span>
          <span className="mx-3 hidden h-6 w-px bg-line sm:block" />
          <span className="hidden truncate text-sm text-ink-muted sm:block">{guests ? t("guests", { count: guests }) : t("addGuests")}</span>
          <span className="ml-3 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-white"><Search className="h-3.5 w-3.5" strokeWidth={3} /></span>
        </motion.button>

        <div className="hidden shrink-0 items-center gap-1 md:flex">
          <Link href="/plans" className={cn("hidden rounded-full px-3 py-2.5 text-sm font-semibold transition lg:inline-block", "hover:bg-black/5")}>{tn("plans")}</Link>
          <Link href="/compare" className={cn("rounded-full px-3 py-2.5 text-sm font-semibold transition", "hover:bg-black/5")}>{tn("compare")}</Link>
          <LanguageButton  />
          <UserMenu />
        </div>
        <div className="md:hidden"><LanguageButton  /></div>
      </div>
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[90]">
            <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSearchOpen(false)} />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={tn("search")}
              initial={{ y: -40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -30, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="absolute inset-x-0 top-0 h-[100dvh] overflow-y-auto bg-white px-4 pb-10 pt-4 md:h-auto md:overflow-visible md:px-10 md:pb-8 md:pt-6 md:shadow-float"
            >
              <div className="mx-auto mb-4 flex max-w-[960px] items-center justify-between md:mb-6">
                <Link href="/" onClick={() => setSearchOpen(false)} aria-label={tn("home")}><Logo className="[&>span]:hidden sm:[&>span]:inline" /></Link>
                <button type="button" onClick={() => setSearchOpen(false)} aria-label={tn("close")} className="grid h-10 w-10 place-items-center rounded-full border border-line hover:bg-canvas-soft"><X className="h-4 w-4" /></button>
              </div>
              <div className="mx-auto max-w-[960px]">
                <SearchForm initial={{ region: region ?? undefined, guests: guests || undefined, checkIn, checkOut }} onDone={() => setSearchOpen(false)} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
