"use client";
import { LayoutDashboard, Home, CalendarRange, Users, MessageSquare, Map, ArrowLeft, LogOut, PanelLeftClose, PanelLeftOpen, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { LogoMark } from "@/components/brand/Logo";
import { LanguageButton } from "@/components/layout/LanguageModal";
import { cn } from "@/lib/utils";

export function AdminSidebar() {
  const t = useTranslations("admin");
  const tn = useTranslations("nav");
  const p = usePathname();
  const locale = useLocale();
  const { signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const items = [
    { href: "/admin", label: t("dashboard"), icon: LayoutDashboard, active: p === "/admin" },
    { href: "/admin/listings", label: t("listings"), icon: Home, active: p.startsWith("/admin/listings") },
    { href: "/admin/reservations", label: t("reservations"), icon: CalendarRange, active: p.startsWith("/admin/reservations") },
    { href: "/admin/users", label: t("users"), icon: Users, active: p.startsWith("/admin/users") },
    { href: "/admin/reviews", label: t("reviews"), icon: MessageSquare, active: p.startsWith("/admin/reviews") },
    { href: "/admin/plans", label: t("plans"), icon: Map, active: p.startsWith("/admin/plans") },
  ];
  const nav = (isMobile: boolean) => (
    <nav className="flex h-full flex-col gap-1 p-3">
      <div className={cn("mb-4 flex items-center gap-2 px-2 pt-2 text-brand", collapsed && !isMobile && "justify-center px-0")}>
        <LogoMark className="h-7 w-7" />
        {(!collapsed || isMobile) && <span className="text-lg font-extrabold tracking-tight text-ink">{t("title")}</span>}
      </div>
      {items.map((it) => (
        <Link key={it.href} href={it.href} onClick={() => setMobile(false)} aria-current={it.active ? "page" : undefined} title={collapsed ? it.label : undefined}
          className={cn("relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition", it.active ? "text-white" : "text-ink-muted hover:bg-canvas-soft hover:text-ink", collapsed && !isMobile && "justify-center px-0")}>
          {it.active && <motion.span layoutId={isMobile ? "adm-m" : "adm"} className="absolute inset-0 rounded-lg bg-ink" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
          <it.icon className="relative h-[18px] w-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span className="relative truncate">{it.label}</span>}
        </Link>
      ))}
      <div className="mt-auto space-y-1 border-t border-line pt-3">
        <Link href="/" className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-muted hover:bg-canvas-soft hover:text-ink", collapsed && !isMobile && "justify-center px-0")}><ArrowLeft className="h-[18px] w-[18px]" />{(!collapsed || isMobile) && t("back")}</Link>
        <button type="button" onClick={async () => { await signOut(); window.location.href = `/${locale}`; }} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-muted hover:bg-canvas-soft hover:text-ink", collapsed && !isMobile && "justify-center px-0")}><LogOut className="h-[18px] w-[18px]" />{(!collapsed || isMobile) && tn("logout")}</button>
        {!isMobile && (
          <button type="button" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? t("expand") : t("collapse")} className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink-muted hover:bg-canvas-soft", collapsed && "justify-center px-0")}>
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <><PanelLeftClose className="h-[18px] w-[18px]" />{t("collapse")}</>}
          </button>
        )}
      </div>
    </nav>
  );
  return (
    <>
      <motion.aside animate={{ width: collapsed ? 76 : 248 }} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="sticky top-0 hidden h-screen shrink-0 border-r border-line bg-white md:block">{nav(false)}</motion.aside>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-white px-4 md:hidden">
        <button type="button" onClick={() => setMobile(true)} aria-label={tn("menu")} className="grid h-10 w-10 place-items-center rounded-full hover:bg-canvas-soft"><Menu className="h-5 w-5" /></button>
        <span className="font-semibold">{t("title")}</span>
        <LanguageButton />
      </div>
      <AnimatePresence>
        {mobile && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }} transition={{ type: "spring", stiffness: 360, damping: 36 }} className="absolute inset-y-0 left-0 w-[264px] bg-white">
              <button type="button" onClick={() => setMobile(false)} aria-label={tn("close")} className="absolute right-3 top-4 grid h-9 w-9 place-items-center rounded-full hover:bg-canvas-soft"><X className="h-4 w-4" /></button>
              {nav(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
