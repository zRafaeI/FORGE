import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { EMPTY_DATA } from "@/lib/domain/types";
import { forgeDataSchema, planInputSchema } from "@/lib/domain/schemas";
import { addPlan, deletePlan, restorePlan, updatePlan } from "@/lib/store/actions";
import { planToTemplate } from "@/features/training/plans-section";
import { EXERCISES, thumbUrl, animUrl, findExercise, findExerciseByName, photoUrls, searchExercises } from "./exercises";

describe("biblioteca de exercícios", () => {
  it("tem ids únicos e fotos para todos", () => {
    const ids = EXERCISES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of EXERCISES) {
      for (const u of photoUrls(e)) expect(existsSync(join(process.cwd(), "public", u)), u).toBe(true);
      expect(existsSync(join(process.cwd(), "public", thumbUrl(e))), thumbUrl(e)).toBe(true);
      const a = animUrl(e);
      if (a) expect(existsSync(join(process.cwd(), "public", a)), a).toBe(true);
      expect(e.cues.length).toBeGreaterThan(0);
    }
  });

  it("busca ignora acentos e filtra por grupo", () => {
    expect(searchExercises("biceps").some((e) => e.id === "rosca-direta")).toBe(true);
    expect(searchExercises("", "peito").every((e) => e.group === "peito")).toBe(true);
    expect(findExerciseByName("LEG PRESS 45°")?.id).toBe("leg-press");
    expect(findExercise("leg-press")?.anim).toBe(true);
  });
});

describe("fichas de treino", () => {
  const input = planInputSchema.parse({
    title: "Treino A",
    exercises: [{ id: "x1", exerciseId: "leg-press", name: "Leg press 45°", sets: 4, reps: "10-12", loadKg: 120 }],
  });

  it("cria, edita, exclui e restaura", () => {
    let d = addPlan(EMPTY_DATA, input, new Date("2026-12-04T10:00:00Z"));
    expect(d.training.plans).toHaveLength(1);
    const p = d.training.plans![0];
    d = updatePlan(d, p.id, { ...input, title: "Treino A — Pernas" }, new Date("2026-12-05T10:00:00Z"));
    expect(d.training.plans![0].title).toBe("Treino A — Pernas");
    expect(d.training.plans![0].updatedAt).toBe("2026-12-05T10:00:00.000Z");
    const del = deletePlan(d, p.id);
    expect(del.training.plans).toHaveLength(0);
    expect(restorePlan(del, d.training.plans![0]).training.plans).toHaveLength(1);
  });

  it("documentos antigos sem fichas continuam válidos e as fichas passam na validação", () => {
    expect(forgeDataSchema.safeParse(EMPTY_DATA).success).toBe(true);
    const withPlan = addPlan(EMPTY_DATA, input);
    expect(forgeDataSchema.safeParse(withPlan).success).toBe(true);
  });

  it("vira um treino para registrar com uma série por série planejada", () => {
    const d = addPlan(EMPTY_DATA, input);
    const w = planToTemplate(d.training.plans![0], "2026-12-04");
    expect(w.title).toBe("Treino A");
    expect(w.exercises[0].sets).toEqual(Array(4).fill({ reps: 10, loadKg: 120 }));
  });

  it("rejeita ficha vazia", () => {
    expect(planInputSchema.safeParse({ title: "Treino B", exercises: [] }).success).toBe(false);
  });
});
