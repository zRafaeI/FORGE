"use client";

import { useMemo, useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { StrengthWorkout } from "@/lib/domain/types";
import { addDays, formatDuration, formatShortDate } from "@/lib/logic/dates";
import { formatKg, weekStart, workoutVolume } from "@/lib/logic/training";
import { Segmented } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";
import { DAY_LABEL, LineArea, MiniStat, type Bar, type Period } from "./run-progress";

function sum(ws: StrengthWorkout[], from: string, to: string) {
  const w = ws.filter((x) => x.date >= from && x.date <= to);
  return {
    count: w.length,
    volume: w.reduce((t, x) => t + workoutVolume(x), 0),
    min: w.reduce((t, x) => t + (x.durationMin ?? 0), 0),
  };
}
const n = (v: number) => String(Math.round(v * 10) / 10).replace(".", ",");
const sess = (c: number) => `${c} ${c === 1 ? "sessão" : "sessões"}`;

/** Progresso da musculação: sessões do período, comparação e linha (acumulada na semana). */
export function StrengthProgress({ workouts, restDays = [], today }: { workouts: StrengthWorkout[]; restDays?: string[]; today: string }) {
  const [period, setPeriod] = useState<Period>("semana");

  const { bars, total, prev, from, to } = useMemo(() => {
    const ws = weekStart(today);
    if (period === "semana") {
      const bars: Bar[] = DAY_LABEL.map((label, i) => {
        const d = addDays(ws, i);
        const s = sum(workouts, d, d);
        return { key: d, label, value: s.count, current: d === today, future: d > today, detail: `${label}, ${formatShortDate(d)}: ${s.count ? sess(s.count) : "sem treino"}` };
      });
      return { bars, total: sum(workouts, ws, addDays(ws, 6)), prev: sum(workouts, addDays(ws, -7), addDays(ws, -1)), from: ws, to: addDays(ws, 6) };
    }
    const k = Number(period);
    const first = addDays(ws, -7 * (k - 1));
    const bars: Bar[] = Array.from({ length: k }, (_, i) => {
      const start = addDays(first, 7 * i);
      const s = sum(workouts, start, addDays(start, 6));
      return {
        key: start,
        label: `${Number(start.slice(8))}/${Number(start.slice(5, 7))}`,
        value: s.count,
        current: i === k - 1,
        future: false,
        detail: `Semana de ${formatShortDate(start)}: ${s.count ? sess(s.count) : "sem treino"}`,
      };
    });
    return { bars, total: sum(workouts, first, addDays(ws, 6)), prev: sum(workouts, addDays(first, -7 * k), addDays(first, -1)), from: first, to: addDays(ws, 6) };
  }, [workouts, today, period]);

  const diff = total.count - prev.count;
  const prevLabel = period === "semana" ? "a semana passada" : `as ${period} semanas anteriores`;
  const avgWeek = period === "semana" ? null : total.count / Number(period);
  const rest = new Set(restDays.filter((d) => d >= from && d <= to)).size;

  return (
    <section aria-labelledby="strength-progress" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="strength-progress" className="type-title text-[15px]">
          Seu progresso
        </h2>
        <Segmented<Period>
          label="Período"
          value={period}
          onChange={setPeriod}
          className="w-full max-w-xs sm:w-auto"
          options={[
            { value: "semana", label: "Semana" },
            { value: "4", label: "4 semanas" },
            { value: "8", label: "8 semanas" },
          ]}
        />
      </div>

      <div className="surface rounded-lg p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="flex items-baseline gap-2">
              <span className="type-display num text-[2.5rem] leading-none text-ink">{total.count}</span>
              <span className="text-[15px] text-muted">{total.count === 1 ? "sessão" : "sessões"}</span>
            </p>
            <p className="mt-2 text-[13px] text-muted">
              {formatShortDate(from)} a {formatShortDate(to)}
            </p>
          </div>
          {(total.count > 0 || prev.count > 0) && (
            <p className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px]", diff >= 0 ? "bg-accent/12 text-accent" : "bg-surface-2 text-muted")}>
              {diff >= 0 ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}
              <span className="num">
                {diff >= 0 ? "+" : "−"}
                {Math.abs(diff)} {Math.abs(diff) === 1 ? "sessão" : "sessões"}
              </span>
              <span className="text-faint">vs {prevLabel}</span>
            </p>
          )}
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-line-soft py-4">
          <MiniStat label="Volume" value={total.volume ? formatKg(total.volume) : "—"} />
          <MiniStat label="Tempo treinando" value={total.min ? formatDuration(total.min) : "—"} />
          {avgWeek !== null ? (
            <MiniStat label="Média por semana" value={n(avgWeek)} />
          ) : (
            <MiniStat label="Descanso" value={`${rest} ${rest === 1 ? "dia" : "dias"}`} />
          )}
        </dl>

        <LineArea bars={bars} cumulative={period === "semana"} fmt={(v) => n(v)} />
        {period === "semana" && <p className="mt-2 text-xs text-faint">A linha soma as sessões da semana, dia a dia.</p>}
      </div>
    </section>
  );
}
