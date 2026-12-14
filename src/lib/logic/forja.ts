import type { DateKey, DayRitual } from "@/lib/domain/types";
import { addDays } from "./dates";

/** Uma peça leva 66 dias fechados para ficar lendária (a média do estudo da UCL para um hábito virar automático). */
export const PIECE_DAYS = 66;


export type ForjaStage = "brasa" | "barra" | "lamina" | "espada" | "gravada" | "lendaria";
export type Heat = "quente" | "morna" | "fria";

const STAGES: { stage: ForjaStage; from: number; label: string }[] = [
  { stage: "brasa", from: 0, label: "Brasa" },
  { stage: "barra", from: 1, label: "Metal bruto" },
  { stage: "lamina", from: 7, label: "Lâmina" },
  { stage: "espada", from: 21, label: "Espada" },
  { stage: "gravada", from: 40, label: "Espada gravada" },
  { stage: "lendaria", from: PIECE_DAYS, label: "Lendária" },
];

export const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.stage, s.label])) as Record<ForjaStage, string>;

export function stageFor(day: number): ForjaStage {
  let s: ForjaStage = "brasa";
  for (const st of STAGES) if (day >= st.from) s = st.stage;
  return s;
}

export interface ForjaState {
  /** Dias fechados no total (todas as peças). */
  total: number;
  /** Peça atual: 0 = primeira. */
  piece: number;
  pieceName: string;
  /** Dias fechados na peça atual (0 a 66). */
  day: number;
  stage: ForjaStage;
  /** Próximo marco e quantos dias faltam. */
  next: { stage: ForjaStage; in: number } | null;
  heat: Heat;
  /** Dias desde o último dia fechado (0 = hoje). null = nunca. */
  idle: number | null;
  closedToday: boolean;
  /** Sequência atual de dias fechados seguidos (vale até ontem, se hoje ainda não fechou). */
  streak: number;
}

/**
 * Estado da Forja a partir dos dias fechados no ritual da noite.
 * O progresso nunca volta: pular dias só esfria a peça. Completou 66 dias, a peça
 * vai para a armaria e a próxima começa.
 */
export function forjaState(rituals: Record<DateKey, DayRitual> | undefined, today: DateKey): ForjaState {
  const closed = Object.entries(rituals ?? {})
    .filter(([d, r]) => r.closedAt && d <= today)
    .map(([d]) => d)
    .sort();
  const total = closed.length;
  const set = new Set(closed);
  const closedToday = set.has(today);

  // Peça completa fica à mostra no dia em que completou; no dia seguinte começa a próxima.
  let piece = Math.floor(total / PIECE_DAYS);
  let day = total - piece * PIECE_DAYS;
  if (day === 0 && total > 0 && closed[closed.length - 1] === today) {
    piece -= 1;
    day = PIECE_DAYS;
  }
  const stage = stageFor(day);
  const nextSt = STAGES.find((s) => s.from > day);

  const last = closed[closed.length - 1];
  let idle: number | null = null;
  if (last) {
    idle = 0;
    while (addDays(last, idle) < today) idle++;
  }
  const heat: Heat = idle === null ? "fria" : idle <= 1 ? "quente" : idle <= 2 ? "morna" : "fria";

  let streak = 0;
  let cur = closedToday ? today : addDays(today, -1);
  while (set.has(cur)) {
    streak++;
    cur = addDays(cur, -1);
  }

  return {
    total,
    piece,
    pieceName: piece === 0 ? "Espada" : `Espada ${piece + 1}`,
    day,
    stage,
    next: nextSt ? { stage: nextSt.stage, in: nextSt.from - day } : null,
    heat: total === 0 ? "morna" : heat,
    idle,
    closedToday,
    streak,
  };
}
