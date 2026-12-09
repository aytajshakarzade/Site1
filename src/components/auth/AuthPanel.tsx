"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { authErrorKey, emailSchema, passwordScore } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/Button";
import { Field } from "./Field";
import { GoogleButton } from "./GoogleButton";
import { cn } from "@/lib/utils";

const adminLoginName = "admin@gmail.com";
const internalAdminEmail = "admin@3bnb.invalid";

export type AuthMode = "login" | "signup" | "forgot";
type Step = "email" | "password" | "signup" | "google" | "forgot" | "done";

/**
 * Real-site style flow: enter email → we check whether it has an account →
 * password step (existing), short sign-up (new) or "use Google" (Google-only account).
 * Email/password sessions start immediately when "Confirm email" is off in Supabase.
 */
export function AuthPanel({ mode = "login", next, message, onSuccess }: { mode?: AuthMode; next: string; message?: string; onSuccess: () => void }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const [step, setStep] = useState<Step>(mode === "forgot" ? "forgot" : "email");
  const [email, setEmail] = useState("");
  const [done, setDone] = useState("");
  const sb = getBrowserSupabase();

  const checkEmail = async (value: string) => {
    setEmail(value);
    if (value === adminLoginName) return setStep("password");
    if (!sb) return void toast.error(t("notConfigured"));
    const { data, error } = await sb.rpc("email_status", { p_email: value });
    if (error) return setStep(mode === "signup" ? "signup" : "password"); // RPC missing → fall back
    setStep(data === "new" ? "signup" : data === "google" ? "google" : "password");
  };

  const title = { email: t("welcome"), password: t("welcomeBack"), signup: t("finishSignup"), google: t("welcomeBack"), forgot: t("resetTitle"), done: t("stepTitle") }[step];

  return (
    <div className="px-6 pb-8 pt-6">
      {message && (
        <div className="mb-5 flex gap-3 rounded-xl bg-brand-soft p-4 text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <p className="font-medium">{message}</p>
        </div>
      )}
      {!sb && <p className="mb-4 rounded-lg bg-canvas-soft p-3 text-sm text-ink-muted">{t("notConfigured")}</p>}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -18 }} transition={{ duration: 0.22 }}>
          <div className="mb-5 flex items-center gap-2">
            {step !== "email" && step !== "done" && (
              <button type="button" onClick={() => setStep("email")} aria-label={t("changeEmail")} className="-ml-2 grid h-9 w-9 place-items-center rounded-full hover:bg-canvas-soft"><ArrowLeft className="h-4 w-4" /></button>
            )}
            <h3 className="text-[22px] font-semibold">{title}</h3>
          </div>

          {step === "email" && <EmailStep initial={email} onNext={checkEmail} />}
          {step === "password" && <PasswordStep email={email} onForgot={() => setStep("forgot")} onSuccess={onSuccess} />}
          {step === "signup" && <SignupStep email={email} next={next} onSuccess={onSuccess} onConfirm={() => { setDone(t("signedUpCheck")); setStep("done"); }} />}
          {step === "google" && (
            <div className="space-y-4">
              <p className="rounded-lg bg-canvas-soft p-3 text-sm">{t("googleOnly")}</p>
              <p className="text-sm font-semibold">{email}</p>
              <GoogleButton next={next} />
            </div>
          )}
          {step === "forgot" && <ForgotStep initial={email} onSent={() => { setDone(t("resetSent")); setStep("done"); }} />}
          {step === "done" && (
            <div className="flex flex-col items-center gap-4 py-4 text-center">
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16 }}><CheckCircle2 className="h-14 w-14 text-[#008A05]" /></motion.span>
              <p className="max-w-sm text-[15px]">{done}</p>
              <Button variant="secondary" onClick={() => setStep(email ? "password" : "email")}>{t("backToLogin")}</Button>
            </div>
          )}

          {(step === "email") && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-ink-muted"><span className="h-px flex-1 bg-line" />{t("or")}<span className="h-px flex-1 bg-line" /></div>
              <GoogleButton next={next} />
            </>
          )}
        </motion.div>
      </AnimatePresence>
      <span className="sr-only">{tv("required")}</span>
    </div>
  );
}

function EmailStep({ initial, onNext }: { initial: string; onNext: (email: string) => Promise<void> }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const schema = emailSchema(tv);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: initial } });
  return (
    <form onSubmit={handleSubmit((v) => onNext(v.email.trim().toLowerCase()))} noValidate className="space-y-4">
      <Field label={t("email")} type="email" autoComplete="email" autoFocus error={errors.email?.message} {...register("email")} />
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("continue")}</Button>
    </form>
  );
}

function PasswordStep({ email, onForgot, onSuccess }: { email: string; onForgot: () => void; onSuccess: () => void }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const schema = z.object({ password: z.string().min(1, tv("required")) });
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const { error } = await sb.auth.signInWithPassword({ email: email === adminLoginName ? internalAdminEmail : email, password: v.password });
    if (error) return setError("root", { message: t(authErrorKey(error.message, error.code)) });
    toast.success(t("loggedIn"));
    onSuccess();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <p className="text-sm text-ink-muted">{email}</p>
      <Field label={t("password")} type="password" autoComplete="current-password" autoFocus showLabel={t("showPassword")} hideLabel={t("hidePassword")} error={errors.password?.message} {...register("password")} />
      {errors.root && <p role="alert" className="rounded-lg bg-[#FFF8F6] p-3 text-sm text-[#C13515]">{errors.root.message}</p>}
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("login")}</Button>
      <button type="button" className="text-sm font-semibold underline underline-offset-4" onClick={onForgot}>{t("forgot")}</button>
    </form>
  );
}

function SignupStep({ email, next, onSuccess, onConfirm }: { email: string; next: string; onSuccess: () => void; onConfirm: () => void }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const schema = z.object({
    fullName: z.string().trim().min(2, tv("nameMin")).max(80, tv("max")),
    password: z.string().min(8, tv("passwordMin")).regex(/\d/, tv("passwordRules")),
  });
  const { register, handleSubmit, watch, formState: { errors, isSubmitting }, setError } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), mode: "onTouched" });
  const pw = watch("password") ?? "";
  const score = passwordScore(pw);
  const bar = ["bg-[#C13515]", "bg-[#C13515]", "bg-[#E07912]", "bg-[#4E9F3D]", "bg-[#008A05]"][score];
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const { data, error } = await sb.auth.signUp({ email, password: v.password, options: { data: { full_name: v.fullName }, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) return setError("root", { message: t(authErrorKey(error.message, error.code)) });
    if (data.user && data.user.identities && data.user.identities.length === 0) return setError("root", { message: t("errExists") });
    if (!data.session) return onConfirm();
    toast.success(t("signedUp"));
    onSuccess();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <p className="text-sm text-ink-muted">{email}</p>
      <Field label={t("fullName")} autoComplete="name" autoFocus error={errors.fullName?.message} {...register("fullName")} />
      <Field label={t("password")} type="password" autoComplete="new-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} error={errors.password?.message} {...register("password")} />
      {pw && (
        <div aria-live="polite">
          <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <motion.span key={i} className={cn("h-1 flex-1 rounded-full", i < Math.max(1, score) ? bar : "bg-line")} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} style={{ originX: 0 }} />)}</div>
          <p className="mt-1 text-xs text-ink-muted">{t("strength", { level: t(`strength${score}` as "strength0") })}</p>
        </div>
      )}
      <p className="pt-1 text-xs leading-5 text-ink-muted">{t("terms")}</p>
      {errors.root && <p role="alert" className="rounded-lg bg-[#FFF8F6] p-3 text-sm text-[#C13515]">{errors.root.message}</p>}
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("signup")}</Button>
    </form>
  );
}

function ForgotStep({ initial, onSent }: { initial: string; onSent: () => void }) {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const schema = emailSchema(tv);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: initial } });
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const locale = window.location.pathname.split("/")[1] || "az";
    await sb.auth.resetPasswordForEmail(v.email, { redirectTo: `${window.location.origin}/auth/callback?next=/${locale}/reset-password` });
    onSent();
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3">
      <p className="text-sm text-ink-muted">{t("resetHint")}</p>
      <Field label={t("email")} type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("sendReset")}</Button>
    </form>
  );
}
