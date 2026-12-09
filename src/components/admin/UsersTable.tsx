"use client";
import { Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { cn, formatDate } from "@/lib/utils";

export type AdminUser = { id: string; full_name: string | null; email: string | null; avatar_url: string | null; role: "user" | "admin"; created_at: string };

export function UsersTable({ rows }: { rows: AdminUser[] }) {
  const t = useTranslations("admin");
  const ta = useTranslations("account");
  const locale = useLocale();
  const [q, setQ] = useState("");
  const f = rows.filter((r) => !q || [r.full_name, r.email].some((s) => s?.toLowerCase().includes(q.toLowerCase())));
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{t("users")}</h1>
      <label className="relative block max-w-md"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm" /></label>
      <p className="text-xs text-ink-muted">{t("rows", { count: f.length })}</p>
      <div className="overflow-x-auto rounded-xl2 border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-canvas-soft text-xs uppercase text-ink-muted"><tr><th className="px-4 py-3">{t("name")}</th><th className="px-4 py-3">{t("email")}</th><th className="px-4 py-3">{t("registered")}</th><th className="px-4 py-3">{t("role")}</th></tr></thead>
          <tbody>
            {f.map((u) => (
              <tr key={u.id} className="border-t border-line">
                <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar src={u.avatar_url} name={u.full_name ?? u.email} size={32} /><span className="font-medium">{u.full_name ?? "—"}</span></div></td>
                <td className="px-4 py-3">{u.email}</td>
                <td className="px-4 py-3">{formatDate(u.created_at, locale)}</td>
                <td className="px-4 py-3"><span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", u.role === "admin" ? "bg-brand-soft text-brand" : "bg-canvas-soft")}>{u.role === "admin" ? ta("roleAdmin") : ta("roleUser")}</span></td>
              </tr>
            ))}
            {f.length === 0 && <tr><td colSpan={4} className="px-4 py-10 text-center text-ink-muted">{t("empty")}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
