"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Dumbbell, Flame, Footprints, TrendingDown, TrendingUp } from "lucide-react";
import type { ForgeData } from "@/lib/domain/types";
import { addDays, formatLongDate, weekday } from "@/lib/logic/dates";
import { indexCheckIns, itemsForDay } from "@/lib/logic/stats";
import { Segmented } from "@/components/ui/form";
import { cn } from "@/components/ui/cn";
import { dayRings, dayScore, useAppear, type Ring } from "./day-summary";
import { WeekBars } from "./week-bars";

const MONTH = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEKDAY_NAME = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const VIEW_KEY = "forge:constancia-view";

type DayInfo = { date: string; score: number | null; closed: boolean; rings: Ring[] };

function daysInfo(data: ForgeData, dates: string[]): DayInfo[] {
  const index = indexCheckIns(data.checkIns);
  return dates.map((d) => {
    const rings = dayRings(data, d, itemsForDay(data, d, index).filter((i) => i.kind === "activity"));
    return { date: d, rings, score: dayScore(rings), closed: !!data.rituals?.[d]?.closedAt };
  });
}
const avgOf = (ds: DayInfo[]) => {
  const s = ds.filter((d) => d.score !== null);
  return s.length ? s.reduce((t, d) => t + d.score!, 0) / s.length : null;
};
const lastDayOf = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m, 0).getDate();
};

/** Sua constância: a semana em anéis ou o mês num calendário pequeno, com a sequência de dias fechados. */
export function ConstanciaCard({ data, today, streak }: { data: ForgeData; today: string; streak: number }) {
  const [view, setViewState] = useState<"semana" | "mes">(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "mes" ? "mes" : "semana";
    } catch {
      return "semana";
    }
  });
  const setView = (v: "semana" | "mes") => {
    setViewState(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {}
  };
  const week = useMemo(() => daysInfo(data, Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))), [data, today]);
  const ym = today.slice(0, 7);
  const month = useMemo(() => {
    const n = Number(today.slice(8));
    return daysInfo(data, Array.from({ length: n }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`));
  }, [data, today, ym]);
  const list = view === "semana" ? week : month;
  const avg = avgOf(list);
  const best = list.filter((d) => d.score !== null).reduce<DayInfo | null>((m, d) => (!m || d.score! > m.score! ? d : m), null);
  const bestLabel = best ? (best.date === today ? "hoje" : view === "semana" ? WEEKDAY_NAME[weekday(best.date)] : `dia ${Number(best.date.slice(8))}`) : "";

  return (
    <section className="surface rounded-lg p-5" aria-labelledby="const-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="const-title" className="type-title text-[15px]">
            Sua constância
          </h2>
          <p className="mt-1 text-[13px] text-muted">
            {avg === null
              ? "A constância aparece conforme você registra seus dias."
              : `Média ${view === "semana" ? "da semana" : `de ${MONTH[Number(ym.slice(5)) - 1]}`}: ${Math.round(avg * 100)}% · melhor dia: ${bestLabel}`}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="num flex items-center justify-end gap-1 text-[20px] font-semibold leading-none text-ink">
              <Flame size={17} className={streak ? "text-accent" : "text-faint"} aria-hidden />
              {streak}
            </p>
            <p className="mt-1 text-[11px] text-faint">{streak === 1 ? "dia seguido" : "dias seguidos"}</p>
          </div>
          <Segmented<"semana" | "mes">
            label="Ver"
            value={view}
            onChange={setView}
            options={[
              { value: "semana", label: "Semana" },
              { value: "mes", label: "Mês" },
            ]}
          />
        </div>
      </div>
      {view === "semana" ? <WeekBars days={week} today={today} /> : <MonthHeat days={month} today={today} />}
    </section>
  );
}

const WD = ["D", "S", "T", "Q", "Q", "S", "S"];

/** O mês num calendário pequeno: cada dia na cor da sua nota, que acende em onda ao abrir. */
function MonthHeat({ days, today }: { days: DayInfo[]; today: string }) {
  const on = useAppear();
  const [picked, setPicked] = useState<DayInfo | null>(null);
  const ym = today.slice(0, 7);
  const total = lastDayOf(ym);
  const first = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1, 1).getDay(); // 0 = domingo
  const lead = (first + 6) % 7; // semana começa na segunda
  const cells: (DayInfo | { date: string; future: true })[] = [
    ...days,
    ...Array.from({ length: total - days.length }, (_, i) => ({ date: `${ym}-${String(days.length + i + 1).padStart(2, "0")}`, future: true as const })),
  ];
  const order = [1, 2, 3, 4, 5, 6, 0];
  return (
    <div className="mt-5">
      <div className="mx-auto grid max-w-md grid-cols-7 gap-1.5">
        {order.map((w, i) => (
          <span key={i} className="text-center text-[10.5px] text-faint">
            {WD[w]}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`l${i}`} />
        ))}
        {cells.map((c, i) => {
          const day = Number(c.date.slice(8));
          const future = "future" in c;
          const info = future ? null : (c as DayInfo);
          const v = info?.score ?? 0;
          const isToday = c.date === today;
          const strength = Math.round(18 + v * 82);
          return (
            <button
              key={c.date}
              type="button"
              disabled={future}
              onClick={() => info && setPicked(info)}
              aria-label={future ? `${day}: ainda vai chegar` : `${formatLongDate(c.date)}: ${info?.score === null ? "sem metas" : `${Math.round(v * 100)}%`}${info?.closed ? ", dia fechado" : ""}`}
              className={cn(
                "num relative flex h-8 items-center justify-center rounded-md text-[11px] transition-[opacity,transform] duration-500 sm:h-9",
                future ? "border border-dashed border-line-soft text-faint" : v > 0 ? "" : "bg-surface-2 text-faint",
                isToday && "track-today ring-2 ring-accent",
                picked?.date === c.date && "ring-2 ring-ink/40",
              )}
              style={{
                ...(info && v > 0
                  ? { background: `color-mix(in oklab, var(--color-accent) ${strength}%, var(--color-surface))`, color: v >= 0.55 ? "var(--color-on-accent)" : "var(--color-ink)" }
                  : {}),
                opacity: on ? 1 : 0,
                transform: on ? "scale(1)" : "scale(.4)",
                transitionDelay: `${0.05 + i * 0.03}s`,
              }}
            >
              {info?.closed ? <Flame size={13} aria-hidden /> : day}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-center text-[12px] text-muted" aria-live="polite" aria-atomic="true">
        {picked
          ? `${formatLongDate(picked.date)}: ${picked.score === null ? "sem metas" : `nota ${Math.round((picked.score ?? 0) * 100)}%`}${picked.closed ? " · dia fechado 🔥" : ""}`
          : "Cor mais forte, dia mais completo. 🔥 = dia fechado. Toque num dia."}
      </p>
    </div>
  );
}

/* ---------- Sua evolução no mês: números que sobem, mini gráfico e comparação ---------- */

function useCount(target: number, on: boolean, dec = 0) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!on) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1100);
      setV(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, on]);
  return v.toFixed(dec).replace(".", ",");
}

function Spark({ values, on }: { values: number[]; on: boolean }) {
  const w = 76;
  const h = 28;
  const max = Math.max(...values, 1);
  const pts = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * (w - 4) + 2},${h - 3 - (v / max) * (h - 6)}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      <polyline
        points={pts}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ strokeDasharray: 240, strokeDashoffset: on ? 0 : 240, transition: "stroke-dashoffset 1.4s ease .4s" }}
      />
    </svg>
  );
}

function Stat({ icon, label, value, dec, weeks, diff, unit, on }: { icon: React.ReactNode; label: string; value: number; dec?: number; weeks: number[]; diff: number; unit: string; on: boolean }) {
  const shown = useCount(value, on, dec);
  const up = diff >= 0;
  const d = Math.abs(Math.round(diff * 10) / 10).toLocaleString("pt-BR");
  return (
    <div className="rounded-md bg-surface-2/70 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
        <span className="text-accent" aria-hidden>
          {icon}
        </span>
        {label}
      </p>
      <div className="mt-0.5 flex items-end justify-between gap-2">
        <span className="num text-[20px] font-semibold text-ink">{shown}</span>
        <Spark values={weeks} on={on} />
      </div>
      <p className={cn("mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]", up ? "bg-accent/12 text-accent" : "bg-surface-3 text-muted")}>
        {up ? <TrendingUp size={11} aria-hidden /> : <TrendingDown size={11} aria-hidden />}
        {up ? "+" : "−"}
        {d}
        {unit}
      </p>
    </div>
  );
}

/** Card "Sua evolução no mês": dias fechados, km e treinos, com o mês anterior até o mesmo dia. */
export function MonthEvolution({ data, today }: { data: ForgeData; today: string }) {
  const on = useAppear();
  const ym = today.slice(0, 7);
  const dayN = Number(today.slice(8));
  const [y, m] = ym.split("-").map(Number);
  const prevYm = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const prevName = MONTH[(m + 10) % 12];
  const upto = (pre: string) => `${pre}-${String(Math.min(dayN, lastDayOf(pre))).padStart(2, "0")}`;
  const inMonth = (d: string, pre: string) => d.startsWith(pre) && d <= upto(pre);
  const closedIn = (pre: string) => Object.entries(data.rituals ?? {}).filter(([d, r]) => r.closedAt && inMonth(d, pre)).length;
  const kmIn = (pre: string) => data.training.runs.filter((r) => inMonth(r.date, pre)).reduce((t, r) => t + r.distanceKm, 0);
  const liftsIn = (pre: string) => data.training.workouts.filter((w) => inMonth(w.date, pre)).length;
  // semanas do mês: dias 1-7, 8-14, 15-21, 22-28, 29+
  const weekOf = (d: string) => Math.min(4, Math.floor((Number(d.slice(8)) - 1) / 7));
  const nW = weekOf(today) + 1;
  const byWeek = (f: (d: string) => number, dates: string[]) => {
    const out = Array(nW).fill(0);
    dates.forEach((d) => {
      if (d.startsWith(ym) && d <= today) out[weekOf(d)] += f(d);
    });
    return out;
  };
  const closedW = byWeek(() => 1, Object.entries(data.rituals ?? {}).filter(([, r]) => r.closedAt).map(([d]) => d));
  const kmW = Array(nW).fill(0);
  data.training.runs.forEach((r) => {
    if (r.date.startsWith(ym) && r.date <= today) kmW[weekOf(r.date)] += r.distanceKm;
  });
  const liftW = byWeek(() => 1, data.training.workouts.map((w) => w.date));

  return (
    <Link href="/evolucao" className="evo-link surface group relative block overflow-hidden rounded-lg p-5 transition-colors hover:border-line">
      <div className="relative flex items-center justify-between gap-3">
        <span>
          <span className="block text-[15px] font-medium text-ink">Sua evolução em {MONTH[m - 1]}</span>
          <span className="block text-[12.5px] text-muted">Comparado com {prevName} até o dia {dayN}</span>
        </span>
        <ChevronRight size={18} className="text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
      </div>
      <div className="relative mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat icon={<Flame size={14} />} label="Dias fechados" value={closedIn(ym)} weeks={closedW} diff={closedIn(ym) - closedIn(prevYm)} unit="" on={on} />
        <Stat icon={<Footprints size={14} />} label="Km corridos" value={kmIn(ym)} dec={1} weeks={kmW} diff={kmIn(ym) - kmIn(prevYm)} unit=" km" on={on} />
        <Stat icon={<Dumbbell size={14} />} label="Treinos" value={liftsIn(ym)} weeks={liftW} diff={liftsIn(ym) - liftsIn(prevYm)} unit="" on={on} />
      </div>
    </Link>
  );
}
