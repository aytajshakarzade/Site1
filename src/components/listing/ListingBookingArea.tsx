"use client";
import { useCallback, useState } from "react";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { BudgetCalculator } from "@/components/booking/BudgetCalculator";
import type { Listing } from "@/lib/types";

type Busy = { check_in: string; check_out: string }[];
/** Keeps the booking card and the group budget calculator in sync (same nights/guests). */
export function ListingBookingArea({ listing, busy, initial, children }: { listing: Listing; busy: Busy; initial: { checkIn?: string; checkOut?: string; guests?: number }; children: React.ReactNode }) {
  const [s, setS] = useState({ nights: 2, guests: initial.guests ?? 2 });
  const onChange = useCallback((v: { nights: number; guests: number }) => setS((p) => ({ nights: v.nights || p.nights, guests: v.guests })), []);
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_380px] xl:gap-24">
      <div className="min-w-0">
        {children}
        <div className="border-t border-line py-10">
          <BudgetCalculator nightly={listing.price} lockedNightly nights={s.nights} people={s.guests} maxPeople={listing.maxGuests} compact />
        </div>
      </div>
      <div className="relative"><BookingWidget listing={listing} busy={busy} initial={initial} onChange={onChange} /></div>
    </div>
  );
}
