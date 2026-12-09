"use client";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function AccountTabs() {
  const t = useTranslations("account");
  const p = usePathname();
  const tabs = [
    { href: "/account", label: t("profile"), active: p === "/account" },
    { href: "/account/reservations", label: t("reservations"), active: p.startsWith("/account/reservations") },
    { href: "/favorites", label: t("favorites"), active: false },
    { href: "/account/settings", label: t("settings"), active: p.startsWith("/account/settings") },
  ];
  return (
    <nav className="no-scrollbar mt-6 flex gap-6 overflow-x-auto border-b border-line">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={tab.active ? "page" : undefined} className={cn("relative shrink-0 pb-3 text-[15px] font-semibold", tab.active ? "text-ink" : "text-ink-muted hover:text-ink")}>
          {tab.label}
          {tab.active && <motion.span layoutId="acct-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-ink" />}
        </Link>
      ))}
    </nav>
  );
}
