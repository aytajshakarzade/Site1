"use client";
import { useCallback } from "react";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { favoritesStore } from "@/lib/local-store";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";

export function useFavorites() {
  const ids = favoritesStore.useStore();
  const { user } = useAuth();
  const t = useTranslations("favorites");
  const toggle = useCallback(
    async (id: string) => {
      const has = favoritesStore.get().includes(id);
      favoritesStore.set((prev) => (has ? prev.filter((x) => x !== id) : [...prev, id]));
      toast(has ? t("removed") : t("added"));
      const sb = getBrowserSupabase();
      if (sb && user) {
        const res = has
          ? await sb.from("favorites").delete().eq("user_id", user.id).eq("listing_id", id)
          : await sb.from("favorites").upsert({ user_id: user.id, listing_id: id }, { onConflict: "user_id,listing_id", ignoreDuplicates: true });
        if (res.error) {
          // roll back optimistic update
          favoritesStore.set((prev) => (has ? [...prev, id] : prev.filter((x) => x !== id)));
        }
      }
    },
    [user, t],
  );
  return { ids, has: (id: string) => ids.includes(id), toggle };
}
