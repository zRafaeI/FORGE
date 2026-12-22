"use client";


import { useMemo } from "react";
import Link from "next/link";
import { ChallengeCard } from "@/features/challenges/challenge-card";
import { BookOpen, CalendarPlus, ChevronRight, Dumbbell, Flame, HandHeart, Plus, UtensilsCrossed, type LucideIcon } from "lucide-react";
import type { CategoryId } from "@/lib/domain/types";
import { useForge } from "@/lib/store/forge-store";
import { useNow } from "@/lib/store/use-clock";
import { formatLongDate, greetingFor, nowMinutes, timeToMinutes, toDateKey, weekday, WEEKDAY_INITIAL } from "@/lib/logic/dates";
import { reflectionFor } from "@/lib/logic/reflections";
import { formatKm, trainingWeeks, weekStart } from "@/lib/logic/training";
import { formatHours, minutesIn } from "@/lib/logic/study";
import { dayPlan, formatMl, waterOn } from "@/lib/logic/nutrition";
import { addDays, formatShortDate } from "@/lib/logic/dates";
import { entriesOn, FAITH_KIND_META, lastEntryDate, verseFor } from "@/lib/logic/faith";
import { aggregate, categorySummary, indexCheckIns, itemsForDay, progressRange } from "@/lib/logic/stats";
import { Button } from "@/components/ui/button";
import { CheckButton } from "@/components/ui/check";
import { EmptyState } from "@/components/ui/feedback";
import { pct } from "@/components/ui/progress";
import { SectionTitle } from "@/components/layout/page-header";
import { cn } from "@/components/ui/cn";
import { ItemRow } from "@/features/shared/item-row";
import { useItemActions } from "@/features/shared/use-item-actions";
import { DaySummary } from "./day-summary";
import { NowCard } from "./now-card";
import { TimelineItem } from "@/features/routine/routine-page";
import { closedStreak } from "@/lib/logic/countdown";
import { currentChallenge, phaseOf } from "@/lib/logic/challenge";
import { CountdownCard } from "@/features/countdown/countdown-card";
import { InstallBanner } from "@/features/install/install-ui";

export function Dashboard() {
  const now = useNow();
  if (!now) return null;
  return <DashboardContent now={now} />;
}

function DashboardContent({ now }: { now: Date }) {
  const { data } = useForge();
  const profile = data.profile!;
  const today = toDateKey(now);
  const nowMin = nowMinutes(now);
  const actions = useItemActions(today);

  const index = useMemo(() => indexCheckIns(data.checkIns), [data.checkIns]);
  const items = useMemo(() => itemsForDay(data, today, index), [data, today, index]);
  const activities = items.filter((i) => i.kind === "activity");
  const habits = items.filter((i) => i.kind === "habit");
  const openHabits = habits.filter((h) => !h.status);
  const closedHabits = habits.length - openHabits.length;
  const week = useMemo(() => progressRange(data, today, 7), [data, today]);
  const weekAgg = aggregate(week);
  const streak = closedStreak(data.rituals, today);
  const challenge = currentChallenge(data, today);
  const hasChallenge = !!challenge && phaseOf(challenge, today) !== "ended";
  const afterNow = activities.find((i) => i.time && timeToMinutes(i.time) >= nowMin);
  const nextItem = activities.find((i) => !i.status && i.time && timeToMinutes(i.time) >= nowMin);
  const trainingWeek = useMemo(() => trainingWeeks(data.training, today, 1)[0], [data.training, today]);
  const hasTraining = data.training.runs.length + data.training.workouts.length + data.training.restDays.length > 0;
  const hasStudy = data.study.subjects.length > 0;
  const studyToday = minutesIn(data.study.sessions, today, today);
  const studyWeek = minutesIn(data.study.sessions, weekStart(today), addDays(weekStart(today), 6));
  const hasNutrition = data.nutrition.plan.length > 0 || data.nutrition.meals.length > 0 || data.nutrition.water.length > 0;
  const waterToday = waterOn(data.nutrition, today);
  const mealsToday = dayPlan(data.nutrition, today);
  const plannedDone = mealsToday.slots.filter((x) => x.log).length;
  const hasFaith = data.faith.entries.length > 0 || data.faith.prayers.length > 0;
  const faithToday = entriesOn(data.faith, today);
  const faithLast = lastEntryDate(data.faith);
  const openPrayers = data.faith.prayers.filter((p) => !p.answeredOn).length;

  const areas: { id: CategoryId; icon: LucideIcon; label: string }[] = [
    { id: "treino", icon: Dumbbell, label: "Treinamento" },
    { id: "estudos", icon: BookOpen, label: "Estudos" },
    { id: "alimentacao", icon: UtensilsCrossed, label: "Alimentação" },
    ...(profile.faithEnabled ? [{ id: "fe" as const, icon: HandHeart, label: "Vida espiritual" }] : []),
  ];

  const handlers = (i: (typeof items)[number]) => ({
    onToggle: () => actions.toggle(i),
    onRest: () => actions.toggleRest(i),
    onEdit: () => actions.edit(i.kind, i.id),
    onDelete: () => actions.askDelete(i.kind, i.id, i.title),
  });

  return (
    <div className="flex flex-col gap-12">
      <InstallBanner />
      {/* Cabeçalho */}
      <header className="animate-in">
        <p className="text-sm text-muted">{formatLongDate(today)}</p>
        <h1 className="type-display mt-1.5 text-[2rem] sm:text-[2.6rem]">
          {greetingFor(now)}, {profile.name}.
        </h1>
      </header>

      {/* O que fazer agora */}
      <NowCard items={activities} nowMin={nowMin} onToggle={(i) => actions.toggle(i)} />

      {/* Seu dia: rotina, treino, refeições e água */}
      <DaySummary data={data} today={today} items={activities} />

      {/* Linha do tempo de hoje (substitui a régua e a lista) */}
      <section aria-labelledby="today-title">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="today-title" className="type-title text-[15px]">
            Hoje
          </h2>
          <div className="flex items-center gap-1">
            <Link href="/rotina" className="rounded-md px-2.5 py-1.5 text-[13px] text-muted hover:bg-surface-2 hover:text-ink">
              Ver agenda
            </Link>
            <Button size="sm" variant="ghost" icon={<Plus size={15} />} onClick={actions.newActivity}>
              Nova
            </Button>
          </div>
        </div>
        {activities.length ? (
          <ol>
            {activities.map((i) => (
              <TimelineItem
                key={i.id}
                item={i}
                nowBefore={afterNow?.id === i.id}
                late={!i.status && !!i.time && timeToMinutes(i.time) + (i.durationMin ?? 30) <= nowMin}
                isNext={nextItem?.id === i.id}
                {...handlers(i)}
              />
            ))}
            {!afterNow && activities.some((i) => i.time) && (
              <li className="mb-2 flex items-center gap-2 text-[11px] font-semibold text-accent" aria-label="Agora">
                <span className="w-[3.25rem] text-right">agora</span>
                <span className="size-2 rounded-full bg-accent shadow-[0_0_10px_var(--color-accent)]" />
                <span className="h-px flex-1 bg-accent/60" />
              </li>
            )}
          </ol>
        ) : (
          <EmptyState
            className="mt-3"
            icon={<CalendarPlus size={18} />}
            title={data.activities.length ? "Nada agendado para hoje" : "Sua rotina começa aqui"}
            description={
              data.activities.length
                ? "Nenhuma atividade da rotina cai neste dia. Adicione algo pontual ou aproveite o espaço livre."
                : "Crie as atividades que estruturam seu dia: treino, estudo, trabalho, refeições."
            }
            action={
              <Button size="sm" variant="primary" icon={<Plus size={15} />} onClick={actions.newActivity}>
                Criar atividade
              </Button>
            }
          />
        )}
          {/* Hábitos: a seção saiu do app. Só quem já tinha hábitos continua vendo os de hoje, para não ficar nada pendente escondido. */}
          {habits.length > 0 && (
            <div className="mt-10">
              <h2 className="type-title mb-2 text-[15px]">Hábitos de hoje</h2>
              {openHabits.length > 0 ? (
                <ul>
                  {openHabits.map((i) => (
                    <ItemRow key={i.id} item={i} {...handlers(i)} />
                  ))}
                </ul>
              ) : (
                <p className="py-3 text-sm text-muted">Todos os hábitos de hoje estão registrados.</p>
              )}
              {closedHabits > 0 && (
                <details className="group mt-1">
                  <summary className="cursor-pointer list-none py-2 text-[13px] text-faint hover:text-muted [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Mostrar {closedHabits} registrado{closedHabits > 1 ? "s" : ""}</span>
                    <span className="hidden group-open:inline">Ocultar registrados</span>
                  </summary>
                  <ul>
                    {habits
                      .filter((h) => h.status)
                      .map((i) => (
                        <ItemRow key={i.id} item={i} {...handlers(i)} />
                      ))}
                  </ul>
                </details>
              )}
            </div>
          )}
      </section>

      {/* Reta final do ano (21/12 a 7/1) */}
      <CountdownCard today={today} />

      {/* Sua semana: sequência, constância e desafio */}
      <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-4", hasChallenge && "lg:grid-cols-2")}>
        <section className="surface rounded-lg p-5" aria-labelledby="week-title">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="week-title" className="type-title text-[15px]">
                Sua semana
              </h2>
              <p className="mt-1 text-[13px] text-muted">
                {weekAgg.counted ? `${weekAgg.done} de ${weekAgg.counted} compromissos cumpridos` : "A constância aparece conforme você registra seus dias."}
              </p>
            </div>
            <div className="text-right">
              <p className="num flex items-center justify-end gap-1 text-[22px] font-semibold leading-none text-ink">
                <Flame size={18} className={streak ? "text-accent" : "text-faint"} aria-hidden />
                {streak}
              </p>
              <p className="mt-1 text-[11.5px] text-faint">{streak === 1 ? "dia fechado seguido" : "dias fechados seguidos"}</p>
            </div>
          </div>
          <div className="mt-5 flex h-20 items-end gap-2" role="list">
            {week.map((d) => {
              const isToday = d.date === today;
              const h = d.ratio === null ? 0 : Math.max(d.ratio, 0.04);
              const wd = WEEKDAY_INITIAL[weekday(d.date)];
              const closed = !!data.rituals?.[d.date]?.closedAt;
              return (
                <div
                  key={d.date}
                  role="listitem"
                  aria-label={`${formatLongDate(d.date)}: ${d.ratio === null ? "nada previsto" : `${d.done} de ${d.counted}`}${closed ? ", dia fechado" : ""}`}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                >
                  <div className="relative w-full flex-1 overflow-hidden rounded-[6px] bg-surface-2">
                    <div
                      className={cn("absolute inset-x-0 bottom-0 rounded-[6px] transition-[height] duration-500", isToday ? "bg-accent" : "bg-accent/55")}
                      style={{ height: `${h * 100}%` }}
                    />
                  </div>
                  <span className={cn("text-[11px]", isToday ? "font-semibold text-ink" : "text-faint")}>{wd}</span>
                  <span className={cn("size-1.5 rounded-full", closed ? "bg-accent" : "bg-transparent")} aria-hidden />
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[11.5px] text-faint">Barra: quanto da rotina foi cumprido. Ponto: dia fechado no FORGE.</p>
        </section>
        <ChallengeCard data={data} today={today} />
      </div>

      <Link href="/evolucao" className="surface flex items-center justify-between gap-3 rounded-lg px-5 py-4 transition-colors hover:border-line">
        <span>
          <span className="block text-[15px] font-medium text-ink">Ver sua evolução</span>
          <span className="block text-[12.5px] text-muted">Calendário, comparações e conquistas</span>
        </span>
        <ChevronRight size={18} className="text-faint" aria-hidden />
      </Link>

      {actions.dialogs}
    </div>
  );
}
