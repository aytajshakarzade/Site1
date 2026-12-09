"use client";
import { Check, Globe } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

export const LANGS = [
  { code: "az", label: "Azərbaycan dili", region: "Azərbaycan" },
  { code: "en", label: "English", region: "United Kingdom" },
  { code: "ru", label: "Русский", region: "Россия" },
] as const;

export function useSwitchLocale() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, start] = useTransition();
  return {
    pending,
    switchTo: (code: string) =>
      start(() => {
        const qs = search.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { locale: code, scroll: false });
      }),
  };
}

export function LanguageButton({ className, withLabel = false }: { className?: string; withLabel?: boolean }) {
  const [open, setOpen] = useState(false);
  const t = useTranslations("nav");
  const locale = useLocale();
  const { switchTo } = useSwitchLocale();
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={t("chooseLanguage")} className={cn("inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold transition hover:bg-black/5", className)}>
        <Globe className="h-[18px] w-[18px]" aria-hidden />
        {withLabel && <span>{LANGS.find((l) => l.code === locale)?.label} ({locale.toUpperCase()})</span>}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={t("chooseLanguage")} closeLabel={t("close")} size="md">
        <ul className="grid gap-3 p-6 sm:grid-cols-3" role="listbox" aria-label={t("language")}>
          {LANGS.map((l, i) => {
            const active = l.code === locale;
            return (
              <motion.li key={l.code} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * i, duration: 0.25 }}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  lang={l.code}
                  onClick={() => { setOpen(false); if (!active) switchTo(l.code); }}
                  className={cn("relative w-full rounded-lg border px-4 py-3 text-left transition", active ? "border-ink" : "border-transparent hover:bg-canvas-soft")}
                >
                  <span className="block text-sm font-medium">{l.label}</span>
                  <span className="block text-sm text-ink-muted">{l.code.toUpperCase()}</span>
                  {active && <Check className="absolute right-3 top-3 h-4 w-4" aria-hidden />}
                </button>
              </motion.li>
            );
          })}
        </ul>
      </Modal>
    </>
  );
}
