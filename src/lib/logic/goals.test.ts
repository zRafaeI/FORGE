import { describe, expect, it } from "vitest";
import { EMPTY_DATA, type ForgeData, type Goal } from "@/lib/domain/types";
import { goalProgress, goalsSummary } from "./goals";
import { forgeDataSchema } from "@/lib/domain/schemas";

const base = (g: Partial<Goal>): Goal => ({ id: "g", title: "Meta", kind: "auto", year: 2027, createdAt: "", updatedAt: "", ...g });
const withRuns = (km: number[], dates: string[]): ForgeData => ({
  ...structuredClone(EMPTY_DATA),
  training: { ...EMPTY_DATA.training, runs: km.map((k, i) => ({ id: `r${i}`, date: dates[i], distanceKm: k, durationMin: 30, createdAt: "", updatedAt: "" })) as never },
});

describe("goalProgress", () => {
  it("antes do ano começar fica 'soon' e conta os dias", () => {
    const p = goalProgress(base({ metric: "km", target: 1000 }), withRuns([], []), "2026-12-25");
    expect(p.status).toBe("soon");
    expect(p.startsIn).toBe(7);
    expect(p.expected).toBe(0);
  });
  it("só conta corridas dentro do ano", () => {
    const d = withRuns([10, 5, 8], ["2026-12-30", "2027-01-02", "2027-01-03"]);
    const p = goalProgress(base({ metric: "km", target: 1000 }), d, "2027-01-03");
    expect(p.current).toBe(13);
    expect(p.status).toBe("ahead");
  });
  it("fica 'behind' quando está abaixo do esperado e calcula o que falta", () => {
    const p = goalProgress(base({ metric: "km", target: 365 }), withRuns([], []), "2027-01-10");
    expect(p.status).toBe("behind");
    expect(Math.round(p.gap)).toBe(10);
  });
  it("contador e etapas", () => {
    const c = goalProgress(base({ kind: "count", target: 12, count: 12, unit: "livros" }), EMPTY_DATA, "2027-06-01");
    expect(c.status).toBe("done");
    const s = goalProgress(base({ kind: "steps", steps: [{ id: "a", title: "A", doneOn: "2027-01-05" }, { id: "b", title: "B" }] }), EMPTY_DATA, "2027-01-06");
    expect(s.current).toBe(1);
    expect(s.target).toBe(2);
    expect(s.status).toBe("ahead");
  });
  it("resumo conta quantas estão no ritmo", () => {
    const goals = [base({ id: "a", kind: "count", target: 10, count: 10 }), base({ id: "b", metric: "km", target: 365 })];
    const s = goalsSummary(goals, EMPTY_DATA, "2027-02-01");
    expect(s.good).toBe(1);
    expect(s.done).toBe(1);
  });
  it("o esquema aceita metas", () => {
    const d = { ...structuredClone(EMPTY_DATA), goals: [base({ metric: "km", target: 1000 })] };
    expect(forgeDataSchema.safeParse(d).success).toBe(true);
  });
});

describe("metas de qualquer tipo", () => {
  it("conquista sem etapas: em aberto até marcar", () => {
    const g = base({ kind: "steps", title: "Limpar meu nome", area: "financas" });
    expect(goalProgress(g, EMPTY_DATA, "2027-05-01").status).toBe("on");
    expect(goalProgress({ ...g, doneOn: "2027-05-02" }, EMPTY_DATA, "2027-05-03").status).toBe("done");
  });
  it("dinheiro aparece em reais", async () => {
    const { withUnit } = await import("./goals");
    expect(withUnit(2500, "reais")).toBe("R$ 2.500");
    expect(withUnit(3, "livros")).toBe("3 livros");
  });
});

describe("foto de perfil", () => {
  it("aceita data URL pequena e recusa outra coisa", async () => {
    const { profileInputSchema } = await import("@/lib/domain/schemas");
    const base = { name: "Rafael", wakeTime: "05:00", sleepTime: "22:00", focusAreas: ["treino"], faithEnabled: false };
    expect(profileInputSchema.safeParse({ ...base, avatar: "data:image/jpeg;base64,/9j/4AAQSkZJRg==" }).success).toBe(true);
    expect(profileInputSchema.safeParse({ ...base, avatar: "https://exemplo.com/foto.jpg" }).success).toBe(false);
  });
});
