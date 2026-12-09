"use client";
import { Menu, UserRound } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useAuthModal } from "@/components/auth/AuthModalProvider";
import { Avatar } from "@/components/ui/Avatar";

export function UserMenu() {
  const t = useTranslations("nav");
  const ta = useTranslations("auth");
  const { user, profile, signOut, configured } = useAuth();
  const { openAuth } = useAuthModal();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", h); document.removeEventListener("keydown", k); };
  }, []);

  const item = "block w-full px-4 py-3 text-left text-sm hover:bg-canvas-soft focus-visible:bg-canvas-soft focus-visible:outline-none";
  const name = profile?.full_name || user?.user_metadata?.full_name || user?.email;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("menu")}
        className="flex h-12 items-center gap-3 rounded-full border border-line bg-white py-1 pl-3.5 pr-1.5 text-ink transition hover:shadow-search"
      >
        <Menu className="h-4 w-4" aria-hidden />
        {user ? <Avatar src={profile?.avatar_url ?? user.user_metadata?.avatar_url} name={name} size={32} /> : <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-muted text-white"><UserRound className="h-5 w-5" /></span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            style={{ transformOrigin: "top right" }}
            className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-xl border border-line bg-white py-2 shadow-float"
            onClick={() => setOpen(false)}
          >
            {user ? (
              <>
                <p className="truncate px-4 pb-2 pt-1 text-sm font-semibold">{name}</p>
                <Link role="menuitem" className={item} href="/account/reservations">{t("reservations")}</Link>
                <Link role="menuitem" className={item} href="/favorites">{t("favorites")}</Link>
                <Link role="menuitem" className={item} href="/plans">{t("plans")}</Link>
                <Link role="menuitem" className={item} href="/compare">{t("compare")}</Link>
                <Link role="menuitem" className={item} href="/work">{t("work")}</Link>
                <Link role="menuitem" className={item} href="/surprise">{t("surprise")}</Link>
                <hr className="my-2 border-line" />
                <Link role="menuitem" className={item} href="/account">{t("profile")}</Link>
                <Link role="menuitem" className={item} href="/account/settings">{t("settings")}</Link>
                {profile?.role === "admin" && <Link role="menuitem" className={`${item} font-semibold text-brand`} href="/admin">{t("admin")}</Link>}
                <hr className="my-2 border-line" />
                <button role="menuitem" type="button" className={item} onClick={async () => { await signOut(); toast(ta("loggedOut")); router.push("/"); router.refresh(); }}>{t("logout")}</button>
              </>
            ) : (
              <>
                <button role="menuitem" type="button" className={`${item} font-semibold`} onClick={() => configured ? openAuth({ mode: "signup" }) : router.push("/signup")}>{t("signup")}</button>
                <button role="menuitem" type="button" className={item} onClick={() => configured ? openAuth({ mode: "login" }) : router.push("/login")}>{t("login")}</button>
                <hr className="my-2 border-line" />
                <Link role="menuitem" className={item} href="/favorites">{t("favorites")}</Link>
                <Link role="menuitem" className={item} href="/compare">{t("compare")}</Link>
                <Link role="menuitem" className={item} href="/budget">{t("budget")}</Link>
                <Link role="menuitem" className={item} href="/work">{t("work")}</Link>
                <Link role="menuitem" className={item} href="/surprise">{t("surprise")}</Link>
                <Link role="menuitem" className={item} href="/plans">{t("plans")}</Link>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
