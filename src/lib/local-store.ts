"use client";
import { useSyncExternalStore } from "react";

/** Tiny localStorage-backed store with cross-tab sync. Safe when storage is unavailable. */
export function createLocalStore<T>(key: string, initial: T) {
  let state: T = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) state = JSON.parse(raw) as T;
    } catch {
      /* ignore */
    }
    window.addEventListener("storage", (e) => {
      if (e.key !== key) return;
      try {
        state = e.newValue ? (JSON.parse(e.newValue) as T) : initial;
      } catch {
        state = initial;
      }
      listeners.forEach((l) => l());
    });
  };

  const get = () => {
    load();
    return state;
  };
  const set = (next: T | ((prev: T) => T)) => {
    load();
    state = typeof next === "function" ? (next as (p: T) => T)(state) : next;
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* ignore */
    }
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  const useStore = () => useSyncExternalStore(subscribe, get, () => initial);
  return { get, set, subscribe, useStore };
}

export type BookingDraft = { listingId: string; slug: string; checkIn: string; checkOut: string; guests: number; savedAt: number };

export const favoritesStore = createLocalStore<string[]>("yurd:favorites", []);
export const compareStore = createLocalStore<string[]>("yurd:compare", []);
export const draftStore = createLocalStore<BookingDraft | null>("yurd:booking-draft", null);
