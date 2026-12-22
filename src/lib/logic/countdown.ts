import type { DateKey, DayRitual } from "@/lib/domain/types";
import { addDays, diffDays } from "./dates";

/** Reta final do ano: de 21 a 31 de dezembro, cada dia fechado conta. */
export const COUNTDOWN_START_DAY = 21;
/** Depois da virada, o resultado fica no Dashboard até 7 de janeiro. */
export const COUNTDOWN_RESULT_UNTIL = 7;

export type CountdownDayState = "closed" | "missed" | "today" | "future";

export interface CountdownState {
  phase: "running" | "done";
  /** Ano que está chegando (ex.: 2027). */
  year: number;
  days: { date: DateKey; day: number; state: CountdownDayState }[];
  total: number;
  closed: number;
  /** Dias até a virada, contando hoje (só na reta). */
  left: number;
  /** Quantos dias ainda dá para fechar, contando hoje se estiver aberto. */
  possible: number;
  closedToday: boolean;
}

export function countdownState(rituals: Record<DateKey, DayRitual> | undefined, today: DateKey): CountdownState | null {
  const [y, m, d] = today.split("-").map(Number);
  let startYear: number;
  if (m === 12 && d >= COUNTDOWN_START_DAY) startYear = y;
  else if (m === 1 && d <= COUNTDOWN_RESULT_UNTIL) startYear = y - 1;
  else return null;

  const start = `${startYear}-12-${COUNTDOWN_START_DAY}`;
  const end = `${startYear}-12-31`;
  const total = diffDays(start, end) + 1;
  const isClosed = (k: DateKey) => !!rituals?.[k]?.closedAt;
  const days = Array.from({ length: total }, (_, i) => {
    const date = addDays(start, i);
    const state: CountdownDayState = isClosed(date) ? "closed" : date === today ? "today" : date < today ? "missed" : "future";
    return { date, day: COUNTDOWN_START_DAY + i, state };
  });
  const closed = days.filter((x) => x.state === "closed").length;
  const running = today <= end;
  const left = running ? diffDays(today, end) + 1 : 0;
  const open = days.filter((x) => x.state === "today" || x.state === "future").length;
  return { phase: running ? "running" : "done", year: startYear + 1, days, total, closed, left, possible: closed + open, closedToday: isClosed(today) };
}

/** Dias fechados seguidos até hoje. Hoje ainda aberto não quebra a sequência. */
export function closedStreak(rituals: Record<DateKey, DayRitual> | undefined, today: DateKey): number {
  let d = rituals?.[today]?.closedAt ? today : addDays(today, -1);
  let n = 0;
  while (rituals?.[d]?.closedAt) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/** Metas de sequência de dias fechados. */
export const STREAK_GOALS = [3, 7, 14, 21, 30, 50, 66, 100, 150, 200, 365];

/** Maior sequência de dias fechados já feita. */
export function bestStreak(rituals: Record<DateKey, DayRitual> | undefined): number {
  const days = Object.entries(rituals ?? {})
    .filter(([, r]) => r.closedAt)
    .map(([d]) => d)
    .sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Meta anterior e próxima para uma sequência. */
export function streakGoal(streak: number): { prev: number; next: number } {
  const next = STREAK_GOALS.find((g) => g > streak) ?? Math.ceil((streak + 1) / 100) * 100;
  const prev = [...STREAK_GOALS].reverse().find((g) => g <= streak) ?? 0;
  return { prev, next };
}
