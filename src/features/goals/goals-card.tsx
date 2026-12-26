"use client";

import Link from "next/link";
import { ChevronRight, Target } from "lucide-react";
import type { ForgeData } from "@/lib/domain/types";
import { activeGoals, formatAmount, goalsSummary, GOAL_IDEAS } from "@/lib/logic/goals";
import { diffDays } from "@/lib/logic/dates";
import { GoalBar, GoalIcon, StatusChip, YearRing } from "./goal-visuals";

export const planYear = (today: string) => Number(today.slice(0, 4)) + (today.slice(5, 7) === "12" ? 1 : 0);

/** Card "Suas metas" do Dashboard. */
export function GoalsCard({ data, today }: { data: ForgeData; today: string }) {
  const year = planYear(today);
  const goals = activeGoals(data, year);
  if (!goals.length) {
    // Convite só na virada do ano (dezembro e janeiro); fora disso o card some.
    const month = today.slice(5, 7);
    if (month !== "12" && month !== "01") return null;
    return (
      <Link href="/metas" className="goals-card surface group relative block overflow-hidden rounded-lg p-5 sm:p-6">
        <div className="relative flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-md bg-accent/12 text-accent">
            <Target size={22} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="type-title text-[17px] text-ink">O que você vai conquistar em {year}?</p>
            <p className="mt-1 text-[13.5px] text-muted">Defina suas metas do ano. O FORGE acompanha o seu ritmo todos os dias.</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {GOAL_IDEAS.slice(0, 4).map((i) => (
                <span key={i.title} className="rounded-full border border-line px-2.5 py-1 text-[12px] text-muted">
                  {i.title}
                </span>
              ))}
            </div>
            <span className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-accent px-3.5 text-[13.5px] font-semibold text-on-accent">
              Definir minhas metas
              <ChevronRight size={16} aria-hidden />
            </span>
          </div>
        </div>
      </Link>
    );
  }
  const s = goalsSummary(goals, data, today);
  const soon = s.list.every((x) => x.p.status === "soon" || x.p.status === "done");
  const startsIn = diffDays(today, `${year}-01-01`);
  const whys = goals.filter((g) => g.why?.trim());
  const why = whys.length ? whys[Number(today.slice(8)) % whys.length].why : null;
  const rows = [...s.list].sort((a, b) => order(a.p.status) - order(b.p.status)).slice(0, 4);

  return (
    <Link href="/metas" aria-label={`Suas metas de ${year}: ${s.good} de ${goals.length} no ritmo. Abrir metas`} className="goals-card surface group relative block overflow-hidden rounded-lg p-5 sm:p-6">
      <div className="relative flex items-center gap-4 sm:gap-5">
        <YearRing avg={s.avg} expected={s.expected} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="type-title text-[17px] text-ink">Suas metas {year}</p>
            <ChevronRight size={18} className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
          </div>
          <p className="num mt-1 text-[13px] text-muted">
            {soon
              ? `${goals.length} ${goals.length === 1 ? "meta pronta" : "metas prontas"} · ${year} começa em ${startsIn} ${startsIn === 1 ? "dia" : "dias"}`
              : `${s.good} de ${goals.length} no ritmo${s.done ? ` · ${s.done} ${s.done === 1 ? "conquistada" : "conquistadas"}` : ""} · ${Math.round(s.expected * 100)}% do ano passou`}
          </p>
          {why && <p className="mt-2 line-clamp-2 font-serif text-[14.5px] italic leading-snug text-ink/80">“{why}”</p>}
        </div>
      </div>
      <ul className="relative mt-5 space-y-3.5">
        {rows.map(({ goal, p }, i) => (
          <li key={goal.id}>
            <div className="mb-1.5 flex items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-surface-2 text-accent">
                <GoalIcon goal={goal} size={15} />
              </span>
              <span className="min-w-0 flex-1 truncate text-[14px] text-ink">{goal.title}</span>
              <span className="num hidden shrink-0 text-[12.5px] text-muted sm:inline">
                {formatAmount(p.current, p.unit)} / {formatAmount(p.target, p.unit)} {p.unit}
              </span>
              <StatusChip p={p} />
            </div>
            <div className="pl-[38px]">
              <GoalBar p={p} delay={200 + i * 140} />
              <p className="num mt-1 text-[11.5px] text-faint sm:hidden">
                {formatAmount(p.current, p.unit)} de {formatAmount(p.target, p.unit)} {p.unit}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {goals.length > rows.length && <p className="relative mt-3 text-[12.5px] text-muted">+ {goals.length - rows.length} {goals.length - rows.length === 1 ? "meta" : "metas"}</p>}
    </Link>
  );
}

const order = (s: string) => ({ behind: 0, late: 1, on: 2, ahead: 3, soon: 4, done: 5 })[s] ?? 9;
