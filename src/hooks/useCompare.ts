"use client";
import { toast } from "sonner";
import { useTranslations } from "next-intl";
import { compareStore } from "@/lib/local-store";

export const COMPARE_MAX = 3;
export function useCompare() {
  const ids = compareStore.useStore();
  const t = useTranslations("compare");
  return {
    ids,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) => {
      const cur = compareStore.get();
      if (cur.includes(id)) return compareStore.set(cur.filter((x) => x !== id));
      if (cur.length >= COMPARE_MAX) return void toast.error(t("max"));
      compareStore.set([...cur, id]);
    },
    remove: (id: string) => compareStore.set((p) => p.filter((x) => x !== id)),
    clear: () => compareStore.set([]),
  };
}
