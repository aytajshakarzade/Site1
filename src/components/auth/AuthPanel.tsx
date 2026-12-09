"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Info } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { authErrorKey, emailSchema, loginSchema, passwordScore, signupSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/Button";
import { Field } from "./Field";
import { GoogleButton } from "./GoogleButton";
import { cn } from "@/lib/utils";

export type AuthMode = "login" | "signup" | "forgot";

export function AuthPanel({ mode: initialMode = "login", next, message, onSuccess }: { mode?: AuthMode; next: string; message?: string; onSuccess: () => void }) {
  const t = useTranslations("auth");
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [done, setDone] = useState<string | null>(null);
  const sb = getBrowserSupabase();

  return (
    <div className="px-6 pb-8 pt-6">
      {message && (
        <div className="mb-5 flex gap-3 rounded-xl bg-brand-soft p-4 text-sm text-ink">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <p className="font-medium">{message}</p>
        </div>
      )}
      {!sb && <p className="mb-4 rounded-lg bg-canvas-soft p-3 text-sm text-ink-muted">{t("notConfigured")}</p>}
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center gap-4 py-6 text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }}>
              <CheckCircle2 className="h-14 w-14 text-[#008A05]" />
            </motion.span>
            <p className="max-w-sm text-[15px]">{done}</p>
            <Button variant="secondary" onClick={() => { setDone(null); setMode("login"); }}>{t("backToLogin")}</Button>
          </motion.div>
        ) : (
          <motion.div key={mode} initial={{ opacity: 0, x: mode === "login" ? -16 : 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: mode === "login" ? 16 : -16 }} transition={{ duration: 0.22 }}>
            <h3 className="mb-5 text-[22px] font-semibold">{mode === "forgot" ? t("resetTitle") : t("welcome")}</h3>
            {mode === "login" && <LoginForm onForgot={() => setMode("forgot")} onSuccess={onSuccess} />}
            {mode === "signup" && <SignupForm next={next} onSuccess={onSuccess} onConfirmEmail={() => setDone(t("checkEmail"))} />}
            {mode === "forgot" && <ForgotForm onSent={() => setDone(t("resetSent"))} />}
            {mode !== "forgot" && (
              <>
                <div className="my-5 flex items-center gap-3 text-xs text-ink-muted"><span className="h-px flex-1 bg-line" />{t("or")}<span className="h-px flex-1 bg-line" /></div>
                <GoogleButton next={next} />
              </>
            )}
            <p className="mt-6 text-center text-sm text-ink-muted">
              {mode === "login" ? (
                <>{t("noAccount")} <button type="button" className="font-semibold text-ink underline" onClick={() => setMode("signup")}>{t("toSignup")}</button></>
              ) : (
                <>{t("haveAccount")} <button type="button" className="font-semibold text-ink underline" onClick={() => setMode("login")}>{t("toLogin")}</button></>
              )}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function LoginForm({ onForgot, onSuccess }: { onForgot: () => void; onSuccess: () => void }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const schema = loginSchema(tv);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), mode: "onTouched" });
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return void toast.error(t("notConfigured"));
    const { error } = await sb.auth.signInWithPassword({ email: v.email, password: v.password });
    if (error) return setError("root", { message: t(authErrorKey(error.message, error.code)) });
    toast.success(t("loggedIn"));
    onSuccess();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <Field label={t("email")} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Field label={t("password")} type="password" autoComplete="current-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} error={errors.password?.message} {...register("password")} />
      {errors.root && <p role="alert" className="rounded-lg bg-[#FFF8F6] p-3 text-sm text-[#C13515]">{errors.root.message}</p>}
      <button type="button" className="text-sm font-semibold underline underline-offset-4" onClick={onForgot}>{t("forgot")}</button>
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("login")}</Button>
    </form>
  );
}

function SignupForm({ next, onSuccess, onConfirmEmail }: { next: string; onSuccess: () => void; onConfirmEmail: () => void }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const schema = signupSchema(tv);
  const { register, handleSubmit, watch, formState: { errors, isSubmitting }, setError } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), mode: "onTouched", defaultValues: { consent: false } });
  const pw = watch("password") ?? "";
  const score = passwordScore(pw);
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return void toast.error(t("notConfigured"));
    const { data, error } = await sb.auth.signUp({
      email: v.email,
      password: v.password,
      options: { data: { full_name: v.fullName }, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) return setError("root", { message: t(authErrorKey(error.message, error.code)) });
    // Supabase returns a user with no identities when the email already exists (anti-enumeration).
    if (data.user && data.user.identities && data.user.identities.length === 0) return setError("root", { message: t("errExists") });
    if (!data.session) return onConfirmEmail();
    toast.success(t("signedUp"));
    onSuccess();
  });
  const bar = ["bg-[#C13515]", "bg-[#C13515]", "bg-[#E07912]", "bg-[#4E9F3D]", "bg-[#008A05]"][score];
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <Field label={t("fullName")} autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
      <Field label={t("email")} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Field label={t("password")} type="password" autoComplete="new-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} error={errors.password?.message} {...register("password")} />
      {pw && (
        <div aria-live="polite">
          <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <motion.span key={i} className={cn("h-1 flex-1 rounded-full", i < Math.max(1, score) ? bar : "bg-line")} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ originX: 0 }} />)}</div>
          <p className="mt-1 text-xs text-ink-muted">{t("strength", { level: t(`strength${score}` as "strength0") })}</p>
        </div>
      )}
      <Field label={t("confirmPassword")} type="password" autoComplete="new-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} error={errors.confirm?.message} {...register("confirm")} />
      <label className="flex items-start gap-3 pt-1 text-xs leading-5 text-ink-muted">
        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-ink" {...register("consent")} aria-invalid={!!errors.consent} />
        <span>{t("consent")}</span>
      </label>
      {errors.consent && <p role="alert" className="text-xs text-[#C13515]">{errors.consent.message}</p>}
      {errors.root && <p role="alert" className="rounded-lg bg-[#FFF8F6] p-3 text-sm text-[#C13515]">{errors.root.message}</p>}
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("signup")}</Button>
    </form>
  );
}

function ForgotForm({ onSent }: { onSent: () => void }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const schema = emailSchema(tv);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return void toast.error(t("notConfigured"));
    const locale = window.location.pathname.split("/")[1] || "az";
    await sb.auth.resetPasswordForEmail(v.email, { redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/reset-password` });
    onSent(); // Same message whether or not the account exists.
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <p className="text-sm text-ink-muted">{t("resetHint")}</p>
      <Field label={t("email")} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("sendReset")}</Button>
    </form>
  );
}
