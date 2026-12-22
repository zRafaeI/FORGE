"use client";

import { formatLongDate, weekday, WEEKDAY_INITIAL } from "@/lib/logic/dates";
import { cn } from "@/components/ui/cn";
import { useAppear } from "./day-summary";

/** Barras da semana que sobem ao abrir, com a nota de cada dia e o ponto do dia fechado. */
export function WeekBars({ days, today }: { days: { date: string; score: number | null; closed: boolean }[]; today: string }) {
  const on = useAppear();
  return (
    <div className="mt-5 flex h-32 items-end gap-2 sm:gap-3" role="list">
      {days.map((d, i) => {
        const isToday = d.date === today;
        const v = d.score ?? 0;
        const pct = Math.round(v * 100);
        return (
          <div
            key={d.date}
            role="listitem"
            aria-label={`${formatLongDate(d.date)}: ${d.score === null ? "sem metas" : `${pct}%`}${d.closed ? ", dia fechado" : ""}`}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
          >
            <span
              className={cn("num text-[11px] transition-opacity duration-500", isToday ? "font-semibold text-ink" : "text-faint")}
              style={{ opacity: on && d.score !== null ? 1 : 0, transitionDelay: `${0.5 + i * 0.07}s` }}
            >
              {pct}%
            </span>
            <div className="relative w-full flex-1 overflow-hidden rounded-[8px] bg-surface-2">
              <div
                className={cn("week-bar absolute inset-x-0 bottom-0 rounded-[8px]", isToday && "week-bar-today")}
                style={{
                  height: `${(on ? Math.max(v, d.score === null ? 0 : 0.05) : 0) * 100}%`,
                  transition: `height 0.9s cubic-bezier(.2,.8,.2,1) ${0.1 + i * 0.07}s`,
                }}
              />
            </div>
            <span className={cn("text-[11px]", isToday ? "font-semibold text-ink" : "text-faint")}>{isToday ? "Hoje" : WEEKDAY_INITIAL[weekday(d.date)]}</span>
            <span className={cn("size-1.5 rounded-full", d.closed ? "bg-accent shadow-[0_0_6px_var(--color-accent)]" : "bg-transparent")} aria-hidden />
          </div>
        );
      })}
    </div>
  );
}
