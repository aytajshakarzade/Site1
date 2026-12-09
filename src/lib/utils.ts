import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { L10n, Locale } from "./types";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const tr = (v: Partial<L10n> | null | undefined, locale: Locale | string): string =>
  (v && ((v as Record<string, string>)[locale] || v.en || v.az || v.ru)) || "";

const INTL_LOCALE: Record<string, string> = { az: "az-Latn-AZ", en: "en-GB", ru: "ru-RU" };
export const intlLocale = (l: string) => INTL_LOCALE[l] ?? "en-GB";
/**
 * Some runtimes (slim ICU builds, older browsers) ship without Azerbaijani data, which would make server and
 * client format differently. Numbers use the identical tr-TR convention (1.234,5); dates use our own AZ names.
 */
const numberLocale = (l: string) => (l === "az" ? "tr-TR" : intlLocale(l));
const AZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
const AZ_MONTHS_SHORT = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];
const AZ_WEEKDAYS = ["bazar", "bazar ertəsi", "çərşənbə axşamı", "çərşənbə", "cümə axşamı", "cümə", "şənbə"];
const AZ_WEEKDAYS_SHORT = ["B.", "B.e.", "Ç.a.", "Ç.", "C.a.", "C.", "Ş."];
function formatAzDate(d: Date, o: Intl.DateTimeFormatOptions) {
  const full = o.dateStyle === "full", long = o.dateStyle === "long" || full, medium = o.dateStyle === "medium";
  const parts: string[] = [];
  const wd = full ? "long" : o.weekday;
  const month = long ? "long" : medium ? "short" : o.month;
  const day = o.day || long || medium;
  const year = o.year || long || medium;
  if (wd) parts.push((wd === "long" ? AZ_WEEKDAYS : AZ_WEEKDAYS_SHORT)[d.getDay()] + ",");
  if (day) parts.push(String(d.getDate()));
  if (month) parts.push(month === "long" ? AZ_MONTHS[d.getMonth()] : month === "numeric" || month === "2-digit" ? String(d.getMonth() + 1).padStart(2, "0") : AZ_MONTHS_SHORT[d.getMonth()]);
  if (year) parts.push(String(d.getFullYear()));
  let out = parts.join(" ");
  if (o.timeStyle || o.hour) out += ` ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  return out;
}
export function weekdayNarrow(locale: string) {
  if (locale === "az") return ["B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B"];
  const f = new Intl.DateTimeFormat(intlLocale(locale), { weekday: "narrow" });
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 1 + i)));
}
export const monthYear = (d: Date, locale: string) => formatDate(d, locale, { month: "long", year: "numeric" });

export function formatMoney(amount: number, locale: string) {
  const n = new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: amount % 1 === 0 ? 0 : 2, minimumFractionDigits: amount % 1 === 0 ? 0 : 2 }).format(amount);
  return `${n} ₼`;
}
export const formatNumber = (n: number, locale: string, digits = 0) =>
  new Intl.NumberFormat(numberLocale(locale), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);

export function formatDate(iso: string | Date, locale: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  const d = typeof iso === "string" ? (iso.length > 10 ? new Date(iso) : parseISODate(iso)) : iso;
  if (locale === "az") return formatAzDate(d, opts);
  return new Intl.DateTimeFormat(intlLocale(locale), opts).format(d);
}

/** Dates are handled as local calendar days (YYYY-MM-DD) to avoid timezone drift. */
export function parseISODate(s: string) {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
export function toISODate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export const todayISO = () => toISODate(new Date());
export function addDays(iso: string, n: number) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}
export function nightsBetween(a?: string | null, b?: string | null) {
  if (!a || !b) return 0;
  const diff = Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86400000);
  return diff > 0 ? diff : 0;
}
export const rangesOverlap = (aIn: string, aOut: string, bIn: string, bOut: string) => aIn < bOut && bIn < aOut;

/** Safe internal redirect: only same-origin relative paths. */
export function safeNext(next: string | null | undefined, fallback = "/") {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
