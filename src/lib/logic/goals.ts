import type { DateKey, ForgeData, Goal, GoalMetric } from "@/lib/domain/types";
import { diffDays } from "./dates";

export const METRICS: Record<GoalMetric, { label: string; unit: string; one: string }> = {
  km: { label: "Km corridos", unit: "km", one: "km" },
  corridas: { label: "Corridas", unit: "corridas", one: "corrida" },
  treinos: { label: "Treinos de musculação", unit: "treinos", one: "treino" },
  "dias-fechados": { label: "Dias fechados", unit: "dias", one: "dia" },
};

export type GoalStatus = "soon" | "done" | "ahead" | "on" | "behind" | "late";

export interface GoalProgress {
  current: number;
  target: number;
  /** 0..1 do que já foi feito. */
  pct: number;
  /** 0..1 de onde a pessoa deveria estar hoje. */
  expected: number;
  status: GoalStatus;
  /** Quanto falta para voltar ao ritmo (na unidade da meta). */
  gap: number;
  unit: string;
  daysLeft: number;
  /** Quantos dias faltam para a meta começar (só se status = soon). */
  startsIn: number;
}

export const goalStart = (g: Goal): DateKey => `${g.year}-01-01`;
export const goalEnd = (g: Goal): DateKey => g.deadline ?? `${g.year}-12-31`;

const inRange = (d: string, a: string, b: string, today: string) => d >= a && d <= b && d <= today;

/** Quanto a métrica automática já somou entre o início da meta e hoje. */
export function metricValue(data: ForgeData, metric: GoalMetric, from: DateKey, to: DateKey, today: DateKey): number {
  switch (metric) {
    case "km":
      return Math.round(data.training.runs.filter((r) => inRange(r.date, from, to, today)).reduce((t, r) => t + r.distanceKm, 0) * 10) / 10;
    case "corridas":
      return data.training.runs.filter((r) => inRange(r.date, from, to, today)).length;
    case "treinos":
      return data.training.workouts.filter((w) => inRange(w.date, from, to, today)).length;
    case "dias-fechados":
      return Object.entries(data.rituals ?? {}).filter(([d, r]) => r.closedAt && inRange(d, from, to, today)).length;
  }
}

export function goalProgress(g: Goal, data: ForgeData, today: DateKey): GoalProgress {
  const start = goalStart(g);
  const end = goalEnd(g);
  let current = 0;
  let target = 1;
  let unit = "";
  if (g.kind === "auto" && g.metric) {
    current = metricValue(data, g.metric, start, end, today);
    target = g.target ?? 1;
    unit = METRICS[g.metric].unit;
  } else if (g.kind === "count") {
    current = g.count ?? 0;
    target = g.target ?? 1;
    unit = g.unit?.trim() || "vezes";
  } else {
    const steps = g.steps ?? [];
    current = steps.filter((s) => s.doneOn).length;
    target = Math.max(1, steps.length);
    unit = "etapas";
  }
  const total = Math.max(1, diffDays(start, end) + 1);
  const passed = today < start ? 0 : Math.min(total, diffDays(start, today) + 1);
  const expected = passed / total;
  const pct = Math.min(1, current / target);
  const daysLeft = Math.max(0, diffDays(today, end));
  const startsIn = today < start ? diffDays(today, start) : 0;
  const need = expected * target;
  const gap = Math.max(0, need - current);
  let status: GoalStatus;
  if (current >= target) status = "done";
  else if (today < start) status = "soon";
  else if (today > end) status = "late";
  else if (current >= need * 1.1 && current - need >= Math.min(1, target * 0.05)) status = "ahead";
  else if (gap < (g.kind === "auto" && g.metric === "km" ? 0.5 : 1) || current >= need) status = "on";
  else status = "behind";
  return { current, target, pct, expected, status, gap, unit, daysLeft, startsIn };
}

export const activeGoals = (data: ForgeData, year?: number) =>
  (data.goals ?? []).filter((g) => !g.archivedAt && (year === undefined || g.year === year));

/** Resumo para o card do Dashboard. */
export function goalsSummary(goals: Goal[], data: ForgeData, today: DateKey) {
  const list = goals.map((g) => ({ goal: g, p: goalProgress(g, data, today) }));
  const avg = list.length ? list.reduce((t, x) => t + x.p.pct, 0) / list.length : 0;
  const good = list.filter((x) => ["done", "ahead", "on", "soon"].includes(x.p.status)).length;
  const done = list.filter((x) => x.p.status === "done").length;
  const expected = list[0]?.p.expected ?? 0;
  return { list, avg, good, done, expected };
}

export function formatAmount(n: number, unit: string): string {
  const v = unit === "km" ? Math.round(n * 10) / 10 : Math.floor(n);
  return v.toLocaleString("pt-BR");
}

/** Sugestões para começar rápido. */
export const GOAL_IDEAS: { title: string; kind: Goal["kind"]; metric?: GoalMetric; target?: number; unit?: string; steps?: string[] }[] = [
  { title: "Correr 1.000 km", kind: "auto", metric: "km", target: 1000 },
  { title: "200 treinos na academia", kind: "auto", metric: "treinos", target: 200 },
  { title: "Fechar 300 dias", kind: "auto", metric: "dias-fechados", target: 300 },
  { title: "Ler 12 livros", kind: "count", target: 12, unit: "livros" },
  { title: "Entrar na faculdade", kind: "steps", steps: ["Escolher o curso", "Fazer a inscrição", "Fazer a prova", "Fazer a matrícula"] },
];
