"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, ChevronRight, Droplet, Dumbbell, UtensilsCrossed } from "lucide-react";
import type { ForgeData } from "@/lib/domain/types";
import type { DayItem } from "@/lib/logic/stats";
import { dayPlan, formatMl, waterOn } from "@/lib/logic/nutrition";
import { formatKm } from "@/lib/logic/training";
import { cn } from "@/components/ui/cn";

export interface Ring {
  key: string;
  href: string;
  label: string;
  icon: React.ReactNode;
  color: string;
  value: number | null;
  main: string;
  sub: string;
  done: boolean;
}

/** Os quatro anéis de um dia: rotina, treino, refeições e água. */
export function dayRings(data: ForgeData, date: string, activities: DayItem[]): Ring[] {
  const counted = activities.filter((i) => i.status !== "rest");
  const done = counted.filter((i) => i.status === "done").length;
  const runs = data.training.runs.filter((r) => r.date === date);
  const lifts = data.training.workouts.filter((w) => w.date === date);
  const rest = data.training.restDays.some((r) => r.date === date);
  const trainItems = counted.filter((i) => i.category === "treino");
  const trainDone = trainItems.filter((i) => i.status === "done").length;
  const trained = runs.length + lifts.length > 0;
  const km = runs.reduce((s, r) => s + r.distanceKm, 0);
  const plan = dayPlan(data.nutrition, date);
  const mealsDone = plan.slots.filter((s) => s.log).length + plan.extras.length;
  const ml = waterOn(data.nutrition, date);
  const goal = data.nutrition.waterGoalMl;
  return [
    {
      key: "rotina",
      href: "/rotina",
      label: "Rotina",
      icon: <CalendarCheck size={16} />,
      color: "var(--color-accent)",
      value: counted.length ? done / counted.length : null,
      main: counted.length ? `${done}/${counted.length}` : "—",
      sub: counted.length ? (done === counted.length ? "tudo feito" : `faltam ${counted.length - done}`) : "monte sua rotina",
      done: counted.length > 0 && done === counted.length,
    },
    {
      key: "treino",
      href: "/treinamento",
      label: "Treino",
      icon: <Dumbbell size={16} />,
      color: "#f28b3c",
      value: trained || rest ? 1 : trainItems.length ? trainDone / trainItems.length : null,
      main: trained
        ? km
          ? formatKm(Math.round(km * 10) / 10)
          : `${lifts.length} ${lifts.length === 1 ? "treino" : "treinos"}`
        : rest
          ? "Descanso"
          : trainItems.length
            ? `${trainDone}/${trainItems.length}`
            : "—",
      sub: trained ? [runs.length ? "corrida" : "", lifts.length ? "musculação" : ""].filter(Boolean).join(" + ") : rest ? "recuperação conta" : "nada ainda",
      done: trained || rest || (trainItems.length > 0 && trainDone === trainItems.length),
    },
    {
      key: "refeicoes",
      href: "/alimentacao",
      label: "Refeições",
      icon: <UtensilsCrossed size={16} />,
      color: "#e5b53a",
      value: plan.slots.length ? Math.min(mealsDone / plan.slots.length, 1) : null,
      main: plan.slots.length ? `${mealsDone}/${plan.slots.length}` : String(mealsDone),
      sub: plan.slots.length ? (mealsDone >= plan.slots.length ? "todas feitas" : "do plano") : "registradas",
      done: plan.slots.length > 0 && mealsDone >= plan.slots.length,
    },
    {
      key: "agua",
      href: "/alimentacao",
      label: "Água",
      icon: <Droplet size={16} />,
      color: "#38b6f0",
      value: goal ? Math.min(ml / goal, 1) : null,
      main: ml ? formatMl(ml) : "0 ml",
      sub: goal ? (ml >= goal ? "meta batida" : `de ${formatMl(goal)}`) : "sem meta",
      done: !!goal && ml >= goal,
    },
  ];
}

/** Nota do dia: média dos anéis que têm meta. null quando nada tem meta. */
export function dayScore(rings: Ring[]): number | null {
  const v = rings.filter((r) => r.value !== null).map((r) => r.value!);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/** Fica true um instante depois de montar, para as animações partirem do zero. */
export function useAppear(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    return () => cancelAnimationFrame(id);
  }, []);
  return on;
}

function useCountUp(target: number, run: boolean, ms = 900): number {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setV(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return v;
}

/** Seu dia: anéis concêntricos animados com a nota do dia no centro e a legenda ao lado. */
export function DaySummary({ data, today, items }: { data: ForgeData; today: string; items: DayItem[] }) {
  const rings = dayRings(data, today, items);
  const score = dayScore(rings);
  const on = useAppear();
  const pct = useCountUp(Math.round((score ?? 0) * 100), on);
  const all = rings.filter((r) => r.value !== null).every((r) => r.done) && score !== null;

  const size = 224;
  const stroke = 12;
  const gap = 4;

  return (
    <section aria-labelledby="day-summary" className="day-card surface relative overflow-hidden rounded-lg p-5 sm:p-7">
      <h2 id="day-summary" className="sr-only">
        Seu dia
      </h2>
      <div className="relative grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10">
        <div className="relative mx-auto" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
            {rings.map((r, i) => {
              const rad = size / 2 - stroke / 2 - i * (stroke + gap);
              const c = 2 * Math.PI * rad;
              const v = on ? (r.value ?? 0) : 0;
              return (
                <g key={r.key}>
                  <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={r.color} strokeOpacity={0.14} strokeWidth={stroke} />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={rad}
                    fill="none"
                    stroke={r.color}
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c * (1 - v)}
                    style={{
                      transition: `stroke-dashoffset 1.1s cubic-bezier(.2,.8,.2,1) ${0.15 + i * 0.12}s`,
                      opacity: r.value === null ? 0 : 1,
                      filter: r.done ? `drop-shadow(0 0 6px ${r.color})` : undefined,
                    }}
                  />
                </g>
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="type-display num text-[1.85rem] leading-none text-ink">{score === null ? "—" : `${pct}%`}</span>
            <span className="mt-1 text-[10.5px] text-muted">do seu dia</span>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <p className="type-title text-[17px]">Seu dia</p>
            {all ? (
              <p className="text-[13px] font-medium text-accent">Tudo em dia 🔥</p>
            ) : (
              score !== null && <p className="text-[12.5px] text-faint">{pct < 50 ? "Bora começar" : pct < 100 ? "Falta pouco" : ""}</p>
            )}
          </div>
          <ul className="flex flex-col">
            {rings.map((r, i) => (
              <li key={r.key}>
                <Link
                  href={r.href}
                  className="group flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-surface-2 sm:-mx-2"
                  style={{ transitionDelay: "0s" }}
                >
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-full"
                    style={{ background: `color-mix(in oklab, ${r.color} 16%, transparent)`, color: r.color }}
                    aria-hidden
                  >
                    {r.icon}
                  </span>
                  <span className="w-[4.6rem] shrink-0 text-[13px] text-muted">{r.label}</span>
                  <span className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${r.color} 14%, transparent)` }} aria-hidden>
                    <span
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{
                        width: `${(on ? (r.value ?? 0) : 0) * 100}%`,
                        background: r.color,
                        transition: `width 1s cubic-bezier(.2,.8,.2,1) ${0.25 + i * 0.1}s`,
                      }}
                    />
                  </span>
                  <span className="w-[5.2rem] shrink-0 text-right">
                    <span className="num block text-[14.5px] font-semibold leading-tight text-ink">{r.main}</span>
                    <span className={cn("block truncate text-[11px]", r.done ? "text-accent" : "text-faint")}>{r.sub}</span>
                  </span>
                  <ChevronRight size={15} className="hidden shrink-0 text-faint group-hover:text-ink sm:block" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
