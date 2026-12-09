"use client";
import { Heart, Search, UserRound, CalendarCheck, LogIn } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { cn } from "@/lib/utils";

export function MobileNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const { user } = useAuth();
  if (pathname.startsWith("/admin") || pathname.startsWith("/rooms/") || pathname.startsWith("/checkout")) return null;
  const items = [
    { href: "/", label: t("explore"), icon: Search, match: (p: string) => p === "/" || p.startsWith("/search") },
    { href: "/favorites", label: t("favorites"), icon: Heart, match: (p: string) => p.startsWith("/favorites") },
    user
      ? { href: "/account/reservations", label: t("trips"), icon: CalendarCheck, match: (p: string) => p.startsWith("/account/reservations") }
      : { href: "/login", label: t("login"), icon: LogIn, match: (p: string) => p.startsWith("/login") },
    { href: user ? "/account" : "/signup", label: user ? t("profile") : t("signup"), icon: UserRound, match: (p: string) => p === "/account" || p.startsWith("/signup") },
  ];
  return (
    <nav aria-label={t("explore")} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-4">
        {items.map((it) => {
          const active = it.match(pathname);
          return (
            <li key={it.href}>
              <Link href={it.href} className={cn("relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium", active ? "text-brand" : "text-ink-muted")} aria-current={active ? "page" : undefined}>
                <it.icon className="h-6 w-6" strokeWidth={active ? 2.2 : 1.6} aria-hidden />
                <span className="max-w-full truncate px-1">{it.label}</span>
                {active && <motion.span layoutId="mobnav" className="absolute top-0 h-0.5 w-8 rounded-full bg-brand" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
