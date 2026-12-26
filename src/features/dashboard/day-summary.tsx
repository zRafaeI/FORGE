"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForge } from "@/lib/store/forge-store";
import { addMeal, addWater, deleteWater } from "@/lib/store/actions";
import { useToast } from "@/components/ui/feedback";
import { timeToMinutes } from "@/lib/logic/dates";
import Link from "next/link";
import { CalendarCheck, Droplet, Dumbbell, UtensilsCrossed } from "lucide-react";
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

export function useCountUp(target: number, run: boolean, ms = 900): number {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (!run) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setV(target);
      from.current = target;
      return;
    }
    let raf = 0;
    const start = from.current;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const val = Math.round(start + (target - start) * (1 - Math.pow(1 - k, 3)));
      setV(val);
      from.current = val;
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run, ms]);
  return v;
}

/** Frase do próximo passo: o anel que mais falta, o que fazer e quanto a nota sobe. */
function nextStep(rings: Ring[], ctx: { nextActivity?: string; mealsLeft: number; mlLeft: number }): string {
  const open = rings.filter((r) => r.value !== null && !r.done);
  if (!open.length) return "";
  const target = [...open].sort((a, b) => (a.value ?? 0) - (b.value ?? 0))[0];
  const after = dayScore(rings.map((r) => (r.key === target.key ? { ...r, value: 1 } : r)));
  const up = after !== null ? ` e o dia vai a ${Math.round(after * 100)}%` : "";
  switch (target.key) {
    case "agua": {
      const cups = Math.ceil(ctx.mlLeft / 250);
      return `Faltam ${formatMl(ctx.mlLeft)} de água (${cups} ${cups === 1 ? "copo" : "copos"})${up} 💧`;
    }
    case "refeicoes":
      return `Só mais ${ctx.mealsLeft} ${ctx.mealsLeft === 1 ? "refeição" : "refeições"} para fechar o anel amarelo${up}`;
    case "treino":
      return `Falta o treino de hoje${up} 💪`;
    default:
      return ctx.nextActivity ? `Próximo na rotina: ${ctx.nextActivity}${up}` : `Termine a rotina${up}`;
  }
}

type Burst = { key: string; color: string; label: string; id: number } | null;

/**
 * Seu dia: anéis concêntricos com a nota do dia, ações rápidas em cada linha,
 * comemoração quando um anel fecha e a frase do próximo passo.
 */
export function DaySummary({
  data,
  today,
  items,
  onToggle,
}: {
  data: ForgeData;
  today: string;
  items: DayItem[];
  onToggle?: (i: DayItem) => void;
}) {
  const { update } = useForge();
  const toast = useToast();
  const router = useRouter();
  const rings = dayRings(data, today, items);
  const score = dayScore(rings);
  const on = useAppear();
  const pct = useCountUp(Math.round((score ?? 0) * 100), on);
  const all = rings.filter((r) => r.value !== null).every((r) => r.done) && score !== null;

  // o que fazer agora em cada linha
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const pending = items
    .filter((i) => !i.status)
    .sort((a, b) => (a.time ? timeToMinutes(a.time) : 9999) - (b.time ? timeToMinutes(b.time) : 9999));
  const nextRoutine = pending.find((i) => i.category !== "treino") ?? pending[0];
  const nextTrain = pending.find((i) => i.category === "treino");
  const plan = dayPlan(data.nutrition, today);
  const nextMeal = plan.slots.find((x) => !x.log)?.planned;
  const mealsLeft = plan.slots.filter((x) => !x.log).length;
  const ml = waterOn(data.nutrition, today);
  const mlLeft = Math.max(0, (data.nutrition.waterGoalMl ?? 0) - ml);
  const step = all ? "" : nextStep(rings, { nextActivity: nextRoutine?.title, mealsLeft, mlLeft });

  // comemoração quando um anel fecha (só durante o uso, não ao abrir o app)
  const [burst, setBurst] = useState<Burst>(null);
  const [party, setParty] = useState(false);
  const prev = useRef<Record<string, boolean> | null>(null);
  useEffect(() => {
    const now = Object.fromEntries(rings.map((r) => [r.key, r.done]));
    const before = prev.current;
    prev.current = now;
    if (!before) return;
    const closed = rings.find((r) => r.done && !before[r.key]);
    if (!closed) return;
    navigator.vibrate?.([40, 40, 90]);
    setBurst({ key: closed.key, color: closed.color, label: `${closed.label} ✓`, id: Date.now() });
    const allNow = rings.filter((r) => r.value !== null).every((r) => r.done);
    if (allNow) setParty(true);
    const t = window.setTimeout(() => setBurst(null), 2600);
    const t2 = window.setTimeout(() => setParty(false), 3800);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(t2);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rings.map((r) => `${r.key}:${r.done}`).join("|")]);

  const addCup = () => {
    const at = new Date();
    update((d) => addWater(d, today, 250, at));
    toast({
      message: "+250 ml de água 💧",
      action: {
        label: "Desfazer",
        run: () =>
          update((d) => {
            const w = d.nutrition.water.find((x) => x.at === at.toISOString() && x.ml === 250);
            return w ? deleteWater(d, w.id) : d;
          }),
      },
    });
  };
  const eat = () => {
    if (!nextMeal) return;
    const time = `${String(Math.floor(nowMin / 60)).padStart(2, "0")}:${String(nowMin % 60).padStart(2, "0")}`;
    update((d) => addMeal(d, { date: today, time, name: nextMeal.name, plannedMealId: nextMeal.id }));
    toast({ message: `${nextMeal.name} registrado 🍽️` });
  };

  const action = (r: Ring): { label: string; run: () => void } | null => {
    if (r.done) return null;
    switch (r.key) {
      case "agua":
        return r.value === null ? null : { label: "+250 ml", run: addCup };
      case "refeicoes":
        return nextMeal ? { label: `✓ ${nextMeal.name.split(" ")[0]}`, run: eat } : null;
      case "treino":
        return nextTrain && onToggle
          ? { label: `✓ ${nextTrain.title}`, run: () => onToggle(nextTrain) }
          : { label: "▶ Correr", run: () => router.push("/treinamento?acao=gps") };
      default:
        return nextRoutine && onToggle ? { label: `✓ ${nextRoutine.title}`, run: () => onToggle(nextRoutine) } : null;
    }
  };

  const size = 224;
  const stroke = 12;
  const gap = 4;
  const center = score === null ? "text-ink" : all ? "text-accent" : pct >= 50 ? "text-ink" : "text-ink/80";

  return (
    <section aria-labelledby="day-summary" className={cn("day-card surface relative overflow-hidden rounded-lg p-5 sm:p-7", party && "day-party")}>
      <h2 id="day-summary" className="sr-only">
        Seu dia
      </h2>
      <div className="relative grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10">
        <div className="relative mx-auto" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 overflow-visible" aria-hidden>
            {rings.map((r, i) => {
              const rad = size / 2 - stroke / 2 - i * (stroke + gap);
              const c = 2 * Math.PI * rad;
              const v = on ? (r.value ?? 0) : 0;
              const ang = 2 * Math.PI * v;
              const hx = size / 2 + rad * Math.cos(ang);
              const hy = size / 2 + rad * Math.sin(ang);
              const bursting = burst?.key === r.key;
              return (
                <g key={r.key} className={bursting ? "ring-burst" : undefined} style={{ transformOrigin: `${size / 2}px ${size / 2}px` }}>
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
                  {/* ponta acesa: o "cometa" do anel */}
                  {r.value !== null && v > 0.02 && !r.done && (
                    <circle
                      cx={hx}
                      cy={hy}
                      r={stroke / 2 - 1}
                      fill="#fff"
                      className="ring-head"
                      style={{ filter: `drop-shadow(0 0 5px ${r.color}) drop-shadow(0 0 2px ${r.color})`, opacity: on ? 1 : 0, transition: `opacity .4s ease ${1.15 + i * 0.12}s` }}
                    />
                  )}
                  {bursting &&
                    Array.from({ length: 12 }, (_, k) => {
                      const a = (k / 12) * 2 * Math.PI;
                      return (
                        <circle
                          key={`${burst.id}-${k}`}
                          cx={size / 2 + rad * Math.cos(a)}
                          cy={size / 2 + rad * Math.sin(a)}
                          r={3}
                          fill={r.color}
                          className="ring-spark"
                          style={{ ["--dx" as string]: `${Math.cos(a) * 22}px`, ["--dy" as string]: `${Math.sin(a) * 22}px`, animationDelay: `${k * 0.02}s` }}
                        />
                      );
                    })}
                </g>
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {all && <span className="day-flame text-[1.4rem] leading-none" aria-hidden>🔥</span>}
            <span className={cn("type-display num text-[1.85rem] leading-none transition-colors duration-700", center)}>{score === null ? "—" : `${pct}%`}</span>
            <span className="mt-1 text-[10.5px] text-muted">{all ? "dia completo" : "do seu dia"}</span>
          </div>
          {burst && (
            <span key={burst.id} className="ring-badge absolute left-1/2 top-2 -translate-x-1/2 rounded-full px-3 py-1 text-[12px] font-semibold text-white" style={{ background: burst.color }}>
              {burst.label}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <div className="mb-1.5">
            <p className="type-title text-[17px]">{all ? "Dia completo 🔥" : "Seu dia"}</p>
            {step && <p className="mt-0.5 text-[13px] text-accent">{step}</p>}
          </div>
          <ul className="flex flex-col">
            {rings.map((r, i) => {
              const a = action(r);
              return (
                <li key={r.key} className="flex items-center gap-3 py-2">
                  <Link href={r.href} className="flex size-8 shrink-0 items-center justify-center rounded-full" style={{ background: `color-mix(in oklab, ${r.color} 16%, transparent)`, color: r.color }} aria-label={`Abrir ${r.label}`}>
                    {r.icon}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link href={r.href} className="text-[13px] text-muted hover:text-ink">
                        {r.label}
                      </Link>
                      <span className="num truncate text-right text-[13.5px] font-semibold text-ink">
                        {r.main} <span className={cn("text-[11px] font-normal", r.done ? "text-accent" : "text-faint")}>{r.sub}</span>
                      </span>
                    </div>
                    <span className="relative mt-1.5 block h-2 overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${r.color} 14%, transparent)` }} aria-hidden>
                      <span
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{ width: `${(on ? (r.value ?? 0) : 0) * 100}%`, background: r.color, transition: `width 1s cubic-bezier(.2,.8,.2,1) ${0.25 + i * 0.1}s` }}
                      />
                    </span>
                  </div>
                  {a ? (
                    <button
                      type="button"
                      onClick={a.run}
                      className="ring-action max-w-[7.5rem] shrink-0 truncate rounded-full px-3 py-1.5 text-[12px] font-semibold transition-transform active:scale-95"
                      style={{ background: `color-mix(in oklab, ${r.color} 18%, transparent)`, color: r.color }}
                    >
                      {a.label}
                    </button>
                  ) : (
                    <span className="w-[1px] shrink-0" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
