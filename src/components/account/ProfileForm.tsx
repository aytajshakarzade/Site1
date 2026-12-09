"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";
import { Field } from "@/components/auth/Field";
import { Button } from "@/components/ui/Button";
import { Avatar } from "@/components/ui/Avatar";
import { formatDate } from "@/lib/utils";

type P = { id: string; full_name: string | null; email: string | null; avatar_url: string | null; phone: string | null; role: string; created_at: string };

export function ProfileForm({ profile }: { profile: P }) {
  const t = useTranslations("account");
  const tv = useTranslations("validation");
  const locale = useLocale();
  const router = useRouter();
  const { refresh } = useAuth();
  const schema = z.object({
    full_name: z.string().trim().min(2, tv("nameMin")).max(80, tv("max")),
    phone: z.string().trim().max(32, tv("max")).refine((v) => !v || /^[+\d][\d\s()-]{5,}$/.test(v), tv("phone")),
    avatar_url: z.string().trim().max(500, tv("max")).refine((v) => !v || /^https:\/\//.test(v), tv("required")),
  });
  const { register, handleSubmit, watch, formState: { errors, isSubmitting, isDirty }, reset } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: profile.full_name ?? "", phone: profile.phone ?? "", avatar_url: profile.avatar_url ?? "" },
  });
  const onSubmit = handleSubmit(async (v) => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    // Only these columns are updatable by the user (column-level grants in the migration).
    const { error } = await sb.from("profiles").update({ full_name: v.full_name, phone: v.phone || null, avatar_url: v.avatar_url || null }).eq("id", profile.id);
    if (error) return void toast.error(error.message);
    toast.success(t("saved"));
    reset(v);
    await refresh();
    router.refresh();
  });
  return (
    <div className="grid gap-10 md:grid-cols-[280px_1fr]">
      <div className="flex flex-col items-center rounded-xl2 p-8 text-center shadow-card">
        <Avatar src={watch("avatar_url") || profile.avatar_url} name={watch("full_name") || profile.email} size={104} />
        <p className="mt-4 text-xl font-semibold">{watch("full_name") || profile.email}</p>
        <p className="text-sm text-ink-muted">{profile.role === "admin" ? t("roleAdmin") : t("roleUser")}</p>
        <p className="mt-2 text-xs text-ink-muted">{t("memberSince", { date: formatDate(profile.created_at, locale, { month: "long", year: "numeric" }) })}</p>
      </div>
      <form onSubmit={onSubmit} className="max-w-lg space-y-4" noValidate>
        <Field label={t("fullName")} autoComplete="name" error={errors.full_name?.message} {...register("full_name")} />
        <Field label={t("email")} value={profile.email ?? ""} readOnly disabled />
        <Field label={t("phone")} type="tel" autoComplete="tel" error={errors.phone?.message} {...register("phone")} />
        <Field label={t("avatar")} type="url" error={errors.avatar_url?.message} {...register("avatar_url")} />
        <Button type="submit" variant="dark" loading={isSubmitting} disabled={!isDirty}>{t("save")}</Button>
      </form>
    </div>
  );
}
