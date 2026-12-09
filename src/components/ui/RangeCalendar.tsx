"use client";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { cn, formatDate, monthYear, parseISODate, rangesOverlap, toISODate, todayISO, weekdayNarrow } from "@/lib/utils";

type Busy = { check_in: string; check_out: string }[];

function monthMatrix(year: number, month: number) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday first
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (string | null)[] = Array(offset).fill(null);
  for (let d = 1; d <= days; d++) cells.push(toISODate(new Date(year, month, d)));
  return cells;
}

export function RangeCalendar({
  checkIn,
  checkOut,
  onChange,
  busy = [],
  months = 2,
}: {
  checkIn?: string | null;
  checkOut?: string | null;
  onChange: (checkIn: string | null, checkOut: string | null) => void;
  busy?: Busy;
  months?: 1 | 2;
}) {
  const locale = useLocale();
  const t = useTranslations("calendar");
  const today = todayISO();
  const start = parseISODate(checkIn ?? today);
  const [cursor, setCursor] = useState({ y: start.getFullYear(), m: start.getMonth() });
  const [dir, setDir] = useState(1);
  const [hover, setHover] = useState<string | null>(null);

  const weekdays = useMemo(() => weekdayNarrow(locale), [locale]);
  const monthName = (y: number, m: number) => monthYear(new Date(y, m, 1), locale);

  const isBusyNight = (d: string) => busy.some((b) => d >= b.check_in && d < b.check_out);
  const crossesBusy = (a: string, b: string) => busy.some((r) => rangesOverlap(a, b, r.check_in, r.check_out));

  const pick = (d: string) => {
    if (!checkIn || (checkIn && checkOut) || d <= checkIn) {
      if (isBusyNight(d)) return;
      onChange(d, null);
    } else {
      if (crossesBusy(checkIn, d)) return onChange(d, null);
      onChange(checkIn, d);
    }
  };

  const shift = (n: number) => {
    setDir(n);
    setCursor((c) => {
      const d = new Date(c.y, c.m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };
  const thisMonth = new Date();
  const canPrev = cursor.y > thisMonth.getFullYear() || (cursor.y === thisMonth.getFullYear() && cursor.m > thisMonth.getMonth());
  const rangeEnd = checkOut ?? (checkIn && hover && hover > checkIn ? hover : null);

  return (
    <div className="select-none" aria-label={checkIn && !checkOut ? t("selectCheckOut") : t("selectCheckIn")}>
      <div className="relative flex items-center justify-between pb-2">
        <button type="button" onClick={() => shift(-1)} disabled={!canPrev} aria-label={t("prev")} className="grid h-8 w-8 place-items-center rounded-full hover:bg-canvas-soft disabled:opacity-25">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => shift(1)} aria-label={t("next")} className="grid h-8 w-8 place-items-center rounded-full hover:bg-canvas-soft">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.div
          key={`${cursor.y}-${cursor.m}`}
          custom={dir}
          initial={{ opacity: 0, x: dir * 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: dir * -40 }}
          transition={{ duration: 0.22 }}
          className={cn("-mt-10 grid gap-8", months === 2 ? "md:grid-cols-2" : "")}
        >
          {Array.from({ length: months }, (_, k) => {
            const d = new Date(cursor.y, cursor.m + k, 1);
            const y = d.getFullYear(), m = d.getMonth();
            return (
              <div key={k} className={cn(k === 1 && "hidden md:block")}>
                <p className="mb-4 text-center text-[15px] font-semibold capitalize">{monthName(y, m)}</p>
                <div className="grid grid-cols-7 text-center text-xs font-semibold text-ink-muted">
                  {weekdays.map((w, i) => <span key={i} className="pb-2">{w}</span>)}
                </div>
                <div className="grid grid-cols-7" role="grid">
                  {monthMatrix(y, m).map((iso, i) => {
                    if (!iso) return <span key={i} />;
                    const past = iso < today;
                    const busyNight = isBusyNight(iso) && !(checkIn && !checkOut && iso > checkIn && !crossesBusy(checkIn, iso));
                    const disabled = past || busyNight;
                    const isStart = iso === checkIn, isEnd = iso === rangeEnd;
                    const inRange = checkIn && rangeEnd && iso > checkIn && iso < rangeEnd;
                    return (
                      <div key={iso} className={cn("relative h-11", inRange && "bg-canvas-soft", isStart && rangeEnd && "rounded-l-full bg-canvas-soft", isEnd && checkIn && "rounded-r-full bg-canvas-soft")}>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => pick(iso)}
                          onMouseEnter={() => setHover(iso)}
                          aria-pressed={isStart || isEnd}
                          aria-label={formatDate(iso, locale, { dateStyle: "full" }) + (busyNight ? ` — ${t("unavailable")}` : "")}
                          className={cn(
                            "relative z-[1] mx-auto grid h-11 w-11 place-items-center rounded-full text-sm font-medium transition-colors",
                            disabled ? "cursor-not-allowed text-[#c4c4c4] line-through decoration-1" : "hover:border hover:border-ink",
                            (isStart || isEnd) && "bg-ink text-white hover:border-0",
                          )}
                        >
                          {parseISODate(iso).getDate()}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </motion.div>
      </AnimatePresence>
      <div className="mt-3 flex justify-end">
        <button type="button" onClick={() => onChange(null, null)} className="text-sm font-semibold underline underline-offset-4">{t("clear")}</button>
      </div>
    </div>
  );
}
