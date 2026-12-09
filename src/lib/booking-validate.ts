import { nightsBetween, rangesOverlap, todayISO } from "./utils";

export type BookingError = "errDates" | "errPast" | "errOrder" | "errGuests" | "errUnavailable";
export function validateBooking(p: { checkIn?: string | null; checkOut?: string | null; guests: number; maxGuests: number; busy?: { check_in: string; check_out: string }[] }): BookingError | null {
  if (!p.checkIn || !p.checkOut) return "errDates";
  if (p.checkIn < todayISO()) return "errPast";
  if (nightsBetween(p.checkIn, p.checkOut) < 1) return "errOrder";
  if (!Number.isInteger(p.guests) || p.guests < 1 || p.guests > p.maxGuests) return "errGuests";
  if (p.busy?.some((b) => rangesOverlap(p.checkIn!, p.checkOut!, b.check_in, b.check_out))) return "errUnavailable";
  return null;
}
