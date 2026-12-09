"use client";
import { useCallback, useEffect, useState } from "react";
import { createLocalStore } from "@/lib/local-store";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/providers/AuthProvider";

export type TripPlan = { id: string; name: string; checkIn: string | null; checkOut: string | null; listingIds: string[]; createdAt: string };
export const plansStore = createLocalStore<TripPlan[]>("yurd:trip-plans", []);
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fromRow = (r: any): TripPlan => ({ id: r.id, name: r.name, checkIn: r.check_in, checkOut: r.check_out, listingIds: r.listing_ids ?? [], createdAt: r.created_at });
const toRow = (p: TripPlan, user_id: string) => ({ id: p.id, user_id, name: p.name, check_in: p.checkIn, check_out: p.checkOut, listing_ids: p.listingIds });

/**
 * Trip plans: localStorage for guests; Supabase for signed-in users.
 * On sign-in, local plans are uploaded once (merged by id) and the server list becomes the source of truth.
 */
export function usePlans() {
  const plans = plansStore.useStore();
  const { user } = useAuth();
  const [synced, setSynced] = useState(false);

  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb || !user) return setSynced(false);
    let cancelled = false;
    (async () => {
      const local = plansStore.get();
      if (local.length) await sb.from("trip_plans").upsert(local.map((p) => toRow(p, user.id)), { onConflict: "id" });
      const { data } = await sb.from("trip_plans").select("*").order("created_at", { ascending: false });
      if (!cancelled && data) { plansStore.set(data.map(fromRow)); setSynced(true); }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const persist = useCallback(async (p: TripPlan | null, deleteId?: string) => {
    const sb = getBrowserSupabase();
    if (!sb || !user) return;
    if (deleteId) await sb.from("trip_plans").delete().eq("id", deleteId);
    else if (p) await sb.from("trip_plans").upsert(toRow(p, user.id), { onConflict: "id" });
  }, [user]);

  const update = (id: string, fn: (p: TripPlan) => TripPlan) => {
    let changed: TripPlan | null = null;
    plansStore.set((prev) => prev.map((p) => (p.id === id ? (changed = fn(p)) : p)));
    if (changed) persist(changed);
  };

  return {
    plans,
    synced,
    create: (name: string, checkIn: string | null, checkOut: string | null, listingIds: string[] = []) => {
      const p: TripPlan = { id: uid(), name: name.trim().slice(0, 80), checkIn, checkOut, listingIds, createdAt: new Date().toISOString() };
      plansStore.set((prev) => [p, ...prev]);
      persist(p);
      return p;
    },
    rename: (id: string, name: string) => update(id, (p) => ({ ...p, name })),
    setDates: (id: string, checkIn: string | null, checkOut: string | null) => update(id, (p) => ({ ...p, checkIn, checkOut })),
    addListing: (id: string, listingId: string) => update(id, (p) => (p.listingIds.includes(listingId) ? p : { ...p, listingIds: [...p.listingIds, listingId] })),
    removeListing: (id: string, listingId: string) => update(id, (p) => ({ ...p, listingIds: p.listingIds.filter((x) => x !== listingId) })),
    remove: (id: string) => { plansStore.set((prev) => prev.filter((p) => p.id !== id)); persist(null, id); },
  };
}
