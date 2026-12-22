"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { Run } from "@/lib/domain/types";
import { addDays, formatDuration, formatShortDate } from "@/lib/logic/dates";
import { formatKm, formatPace, weekStart } from "@/lib/logic/training";
import { Segmented } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";

export type Period = "semana" | "4" | "8";

export const DAY_LABEL = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const km1 = (v: number) => (Math.round(v * 10) / 10).toLocaleString("pt-BR");

export interface Bar {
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
export function RunProgress({ runs, restDays = [], today }: { runs: Run[]; restDays?: string[]; today: string }) {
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

  const diff = total.km - prev.km;
  const prevLabel = period === "semana" ? "a semana passada" : `as ${period} semanas anteriores`;
  const avgWeek = period === "semana" ? null : total.km / Number(period);
  const rest = new Set(restDays.filter((d) => d >= from && d <= to)).size;
  const range = `${formatShortDate(from)} a ${formatShortDate(to)}`;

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
              {total.count === 0 ? "Nenhuma corrida" : `${total.count} ${total.count === 1 ? "corrida" : "corridas"}`} · {range}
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

        <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-line-soft py-4">
          <MiniStat label="Tempo correndo" value={total.sec ? formatDuration(Math.round(total.sec / 60)) : "—"} />
          <MiniStat label="Ritmo médio" value={total.km ? formatPace(total.sec / total.km) : "—"} />
          {avgWeek !== null ? (
            <MiniStat label="Média por semana" value={`${km1(avgWeek)} km`} />
          ) : (
            <MiniStat label="Descanso" value={`${rest} ${rest === 1 ? "dia" : "dias"}`} />
          )}
        </dl>

        <LineArea bars={bars} cumulative={period === "semana"} />
        {period === "semana" && <p className="mt-2 text-xs text-faint">A linha soma os km da semana, dia a dia.</p>}
      </div>
    </section>
  );
}

/** Linha suave com área preenchida. Na semana, mostra o acumulado (a linha sobe a cada corrida). */
export function LineArea({
  bars: input,
  cumulative,
  fmt = km1,
}: {
  bars: Bar[];
  cumulative: boolean;
  fmt?: (v: number) => string;
}) {
  let bars = input;
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const gid = useId().replace(/:/g, "");
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const H = 190;
  const top = 34;
  const bottom = 30;
  const padX = 24;
  // No acumulado, a linha nasce do zero antes de segunda, para "subir" já na primeira corrida.
  if (cumulative) bars = [{ key: "start", label: "", value: 0, current: false, future: false, detail: "" }, ...bars];
  let acc = 0;
  const vals = bars.map((b) => (cumulative ? (acc += b.value) : b.value));
  const max = Math.max(...vals, 1) * 1.08;
  const step = (w - padX * 2) / Math.max(1, bars.length - 1);
  const pts = bars.map((b, i) => ({
    x: padX + i * step,
    y: top + (1 - vals[i] / max) * (H - top - bottom),
    v: vals[i],
    b,
  }));
  // até onde a linha é "real" (dias que já passaram); depois disso, pontilhada
  const lastReal = cumulative ? pts.findLastIndex((p) => !p.b.future) : pts.length - 1;

  const smooth = (ps: typeof pts) => {
    if (ps.length < 2) return ps.length ? `M${ps[0].x},${ps[0].y}` : "";
    let d = `M${ps[0].x},${ps[0].y}`;
    for (let i = 1; i < ps.length; i++) {
      const p0 = ps[i - 1];
      const p1 = ps[i];
      const cx = (p0.x + p1.x) / 2;
      d += ` C${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
    }
    return d;
  };
  const real = pts.slice(0, lastReal + 1);
  const rest = pts.slice(lastReal);
  const baseY = H - bottom;
  const line = smooth(real);
  const area = real.length ? `${line} L${real[real.length - 1].x},${baseY} L${real[0].x},${baseY} Z` : "";
  // rótulo só onde houve corrida (ou o ponto atual)
  const showLabel = (i: number) => pts[i].b.value > 0 && (!cumulative || i <= lastReal);
  const thin = bars.length > 7;

  return (
    <figure ref={ref} className="mt-6">
      <figcaption className="sr-only">{input.map((b) => b.detail).join("; ")}</figcaption>
      <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden className="block overflow-visible">
        <defs>
          <linearGradient id={`g${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={padX} x2={w - padX} y1={baseY} y2={baseY} stroke="var(--color-line-soft)" strokeWidth="1" />
        {area && <path d={area} fill={`url(#g${gid})`} />}
        {rest.length > 1 && (
          <path d={smooth(rest)} fill="none" stroke="var(--color-line)" strokeWidth="2" strokeDasharray="4 6" strokeLinecap="round" />
        )}
        {line && <path d={line} fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        {pts.map((p, i) => {
          const isRun = p.b.value > 0 && (!cumulative || i <= lastReal);
          const isNow = cumulative ? i === lastReal : p.b.current;
          if (!isRun && !isNow) return null;
          return (
            <g key={p.b.key}>
              {isNow && <circle cx={p.x} cy={p.y} r="11" fill="var(--color-accent)" opacity="0.18" />}
              <circle cx={p.x} cy={p.y} r={isRun ? 5.5 : 4} fill="var(--color-surface)" stroke="var(--color-accent)" strokeWidth="3" />
              {showLabel(i) && (
                <text
                  x={Math.min(Math.max(p.x, 20), w - 20)}
                  y={p.y - 14}
                  textAnchor="middle"
                  className="num"
                  fontSize="12"
                  fontWeight={isNow ? 700 : 500}
                  fill={isNow ? "var(--color-ink)" : "var(--color-muted)"}
                >
                  {fmt(p.v)}
                </text>
              )}
            </g>
          );
        })}
        {pts.map((p, i) =>
          p.b.key === "start" || (thin && i % 2 !== (pts.length - 1) % 2 && w < 520) ? null : (
            <text
              key={`l${p.b.key}`}
              x={p.x}
              y={H - 8}
              textAnchor="middle"
              fontSize="11"
              fontWeight={p.b.current ? 700 : 400}
              fill={p.b.current ? "var(--color-ink)" : "var(--color-faint)"}
              className="num"
            >
              {p.b.current && cumulative ? "Hoje" : p.b.label}
            </text>
          ),
        )}
      </svg>
    </figure>
  );
}

export function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="truncate text-[12px] text-faint">{label}</dt>
      <dd className="num mt-1 truncate text-[15px] font-semibold text-ink sm:text-[17px]">{value}</dd>
    </div>
  );
}
