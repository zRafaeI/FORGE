import type { ActivityInput, PlannedMealInput } from "@/lib/domain/schemas";
import type { ForgeData, TimeOfDay } from "@/lib/domain/types";
import { addActivity, setPlan, setWaterGoal, updateProfile } from "@/lib/store/actions";
import { minutesToTime, timeToMinutes } from "./dates";

/** O que a pessoa conta sobre o dia dela no montador de rotina. */
export interface RoutineAnswers {
  wake: TimeOfDay;
  sleep: TimeOfDay;
  work?: { start: TimeOfDay; end: TimeOfDay; days: number[] };
  run?: { time: TimeOfDay; durationMin: number; days: number[] };
  gym?: { time: TimeOfDay; durationMin: number; days: number[] };
  study?: { time: TimeOfDay; durationMin: number; days: number[] };
  meals: boolean;
  waterGoalMl?: number;
}

export const WEEKDAYS = [1, 2, 3, 4, 5];
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

const t = (m: number) => minutesToTime(((m % 1440) + 1440) % 1440);
const rec = (days: number[]): ActivityInput["recurrence"] => (days.length === 7 ? { type: "daily" } : { type: "weekly", weekdays: [...days].sort() });
const dur = (a: TimeOfDay, b: TimeOfDay) => {
  const d = timeToMinutes(b) - timeToMinutes(a);
  return Math.min(720, Math.max(5, d > 0 ? d : d + 1440));
};

/** Monta as atividades, o plano de refeições e a meta de água a partir das respostas. */
export function buildRoutine(a: RoutineAnswers): { activities: ActivityInput[]; meals: PlannedMealInput[]; waterGoalMl?: number } {
  const wake = timeToMinutes(a.wake);
  const sleep = timeToMinutes(a.sleep);
  const acts: ActivityInput[] = [{ title: "Acordar e beber água", category: "disciplina", priority: "alta", time: a.wake, durationMin: 10, recurrence: { type: "daily" } }];
  if (a.run?.days.length)
    acts.push({ title: "Corrida", category: "treino", priority: "alta", time: a.run.time, durationMin: a.run.durationMin, recurrence: rec(a.run.days) });
  if (a.work?.days.length)
    acts.push({ title: "Trabalho", category: "trabalho", priority: "alta", time: a.work.start, durationMin: dur(a.work.start, a.work.end), recurrence: rec(a.work.days) });
  if (a.study?.days.length)
    acts.push({ title: "Estudar", category: "estudos", priority: "media", time: a.study.time, durationMin: a.study.durationMin, recurrence: rec(a.study.days) });
  if (a.gym?.days.length)
    acts.push({ title: "Academia", category: "treino", priority: "alta", time: a.gym.time, durationMin: a.gym.durationMin, recurrence: rec(a.gym.days) });
  acts.push({ title: "Fechar o dia", category: "disciplina", priority: "media", time: t(sleep - 15), durationMin: 5, recurrence: { type: "daily" } });
  acts.push({ title: "Dormir", category: "disciplina", priority: "alta", time: a.sleep, recurrence: { type: "daily" } });

  const meals: PlannedMealInput[] = [];
  if (a.meals) {
    const afterRun = a.run?.days.length ? timeToMinutes(a.run.time) + a.run.durationMin + 15 : wake + 45;
    meals.push({ name: "Café da manhã", time: t(Math.max(afterRun, wake + 20)) });
    meals.push({ name: "Almoço", time: "12:00" });
    meals.push({ name: "Lanche", time: "16:00" });
    const afterGym = a.gym?.days.length ? timeToMinutes(a.gym.time) + a.gym.durationMin + 15 : sleep - 150;
    meals.push({ name: "Jantar", time: t(Math.min(afterGym, sleep - 30)) });
  }
  return { activities: acts.sort((x, y) => timeToMinutes(x.time!) - timeToMinutes(y.time!)), meals, waterGoalMl: a.waterGoalMl };
}

/**
 * Aplica a rotina montada: cria as atividades que ainda não existem (pelo nome),
 * o plano de refeições se estiver vazio, a meta de água e os horários do perfil.
 */
export function applyRoutine(data: ForgeData, a: RoutineAnswers, now = new Date()): { data: ForgeData; created: number } {
  const built = buildRoutine(a);
  const existing = new Set(data.activities.filter((x) => !x.archivedAt).map((x) => x.title.trim().toLocaleLowerCase("pt-BR")));
  let d = data;
  let created = 0;
  for (const act of built.activities) {
    if (existing.has(act.title.toLocaleLowerCase("pt-BR"))) continue;
    d = addActivity(d, act, now);
    created++;
  }
  if (built.meals.length && !d.nutrition.plan.length) d = setPlan(d, built.meals);
  if (built.waterGoalMl) d = setWaterGoal(d, built.waterGoalMl);
  if (d.profile) d = updateProfile(d, { ...d.profile, wakeTime: a.wake, sleepTime: a.sleep });
  return { data: d, created };
}
