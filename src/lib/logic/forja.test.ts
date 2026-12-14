import { describe, expect, it } from "vitest";
import type { DayRitual } from "@/lib/domain/types";
import { addDays } from "./dates";
import { forjaState, PIECE_DAYS, stageFor } from "./forja";

const T = "2026-12-14";
const closedDays = (days: string[]) => Object.fromEntries(days.map((d) => [d, { missions: [], closedAt: `${d}T23:00:00Z`, mood: 4 } as DayRitual]));
const run = (n: number, end = T) => Array.from({ length: n }, (_, k) => addDays(end, -k));

describe("Forja", () => {
  it("começa na brasa", () => {
    expect(forjaState(undefined, T)).toMatchObject({ total: 0, day: 0, stage: "brasa", streak: 0, next: { stage: "barra", in: 1 } });
  });
  it("marcos: 1 barra, 7 lâmina, 21 espada, 40 gravada, 66 lendária", () => {
    expect([1, 6, 7, 20, 21, 39, 40, 65, 66].map(stageFor)).toEqual(["barra", "barra", "lamina", "lamina", "espada", "espada", "gravada", "gravada", "lendaria"]);
  });
  it("conta dias fechados, sequência e calor", () => {
    const s = forjaState(closedDays(run(8)), T);
    expect(s).toMatchObject({ total: 8, day: 8, stage: "lamina", streak: 8, heat: "quente", closedToday: true, next: { stage: "espada", in: 13 } });
  });
  it("hoje ainda aberto não quebra a sequência de ontem", () => {
    const s = forjaState(closedDays(run(5, addDays(T, -1))), T);
    expect(s).toMatchObject({ streak: 5, closedToday: false, heat: "quente", idle: 1 });
  });
  it("pular dias esfria, mas não tira progresso", () => {
    const s = forjaState(closedDays(run(10, addDays(T, -4))), T);
    expect(s).toMatchObject({ total: 10, day: 10, stage: "lamina", heat: "fria", idle: 4, streak: 0 });
    expect(forjaState(closedDays(run(10, addDays(T, -2))), T).heat).toBe("morna");
  });
  it("66 dias: lendária no dia; no seguinte começa a próxima peça", () => {
    const done = closedDays(run(PIECE_DAYS));
    expect(forjaState(done, T)).toMatchObject({ piece: 0, pieceName: "Espada", day: 66, stage: "lendaria", next: null });
    expect(forjaState(done, addDays(T, 1))).toMatchObject({ piece: 1, pieceName: "Espada 2", day: 0, stage: "brasa" });
  });
  it("dias no futuro não contam", () => {
    expect(forjaState(closedDays([addDays(T, 1)]), T).total).toBe(0);
  });
});
