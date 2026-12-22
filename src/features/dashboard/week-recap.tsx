"use client";

import { useMemo, useState } from "react";
import { Share2, TrendingDown, TrendingUp } from "lucide-react";
import type { ForgeData } from "@/lib/domain/types";
import { addDays, formatShortDate, weekday } from "@/lib/logic/dates";
import { indexCheckIns, itemsForDay } from "@/lib/logic/stats";
import { weekStart } from "@/lib/logic/training";
import { closedStreak } from "@/lib/logic/countdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { ImageShareDialog } from "@/features/training/run-share";
import { drawWeekCard } from "@/features/training/run-card";
import { dayRings, dayScore, useAppear } from "./day-summary";

const WD = ["D", "S", "T", "Q", "Q", "S", "S"];

function weekData(data: ForgeData, start: string) {
  const index = indexCheckIns(data.checkIns);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    const score = dayScore(dayRings(data, d, itemsForDay(data, d, index).filter((x) => x.kind === "activity")));
    return { date: d, label: WD[weekday(d)], score, closed: !!data.rituals?.[d]?.closedAt };
  });
  const end = addDays(start, 6);
  const inW = (d: string) => d >= start && d <= end;
  const scored = days.filter((d) => d.score !== null);
  return {
    start,
    end,
    days,
    avg: scored.length ? scored.reduce((t, d) => t + d.score!, 0) / scored.length : null,
    km: data.training.runs.filter((r) => inW(r.date)).reduce((t, r) => t + r.distanceKm, 0),
    workouts: data.training.workouts.filter((w) => inW(w.date)).length,
    closed: days.filter((d) => d.closed).length,
  };
}

/**
 * Resumo da semana: aparece no domingo (semana atual) e na segunda (semana que passou),
 * com a nota média, os números da semana e a imagem para o Stories.
 */
export function WeekRecap({ data, today }: { data: ForgeData; today: string }) {
  const wd = weekday(today);
  const show = wd === 0 || wd === 1;
  const start = wd === 0 ? weekStart(today) : addDays(weekStart(today), -7);
  const w = useMemo(() => (show ? weekData(data, start) : null), [data, start, show]);
  const prev = useMemo(() => (show ? weekData(data, addDays(start, -7)) : null), [data, start, show]);
  const [sharing, setSharing] = useState(false);
  const on = useAppear();
  if (!w || !prev) return null;
  const diff = w.avg !== null && prev.avg !== null ? Math.round((w.avg - prev.avg) * 100) : null;
  const km = (Math.round(w.km * 10) / 10).toLocaleString("pt-BR");
  const range = `${formatShortDate(w.start)} a ${formatShortDate(w.end)}`;
  const streak = closedStreak(data.rituals, today);

  return (
    <section aria-labelledby="recap-title" className="now-card surface relative overflow-hidden rounded-lg p-5 sm:p-6">
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-accent">{wd === 0 ? "Fechamento da semana" : "Sua semana que passou"}</p>
          <h2 id="recap-title" className="type-title mt-1 text-[18px]">
            {range}
          </h2>
        </div>
        <Button size="sm" icon={<Share2 size={15} />} onClick={() => setSharing(true)}>
          Compartilhar
        </Button>
      </div>

      <div className="relative mt-5 grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-end">
        <div>
          <p className="flex items-baseline gap-1">
            <span className="type-display num text-[3.2rem] leading-none text-ink">{w.avg === null ? "—" : Math.round(w.avg * 100)}</span>
            <span className="text-[20px] font-semibold text-accent">%</span>
          </p>
          <p className="mt-1 text-[12.5px] text-muted">nota média do dia</p>
          {diff !== null && (
            <p className={cn("mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px]", diff >= 0 ? "bg-accent/12 text-accent" : "bg-surface-2 text-muted")}>
              {diff >= 0 ? <TrendingUp size={13} aria-hidden /> : <TrendingDown size={13} aria-hidden />}
              {diff >= 0 ? "+" : ""}
              {diff} pontos vs semana anterior
            </p>
          )}
        </div>
        <ol className="flex h-24 items-end gap-2" aria-label="Nota de cada dia">
          {w.days.map((d, i) => (
            <li key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1" aria-label={`${d.label}: ${d.score === null ? "sem metas" : `${Math.round(d.score * 100)}%`}`}>
              <div className="relative w-full flex-1 overflow-hidden rounded-[6px] bg-surface-2">
                <div
                  className="week-bar absolute inset-x-0 bottom-0 rounded-[6px]"
                  style={{ height: `${(on ? Math.max(d.score ?? 0, d.score ? 0.05 : 0) : 0) * 100}%`, transition: `height .9s cubic-bezier(.2,.8,.2,1) ${0.1 + i * 0.07}s` }}
                />
              </div>
              <span className="text-[11px] text-faint">{d.label}</span>
            </li>
          ))}
        </ol>
      </div>

      <dl className="relative mt-5 grid grid-cols-3 gap-3 border-t border-line-soft pt-4">
        {[
          ["km corridos", km],
          ["treinos", String(w.workouts)],
          ["dias fechados", `${w.closed}/7`],
        ].map(([l, v]) => (
          <div key={l}>
            <dt className="text-[12px] text-faint">{l}</dt>
            <dd className="num mt-0.5 text-[20px] font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <ImageShareDialog
        open={sharing}
        onClose={() => setSharing(false)}
        title="Compartilhar semana"
        fileBase={`forge-semana-${w.start}`}
        depsKey={`${w.start}-${w.avg}-${w.km}-${w.workouts}-${w.closed}`}
        draw={(c, style) =>
          drawWeekCard(
            c,
            {
              range,
              score: w.avg,
              days: w.days.map((d) => ({ label: d.label, score: d.score, closed: d.closed })),
              stats: [
                ["Corrida", `${km} km`],
                ["Treinos", String(w.workouts)],
                ["dias fechados", `${w.closed}/7`],
              ],
              streak,
            },
            style,
          )
        }
      />
    </section>
  );
}
