"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useRouter } from "@/i18n/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { authErrorKey, newPasswordSchema } from "@/lib/auth-schemas";
import { Button } from "@/components/ui/Button";
import { Field } from "./Field";

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const tv = useTranslations("validation");
  const router = useRouter();
  const schema = newPasswordSchema(tv);
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return void toast.error(t("notConfigured"));
    const { error } = await sb.auth.updateUser({ password: v.password });
    if (error) return setError("root", { message: t(authErrorKey(error.message, error.code)) });
    toast.success(t("passwordUpdated"));
    router.push("/account");
  });
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-3 p-6">
      <Field label={t("newPassword")} type="password" autoComplete="new-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} error={errors.password?.message} {...register("password")} />
      <Field label={t("confirmPassword")} type="password" autoComplete="new-password" showLabel={t("showPassword")} hideLabel={t("hidePassword")} error={errors.confirm?.message} {...register("confirm")} />
      {errors.root && <p role="alert" className="text-sm text-[#C13515]">{errors.root.message}</p>}
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>{t("updatePassword")}</Button>
    </form>
  );
}
