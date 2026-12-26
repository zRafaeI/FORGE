import type { DateKey, ForgeData, JoinedChallenge } from "@/lib/domain/types";
import { addDays, diffDays } from "./dates";
import { dayNumber, endDate, phaseOf } from "./challenge";

/** Código do desafio oficial de janeiro (criado no painel do dono do app). */
export const PALAVRA_CODE = "FERRO2027";
/** Marca "hoje não" sem contar como feito. */
export const NO_MARK = "__no";

export const PALAVRA_DESCRIPTION =
  "31 dias cumprindo a promessa que você fez pra você mesmo. À noite, ao fechar o dia, você dá a sua palavra para amanhã. No dia seguinte, marca se cumpriu.";

export interface PalavraPhase {
  index: number;
  name: string;
  from: number;
  to: number;
  text: string;
  /** Sugestão para a promessa nessa fase. */
  hint: string;
}

const NAMES: [string, string, string][] = [
  ["Aquecer", "Promessas pequenas. O ferro precisa esquentar primeiro.", "Comece leve: algo que você com certeza consegue amanhã."],
  ["Martelar", "Agora é repetição. Cada palavra cumprida é uma martelada.", "Repita a promessa que mais te custou na semana passada."],
  ["Temperar", "A fase difícil: prometa aquilo que você vem adiando.", "Prometa a coisa que você está adiando há tempos."],
  ["Afiar", "Detalhe e constância. Você está quase forjado.", "Prometa algo que te deixe 1% melhor que ontem."],
];

/** As quatro fases da forja, dividindo os dias do desafio (a última fica com o resto). */
export function palavraPhases(days: number): PalavraPhase[] {
  const q = Math.max(1, Math.floor(days / 4));
  return NAMES.map(([name, text, hint], i) => ({ index: i, name, text, hint, from: i * q + 1, to: i === 3 ? days : (i + 1) * q }));
}

export const isPalavra = (c: JoinedChallenge) => c.tasks.some((t) => t.kind === "promise");

/** O Palavra de Ferro em que a pessoa está (o ativo, senão o próximo, senão o último). */
export function palavraChallenge(data: ForgeData, today: DateKey): JoinedChallenge | null {
  const list = (data.challenges?.joined ?? []).filter(isPalavra);
  const by = (p: string) => list.filter((c) => phaseOf(c, today) === p);
  return (
    by("active").sort((a, b) => b.startDate.localeCompare(a.startDate))[0] ??
    by("upcoming").sort((a, b) => a.startDate.localeCompare(b.startDate))[0] ??
    by("ended").sort((a, b) => b.startDate.localeCompare(a.startDate))[0] ??
    null
  );
}

const taskId = (c: JoinedChallenge) => c.tasks.find((t) => t.kind === "promise")?.id ?? "palavra";

/** A promessa para um dia: o "Amanhã eu vou…" do fechamento da noite anterior. */
export const promiseFor = (data: ForgeData, date: DateKey): string | undefined => data.rituals?.[addDays(date, -1)]?.tomorrow?.trim() || undefined;

export type PalavraAnswer = "yes" | "no" | null;

export function answerOf(data: ForgeData, c: JoinedChallenge, date: DateKey): PalavraAnswer {
  const marks = data.challenges?.checks[c.id]?.[date] ?? [];
  if (marks.includes(taskId(c))) return "yes";
  if (marks.includes(NO_MARK)) return "no";
  return null;
}

/** As marcas a gravar para uma resposta (a tarefa conta como feita só no "sim"). */
export function marksFor(c: JoinedChallenge, answer: PalavraAnswer): string[] {
  return answer === "yes" ? [taskId(c)] : answer === "no" ? [NO_MARK] : [];
}

export type PalavraDayState = "yes" | "no" | "missed" | "today" | "future";

export interface PalavraView {
  challenge: JoinedChallenge;
  phase: "upcoming" | "active" | "ended";
  /** Dia atual no desafio (1..days), ou null fora do período. */
  day: number | null;
  startsIn: number;
  phases: (PalavraPhase & { kept: number; length: number; closed: boolean; perfect: boolean; current: boolean })[];
  current: PalavraPhase | null;
  kept: number;
  answered: number;
  days: { n: number; date: DateKey; state: PalavraDayState }[];
  today: { promise?: string; answer: PalavraAnswer } | null;
  /** Todas as palavras cumpridas no final? */
  forged: boolean;
  /** Sequência de palavras cumpridas até hoje (sem contar hoje se ainda não respondeu). */
  streak: number;
}

export function palavraView(c: JoinedChallenge, data: ForgeData, today: DateKey): PalavraView {
  const ph = phaseOf(c, today);
  const day = dayNumber(c, today);
  const days = Array.from({ length: c.days }, (_, i) => {
    const n = i + 1;
    const date = addDays(c.startDate, i);
    const a = answerOf(data, c, date);
    const state: PalavraDayState = date > today ? "future" : a === "yes" ? "yes" : a === "no" ? "no" : date === today ? "today" : "missed";
    return { n, date, state };
  });
  const kept = days.filter((d) => d.state === "yes").length;
  const answered = days.filter((d) => d.state === "yes" || d.state === "no").length;
  const phases = palavraPhases(c.days).map((p) => {
    const slice = days.slice(p.from - 1, p.to);
    const k = slice.filter((d) => d.state === "yes").length;
    const closed = slice.every((d) => d.date < today || d.state === "yes" || d.state === "no") && slice[slice.length - 1].date <= today;
    return { ...p, kept: k, length: slice.length, closed, perfect: closed && k === slice.length, current: day !== null && day >= p.from && day <= p.to };
  });
  let streak = 0;
  for (let i = (day ?? (ph === "ended" ? c.days : 0)) - 1; i >= 0; i--) {
    const s = days[i].state;
    if (s === "today") continue;
    if (s !== "yes") break;
    streak++;
  }
  return {
    challenge: c,
    phase: ph,
    day,
    startsIn: ph === "upcoming" ? diffDays(today, c.startDate) : 0,
    phases,
    current: phases.find((p) => p.current) ?? null,
    kept,
    answered,
    days,
    today: day !== null ? { promise: promiseFor(data, today), answer: answerOf(data, c, today) } : null,
    forged: ph === "ended" ? kept === c.days : kept === c.days,
    streak,
  };
}

/** Dica para o "Amanhã eu vou…" quando amanhã é dia do desafio. */
export function tomorrowHint(c: JoinedChallenge | null, today: DateKey): { day: number; phase: PalavraPhase } | null {
  if (!c) return null;
  const n = dayNumber(c, addDays(today, 1));
  if (n === null) return null;
  const phase = palavraPhases(c.days).find((p) => n >= p.from && n <= p.to)!;
  return { day: n, phase };
}

export const lastDay = (c: JoinedChallenge) => endDate(c);

/** Janela do teste (só o dono do app): de hoje até 31 de dezembro. */
export function testWindow(today: DateKey): { startDate: DateKey; days: number } {
  const end = `${today.slice(0, 4)}-12-31`;
  return { startDate: today, days: Math.max(1, diffDays(today, end) + 1) };
}
