import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin";
import { UsersTable, type AdminUser } from "@/components/admin/UsersTable";

export default async function AdminUsers({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const a = await requireAdmin();
  if (!a.ok) return null;
  const { data } = await a.sb.from("profiles").select("id, full_name, email, avatar_url, role, created_at").order("created_at", { ascending: false });
  return <UsersTable rows={(data ?? []) as AdminUser[]} />;
}
