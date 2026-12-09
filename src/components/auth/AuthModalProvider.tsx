"use client";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useState } from "react";
import { useRouter as useNextRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { AuthPanel, type AuthMode } from "./AuthPanel";
import { useAuth } from "@/components/providers/AuthProvider";

type Opts = { mode?: AuthMode; next?: string; message?: string };
const Ctx = createContext<{ openAuth: (o?: Opts) => void } | null>(null);

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const [opts, setOpts] = useState<Opts | null>(null);
  const t = useTranslations("auth");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const router = useNextRouter();
  const { refresh } = useAuth();
  const openAuth = useCallback((o: Opts = {}) => setOpts({ mode: "login", ...o }), []);
  const close = useCallback(() => setOpts(null), []);
  const next = opts?.next ?? (typeof window !== "undefined" ? window.location.pathname + window.location.search : `/${locale}`);

  return (
    <Ctx.Provider value={{ openAuth }}>
      {children}
      <Modal open={!!opts} onClose={close} title={opts?.mode === "signup" ? t("signupTitle") : t("loginTitle")} closeLabel={tn("close")}>
        {opts && (
          <AuthPanel
            key={opts.mode}
            mode={opts.mode}
            message={opts.message}
            next={next}
            onSuccess={async () => {
              await refresh();
              setOpts(null);
              router.push(next);
              router.refresh();
            }}
          />
        )}
      </Modal>
    </Ctx.Provider>
  );
}

export function useAuthModal() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuthModal outside provider");
  return v;
}
