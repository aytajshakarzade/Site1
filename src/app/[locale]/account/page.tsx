import { setRequestLocale } from "next-intl/server";
import { getSessionUser } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/account/ProfileForm";

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { user, profile } = await getSessionUser();
  if (!user) return null;
  return <ProfileForm profile={profile ?? { id: user.id, full_name: user.user_metadata?.full_name ?? null, email: user.email ?? null, avatar_url: null, phone: null, role: "user", created_at: user.created_at }} />;
}
