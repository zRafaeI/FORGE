"use client";

import { useMemo, useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { Run } from "@/lib/domain/types";
import { addDays, formatShortDate } from "@/lib/logic/dates";
import { formatKm, formatPace, weekStart } from "@/lib/logic/training";
import { Segmented } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";

type Period = "semana" | "4" | "8";

const DAY_LABEL = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const km1 = (v: number) => (Math.round(v * 10) / 10).toLocaleString("pt-BR");

interface Bar {
  key: string;
  label: string;
  value: number;
  current: boolean;
  future: boolean;
  detail: string;
}

/** Soma km, tempo e corridas entre duas datas (inclusive). */
function sum(runs: Run[], from: string, to: string) {
  const r = runs.filter((x) => x.date >= from && x.date <= to);
  return { km: r.reduce((s, x) => s + x.distanceKm, 0), sec: r.reduce((s, x) => s + x.durationSec, 0), count: r.length };
}

/** Progresso da corrida: total do período, comparação com o anterior e barras com o valor em cima. */
export function RunProgress({ runs, today }: { runs: Run[]; today: string }) {
  const [period, setPeriod] = useState<Period>("semana");

  const { bars, total, prev, from, to } = useMemo(() => {
    const ws = weekStart(today);
    if (period === "semana") {
      const bars: Bar[] = DAY_LABEL.map((label, i) => {
        const d = addDays(ws, i);
        const s = sum(runs, d, d);
        return {
          key: d,
          label,
          value: s.km,
          current: d === today,
          future: d > today,
          detail: `${label}, ${formatShortDate(d)}: ${s.count ? `${formatKm(s.km)}` : "sem corrida"}`,
        };
      });
      return { bars, total: sum(runs, ws, addDays(ws, 6)), prev: sum(runs, addDays(ws, -7), addDays(ws, -1)), from: ws, to: addDays(ws, 6) };
    }
    const n = Number(period);
    const first = addDays(ws, -7 * (n - 1));
    const bars: Bar[] = Array.from({ length: n }, (_, i) => {
      const start = addDays(first, 7 * i);
      const s = sum(runs, start, addDays(start, 6));
      return {
        key: start,
        label: `${Number(start.slice(8))}/${Number(start.slice(5, 7))}`,
        value: s.km,
        current: i === n - 1,
        future: false,
        detail: `Semana de ${formatShortDate(start)}: ${s.count ? `${formatKm(s.km)} em ${s.count} ${s.count === 1 ? "corrida" : "corridas"}` : "sem corrida"}`,
      };
    });
    return {
      bars,
      total: sum(runs, first, addDays(ws, 6)),
      prev: sum(runs, addDays(first, -7 * n), addDays(first, -1)),
      from: first,
      to: addDays(ws, 6),
    };
  }, [runs, today, period]);

  const max = Math.max(...bars.map((b) => b.value), 1);
  const diff = total.km - prev.km;
  const prevLabel = period === "semana" ? "a semana passada" : `as ${period} semanas anteriores`;
  const avgWeek = period === "semana" ? null : total.km / Number(period);

  return (
    <section aria-labelledby="run-progress" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="run-progress" className="type-title text-[15px]">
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
              <span className="type-display num text-[2.5rem] leading-none text-ink">{km1(total.km)}</span>
              <span className="text-[15px] text-muted">km</span>
            </p>
            <p className="mt-2 text-[13px] text-muted">
              {total.count === 0
                ? "Nenhuma corrida no período"
                : `${total.count} ${total.count === 1 ? "corrida" : "corridas"}${total.km ? ` · ritmo médio ${formatPace(total.sec / total.km)}` : ""}${avgWeek !== null ? ` · ${km1(avgWeek)} km por semana` : ""}`}
            </p>
          </div>
          {(total.km > 0 || prev.km > 0) && (
            <p
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px]",
                diff >= 0 ? "bg-accent/12 text-accent" : "bg-surface-2 text-muted",
              )}
            >
              {diff >= 0 ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}
              <span className="num">
                {diff >= 0 ? "+" : "−"}
                {km1(Math.abs(diff))} km
              </span>
              <span className="text-faint">vs {prevLabel}</span>
            </p>
          )}
        </div>

        <figure className="mt-7">
          <figcaption className="sr-only">
            Quilômetros por {period === "semana" ? "dia" : "semana"}, de {formatShortDate(from)} a {formatShortDate(to)}
          </figcaption>
          <ol className="flex h-40 items-end gap-1.5 sm:gap-3" aria-label="Quilômetros por período">
            {bars.map((b) => {
              const h = (b.value / max) * 100;
              return (
                <li key={b.key} aria-label={b.detail} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                  {b.value > 0 && (
                    <span className={cn("num text-[11px] sm:text-[12px]", b.current ? "font-semibold text-ink" : "text-muted")}>
                      {km1(b.value)}
                    </span>
                  )}
                  <div
                    className={cn(
                      "w-full max-w-10 rounded-[6px] transition-[height] duration-500 ease-[var(--ease-forge)]",
                      b.value > 0
                        ? cn("bg-accent", !b.current && period !== "semana" && "opacity-70")
                        : b.future
                          ? "border border-dashed border-line-soft"
                          : "bg-line-soft",
                    )}
                    style={{ height: b.value > 0 ? `max(${h * 0.82}%, 8px)` : 6 }}
                  />
                </li>
              );
            })}
          </ol>
          <div className="mt-2 flex gap-1.5 sm:gap-3" aria-hidden>
            {bars.map((b, i) => (
              <span
                key={b.key}
                className={cn(
                  "num min-w-0 flex-1 text-center text-[11px] whitespace-nowrap",
                  b.current ? "font-semibold text-ink" : "text-faint",
                  bars.length > 7 && i % 2 !== (bars.length - 1) % 2 && "invisible sm:visible",
                )}
              >
                {b.current && period === "semana" ? "Hoje" : b.label}
              </span>
            ))}
          </div>
        </figure>
      </div>
    </section>
  );
}
