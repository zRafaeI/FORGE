"use client";


import { useMemo, useState } from "react";
import { RoutineBuilderDialog } from "@/features/routine/routine-builder";
import Link from "next/link";
import { ChallengeCard } from "@/features/challenges/challenge-card";
import { BookOpen, CalendarPlus, ChevronRight, Dumbbell, Flame, Footprints, HandHeart, Plus, UtensilsCrossed, Wand2, type LucideIcon } from "lucide-react";
import type { CategoryId } from "@/lib/domain/types";
import { useForge } from "@/lib/store/forge-store";
import { archiveAllHabits, habitsToActivities } from "@/lib/store/actions";
import { useToast } from "@/components/ui/feedback";
import { useNow } from "@/lib/store/use-clock";
import { formatLongDate, greetingFor, lastNDays, nowMinutes, timeToMinutes, toDateKey, weekday } from "@/lib/logic/dates";

const MONTH_NAME = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const WEEKDAY_NAME = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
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
import { DaySummary, dayRings, dayScore } from "./day-summary";
import { WeekBars } from "./week-bars";
import { NowCard } from "./now-card";
import { WeekRecap } from "./week-recap";
import { RemindersCard } from "@/features/reminders/reminders-card";
import { TimelineItem } from "@/features/routine/routine-page";
import { closedStreak, countdownState } from "@/lib/logic/countdown";
import { StreakCard } from "@/features/countdown/streak-card";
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
  const [builder, setBuilder] = useState(false);
  const { update } = useForge();
  const toast = useToast();
  const moveHabits = () => {
    const before = data;
    const n = data.habits.filter((h) => !h.archivedAt).length;
    update((d) => habitsToActivities(d).data);
    toast({ message: `${n} ${n === 1 ? "hábito virou atividade" : "hábitos viraram atividades"} da rotina.`, action: { label: "Desfazer", run: () => update(() => before) } });
  };
  const archiveHabits = () => {
    const before = data;
    update((d) => archiveAllHabits(d));
    toast({ message: "Hábitos arquivados. O histórico continua guardado.", action: { label: "Desfazer", run: () => update(() => before) } });
  };

  const index = useMemo(() => indexCheckIns(data.checkIns), [data.checkIns]);
  const items = useMemo(() => itemsForDay(data, today, index), [data, today, index]);
  const activities = items.filter((i) => i.kind === "activity");
  const habits = items.filter((i) => i.kind === "habit");
  const openHabits = habits.filter((h) => !h.status);
  const closedHabits = habits.length - openHabits.length;
  const week = useMemo(() => progressRange(data, today, 7), [data, today]);
  const weekAgg = aggregate(week);
  const streak = closedStreak(data.rituals, today);
  const monthKey = today.slice(0, 7);
  const month = {
    closed: Object.entries(data.rituals ?? {}).filter(([d, r]) => d.startsWith(monthKey) && r.closedAt).length,
    km: data.training.runs.filter((r) => r.date.startsWith(monthKey)).reduce((t, r) => t + r.distanceKm, 0),
    lifts: data.training.workouts.filter((w) => w.date.startsWith(monthKey)).length,
  };
  const weekScores = useMemo(
    () =>
      lastNDays(today, 7).map((d) => {
        const rings = dayRings(data, d, itemsForDay(data, d, index).filter((i) => i.kind === "activity"));
        return { date: d, rings, score: dayScore(rings), closed: !!data.rituals?.[d]?.closedAt };
      }),
    [data, today, index],
  );
  const scored = weekScores.filter((d) => d.score !== null);
  const weekAvg = scored.length ? scored.reduce((t, d) => t + d.score!, 0) / scored.length : null;
  const best = scored.reduce<(typeof weekScores)[number] | null>((m, d) => (!m || d.score! > m.score! ? d : m), null);
  const bestDay = best ? (best.date === today ? "hoje" : WEEKDAY_NAME[weekday(best.date)]) : "";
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

      {/* Domingo e segunda: resumo da semana */}
      <WeekRecap data={data} today={today} />

      {/* O que fazer agora */}
      <NowCard items={activities} nowMin={nowMin} onToggle={(i) => actions.toggle(i)} />

      <RemindersCard />

      {/* Seu dia: rotina, treino, refeições e água */}
      <DaySummary data={data} today={today} items={activities} onToggle={(i) => actions.toggle(i)} />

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
          <div className="surface flex flex-wrap items-center justify-between gap-3 rounded-lg px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-accent/12 text-accent" aria-hidden>
                <CalendarPlus size={17} />
              </span>
              <div>
                <p className="text-[15px] text-ink">{data.activities.length ? "Nada agendado para hoje" : "Monte sua rotina"}</p>
                <p className="text-[12.5px] text-muted">
                  {data.activities.length ? "Aproveite o espaço livre ou adicione algo pontual." : "Treino, trabalho, refeições: seu dia aparece aqui com o horário."}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              {!data.activities.length && (
                <Button size="sm" variant="primary" icon={<Wand2 size={15} />} onClick={() => setBuilder(true)}>
                  Montar em 1 minuto
                </Button>
              )}
              <Button size="sm" variant={data.activities.length ? "primary" : "ghost"} icon={<Plus size={15} />} onClick={actions.newActivity}>
                {data.activities.length ? "Criar atividade" : "Uma por uma"}
              </Button>
            </div>
          </div>
        )}
          {/* Hábitos: a seção saiu do app. Só quem já tinha hábitos continua vendo os de hoje, para não ficar nada pendente escondido. */}
          {habits.length > 0 && (
            <div className="mt-10">
              <h2 className="type-title mb-2 text-[15px]">Hábitos de hoje</h2>
              <div className="mb-3 flex flex-col gap-3 rounded-lg border border-accent/30 bg-accent/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 text-[13px] text-muted sm:flex-1">
                  Os hábitos agora fazem parte da <span className="text-ink">rotina</span>. Mova os seus para lá com um toque: eles passam a contar no anel e no “Agora”.
                </p>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="primary" onClick={moveHabits}>
                    Mover para a rotina
                  </Button>
                  <Button size="sm" variant="ghost" onClick={archiveHabits}>
                    Arquivar
                  </Button>
                </div>
              </div>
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
      {countdownState(data.rituals, today)?.phase === "running" ? <CountdownCard today={today} /> : <StreakCard today={today} />}

      {/* Sua semana: sequência, constância e desafio */}
      <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-4", hasChallenge && "lg:grid-cols-2")}>
        <section className="surface rounded-lg p-5" aria-labelledby="week-title">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="week-title" className="type-title text-[15px]">
                Sua semana
              </h2>
              <p className="mt-1 text-[13px] text-muted">
                {weekAvg === null ? "A constância aparece conforme você registra seus dias." : `Média da semana: ${Math.round(weekAvg * 100)}% · melhor dia: ${bestDay}`}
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
          <WeekBars days={weekScores} today={today} />
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-faint">
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-accent" />rotina</span>
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: "#f28b3c" }} />treino</span>
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: "#e5b53a" }} />refeições</span>
            <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full" style={{ background: "#38b6f0" }} />água</span>
            <span className="inline-flex items-center gap-1"><Flame size={11} className="text-accent" />dia fechado</span>
          </p>
        </section>
        <ChallengeCard data={data} today={today} />
      </div>

      <Link href="/evolucao" className="evo-link surface group relative block overflow-hidden rounded-lg p-5 transition-colors hover:border-line">
        <div className="relative flex items-center justify-between gap-3">
          <span>
            <span className="block text-[15px] font-medium text-ink">Sua evolução em {MONTH_NAME[Number(today.slice(5, 7)) - 1]}</span>
            <span className="block text-[12.5px] text-muted">Calendário, comparações e conquistas</span>
          </span>
          <ChevronRight size={18} className="text-faint transition-transform group-hover:translate-x-0.5" aria-hidden />
        </div>
        <dl className="relative mt-4 grid grid-cols-3 gap-3">
          {[
            { label: "fechados", value: String(month.closed), icon: <Flame size={14} /> },
            { label: "km", value: month.km ? (Math.round(month.km * 10) / 10).toLocaleString("pt-BR") : "0", icon: <Footprints size={14} /> },
            { label: "treinos", value: String(month.lifts), icon: <Dumbbell size={14} /> },
          ].map((x) => (
            <div key={x.label} className="rounded-md bg-surface-2/70 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-[11.5px] text-muted">
                <span className="text-accent" aria-hidden>
                  {x.icon}
                </span>
                {x.label}
              </dt>
              <dd className="num mt-0.5 text-[20px] font-semibold text-ink">{x.value}</dd>
            </div>
          ))}
        </dl>
      </Link>

      <RoutineBuilderDialog open={builder} onClose={() => setBuilder(false)} />
      {actions.dialogs}
    </div>
  );
}
