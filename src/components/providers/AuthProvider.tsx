"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { favoritesStore } from "@/lib/local-store";

export type ClientProfile = { id: string; full_name: string | null; email: string | null; avatar_url: string | null; phone: string | null; role: "user" | "admin"; created_at: string };

type AuthState = {
  user: User | null;
  profile: ClientProfile | null;
  loading: boolean;
  configured: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children, initialProfile }: { children: React.ReactNode; initialProfile: ClientProfile | null }) {
  const sb = getBrowserSupabase();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ClientProfile | null>(initialProfile);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  const loadProfile = useCallback(
    async (u: User | null) => {
      if (!sb || !u) return setProfile(null);
      const { data } = await sb.from("profiles").select("*").eq("id", u.id).maybeSingle();
      setProfile((data as ClientProfile) ?? null);
    },
    [sb],
  );

  // Merge local favourites into the account (no duplicates thanks to the composite PK + upsert).
  const syncFavorites = useCallback(
    async (u: User) => {
      if (!sb) return;
      const local = favoritesStore.get();
      if (local.length) {
        await sb.from("favorites").upsert(local.map((listing_id) => ({ user_id: u.id, listing_id })), { onConflict: "user_id,listing_id", ignoreDuplicates: true });
      }
      const { data } = await sb.from("favorites").select("listing_id");
      if (data) favoritesStore.set(Array.from(new Set(data.map((d) => d.listing_id as string))));
    },
    [sb],
  );

  useEffect(() => {
    if (!sb) return;
    let active = true;
    sb.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data.user);
      setLoading(false);
      if (data.user) {
        loadProfile(data.user);
        syncFavorites(data.user);
      }
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (event === "SIGNED_IN" || event === "USER_UPDATED") {
        loadProfile(u);
        if (u && event === "SIGNED_IN") syncFavorites(u);
      }
      if (event === "SIGNED_OUT") {
        setProfile(null);
      }
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [sb, loadProfile, syncFavorites]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      profile,
      loading,
      configured: isSupabaseConfigured,
      refresh: async () => {
        if (!sb) return;
        const { data } = await sb.auth.getUser();
        setUser(data.user);
        await loadProfile(data.user);
      },
      signOut: async () => {
        await sb?.auth.signOut();
        setUser(null);
        setProfile(null);
      },
    }),
    [user, profile, loading, sb, loadProfile],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}
