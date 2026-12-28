import type { DateKey, MealLog, NutritionData, PlannedMeal, WeightLog } from "@/lib/domain/types";
import { lastNDays, timeToMinutes } from "./dates";

export const waterOn = (n: NutritionData, date: DateKey) =>
  n.water.filter((w) => w.date === date).reduce((t, w) => t + w.ml, 0);

export function formatMl(ml: number): string {
  if (ml >= 1000) return `${(ml / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} L`;
  return `${ml} ml`;
}

export interface PlanSlot {
  planned: PlannedMeal;
  /** Refeição registrada que cumpre este horário do plano, se houver. */
  log?: MealLog;
}

/**
 * Cruza o plano diário com o que foi registrado no dia.
 * Um registro cumpre um item do plano quando aponta para ele (plannedMealId).
 */
const norm = (s: string) => s.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const sameName = (a: string, b: string) => norm(a) === norm(b);

export function dayPlan(n: NutritionData, date: DateKey): { slots: PlanSlot[]; extras: MealLog[] } {
  const logs = n.meals.filter((m) => m.date === date);
  const planIds = new Set(n.plan.map((p) => p.id));
  const taken = new Set<string>();
  const sorted = [...n.plan].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
  // Primeiro pelo vínculo; depois, uma refeição solta com o mesmo nome ocupa o horário do plano.
  const byId = new Map(sorted.map((p) => [p.id, logs.find((l) => l.plannedMealId === p.id)]));
  byId.forEach((l) => l && taken.add(l.id));
  const slots = sorted.map((planned) => {
    let log = byId.get(planned.id);
    if (!log) {
      log = logs.find((l) => !taken.has(l.id) && (!l.plannedMealId || !planIds.has(l.plannedMealId)) && sameName(l.name, planned.name));
      if (log) taken.add(log.id);
    }
    return { planned, log };
  });
  const used = new Set(slots.map((s) => s.log?.id).filter(Boolean));
  const extras = logs
    .filter((l) => !used.has(l.id))
    .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99") || a.createdAt.localeCompare(b.createdAt));
  return { slots, extras };
}

/** Dias recentes com totais registrados — histórico neutro, sem julgamento. */
export function nutritionHistory(n: NutritionData, today: DateKey, days: number) {
  return lastNDays(today, days)
    .reverse()
    .map((date) => ({
      date,
      meals: n.meals
        .filter((m) => m.date === date)
        .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99")),
      waterMl: waterOn(n, date),
    }));
}

/** Pesagens em ordem cronológica, uma por dia (a mais recente do dia prevalece). */
export function weightSeries(weights: WeightLog[]): WeightLog[] {
  const byDay = new Map<string, WeightLog>();
  for (const w of [...weights].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) byDay.set(w.date, w);
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export const formatWeight = (kg: number) => `${kg.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`;
