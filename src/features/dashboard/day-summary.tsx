"use client";

import Link from "next/link";
import { CalendarCheck, Droplet, Dumbbell, UtensilsCrossed } from "lucide-react";
import type { ForgeData } from "@/lib/domain/types";
import type { DayItem } from "@/lib/logic/stats";
import { dayPlan, formatMl, waterOn } from "@/lib/logic/nutrition";
import { formatKm } from "@/lib/logic/training";
import { ProgressRing } from "@/components/ui/progress";
import { cn } from "@/components/ui/cn";

interface Ring {
  href: string;
  label: string;
  icon: React.ReactNode;
  value: number | null;
  main: string;
  sub: string;
  done: boolean;
}

/** Seu dia em quatro anéis: rotina, treino, refeições e água. Cada um leva para a sua tela. */
export function DaySummary({ data, today, items }: { data: ForgeData; today: string; items: DayItem[] }) {
  const counted = items.filter((i) => i.status !== "rest");
  const done = counted.filter((i) => i.status === "done").length;
  const routine: Ring = {
    href: "/rotina",
    label: "Rotina",
    icon: <CalendarCheck size={18} />,
    value: counted.length ? done / counted.length : null,
    main: counted.length ? `${done}/${counted.length}` : "—",
    sub: counted.length ? (done === counted.length ? "tudo feito" : `faltam ${counted.length - done}`) : "nada previsto",
    done: counted.length > 0 && done === counted.length,
  };

  const runs = data.training.runs.filter((r) => r.date === today);
  const lifts = data.training.workouts.filter((w) => w.date === today);
  const rest = data.training.restDays.some((r) => r.date === today);
  const trainItems = counted.filter((i) => i.category === "treino");
  const trainDone = trainItems.filter((i) => i.status === "done").length;
  const trained = runs.length + lifts.length > 0;
  const km = runs.reduce((s, r) => s + r.distanceKm, 0);
  const training: Ring = {
    href: "/treinamento",
    label: "Treino",
    icon: <Dumbbell size={18} />,
    value: trained || rest ? 1 : trainItems.length ? trainDone / trainItems.length : null,
    main: trained ? (km ? formatKm(Math.round(km * 10) / 10) : `${lifts.length} ${lifts.length === 1 ? "treino" : "treinos"}`) : rest ? "Descanso" : trainItems.length ? `${trainDone}/${trainItems.length}` : "—",
    sub: trained ? [runs.length ? "corrida" : "", lifts.length ? "musculação" : ""].filter(Boolean).join(" + ") : rest ? "recuperação conta" : trainItems.length ? "na rotina" : "nada ainda",
    done: trained || rest || (trainItems.length > 0 && trainDone === trainItems.length),
  };

  const plan = dayPlan(data.nutrition, today);
  const mealsDone = plan.slots.filter((s) => s.log).length + plan.extras.length;
  const meals: Ring = {
    href: "/alimentacao",
    label: "Refeições",
    icon: <UtensilsCrossed size={18} />,
    value: plan.slots.length ? Math.min(mealsDone / plan.slots.length, 1) : null,
    main: plan.slots.length ? `${mealsDone}/${plan.slots.length}` : String(mealsDone),
    sub: plan.slots.length ? (mealsDone >= plan.slots.length ? "todas feitas" : "do plano") : "registradas",
    done: plan.slots.length > 0 && mealsDone >= plan.slots.length,
  };

  const ml = waterOn(data.nutrition, today);
  const goal = data.nutrition.waterGoalMl;
  const water: Ring = {
    href: "/alimentacao",
    label: "Água",
    icon: <Droplet size={18} />,
    value: goal ? Math.min(ml / goal, 1) : null,
    main: ml ? formatMl(ml) : "0 ml",
    sub: goal ? (ml >= goal ? "meta batida" : `de ${formatMl(goal)}`) : "sem meta",
    done: !!goal && ml >= goal,
  };

  const rings = [routine, training, meals, water];
  const all = rings.filter((r) => r.value !== null).every((r) => r.done) && rings.some((r) => r.value !== null);

  return (
    <section aria-labelledby="day-summary" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="day-summary" className="type-title text-[15px]">
          Seu dia
        </h2>
        {all && <p className="text-[13px] text-accent">Tudo em dia hoje 🔥</p>}
      </div>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {rings.map((r) => (
          <li key={r.label}>
            <Link
              href={r.href}
              className={cn(
                "surface flex items-center gap-3.5 rounded-lg p-4 transition-colors hover:border-line sm:gap-4 sm:p-5",
                r.done && "border-accent/40",
              )}
            >
              <ProgressRing value={r.value} size={58} stroke={6} label={`${r.label}: ${r.main}, ${r.sub}`}>
                <span className={r.done ? "text-accent" : "text-muted"}>{r.icon}</span>
              </ProgressRing>
              <span className="min-w-0">
                <span className="block text-[12.5px] text-muted">{r.label}</span>
                <span className="num block truncate text-[18px] font-semibold leading-tight text-ink sm:text-[20px]">{r.main}</span>
                <span className={cn("block truncate text-[12px]", r.done ? "text-accent" : "text-faint")}>{r.sub}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
