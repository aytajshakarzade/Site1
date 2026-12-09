import type { Listing } from "./types";
/** 0–100 composite score from fictional metrics: speed (50%), desk (20%), quiet (30%). */
export function workScore(l: Pick<Listing, "wifiMbps" | "hasDesk" | "quietScore">) {
  const speed = Math.min(1, l.wifiMbps / 150);
  return Math.round(speed * 50 + (l.hasDesk ? 20 : 0) + ((l.quietScore - 1) / 4) * 30);
}
